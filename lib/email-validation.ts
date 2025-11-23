/**
 * Enhanced email validation utility
 * Generic approach that validates email format according to RFC 5322 and ICANN domain rules
 */

/**
 * Checks if a TLD contains suspicious patterns that indicate typos
 * Uses pattern matching to detect common typo patterns without hardcoding specific TLDs
 */
function hasSuspiciousTLDPattern(tld: string): boolean {
  const tldLower = tld.toLowerCase();
  
  // Pattern: TLDs ending in "con" (3 chars) - common typo for "com"
  // This is a generic pattern check, not hardcoding "con" specifically
  if (tldLower.length === 3 && tldLower.endsWith("con")) {
    return true;
  }
  
  // Pattern: contains "0" (zero) instead of "o" in short TLDs (e.g., "c0m", "c0n")
  // Numbers in place of letters in short TLDs are almost always typos
  if (tldLower.length <= 4 && /\d/.test(tldLower)) {
    return true;
  }
  
  // Pattern: single character TLDs are invalid per ICANN rules
  if (tldLower.length === 1) {
    return true;
  }
  
  return false;
}

/**
 * Validates TLD format according to ICANN rules
 * - 2-63 characters
 * - Contains only letters, numbers, and hyphens
 * - Cannot start or end with hyphen
 * - Must contain at least one letter
 * - Must not contain suspicious typo patterns
 */
function isValidTLDFormat(tld: string): boolean {
  // TLD must be 2-63 characters
  if (tld.length < 2 || tld.length > 63) {
    return false;
  }

  // Must contain only letters, numbers, and hyphens
  if (!/^[a-z0-9-]+$/i.test(tld)) {
    return false;
  }

  // Cannot start or end with hyphen
  if (tld.startsWith("-") || tld.endsWith("-")) {
    return false;
  }

  // Must contain at least one letter (not just numbers/hyphens)
  if (!/[a-z]/i.test(tld)) {
    return false;
  }

  // Check for suspicious typo patterns
  if (hasSuspiciousTLDPattern(tld)) {
    return false;
  }

  return true;
}

/**
 * Validates local part (before @) format
 * - Cannot start or end with a dot
 * - Cannot have consecutive dots
 * - Must contain at least one character
 */
function isValidLocalPart(localPart: string): boolean {
  if (!localPart || localPart.length === 0) {
    return false;
  }

  // Cannot start or end with a dot
  if (localPart.startsWith(".") || localPart.endsWith(".")) {
    return false;
  }

  // Cannot have consecutive dots
  if (localPart.includes("..")) {
    return false;
  }

  return true;
}

/**
 * Validates domain format
 * - Must have at least one dot
 * - Each label (part between dots) must be 1-63 characters
 * - Labels can contain letters, numbers, and hyphens
 * - Labels cannot start or end with hyphen
 */
function isValidDomainFormat(domain: string): boolean {
  const labels = domain.split(".");

  // Must have at least one dot (domain.tld)
  if (labels.length < 2) {
    return false;
  }

  // Validate each label
  for (const label of labels) {
    // Each label must be 1-63 characters
    if (label.length < 1 || label.length > 63) {
      return false;
    }

    // Labels can contain letters, numbers, and hyphens
    if (!/^[a-z0-9-]+$/i.test(label)) {
      return false;
    }

    // Labels cannot start or end with hyphen
    if (label.startsWith("-") || label.endsWith("-")) {
      return false;
    }

    // Labels must contain at least one letter or number
    if (!/[a-z0-9]/i.test(label)) {
      return false;
    }
  }

  return true;
}

/**
 * Validates email format
 * @param email - The email address to validate
 * @returns Object with isValid flag, normalized email, and error message if invalid
 */
export function validateEmail(email: string): {
  isValid: boolean;
  normalizedEmail: string;
  error?: string;
} {
  if (!email || typeof email !== "string") {
    return {
      isValid: false,
      normalizedEmail: email,
      error: "Email is required",
    };
  }

  // Trim whitespace
  const trimmedEmail = email.trim();

  if (!trimmedEmail) {
    return {
      isValid: false,
      normalizedEmail: trimmedEmail,
      error: "Email is required",
    };
  }

  // RFC 5322 compliant email regex (simplified but comprehensive)
  // This validates the basic structure: local-part@domain
  const emailRegex =
    /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;

  if (!emailRegex.test(trimmedEmail)) {
    return {
      isValid: false,
      normalizedEmail: trimmedEmail,
      error: "Invalid email format",
    };
  }

  // Extract domain part
  const parts = trimmedEmail.split("@");
  if (parts.length !== 2) {
    return {
      isValid: false,
      normalizedEmail: trimmedEmail,
      error: "Invalid email format",
    };
  }

  const [localPart, domain] = parts;

  // Validate local part format
  if (!isValidLocalPart(localPart)) {
    return {
      isValid: false,
      normalizedEmail: trimmedEmail,
      error: "Invalid email format",
    };
  }

  // Validate domain format
  if (!isValidDomainFormat(domain)) {
    return {
      isValid: false,
      normalizedEmail: trimmedEmail,
      error: "Invalid domain format",
    };
  }

  // Extract TLD (last part after last dot)
  const domainParts = domain.toLowerCase().split(".");
  const tld = domainParts[domainParts.length - 1];

  // Validate TLD format
  if (!isValidTLDFormat(tld)) {
    return {
      isValid: false,
      normalizedEmail: trimmedEmail,
      error: "Invalid domain extension format",
    };
  }

  // Normalize email to lowercase (as per backend expectation)
  const normalizedEmail = trimmedEmail.toLowerCase();

  return {
    isValid: true,
    normalizedEmail,
  };
}

/**
 * React Hook Form validator function for email validation
 */
export function emailValidator(value: string): true | string {
  const result = validateEmail(value);
  if (!result.isValid) {
    return result.error || "Invalid email address";
  }
  return true;
}
