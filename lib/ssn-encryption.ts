/**
 * SSN encryption utility
 * Encrypts and decrypts Social Security Numbers for secure storage
 */

import crypto from "crypto";

// Use environment variable for encryption key, fallback to a default for development
// In production, this MUST be set via environment variable
const ENCRYPTION_KEY = process.env.SSN_ENCRYPTION_KEY || "temporary-ssn-encryption-key-for-interview-change-in-production";
const ALGORITHM = "aes-256-cbc";

/**
 * Derives a 32-byte key from the encryption key
 */
function getKey(): Buffer {
  return crypto.createHash("sha256").update(ENCRYPTION_KEY).digest();
}

/**
 * Encrypts an SSN
 * @param ssn - The SSN to encrypt (9 digits)
 * @returns Encrypted SSN string (hex encoded)
 */
export function encryptSSN(ssn: string): string {
  if (!ssn || typeof ssn !== "string") {
    throw new Error("SSN is required");
  }

  // Validate SSN format (9 digits)
  if (!/^\d{9}$/.test(ssn)) {
    throw new Error("Invalid SSN format");
  }

  const key = getKey();
  const iv = crypto.randomBytes(16); // Initialization vector

  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  let encrypted = cipher.update(ssn, "utf8", "hex");
  encrypted += cipher.final("hex");

  // Prepend IV to encrypted data (IV doesn't need to be secret, just unique)
  return iv.toString("hex") + ":" + encrypted;
}

/**
 * Decrypts an SSN
 * @param encryptedSSN - The encrypted SSN string
 * @returns Decrypted SSN (9 digits)
 */
export function decryptSSN(encryptedSSN: string): string {
  if (!encryptedSSN || typeof encryptedSSN !== "string") {
    throw new Error("Encrypted SSN is required");
  }

  const key = getKey();
  const parts = encryptedSSN.split(":");

  if (parts.length !== 2) {
    throw new Error("Invalid encrypted SSN format");
  }

  const iv = Buffer.from(parts[0], "hex");
  const encrypted = parts[1];

  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  let decrypted = decipher.update(encrypted, "hex", "utf8");
  decrypted += decipher.final("utf8");

  return decrypted;
}

/**
 * Validates SSN format without encrypting
 * @param ssn - The SSN to validate
 * @returns true if valid format, false otherwise
 */
export function isValidSSNFormat(ssn: string): boolean {
  if (!ssn || typeof ssn !== "string") {
    return false;
  }
  return /^\d{9}$/.test(ssn);
}

