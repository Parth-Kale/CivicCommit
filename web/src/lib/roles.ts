/**
 * Role, category, and promise outcome definitions for CivicCommit v2.
 */

export const MAX_EXPIRY_DAYS = 182;

export const VALID_ROLES = {
  POLITICIAN: {
    id: "politician",
    label: "Elected Official",
    minExpiryDays: 30,
    description:
      "Public officials committed to transparent governance and accountable leadership",
    proofHint:
      "Public official page, legislative bio, verified social post mentioning your wallet, or government registry link",
  },
  ACTIVIST: {
    id: "activist",
    label: "Community Activist",
    minExpiryDays: 7,
    description:
      "Grassroots organizers and advocates driving social change and community empowerment",
    proofHint:
      "Public campaign website, organization directory page, event archive, or verified social post mentioning your wallet",
  },
  ORGANIZATION: {
    id: "organization",
    label: "Non-Profit Organization",
    minExpiryDays: 90,
    description:
      "Registered non-profits and NGOs working for social good and public welfare",
    proofHint:
      "Public charity/NGO registry entry, official domain statement, or public announcement linking this wallet",
  },
  JOURNALIST: {
    id: "journalist",
    label: "Journalist",
    minExpiryDays: 30,
    description:
      "Media professionals and reporters sharing civic perspectives and public reporting",
    proofHint:
      "Author bio on a publication, masthead link, press portfolio, or verified social post referencing your wallet",
  },
  DEV: {
    id: "dev",
    label: "Developer",
    minExpiryDays: 1,
    description:
      "Technical contributors building and maintaining open civic infrastructure",
    proofHint:
      "GitHub profile, public gist/README signing your wallet address, or open-source contributor page",
  },
  CITIZEN: {
    id: "citizen",
    label: "Citizen",
    minExpiryDays: 1,
    description:
      "Community members engaging in civic discourse and public accountability",
    proofHint:
      "Short public statement of purpose or link to any public community profile (never share private IDs)",
  },
  ANONYMOUS: {
    id: "anonymous",
    label: "Anonymous Person",
    minExpiryDays: 14,
    description:
      "Individuals sharing perspectives while protecting their personal identity",
    proofHint:
      "Brief pseudonymous statement of purpose or public PGP/ENS reference (no personal identity required)",
  },
} as const;

export type ValidRole = keyof typeof VALID_ROLES;
export type RoleId = (typeof VALID_ROLES)[ValidRole]["id"];

export const VALID_ROLE_IDS: RoleId[] = Object.values(VALID_ROLES).map(
  (r) => r.id
);

export function isRoleValid(role: string): role is RoleId {
  return VALID_ROLE_IDS.includes(role.toLowerCase() as RoleId);
}

export function getRoleConfig(role: string) {
  const normalized = role.toLowerCase();
  const found = Object.values(VALID_ROLES).find((r) => r.id === normalized);
  if (!found) throw new Error(`Invalid role: ${role}`);
  return found;
}

export const ROLE_LABELS: Record<string, string> = Object.fromEntries(
  Object.values(VALID_ROLES).map((r) => [r.id, r.label])
);

export const ROLE_COLORS = {
  politician: "purple",
  organization: "teal",
  dev: "green",
  citizen: "yellow",
  activist: "gray",
  journalist: "blue",
  anonymous: "red",
} as const;

export type RoleBadgeColor = (typeof ROLE_COLORS)[keyof typeof ROLE_COLORS];

export function getRoleLabel(role?: string | null): string {
  if (!role) return "Unknown";
  const normalized = role.toLowerCase();
  return ROLE_LABELS[normalized] || role;
}

export function getRoleColor(role?: string | null): RoleBadgeColor | "gray" {
  if (!role) return "gray";
  const normalized = role.toLowerCase();
  return (ROLE_COLORS as Record<string, RoleBadgeColor>)[normalized] || "gray";
}

export function getRoleProofHint(role?: string | null): string {
  if (!role) {
    return "Share a publicly verifiable link, profile, or short note (never upload private government IDs).";
  }
  const normalized = role.toLowerCase();
  const found = Object.values(VALID_ROLES).find((r) => r.id === normalized);
  return (
    found?.proofHint ||
    "Share a publicly verifiable link, profile, or short note (never upload private government IDs)."
  );
}

export function validateStatementInput(role: string, expiryDays: number): void {
  if (!isRoleValid(role)) {
    throw new Error(
      `Invalid role: ${role}. Valid roles are: ${VALID_ROLE_IDS.join(", ")}`
    );
  }

  if (!Number.isFinite(expiryDays)) {
    throw new Error("Expiry days must be a finite number");
  }

  const roleConfig = getRoleConfig(role);
  const minDays = Math.max(1, roleConfig.minExpiryDays);
  if (expiryDays < minDays) {
    throw new Error(
      `Expiry days (${expiryDays}) must be at least ${minDays} for role '${role}' (${roleConfig.label})`
    );
  }
  if (expiryDays > MAX_EXPIRY_DAYS) {
    throw new Error(
      `Expiry days (${expiryDays}) cannot exceed ${MAX_EXPIRY_DAYS} days on Arkiv Rabdi`
    );
  }
}

export const STATEMENT_CATEGORIES = [
  { id: "general", label: "General" },
  { id: "economy", label: "Economy & Taxes" },
  { id: "healthcare", label: "Healthcare" },
  { id: "climate", label: "Climate & Energy" },
  { id: "education", label: "Education" },
  { id: "governance", label: "Governance & Transparency" },
  { id: "technology", label: "Technology & Privacy" },
  { id: "justice", label: "Justice & Rights" },
  { id: "infrastructure", label: "Infrastructure & Housing" },
] as const;

export type StatementCategoryId = (typeof STATEMENT_CATEGORIES)[number]["id"];

export const CATEGORY_LABELS: Record<string, string> = Object.fromEntries(
  STATEMENT_CATEGORIES.map((c) => [c.id, c.label])
);

export function getCategoryLabel(category?: string | null): string {
  if (!category) return "General";
  const normalized = category.toLowerCase();
  return CATEGORY_LABELS[normalized] || category;
}

export function isValidCategory(category: string): category is StatementCategoryId {
  return STATEMENT_CATEGORIES.some((c) => c.id === category.toLowerCase());
}

export const PROMISE_OUTCOMES = [
  {
    id: "in_progress",
    label: "In Progress",
    color: "blue",
    description: "Active work or legislative steps are underway with supporting evidence.",
  },
  {
    id: "fulfilled",
    label: "Fulfilled",
    color: "green",
    description: "The stated commitment has been completed and verified with evidence.",
  },
  {
    id: "compromised",
    label: "Compromised",
    color: "yellow",
    description: "Partially delivered or modified in a way that alters the original commitment.",
  },
  {
    id: "broken",
    label: "Broken",
    color: "red",
    description: "Contradicted by subsequent action or missed its stated deadline without delivery.",
  },
] as const;

export type PromiseOutcomeId = (typeof PROMISE_OUTCOMES)[number]["id"];

export function isValidOutcome(outcome: string): outcome is PromiseOutcomeId {
  return PROMISE_OUTCOMES.some((o) => o.id === outcome.toLowerCase());
}

export function getOutcomeConfig(outcome?: string | null) {
  if (!outcome) return null;
  const normalized = outcome.toLowerCase();
  return PROMISE_OUTCOMES.find((o) => o.id === normalized) || null;
}

export function getOutcomeLabel(outcome?: string | null): string {
  return getOutcomeConfig(outcome)?.label || outcome || "Unknown";
}
