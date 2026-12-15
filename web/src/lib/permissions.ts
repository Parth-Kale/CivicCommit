import { VALID_ROLES } from './roles';

export const VERIFIER_ROLES = [
  VALID_ROLES.DEV.id,
  VALID_ROLES.ACTIVIST.id,
  VALID_ROLES.ORGANIZATION.id,
] as const;

const ZERO_ADDRESS = '0x0000000000000000000000000000000000000000';
const ETH_ADDRESS_REGEX = /^0x[a-f0-9]{40}$/;

export function isVerifierRole(role?: string | null): boolean {
  if (!role) return false;
  return (VERIFIER_ROLES as readonly string[]).includes(role.toLowerCase().trim());
}

export function getAuthorizedVerifiers(): Set<string> {
  const raw = process.env.NEXT_PUBLIC_AUTHORIZED_VERIFIERS || '';
  const addresses = raw
    .split(',')
    .map((addr) => addr.trim().toLowerCase())
    .filter((addr) => ETH_ADDRESS_REGEX.test(addr) && addr !== ZERO_ADDRESS);

  return new Set(addresses);
}

export function isUnrestrictedDevMode(): boolean {
  return process.env.NEXT_PUBLIC_ALLOW_UNRESTRICTED_VERIFIERS === 'true';
}

export function isAuthorizedRootVerifier(address?: string | null): boolean {
  if (!address) return false;
  const normalized = address.trim().toLowerCase();
  if (!ETH_ADDRESS_REGEX.test(normalized)) return false;
  return getAuthorizedVerifiers().has(normalized);
}

export function canAccessVerifierDashboard(
  address?: string | null,
  isVerified?: boolean,
  userRole?: string | null
): boolean {
  if (isAuthorizedRootVerifier(address)) {
    return true;
  }
  return Boolean(isVerified) && isVerifierRole(userRole);
}
