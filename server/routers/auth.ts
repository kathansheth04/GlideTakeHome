import { z } from "zod";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { TRPCError } from "@trpc/server";
import { publicProcedure, protectedProcedure, router } from "../trpc";
import { db } from "@/lib/db";
import { users, sessions } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { isValidStateCode } from "@/lib/state-validation";
import { validatePhoneNumber } from "@/lib/phone-validation";
import { validatePassword } from "@/lib/password-validation";
import { encryptSSN } from "@/lib/ssn-encryption";

export const authRouter = router({
  signup: publicProcedure
    .input(
      z.object({
        email: z.string().email().toLowerCase(),
        password: z
          .string()
          .refine(
            (value) => {
              const validation = validatePassword(value);
              return validation.isValid;
            },
            {
              message: "Password does not meet complexity requirements",
            }
          ),
        firstName: z.string().min(1),
        lastName: z.string().min(1),
        phoneNumber: z
          .string()
          .refine(
            (value) => {
              const validation = validatePhoneNumber(value);
              return validation.isValid;
            },
            {
              message: "Please enter a valid international phone number",
            }
          )
          .transform((value) => {
            // Normalize phone number to E.164 format
            const validation = validatePhoneNumber(value);
            return validation.isValid ? validation.normalizedPhone : value;
          }),
        dateOfBirth: z
          .string()
          .refine(
            (value) => {
              if (!value) return false;
              
              const birthDate = new Date(value);
              const today = new Date();
              
              // Check if date is valid
              if (isNaN(birthDate.getTime())) {
                return false;
              }
              
              // Check if date is in the future
              if (birthDate > today) {
                return false;
              }
              
              // Check if person is at least 18 years old
              const age = today.getFullYear() - birthDate.getFullYear();
              const monthDiff = today.getMonth() - birthDate.getMonth();
              const dayDiff = today.getDate() - birthDate.getDate();
              
              // Calculate exact age considering month and day
              let exactAge = age;
              if (monthDiff < 0 || (monthDiff === 0 && dayDiff < 0)) {
                exactAge--;
              }
              
              // Must be at least 18 years old
              if (exactAge < 18) {
                return false;
              }
              
              // Check for unreasonably old dates (e.g., more than 150 years ago)
              const maxAge = 150;
              if (exactAge > maxAge) {
                return false;
              }
              
              return true;
            },
            {
              message: "You must be at least 18 years old to create an account",
            }
          ),
        ssn: z.string().regex(/^\d{9}$/),
        address: z.string().min(1),
        city: z.string().min(1),
        state: z
          .string()
          .length(2)
          .toUpperCase()
          .refine(
            (value) => isValidStateCode(value),
            {
              message: "Please enter a valid US state code",
            }
          ),
        zipCode: z.string().regex(/^\d{5}$/),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const existingUser = await db.select().from(users).where(eq(users.email, input.email)).get();

      if (existingUser) {
        throw new TRPCError({
          code: "CONFLICT",
          message: "User already exists",
        });
      }

      const hashedPassword = await bcrypt.hash(input.password, 10);
      
      // Encrypt SSN before storing
      const encryptedSSN = encryptSSN(input.ssn);

      await db.insert(users).values({
        ...input,
        password: hashedPassword,
        ssn: encryptedSSN, // Store encrypted SSN instead of plaintext
      });

      // Fetch the created user
      const user = await db.select().from(users).where(eq(users.email, input.email)).get();

      if (!user) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to create user",
        });
      }

      // Create session (no need to invalidate existing sessions on signup as this is a new user)
      const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET || "temporary-secret-for-interview", {
        expiresIn: "7d",
      });

      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 7);

      await db.insert(sessions).values({
        userId: user.id,
        token,
        expiresAt: expiresAt.toISOString(),
      });

      // Set cookie
      if ("setHeader" in ctx.res) {
        ctx.res.setHeader("Set-Cookie", `session=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=604800`);
      } else {
        (ctx.res as Headers).set("Set-Cookie", `session=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=604800`);
      }

      // Never return SSN or password in API responses
      const { password, ssn, ...safeUser } = user;
      return { user: safeUser, token };
    }),

  login: publicProcedure
    .input(
      z.object({
        email: z.string().email().toLowerCase(),
        password: z.string(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const user = await db.select().from(users).where(eq(users.email, input.email)).get();

      if (!user) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "Invalid credentials",
        });
      }

      const validPassword = await bcrypt.compare(input.password, user.password);

      if (!validPassword) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "Invalid credentials",
        });
      }

      // Invalidate all existing sessions for this user (security best practice)
      // This ensures that if a session token is compromised, logging in again invalidates it
      await db.delete(sessions).where(eq(sessions.userId, user.id));

      const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET || "temporary-secret-for-interview", {
        expiresIn: "7d",
      });

      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 7);

      await db.insert(sessions).values({
        userId: user.id,
        token,
        expiresAt: expiresAt.toISOString(),
      });

      if ("setHeader" in ctx.res) {
        ctx.res.setHeader("Set-Cookie", `session=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=604800`);
      } else {
        (ctx.res as Headers).set("Set-Cookie", `session=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=604800`);
      }

      // Never return SSN or password in API responses
      const { password, ssn, ...safeUser } = user;
      return { user: safeUser, token };
    }),

  logout: publicProcedure.mutation(async ({ ctx }) => {
    // Get the session token
    let token: string | undefined;
    if ("cookies" in ctx.req) {
      token = (ctx.req as any).cookies.session;
    } else {
      const cookieHeader = ctx.req.headers.get?.("cookie") || (ctx.req.headers as any).cookie;
      token = cookieHeader
        ?.split("; ")
        .find((c: string) => c.startsWith("session="))
        ?.split("=")[1];
    }

    // If no token, there's nothing to logout
    if (!token) {
      // Clear cookie anyway in case it exists
      if ("setHeader" in ctx.res) {
        ctx.res.setHeader("Set-Cookie", `session=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0`);
      } else {
        (ctx.res as Headers).set("Set-Cookie", `session=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0`);
      }
      return { success: true, message: "No active session" };
    }

    // Verify session exists before attempting deletion
    const session = await db.select().from(sessions).where(eq(sessions.token, token)).get();
    
    if (!session) {
      // Session doesn't exist, but clear cookie anyway
      if ("setHeader" in ctx.res) {
        ctx.res.setHeader("Set-Cookie", `session=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0`);
      } else {
        (ctx.res as Headers).set("Set-Cookie", `session=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0`);
      }
      return { success: true, message: "Session already invalidated" };
    }

    // Delete the session from database
    const deleteResult = await db.delete(sessions).where(eq(sessions.token, token));
    
    // Verify deletion was successful by checking if session still exists
    const verifySession = await db.select().from(sessions).where(eq(sessions.token, token)).get();
    
    if (verifySession) {
      // Session still exists, deletion failed
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Failed to logout: session could not be deleted",
      });
    }

    // Clear the session cookie
    if ("setHeader" in ctx.res) {
      ctx.res.setHeader("Set-Cookie", `session=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0`);
    } else {
      (ctx.res as Headers).set("Set-Cookie", `session=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0`);
    }

    return { success: true, message: "Logged out successfully" };
  }),

  // Invalidate all sessions for the current user (useful for security purposes)
  invalidateAllSessions: protectedProcedure.mutation(async ({ ctx }) => {
    if (ctx.user) {
      await db.delete(sessions).where(eq(sessions.userId, ctx.user.id));
      return { success: true, message: "All sessions invalidated" };
    }
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "User not authenticated",
    });
  }),
});
