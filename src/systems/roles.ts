/**
 * Role system for CivicCommit political statements.
 * Defines valid roles that users can have when submitting political statements,
 * along with their configuration and validation rules.
 */

/**
 * Configuration object defining all valid roles in the system.
 * Each role has an ID, display label, and minimum expiry days requirement.
 */
export const VALID_ROLES = {
    POLITICIAN: {
      id: 'politician',
      label: 'Elected Official',
      minExpiryDays: 30  // Minimum pledge duration
    },
    ACTIVIST: {
      id: 'activist',
      label: 'Community Activist',
      minExpiryDays: 7 // weekly activism commitment is 7 days
    },
    ORGANIZATION: {
      id: 'organization',
      label: 'Non-Profit Organization',
      minExpiryDays: 90 // Quarterly commitment for institutional accountability
    },
    ANONYMOUS: {
        id: 'anonymous',
        label: 'Anonymous Person',
        minExpiryDays: 14 // Two-week minimum to prevent spam while maintaining anonymity
    },
    DEV: {
      id: 'dev',
      label: 'Developer',
      minExpiryDays: 0    // No minimum for testing and development purposes
    },
    CITIZEN: {
      id: 'citizen',
      label: 'Citizen',
      minExpiryDays: 1
    }
  } as const;
  
/**
 * Type representing valid role keys from the VALID_ROLES object.
 * Used for type safety when working with role configurations.
 */
export type ValidRole = keyof typeof VALID_ROLES;                 

/**
 * Array of all valid role IDs.
 * Extracted from the VALID_ROLES configuration for easy validation.
 */
export const VALID_ROLE_IDS = Object.values(VALID_ROLES).map(r => r.id);

// Utility functions below 

/**
 * Type guard function to check if a string is a valid role ID.
 * Performs runtime validation and provides TypeScript type narrowing.
 * 
 * @param {string} role - The role string to validate
 * @returns {boolean} True if the role is valid, false otherwise
 * 
 * @example
 * ```typescript
 * if (isRoleValid(userRole)) {
 *   // TypeScript now knows userRole is a valid role ID
 *   const config = getRoleConfig(userRole);
 * }
 * ```
 * 
 * @example
 * ```typescript
 * const validRoles = ['politician', 'activist', 'organization'];
 * const invalidRoles = ['invalid', 'admin', 'user'];
 * 
 * validRoles.forEach(role => {
 *   console.log(`${role}: ${isRoleValid(role)}`); // All true
 * });
 * 
 * invalidRoles.forEach(role => {
 *   console.log(`${role}: ${isRoleValid(role)}`); // All false
 * });
 * ```
 */
export function isRoleValid(role: string): role is typeof VALID_ROLES[ValidRole]['id'] {
  return VALID_ROLE_IDS.includes(role as typeof VALID_ROLES[ValidRole]['id']);
}

/**
 * Retrieves the configuration for a specific role.
 * Throws an error if the role is not valid.
 * 
 * @param {string} role - The role ID to get configuration for
 * @returns {typeof VALID_ROLES[ValidRole]} The role configuration object
 * @throws {Error} If the role is not valid
 * 
 * @example
 * ```typescript
 * try {
 *   const politicianConfig = getRoleConfig('politician');
 *   console.log(`Min expiry days: ${politicianConfig.minExpiryDays}`);
 *   console.log(`Label: ${politicianConfig.label}`);
 * } catch (error) {
 *   console.error('Invalid role:', error.message);
 * }
 * ```
 * 
 * @example
 * ```typescript
 * // This will throw an error
 * getRoleConfig('invalid-role'); // Error: Invalid role: invalid-role
 * ```
 */
export function getRoleConfig(role: string) {
  const found = Object.values(VALID_ROLES).find(r => r.id === role);
  if (!found) throw new Error(`Invalid role: ${role}`);
  return found;
}



/**
 * Validates statement input parameters before submission.
 * Checks both role validity and expiry days against role-specific requirements.
 * 
 * @param {string} role - The role ID to validate
 * @param {number} expiryDays - The number of days until statement expiry
 * @returns {void} Does not return a value; throws on validation failure
 * @throws {Error} If role is invalid or expiry days don't meet minimum requirements
 * 
 * @example
 * ```typescript
 * // Valid input
 * validateStatementInput('politician', 30); // ✓ Passes
 * 
 * // Invalid role
 * validateStatementInput('invalid', 30); 
 * // ✗ Throws: Invalid role: invalid. Valid roles are: politician, activist...
 * 
 * // Insufficient expiry days
 * validateStatementInput('politician', 15);
 * // ✗ Throws: Expiry days (15) must be at least 30 for role 'politician'
 * ```
 */

export function validateStatementInput(role: string, expiryDays: number): void {
  // Role validation using the isRoleValid function
  if (!isRoleValid(role)) {
    throw new Error(`Invalid role: ${role}. Valid roles are: ${VALID_ROLE_IDS.join(', ')}`);
  }
  
  // Expiry days validation
  const roleConfig = getRoleConfig(role);
  if (expiryDays < roleConfig.minExpiryDays) {
    throw new Error(`Expiry days (${expiryDays}) must be at least ${roleConfig.minExpiryDays} for role '${role}' (${roleConfig.label})`);
  }
}

