'use client';

import { useGolemClient } from '@/hooks/useGolemClient';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { VALID_ROLES, isRoleValid } from '@/lib/roles';

// Define which roles can access the statement verifier
const ALLOWED_ROLES = [
  VALID_ROLES.DEV.id,
  VALID_ROLES.ACTIVIST.id,
] as const;

// Type guard to check if a role is allowed
const isRoleAllowed = (role: string): role is typeof ALLOWED_ROLES[number] => {
  return ALLOWED_ROLES.includes(role as any);
};

export const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { userRole } = useGolemClient();
  const router = useRouter();

  useEffect(() => {
    if (userRole && isRoleValid(userRole) && !isRoleAllowed(userRole)) {
      console.log(`Access denied. User role: ${userRole}, Allowed roles: ${ALLOWED_ROLES.join(', ')}`);
      router.push('/');
    }
  }, [userRole, router]);

  if (!userRole || !isRoleValid(userRole) || !isRoleAllowed(userRole)) {
    return null;
  }

  return <>{children}</>;
};