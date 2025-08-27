export const VALID_ROLES = {
    POLITICIAN: {
      id: 'politician',
      label: 'Elected Official',
      minExpiryDays: 30  // Minimum pledge duration
    },
    ACTIVIST: {
      id: 'activist',
      label: 'Community Activist',
      minExpiryDays: 7
    },
    ORGANIZATION: {
      id: 'organization',
      label: 'Non-Profit Organization',
      minExpiryDays: 90
    },
    ANONYMOUS: {
        id: 'anonymous',
        label: 'Anonymous Person',
        minExpiryDays: 14
    },
    DEV: {
      id: 'dev',
      label: 'Developer',
      minExpiryDays: 0
  }
  } as const;
  
  export type ValidRole = keyof typeof VALID_ROLES;                 
  export const VALID_ROLE_IDS = Object.values(VALID_ROLES).map(r => r.id);
  
  // Utility functions below 
  
  // To check if the role is valid or not
  export function isRoleValid(role: string): role is typeof VALID_ROLES[ValidRole]['id'] {
    return VALID_ROLE_IDS.includes(role as typeof VALID_ROLES[ValidRole]['id']);
  }
  

  // Currently just to check if the role exists.
  export function getRoleConfig(role: string) {
    const found = Object.values(VALID_ROLES).find(r => r.id === role);
    if (!found) throw new Error(`Invalid role: ${role}`);
    return found;
  }