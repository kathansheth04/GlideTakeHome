/**
 * Phone number validation utility
 * Validates international phone numbers according to E.164 format
 */

/**
 * Validates international phone number format
 * E.164 format: +[country code][subscriber number]
 * - Starts with + (optional for US numbers)
 * - Country code: 1-3 digits
 * - Subscriber number: 4-15 digits total (including country code)
 * - Total length: 7-15 digits (without +) or 8-16 digits (with +)
 */
export function validatePhoneNumber(phoneNumber: string): {
  isValid: boolean;
  normalizedPhone: string;
  error?: string;
} {
  if (!phoneNumber || typeof phoneNumber !== "string") {
    return {
      isValid: false,
      normalizedPhone: phoneNumber,
      error: "Phone number is required",
    };
  }

  // Remove all whitespace, dashes, parentheses, and dots
  const cleaned = phoneNumber.replace(/[\s\-\(\)\.]/g, "");

  if (!cleaned) {
    return {
      isValid: false,
      normalizedPhone: phoneNumber,
      error: "Phone number is required",
    };
  }

  // Check if it starts with +
  const hasPlus = cleaned.startsWith("+");

  // Remove + for validation
  const digitsOnly = hasPlus ? cleaned.slice(1) : cleaned;

  // Must contain only digits after removing +
  if (!/^\d+$/.test(digitsOnly)) {
    return {
      isValid: false,
      normalizedPhone: phoneNumber,
      error: "Phone number must contain only digits and optional + prefix",
    };
  }

  // E.164 format: total length (with country code) should be 7-15 digits
  // Minimum: 7 digits (some small countries)
  // Maximum: 15 digits (E.164 standard)
  if (digitsOnly.length < 7 || digitsOnly.length > 15) {
    return {
      isValid: false,
      normalizedPhone: phoneNumber,
      error: "Phone number must be between 7 and 15 digits",
    };
  }

  // Normalize to E.164 format: +[country code][number]
  // If no + prefix, assume US/Canada (+1) for 10-digit numbers
  let normalized: string;
  if (hasPlus) {
    normalized = `+${digitsOnly}`;
  } else {
    // If 10 digits without +, assume US/Canada and add +1
    if (digitsOnly.length === 10) {
      normalized = `+1${digitsOnly}`;
    } else {
      // For other lengths without +, add + prefix
      normalized = `+${digitsOnly}`;
    }
  }

  return {
    isValid: true,
    normalizedPhone: normalized,
  };
}

/**
 * React Hook Form validator function for phone number validation
 */
export function phoneNumberValidator(value: string): true | string {
  const result = validatePhoneNumber(value);
  if (!result.isValid) {
    return result.error || "Invalid phone number";
  }
  return true;
}

