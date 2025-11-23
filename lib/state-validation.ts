/**
 * Valid US state codes (2-letter abbreviations)
 */
export const VALID_STATE_CODES = [
  "AL", // Alabama
  "AK", // Alaska
  "AZ", // Arizona
  "AR", // Arkansas
  "CA", // California
  "CO", // Colorado
  "CT", // Connecticut
  "DE", // Delaware
  "FL", // Florida
  "GA", // Georgia
  "HI", // Hawaii
  "ID", // Idaho
  "IL", // Illinois
  "IN", // Indiana
  "IA", // Iowa
  "KS", // Kansas
  "KY", // Kentucky
  "LA", // Louisiana
  "ME", // Maine
  "MD", // Maryland
  "MA", // Massachusetts
  "MI", // Michigan
  "MN", // Minnesota
  "MS", // Mississippi
  "MO", // Missouri
  "MT", // Montana
  "NE", // Nebraska
  "NV", // Nevada
  "NH", // New Hampshire
  "NJ", // New Jersey
  "NM", // New Mexico
  "NY", // New York
  "NC", // North Carolina
  "ND", // North Dakota
  "OH", // Ohio
  "OK", // Oklahoma
  "OR", // Oregon
  "PA", // Pennsylvania
  "RI", // Rhode Island
  "SC", // South Carolina
  "SD", // South Dakota
  "TN", // Tennessee
  "TX", // Texas
  "UT", // Utah
  "VT", // Vermont
  "VA", // Virginia
  "WA", // Washington
  "WV", // West Virginia
  "WI", // Wisconsin
  "WY", // Wyoming
  "DC", // District of Columbia
] as const;

/**
 * Validates if a state code is a valid US state code
 * @param stateCode - The 2-letter state code to validate
 * @returns true if valid, false otherwise
 */
export function isValidStateCode(stateCode: string): boolean {
  if (!stateCode || typeof stateCode !== "string") {
    return false;
  }
  
  const normalized = stateCode.toUpperCase().trim();
  return VALID_STATE_CODES.includes(normalized as typeof VALID_STATE_CODES[number]);
}

/**
 * React Hook Form validator function for state code validation
 */
export function stateCodeValidator(value: string): true | string {
  if (!value) {
    return "State is required";
  }
  
  const normalized = value.toUpperCase().trim();
  
  if (!/^[A-Z]{2}$/.test(normalized)) {
    return "Use 2-letter state code";
  }
  
  if (!isValidStateCode(normalized)) {
    return "Please enter a valid US state code";
  }
  
  return true;
}

