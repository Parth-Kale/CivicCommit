/**
 * Date validation utilities for the CivicCommit application.
 * Provides comprehensive date validation, parsing, and formatting functions
 * for the dd-mm-yyyy date format used throughout the application.
 */

/**
 * Result interface for date validation operations.
 * Contains validation status, error messages, and parsed timestamps.
 */
export interface DateValidationResult {
    /** Whether the date validation was successful */
    isValid: boolean;
    /** Error message if validation failed */
    error?: string;
    /** Parsed timestamp if validation succeeded */
    timestamp?: number;
}

/**
 * Validates a date string in dd-mm-yyyy format.
 * Performs comprehensive validation including format, component ranges, and real date existence.
 * 
 * @param {string} dateStr - Date string to validate in dd-mm-yyyy format
 * @returns {DateValidationResult} Object containing validation status and timestamp if valid
 * 
 * @example
 * ```typescript
 * const result = validateDateString('25-12-2023');
 * if (result.isValid) {
 *   console.log('Valid date:', result.timestamp);
 * } else {
 *   console.log('Invalid date:', result.error);
 * }
 * ```
 * 
 * @example
 * ```typescript
 * // Invalid examples
 * validateDateString('32-01-2023'); // Invalid day
 * validateDateString('29-02-2023'); // Not a leap year
 * validateDateString('invalid');    // Wrong format
 * ```
 */
export function validateDateString(dateStr: string): DateValidationResult {
    // Validate date format (dd-mm-yyyy)
    const dateRegex = /^\d{2}-\d{2}-\d{4}$/;
    
    if (!dateRegex.test(dateStr)) {
        return {
            isValid: false,
            error: `Invalid date format: "${dateStr}". Expected format: dd-mm-yyyy`
        };
    }

    const [day, month, year] = dateStr.split('-').map(Number);
    
    // Validate date components
    if (day < 1 || day > 31) {
        return {
            isValid: false,
            error: `Invalid day: ${day}. Day must be between 1 and 31`
        };
    }
    
    if (month < 1 || month > 12) {
        return {
            isValid: false,
            error: `Invalid month: ${month}. Month must be between 1 and 12`
        };
    }
    
    if (year < 1900 || year > 2100) {
        return {
            isValid: false,
            error: `Invalid year: ${year}. Year must be between 1900 and 2100`
        };
    }
    
    // Create date and validate it's a real date (handles edge cases like 31-02-2023)
    const date = new Date(year, month - 1, day);
    
    // Check if the date is valid (handles cases like February 30th)
    if (date.getDate() !== day || date.getMonth() !== month - 1 || date.getFullYear() !== year) {
        return {
            isValid: false,
            error: `Invalid date: ${day}-${month}-${year}. This date does not exist`
        };
    }
    
    return {
        isValid: true,
        timestamp: date.getTime()
    };
}

/**
 * Validates a date range with begin and end dates.
 * Ensures both dates are valid and that the begin date is before or equal to the end date.
 * 
 * @param {string} beginDateStr - Begin date string in dd-mm-yyyy format
 * @param {string} endDateStr - End date string in dd-mm-yyyy format
 * @returns {DateValidationResult} Object containing validation status and begin timestamp if valid
 * 
 * @example
 * ```typescript
 * const result = validateDateRange('01-01-2023', '31-12-2023');
 * if (result.isValid) {
 *   console.log('Valid date range');
 * } else {
 *   console.log('Invalid range:', result.error);
 * }
 * ```
 * 
 * @example
 * ```typescript
 * // Invalid examples
 * validateDateRange('31-12-2023', '01-01-2023'); // Begin after end
 * validateDateRange('invalid', '31-12-2023');     // Invalid begin date
 * ```
 */
export function validateDateRange(beginDateStr: string, endDateStr: string): DateValidationResult {
    // Validate begin date
    const beginValidation = validateDateString(beginDateStr);
    if (!beginValidation.isValid) {
        return {
            isValid: false,
            error: `Begin date validation failed: ${beginValidation.error}`
        };
    }

    // Validate end date
    const endValidation = validateDateString(endDateStr);
    if (!endValidation.isValid) {
        return {
            isValid: false,
            error: `End date validation failed: ${endValidation.error}`
        };
    }

    // Validate that begin date is before or equal to end date
    if (beginValidation.timestamp! > endValidation.timestamp!) {
        return {
            isValid: false,
            error: `Begin date (${beginDateStr}) must be before or equal to end date (${endDateStr})`
        };
    }

    return {
        isValid: true,
        timestamp: beginValidation.timestamp // Return begin timestamp for convenience
    };
}

/**
 * Formats a timestamp to dd-mm-yyyy format.
 * Converts a Unix timestamp (milliseconds) to the application's standard date format.
 * 
 * @param {number} timestamp - Unix timestamp in milliseconds
 * @returns {string} Formatted date string in dd-mm-yyyy format
 * 
 * @example
 * ```typescript
 * const dateStr = formatTimestampToDate(Date.now());
 * console.log(dateStr); // "25-12-2023" (current date)
 * 
 * const specificDate = formatTimestampToDate(1703462400000);
 * console.log(specificDate); // "25-12-2023"
 * ```
 */
export function formatTimestampToDate(timestamp: number): string {
    const date = new Date(timestamp);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}-${month}-${year}`;
}

/**
 * Parses a date string and returns timestamp with validation.
 * Throws an error if the date string is invalid, making it suitable for
 * functions that expect valid dates.
 * 
 * @param {string} dateStr - Date string in dd-mm-yyyy format
 * @returns {number} Parsed timestamp in milliseconds
 * @throws {Error} If the date string is invalid
 * 
 * @example
 * ```typescript
 * try {
 *   const timestamp = parseDateString('25-12-2023');
 *   console.log('Valid timestamp:', timestamp);
 * } catch (error) {
 *   console.error('Invalid date:', error.message);
 * }
 * ```
 * 
 * @example
 * ```typescript
 * // These will throw errors
 * parseDateString('32-01-2023'); // Invalid day
 * parseDateString('invalid');    // Wrong format
 * ```
 */
export function parseDateString(dateStr: string): number {
    const validation = validateDateString(dateStr);
    if (!validation.isValid) {
        throw new Error(validation.error);
    }
    return validation.timestamp!;
}
