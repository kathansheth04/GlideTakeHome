Ticket UI-101 (fixed)
The original bug existed because:
1. Missing input-specific dark mode styles: Dark mode CSS variables (--background and --foreground) were set for the body, but form inputs (input, textarea, select) had no explicit dark mode styles.
2. Inherited text color with default background: In dark mode, inputs inherited the light text color (#ededed) from the body, but kept a white/light background (browser defaults or Tailwind), causing white text on a light background.
3. No CSS rules for form elements: The @media (prefers-color-scheme: dark) block only updated CSS variables for the body, not for form elements.
4. Tailwind classes didn't handle dark mode: Input classes like border-gray-300 didn't include dark mode variants, so inputs didn't adapt to dark mode.

Ticket VAL-201 (fixed)
The original bug existed because:
1. Weak frontend validation: The email regex /^\S+@\S+$/i only checked for non-whitespace before and after @, so it accepted invalid formats like "test@example.con" and didn't validate domain structure or TLD format.
2. No domain/TLD validation: The code didn't validate domain labels or TLD format per ICANN rules, so typos like ".con" passed.
3. Silent normalization: The backend used .toLowerCase() in the Zod schema, converting emails to lowercase without notifying users, which could cause confusion if they typed "TEST@example.com".
4. Missing pattern detection: There was no logic to detect common typo patterns (e.g., ".con" instead of ".com", numbers replacing letters like "c0m"), so these were accepted as valid.

Ticket VAL-202 (fixed)
The original bug existed because:
1. No age validation logic: The system only checked that the date field was required, not that the date was valid or that the user met the minimum age requirement.
2. No minimum age check: There was no validation to ensure users are at least 18 years old, allowing minors to create accounts.
3. No future date prevention: The system accepted any date string, including future dates like 2025, without checking if the date was in the past.
4. Weak backend validation: The backend schema only validated that dateOfBirth was a string (z.string()), with no checks for format, validity, or age requirements, allowing invalid data to be stored.
5. Missing date format validation: The system didn't verify that the date string represented a valid date or calculate age from the provided date.

Ticket VAL-203 (fixed)
The original bug existed because:
1. Pattern-only validation: The frontend only checked that the input matched /^[A-Z]{2}$/ (two uppercase letters), so it accepted any two-letter combination like "XX", "ZZ", or "AB" without verifying it was a valid US state code.
2. No validation against valid state codes: There was no list of valid US state codes to check against, so the system couldn't distinguish between valid codes (like "CA", "NY", "TX") and invalid ones (like "XX").
3. Weak backend validation: The backend only checked that the state was 2 characters and converted it to uppercase (z.string().length(2).toUpperCase()), with no validation against a list of valid state codes.
4. Missing business logic: The system treated state codes as generic 2-letter strings rather than requiring valid US state abbreviations, which is needed for address verification in banking.
5. No centralized validation: There was no shared validation logic between frontend and backend, making it easy for invalid codes to slip through.

Ticket VAL-204 (fixed)
The original bug existed because:
1. Weak frontend validation: The frontend only checked for exactly 10 digits (/^\d{10}$/), rejecting international numbers and allowing any 10-digit string without format validation.
2. Inconsistent backend validation: The backend regex /^\+?\d{10,15}$/ allowed 10–15 digits with an optional +, but didn't validate proper international format, minimum length requirements, and country code structure
3. No international format support: The system assumed US-only (10 digits), blocking valid international numbers like +44 20 7946 0958 or +33 1 23 45 67 89.
4. No normalization: Phone numbers were stored as entered (with/without formatting, inconsistent + usage), causing duplicates and contact issues.
5. Missing format validation: The regex only checked digit count, not structure, so invalid sequences could pass.

Ticket VAL-205 (fixed)
The bug occurred because:
1. the frontend validation used min: { value: 0.0 }, which allowed $0.00 to pass. React Hook Form's min validation doesn't reliably compare numeric strings, so values like "0.00" were accepted.

Ticket VAL-206 (fixed)
The bug occurred because:
1. the system only checked that card numbers were 16 digits and started with "4" or "5", without using the Luhn algorithm to verify mathematical validity. The backend had no card number validation, accepting any string, which allowed invalid card numbers to pass and cause failed transactions.

Ticket VAL-207 (fixed)
The bug occurred because:
1. the routing number was marked as optional in the backend schema (z.string().optional()), so bank transfers could be submitted without it. The frontend validation didn't enforce the requirement when the field was conditionally rendered, and the backend lacked conditional validation to require routing numbers specifically for bank transfers.

Ticket VAL-208 (fixed)
The bug occurred because:
1. password validation only checked minimum length (8 characters) and a number, without requiring uppercase, lowercase, or special characters. The backend used z.string().min(8), which only enforced length, allowing weak passwords that didn't meet complexity requirements

Ticket VAL-209 (fixed)
The bug occurred because:
1. the amount validation pattern /^\d+\.?\d{0,2}$/ allowed any digits including leading zeros, and parseFloat() converted values like "000123.45" to 123.45 without rejecting the original format. 
2. the system lacked validation to detect or normalize leading zeros, allowing confusing formats to be submitted and stored.

Ticket VAL-210 (fixed)
The bug occurred because:
1. the validation required a detected card type and enforced strict length rules based on that type. Cards that passed the Luhn algorithm but didn't match the limited prefix patterns (Visa, Mastercard, Amex, Discover) were rejected. 
2. The system also lacked support for other card types (JCB, Diners Club, UnionPay, Maestro) and additional Discover ranges, causing valid cards to be incorrectly rejected.

Ticket SEC-301 (fixed)
The bug occurred because:
1. the system lacked encryption utilities and didn't encrypt SSNs before database insertion, creating a severe privacy and compliance risk if the database was compromised.

Ticket SEC-302 (fixed)
The bug occurred because:
1. account numbers were generated using Math.random(), which is not cryptographically secure and can be predictable.
2. lacked proper security measures for random number generation

Ticket SEC-303 (fixed)
The bug occurred because:
1. transaction descriptions were rendered using dangerouslySetInnerHTML, which bypasses React's built-in HTML escaping and allows raw HTML/JavaScript to be executed
2. system lacked proper input sanitization and used an unsafe rendering method that exposed users to XSS attacks if malicious scripts were injected into transaction descriptions

Ticket SEC-304 (fixed)
The bug occurred because:
1. system created new sessions on login without invalidating existing ones, allowing multiple valid sessions per user
2. There was no cleanup mechanism for expired sessions, and no way to invalidate all sessions for security purposes
3. c ompromised session tokens could remain valid even after logout or new logins, allowing unauthorized access

Ticket PERF-401 (fixed)
The bug occurred because:
1. the account creation code had a fallback that returned a hardcoded account object with balance: 100 when the database fetch failed after insertion.
2. the code lacked proper error handling for failed database operations, masking failures with misleading fallback data.

Ticket PERF-402 (fixed)
The bug occurred because:
1. logout function always returned { success: true } regardless of whether the session was actually deleted from the database. 
2. the code didn't verify that the deletion operation succeeded, and it returned success even when the database operation failed or when no session existed

Ticket PERF-403 (fixed)

The bug occurred because:
1. the session validation checked new Date(session.expiresAt) > new Date(), which meant sessions remained valid until the exact expiry time
2. the system lacked a buffer period before expiration, allowing sessions that were seconds away from expiring to remain valid

Ticket PERF-404 (fixed)
The bug occurred because:
1. the getTransactions query lacked an orderBy clause, so transactions were returned in random database order instead of a consistent chronological order
2. the system didn't specify sorting criteria, causing confusion when users reviewed their transaction history

Ticket PERF-405 (fixed)
The bug occurred because:
1. after inserting a transaction, the code fetched it using orderBy(transactions.createdAt).limit(1), which returned the OLDEST transaction instead of the newly created one
2. the query didn't filter by accountId or order by id desc, so it could return the wrong transaction or miss the newly created one entirely

Ticket PERF-406 (fixed)
The bug occurred because:
1. after correctly updating the account balance, the code had a loop that added amount/100 one hundred times (effectively adding the amount again), causing the returned balance to be incorrect
2. the return value used finalBalance from the incorrect loop instead of the actual newBalance that was stored in the database, leading to financial discrepancies

Ticket PERF-407 (fixed)
The bug occurred because:
1. the getTransactions query performed an N+1 query pattern, fetching account details for each transaction in a loop even though the account information was already available from the initial query
2. the system queried the accounts table once per transaction instead of reusing the account data already fetched, causing significant performance degradation with many transactions

Ticket PERF-408 (fixed)
The bug occurred because:
1. the initDb() function created a new Database connection and pushed it to a connections array, but never closed these connections
2. the connections array was never cleaned up, and if initDb() was called multiple times, it would accumulate open connections without releasing them, leading to resource exhaustion

