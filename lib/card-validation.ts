/**
 * Credit card validation utility
 * Validates card numbers using Luhn algorithm and checks card type
 */

/**
 * Validates credit card number using Luhn algorithm
 * @param cardNumber - The card number to validate (digits only, no spaces/dashes)
 * @returns true if valid, false otherwise
 */
function isValidLuhn(cardNumber: string): boolean {
  // Remove any non-digit characters
  const digits = cardNumber.replace(/\D/g, "");

  if (digits.length < 13 || digits.length > 19) {
    return false;
  }

  let sum = 0;
  let isEven = false;

  // Process digits from right to left
  for (let i = digits.length - 1; i >= 0; i--) {
    let digit = parseInt(digits[i], 10);

    if (isEven) {
      digit *= 2;
      if (digit > 9) {
        digit -= 9;
      }
    }

    sum += digit;
    isEven = !isEven;
  }

  return sum % 10 === 0;
}

/**
 * Detects card type based on card number prefix
 * Supports major card networks and common international cards
 * @param cardNumber - The card number (digits only)
 * @returns Card type or null if unknown
 */
function detectCardType(cardNumber: string): string | null {
  const digits = cardNumber.replace(/\D/g, "");
  const firstDigit = digits[0];
  const firstTwoDigits = digits.substring(0, 2);
  const firstThreeDigits = digits.substring(0, 3);
  const firstFourDigits = digits.substring(0, 4);
  const firstSixDigits = digits.substring(0, 6);

  // Visa: starts with 4, 13 or 16 digits
  if (firstDigit === "4" && (digits.length === 13 || digits.length === 16)) {
    return "Visa";
  }

  // Mastercard: starts with 51-55 or 2221-2720, 16 digits
  if (digits.length === 16) {
    const firstTwo = parseInt(firstTwoDigits, 10);
    const firstFour = parseInt(firstFourDigits, 10);
    if ((firstTwo >= 51 && firstTwo <= 55) || (firstFour >= 2221 && firstFour <= 2720)) {
      return "Mastercard";
    }
  }

  // American Express: starts with 34 or 37, 15 digits
  if ((firstTwoDigits === "34" || firstTwoDigits === "37") && digits.length === 15) {
    return "American Express";
  }

  // Discover: starts with 6011, 622126-622925, 644-649, 65, 16 digits
  if (digits.length === 16) {
    const firstTwo = parseInt(firstTwoDigits, 10);
    const firstFour = parseInt(firstFourDigits, 10);
    const firstSix = parseInt(firstSixDigits, 10);
    
    if (
      digits.startsWith("6011") ||
      firstTwoDigits === "65" ||
      (firstTwo >= 64 && firstTwo <= 69) ||
      (firstSix >= 622126 && firstSix <= 622925)
    ) {
      return "Discover";
    }
  }

  // JCB: starts with 3528-3589, 16 digits
  if (digits.length === 16) {
    const firstFour = parseInt(firstFourDigits, 10);
    if (firstFour >= 3528 && firstFour <= 3589) {
      return "JCB";
    }
  }

  // Diners Club: starts with 300-305, 36, 38, 14 digits
  if (digits.length === 14) {
    const firstTwo = parseInt(firstTwoDigits, 10);
    const firstThree = parseInt(firstThreeDigits, 10);
    if (
      firstTwo === 36 ||
      firstTwo === 38 ||
      (firstThree >= 300 && firstThree <= 305)
    ) {
      return "Diners Club";
    }
  }

  // UnionPay: starts with 62, 16-19 digits
  if (digits.length >= 16 && digits.length <= 19 && digits.startsWith("62")) {
    return "UnionPay";
  }

  // Maestro: starts with 50, 56-69, 12-19 digits
  if (digits.length >= 12 && digits.length <= 19) {
    const firstTwo = parseInt(firstTwoDigits, 10);
    if (firstTwo === 50 || (firstTwo >= 56 && firstTwo <= 69)) {
      return "Maestro";
    }
  }

  return null;
}

/**
 * Validates credit card number
 * @param cardNumber - The card number to validate
 * @returns Object with isValid flag, card type, and error message if invalid
 */
export function validateCardNumber(cardNumber: string): {
  isValid: boolean;
  cardType: string | null;
  normalizedCardNumber: string;
  error?: string;
} {
  if (!cardNumber || typeof cardNumber !== "string") {
    return {
      isValid: false,
      cardType: null,
      normalizedCardNumber: cardNumber,
      error: "Card number is required",
    };
  }

  // Remove spaces, dashes, and other formatting
  const cleaned = cardNumber.replace(/[\s\-]/g, "");

  if (!cleaned) {
    return {
      isValid: false,
      cardType: null,
      normalizedCardNumber: cardNumber,
      error: "Card number is required",
    };
  }

  // Must contain only digits
  if (!/^\d+$/.test(cleaned)) {
    return {
      isValid: false,
      cardType: null,
      normalizedCardNumber: cleaned,
      error: "Card number must contain only digits",
    };
  }

  // Check length (most cards are 13-19 digits)
  if (cleaned.length < 13 || cleaned.length > 19) {
    return {
      isValid: false,
      cardType: null,
      normalizedCardNumber: cleaned,
      error: "Card number must be between 13 and 19 digits",
    };
  }

  // Validate using Luhn algorithm first (primary validation)
  if (!isValidLuhn(cleaned)) {
    return {
      isValid: false,
      cardType: null,
      normalizedCardNumber: cleaned,
      error: "Invalid card number",
    };
  }

  // Detect card type (for informational purposes, not a requirement)
  const cardType = detectCardType(cleaned);

  // If we detected a card type, verify it matches expected length
  // But don't reject if we can't detect the type - Luhn validation is sufficient
  if (cardType) {
    if (cardType === "American Express" && cleaned.length !== 15) {
      // This shouldn't happen if detectCardType is correct, but check anyway
      return {
        isValid: true, // Still valid by Luhn, just unknown type
        cardType: null,
        normalizedCardNumber: cleaned,
      };
    }

    if ((cardType === "Visa" || cardType === "Mastercard" || cardType === "Discover") && cleaned.length !== 16) {
      // This shouldn't happen if detectCardType is correct, but check anyway
      return {
        isValid: true, // Still valid by Luhn, just unknown type
        cardType: null,
        normalizedCardNumber: cleaned,
      };
    }
  }

  // Card is valid if it passes Luhn algorithm, regardless of detected type
  return {
    isValid: true,
    cardType,
    normalizedCardNumber: cleaned,
  };
}

/**
 * React Hook Form validator function for card number validation
 */
export function cardNumberValidator(value: string, fundingType: "card" | "bank"): true | string {
  if (fundingType !== "card") {
    return true; // Skip validation for bank accounts
  }

  const result = validateCardNumber(value);
  if (!result.isValid) {
    return result.error || "Invalid card number";
  }
  return true;
}

