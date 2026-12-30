import { VALID_ROLES } from "./roles.ts";

export const VERIFIER_ROLES = [
  VALID_ROLES.DEV.id,
  VALID_ROLES.ACTIVIST.id,
  VALID_ROLES.ORGANIZATION.id,
] as const;

const ZERO_ADDRESS = "0x0000000000000000000000000000000000000000";
const ETH_ADDRESS_REGEX = /^0x[a-f0-9]{40}$/;

export function isVerifierRole(role?: string | null): boolean {
  if (!role) return false;
  return (VERIFIER_ROLES as readonly string[]).includes(
    role.toLowerCase().trim()
  );
}

export function getAuthorizedVerifiers(): Set<string> {
  const raw = process.env.NEXT_PUBLIC_AUTHORIZED_VERIFIERS || "";
  const addresses = raw
    .split(",")
    .map((addr) => addr.trim().toLowerCase())
    .filter((addr) => ETH_ADDRESS_REGEX.test(addr) && addr !== ZERO_ADDRESS);

  return new Set(addresses);
}

export function isUnrestrictedDevMode(): boolean {
  return process.env.NEXT_PUBLIC_ALLOW_UNRESTRICTED_VERIFIERS === "true";
}

/**
 * Checks whether a wallet is an Authorized Root Verifier.
 * In unrestricted local dev mode, any valid non-zero wallet is treated as a root verifier.
 */
export function isAuthorizedRootVerifier(address?: string | null): boolean {
  if (!address) return false;
  const normalized = address.trim().toLowerCase();
  if (!ETH_ADDRESS_REGEX.test(normalized) || normalized === ZERO_ADDRESS) {
    return false;
  }
  if (isUnrestrictedDevMode()) {
    return true;
  }
  return getAuthorizedVerifiers().has(normalized);
}

/**
 * Role Verifications dashboard (/verification) is strictly for Root Verifiers,
 * because `user_verification` entities are only trusted if authored by a root verifier.
 */
export function canAccessRoleVerificationDashboard(
  address?: string | null
): boolean {
  return isAuthorizedRootVerifier(address);
}

/**
 * Statement Verifications dashboard (/statement-verification) and Users directory (/user-page)
 * are accessible to Root Verifiers AND verified delegated verifier roles (dev, activist, organization).
 */
export function canAccessStatementVerificationDashboard(
  address?: string | null,
  isVerified?: boolean,
  userRole?: string | null
): boolean {
  if (isAuthorizedRootVerifier(address)) {
    return true;
  }
  return Boolean(isVerified) && isVerifierRole(userRole);
}

export const canAccessVerifierDashboard = canAccessStatementVerificationDashboard;

/**
 * Prevents self-verification: a verifier may never validate or reject their own statement.
 */
export function canVerifyStatement(
  verifierAddress?: string | null,
  submitterAddress?: string | null
): boolean {
  if (!verifierAddress || !submitterAddress) return false;
  const verifier = verifierAddress.trim().toLowerCase();
  const submitter = submitterAddress.trim().toLowerCase();
  if (!ETH_ADDRESS_REGEX.test(verifier) || !ETH_ADDRESS_REGEX.test(submitter)) {
    return false;
  }
  return verifier !== submitter;
}
