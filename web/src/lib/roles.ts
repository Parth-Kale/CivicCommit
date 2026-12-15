/**
 * Role system for CivicCommit political statements.
 * Defines valid roles that users can have when submitting political statements,
 * along with their configuration and validation rules.
 */

/**
 * Configuration object defining all valid roles in the system.
 * Each role has an ID, display label, and minimum expiry days requirement.
 */
export const MAX_EXPIRY_DAYS = 182;

export const VALID_ROLES = {
  POLITICIAN: {
    id: 'politician',
    label: 'Elected Official',
    minExpiryDays: 30,
    description: 'Public officials committed to transparent governance and accountable leadership'
  },
  ACTIVIST: {
    id: 'activist',
    label: 'Community Activist',
    minExpiryDays: 7,
    description: 'Grassroots organizers and advocates driving social change and community empowerment'
  },
  ORGANIZATION: {
    id: 'organization',
    label: 'Non-Profit Organization',
    minExpiryDays: 90,
    description: 'Registered non-profits and NGOs working for social good and public welfare'
  },
  ANONYMOUS: {
    id: 'anonymous',
    label: 'Anonymous Person',
    minExpiryDays: 14,
    description: 'Individuals sharing perspectives while maintaining privacy and personal security'
  },
  DEV: {
    id: 'dev',
    label: 'Developer',
    minExpiryDays: 1,
    description: 'Technical contributors building and maintaining the CivicCommit platform infrastructure'
  },
  CITIZEN: {
    id: 'citizen',
    label: 'Citizen',
    minExpiryDays: 1,
    description: 'Everyday community members engaging in civic discourse and public dialogue'
  },
  JOURNALIST: {
    id: 'journalist',
    label: 'Journalist',
    minExpiryDays: 30,
    description: 'Media professionals and reporters sharing political perspectives and news'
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

export const ROLE_LABELS: Record<string, string> = Object.fromEntries(
  Object.values(VALID_ROLES).map(r => [r.id, r.label])
);

export const ROLE_COLORS = {
  politician: 'purple',
  organization: 'teal',
  dev: 'green',
  citizen: 'yellow',
  activist: 'gray',
  journalist: 'blue',
  ngo: 'orange',
  anonymous: 'red',
} as const;

export type RoleBadgeColor = (typeof ROLE_COLORS)[keyof typeof ROLE_COLORS];

export function getRoleLabel(role?: string | null): string {
  if (!role) return 'Unknown';
  const normalized = role.toLowerCase();
  return ROLE_LABELS[normalized] || role;
}

export function getRoleColor(role?: string | null): RoleBadgeColor | 'gray' {
  if (!role) return 'gray';
  const normalized = role.toLowerCase();
  return (ROLE_COLORS as Record<string, RoleBadgeColor>)[normalized] || 'gray';
}

//creating a function to validate the statement input instead of having in the app.ts file to have better usability in api endpoints.
export function validateStatementInput(role: string, expiryDays: number): void {
  // Role validation using the isRoleValid function
  if (!isRoleValid(role)) {
    throw new Error(`Invalid role: ${role}. Valid roles are: ${VALID_ROLE_IDS.join(', ')}`);
  }

  if (!Number.isFinite(expiryDays)) {
    throw new Error('Expiry days must be a finite number');
  }

  // Expiry days validation
  const roleConfig = getRoleConfig(role);
  const minDays = Math.max(1, roleConfig.minExpiryDays);
  if (expiryDays < minDays) {
    throw new Error(`Expiry days (${expiryDays}) must be at least ${minDays} for role '${role}' (${roleConfig.label})`);
  }
  if (expiryDays > MAX_EXPIRY_DAYS) {
    throw new Error(`Expiry days (${expiryDays}) cannot exceed ${MAX_EXPIRY_DAYS} days on Arkiv Rabdi`);
  }
}

