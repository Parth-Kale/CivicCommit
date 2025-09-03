/**
 * Date validation utilities for the CivicCommit application
 */

export interface DateValidationResult {
    isValid: boolean;
    error?: string;
    timestamp?: number;
}

/**
 * Validates a date string in dd-mm-yyyy format
 * @param dateStr - Date string to validate
 * @returns DateValidationResult with validation status and timestamp if valid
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
 * Validates a date range with begin and end dates
 * @param beginDateStr - Begin date string in dd-mm-yyyy format
 * @param endDateStr - End date string in dd-mm-yyyy format
 * @returns DateValidationResult with validation status and timestamps if valid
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
 * Formats a timestamp to dd-mm-yyyy format
 * @param timestamp - Unix timestamp in milliseconds
 * @returns Formatted date string
 */
export function formatTimestampToDate(timestamp: number): string {
    const date = new Date(timestamp);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}-${month}-${year}`;
}

/**
 * Parses a date string and returns timestamp with validation
 * @param dateStr - Date string in dd-mm-yyyy format
 * @returns Timestamp if valid, throws error if invalid
 */
export function parseDateString(dateStr: string): number {
    const validation = validateDateString(dateStr);
    if (!validation.isValid) {
        throw new Error(validation.error);
    }
    return validation.timestamp!;
}
