import {
  ExpirationTime,
  type FullRow,
  type PublicArkivClient,
  type WalletArkivClient,
} from "@arkiv-network/sdk";
import { asc, eq, type Expression } from "@arkiv-network/sdk/query";
import {
  addr,
  bytes,
  i32,
  key,
  u64,
  type Schema,
} from "@arkiv-network/sdk/schema";
import {
  hexToString,
  isAddress,
  isHex,
  stringToBytes,
  type Hex,
} from "viem";
import DOMPurify from "dompurify";

import { MAX_EXPIRY_DAYS, validateStatementInput } from "./roles";
import { parseDateString } from "./dateValidation";
import {
  getAuthorizedVerifiers,
  isAuthorizedRootVerifier,
  isUnrestrictedDevMode,
  isVerifierRole,
} from "./permissions";
import {
  StatementSchema,
  StatementVerificationSchema,
  UserVerificationSchema,
  VerificationQuerySchema,
} from "./arkiv-schemas";

export type ArkivPublicClient = PublicArkivClient;
export type ArkivWalletClient = WalletArkivClient;

let warnedMissingAllowlist = false;

function warnAllowlistIfUnconfigured(): void {
  if (warnedMissingAllowlist) return;
  if (getAuthorizedVerifiers().size === 0 && !isUnrestrictedDevMode()) {
    warnedMissingAllowlist = true;
    console.warn(
      "SECURITY: NEXT_PUBLIC_AUTHORIZED_VERIFIERS is not configured and NEXT_PUBLIC_ALLOW_UNRESTRICTED_VERIFIERS is not 'true'. All external verification entities will be rejected as untrusted."
    );
  }
}

const sanitizeInput = (text: string): string => {
  const trimmed = text.trim();
  if (typeof window !== "undefined" && typeof DOMPurify?.sanitize === "function") {
    return DOMPurify.sanitize(trimmed);
  }
  return trimmed.replace(/<[^>]*>/g, "");
};

/**
 * Safely truncates a string so its UTF-8 byte length never exceeds maxBytes (default 128 for Arkiv str()).
 * Avoids splitting UTF-16 surrogate pairs.
 */
function truncateUtf8Bytes(input: string, maxBytes: number = 128): string {
  const encoder = new TextEncoder();
  if (encoder.encode(input).length <= maxBytes) {
    return input;
  }
  let result = "";
  let usedBytes = 0;
  for (const ch of input) {
    const chBytes = encoder.encode(ch).length;
    if (usedBytes + chBytes > maxBytes) break;
    result += ch;
    usedBytes += chBytes;
  }
  return result;
}

function decodeBytesValue(hex?: Hex): string {
  if (!hex || hex === "0x") return "";
  try {
    return hexToString(hex);
  } catch (e) {
    console.warn("Bytes decoding failed, treating as empty string.", e);
    return "";
  }
}

function buildExpiration(days: number) {
  const clamped = Math.min(
    MAX_EXPIRY_DAYS,
    Math.max(1, Math.round(Number.isFinite(days) ? days : MAX_EXPIRY_DAYS))
  );
  return clamped >= MAX_EXPIRY_DAYS
    ? ExpirationTime.max()
    : ExpirationTime.fromDays(clamped);
}

export interface ArkivEntity {
  entityKey: string;
  content: string;
  metadata: {
    owner: string;
    stringAnnotations: Record<string, string>;
    numericAnnotations: Record<string, number>;
  };
}

const PAGE_SIZE = 100;

async function fetchAllRows<S extends Schema>(
  client: ArkivPublicClient,
  schema: S,
  whereExpr?: Expression
): Promise<FullRow<S>[]> {
  const allRows: FullRow<S>[] = [];
  let offset = 0;

  while (true) {
    let qb: any = client.select().from(schema);
    if (whereExpr) {
      qb = qb.where(whereExpr);
    }
    const page = await qb
      .orderBy(asc("$key"))
      .limit(PAGE_SIZE)
      .offset(offset)
      .fetch();

    if (page.entities.length > 0) {
      allRows.push(...(page.entities as FullRow<S>[]));
    }

    const covered = page.entities.length + page.skipped;
    if (covered < PAGE_SIZE) {
      break;
    }
    offset += covered;
  }

  return allRows;
}

function mapStatementRow(row: FullRow<typeof StatementSchema>): ArkivEntity {
  return {
    entityKey: row.$key,
    content: decodeBytesValue(row.content.value),
    metadata: {
      owner: row.$owner,
      stringAnnotations: {
        role: row.role.value,
        author: row.author.value,
        submitter_addr: row.submitter_addr.value,
        ipfs_hash: row.ipfs_hash.value,
        verification_status: "pending",
      },
      numericAnnotations: {
        timestamp: Number(row.timestamp.value),
        expiry: Number(row.expiry.value),
      },
    },
  };
}

function mapStatementVerificationRow(
  row: FullRow<typeof StatementVerificationSchema>
): ArkivEntity {
  const reason = decodeBytesValue(row.verification_reason.value);
  return {
    entityKey: row.$key,
    content: reason,
    metadata: {
      owner: row.$owner,
      stringAnnotations: {
        statement_entity_key: row.statement_entity_key.value,
        status: row.status.value,
        verifier_addr: row.verifier_addr.value,
        verification_reason: reason,
      },
      numericAnnotations: {
        timestamp: Number(row.timestamp.value),
        verified_on: Number(row.verified_on.value),
      },
    },
  };
}

function mapVerificationQueryRow(
  row: FullRow<typeof VerificationQuerySchema>
): ArkivEntity {
  return {
    entityKey: row.$key,
    content: decodeBytesValue(row.proof.value),
    metadata: {
      owner: row.$owner,
      stringAnnotations: {
        role: row.role.value,
        wallet_address: row.wallet_address.value,
        ipfs_hash: row.ipfs_hash.value,
        status: row.status.value,
      },
      numericAnnotations: {
        timestamp: Number(row.timestamp.value),
        expiry: Number(row.expiry.value),
        duration_days: Number(row.duration_days.value),
      },
    },
  };
}

function mapUserVerificationRow(
  row: FullRow<typeof UserVerificationSchema>
): ArkivEntity {
  const reason = decodeBytesValue(row.verification_reason.value);
  return {
    entityKey: row.$key,
    content: reason,
    metadata: {
      owner: row.$owner,
      stringAnnotations: {
        user_wallet_address: row.user_wallet_address.value,
        role: row.role.value,
        status: row.status.value,
        verification_tier: row.verification_tier.value,
        verifier_addr: row.verifier_addr.value,
        verification_reason: reason,
      },
      numericAnnotations: {
        timestamp: Number(row.timestamp.value),
        verified_on: Number(row.verified_on.value),
        expiry: Number(row.expiry.value),
        duration_days: Number(row.duration_days.value),
      },
    },
  };
}

function isVerifiedStatus(status?: string): boolean {
  return status === "verified" || Boolean(status && status.startsWith("verified_"));
}

/**
 * Checks if a user_verification entity was authored by an authorized root verifier.
 * Uses cryptographic on-chain entity.metadata.owner ($owner).
 */
export function isTrustedUserVerification(entity: ArkivEntity): boolean {
  warnAllowlistIfUnconfigured();
  if (isUnrestrictedDevMode()) return true;
  return isAuthorizedRootVerifier(entity.metadata?.owner);
}

/**
 * Computes the set of wallet addresses allowed to verify statements:
 * authorized root verifiers PLUS wallets whose latest trusted user_verification
 * decision is active, verified, and holds a verifier role (dev, activist, organization).
 */
export async function getAuthorizedStatementVerifiers(
  client: ArkivPublicClient
): Promise<Set<string>> {
  const allowed = new Set<string>(getAuthorizedVerifiers());

  try {
    const userVerifications = await getUserVerifications(client, undefined, true);
    const latestByWallet = new Map<string, ArkivEntity>();

    for (const entity of userVerifications) {
      const wallet = entity.metadata?.stringAnnotations?.user_wallet_address
        ?.toLowerCase()
        .trim();
      if (!wallet) continue;

      const ts = entity.metadata?.numericAnnotations?.timestamp || 0;
      const existing = latestByWallet.get(wallet);
      const existingTs = existing?.metadata?.numericAnnotations?.timestamp || 0;
      if (!existing || ts > existingTs) {
        latestByWallet.set(wallet, entity);
      }
    }

    const now = Date.now();
    for (const [wallet, latest] of latestByWallet.entries()) {
      const status = latest.metadata?.stringAnnotations?.status;
      const role = latest.metadata?.stringAnnotations?.role;
      const expiry = latest.metadata?.numericAnnotations?.expiry;
      const isActive =
        isVerifiedStatus(status) &&
        (!expiry || expiry > now) &&
        isVerifierRole(role);

      if (isActive) {
        allowed.add(wallet);
      }
    }
  } catch (e) {
    console.error("Error resolving authorized statement verifiers:", e);
  }

  return allowed;
}

export function isTrustedStatementVerification(
  entity: ArkivEntity,
  allowedVerifiers: Set<string>
): boolean {
  warnAllowlistIfUnconfigured();
  if (isUnrestrictedDevMode()) return true;
  const owner = entity.metadata?.owner?.toLowerCase().trim();
  return Boolean(owner && allowedVerifiers.has(owner));
}

/**
 * Computes verification entity duration (90-182 days) so verifications don't expire
 * prematurely within Rabdi's 182-day protocol lifetime cap.
 */
export function computeVerificationDurationDays(statementExpiryMs?: number): number {
  if (!statementExpiryMs || !Number.isFinite(statementExpiryMs)) {
    return MAX_EXPIRY_DAYS;
  }
  const remainingMs = statementExpiryMs - Date.now();
  if (remainingMs <= 0) {
    return 90;
  }
  const remainingDays = Math.ceil(remainingMs / 86400000);
  return Math.min(MAX_EXPIRY_DAYS, Math.max(90, remainingDays));
}

/**
 * Submits a political statement to the Arkiv Rabdi network.
 */
export async function submitStatement(
  client: ArkivWalletClient,
  statementText: string,
  role: string,
  expiryDays: number,
  author: string,
  ipfsHash?: string
): Promise<{ entityKey: string; txHash: string }> {
  validateStatementInput(role, expiryDays);

  const sanitizedContent = sanitizeInput(statementText);
  const sanitizedAuthor = truncateUtf8Bytes(sanitizeInput(author), 128);
  const safeIpfsHash = truncateUtf8Bytes((ipfsHash || "").trim(), 128);

  if (!client.account) {
    throw new Error("WalletClient account is missing for submitStatement.");
  }
  const submitterAddress = client.account.address;
  const now = Date.now();

  try {
    const { entityKey, txHash } = await client.createEntity(
      StatementSchema,
      {
        role,
        author: sanitizedAuthor,
        submitter_addr: addr(submitterAddress),
        ipfs_hash: safeIpfsHash,
        timestamp: u64(now),
        expiry: u64(now + expiryDays * 86400000),
        content: bytes(stringToBytes(sanitizedContent)),
      },
      {
        expiration: buildExpiration(expiryDays),
        flags: { readonly: true },
      }
    );

    return { entityKey, txHash };
  } catch (e) {
    console.error("Entity creation failed:", e);
    throw new Error(`Failed to submit statement: ${(e as Error).message}`);
  }
}

/**
 * Creates a verification entity for a statement (called by an authorized verifier).
 */
export async function createStatementVerification(
  client: ArkivWalletClient,
  statementEntityKey: string,
  status: "verified" | "rejected",
  reason: string,
  durationDays: number = MAX_EXPIRY_DAYS
): Promise<{ entityKey: string; txHash: string }> {
  const sanitizedReason = sanitizeInput(reason);

  if (!client.account) {
    throw new Error(
      "WalletClient account is missing for createStatementVerification."
    );
  }
  if (!isHex(statementEntityKey) || statementEntityKey.length !== 66) {
    throw new Error("Invalid statement entity key format.");
  }

  const verifierAddress = client.account.address;
  const now = Date.now();

  try {
    const { entityKey, txHash } = await client.createEntity(
      StatementVerificationSchema,
      {
        statement_entity_key: key(statementEntityKey),
        status,
        verifier_addr: addr(verifierAddress),
        timestamp: u64(now),
        verified_on: u64(now),
        verification_reason: bytes(stringToBytes(sanitizedReason)),
      },
      {
        expiration: buildExpiration(durationDays),
        flags: { readonly: true },
      }
    );

    return { entityKey, txHash };
  } catch (e) {
    console.error("Statement verification creation failed:", e);
    throw new Error(
      `Failed to create statement verification: ${(e as Error).message}`
    );
  }
}

/**
 * Retrieves all project entities of a given type from Arkiv Rabdi.
 */
export async function getProjectEntities(
  client: ArkivPublicClient,
  projectName: string = "CivicCommit",
  entityType: string = "statement"
): Promise<ArkivEntity[]> {
  void projectName;
  try {
    switch (entityType) {
      case "statement": {
        const rows = await fetchAllRows(client, StatementSchema);
        return rows.map(mapStatementRow);
      }
      case "statement_verification": {
        const rows = await fetchAllRows(client, StatementVerificationSchema);
        return rows.map(mapStatementVerificationRow);
      }
      case "verification_query": {
        const rows = await fetchAllRows(client, VerificationQuerySchema);
        return rows.map(mapVerificationQueryRow);
      }
      case "user_verification": {
        const rows = await fetchAllRows(client, UserVerificationSchema);
        return rows.map(mapUserVerificationRow);
      }
      default:
        return [];
    }
  } catch (e: any) {
    console.error("Error querying entities:", e);
    throw new Error(`Failed to query entities: ${e.message}`);
  }
}

/**
 * Retrieves all statement_verification entities in paginated queries.
 */
export async function getAllStatementVerifications(
  client: ArkivPublicClient
): Promise<ArkivEntity[]> {
  try {
    const rows = await fetchAllRows(client, StatementVerificationSchema);
    return rows.map(mapStatementVerificationRow);
  } catch (e) {
    console.error("Error querying all statement verifications:", e);
    throw new Error(
      `Failed to query all statement verifications: ${(e as Error).message}`
    );
  }
}

/**
 * Computes a map of statementEntityKey -> latest trusted verification status
 * from a batch of statement_verification entities.
 */
export function buildStatementVerificationStatusMap(
  verifications: ArkivEntity[],
  allowedVerifiers: Set<string>
): Map<string, "verified" | "rejected" | "pending"> {
  const latestByStatement = new Map<string, ArkivEntity>();

  for (const verification of verifications) {
    if (!isTrustedStatementVerification(verification, allowedVerifiers)) {
      continue;
    }

    const statementKey =
      verification.metadata?.stringAnnotations?.statement_entity_key;
    if (!statementKey) continue;

    const currentTime = verification.metadata?.numericAnnotations?.timestamp || 0;
    const existing = latestByStatement.get(statementKey);
    const existingTime = existing?.metadata?.numericAnnotations?.timestamp || 0;

    if (!existing || currentTime > existingTime) {
      latestByStatement.set(statementKey, verification);
    }
  }

  const statusMap = new Map<string, "verified" | "rejected" | "pending">();
  for (const [statementKey, latest] of latestByStatement.entries()) {
    const status = latest.metadata?.stringAnnotations?.status;
    if (status === "verified" || status === "rejected") {
      statusMap.set(statementKey, status);
    } else {
      statusMap.set(statementKey, "pending");
    }
  }

  return statusMap;
}

/**
 * Query trusted verifications for a specific statement.
 */
export async function getStatementVerifications(
  client: ArkivPublicClient,
  statementEntityKey: string
): Promise<ArkivEntity[]> {
  if (!isHex(statementEntityKey) || statementEntityKey.length !== 66) {
    return [];
  }

  try {
    const [allowedVerifiers, rows] = await Promise.all([
      getAuthorizedStatementVerifiers(client),
      fetchAllRows(
        client,
        StatementVerificationSchema,
        eq("statement_entity_key", key(statementEntityKey))
      ),
    ]);

    return rows
      .map(mapStatementVerificationRow)
      .filter((entity) => isTrustedStatementVerification(entity, allowedVerifiers));
  } catch (e) {
    console.error("Error querying statement verifications:", e);
    throw new Error(
      `Failed to query statement verifications: ${(e as Error).message}`
    );
  }
}

/**
 * Get the latest trusted verification status for a single statement.
 */
export async function getStatementVerificationStatus(
  client: ArkivPublicClient,
  statementEntityKey: string
): Promise<"verified" | "rejected" | "pending"> {
  try {
    const verifications = await getStatementVerifications(
      client,
      statementEntityKey
    );

    if (verifications.length === 0) {
      return "pending";
    }

    const latestVerification = verifications.reduce((latest, current) => {
      const currentTime = current.metadata?.numericAnnotations?.timestamp || 0;
      const latestTime = latest.metadata?.numericAnnotations?.timestamp || 0;
      return currentTime > latestTime ? current : latest;
    });

    const status = latestVerification.metadata?.stringAnnotations?.status;
    return status === "verified" || status === "rejected" ? status : "pending";
  } catch (e) {
    console.error("Error getting statement verification status:", e);
    return "pending";
  }
}

/**
 * Submits a user verification request (called by user).
 */
export async function submitVerificationQuery(
  client: ArkivWalletClient,
  walletAddress: string,
  role: string,
  durationDays: number,
  proofText?: string,
  proofIpfsHash?: string
): Promise<{ entityKey: string; txHash: string }> {
  if (durationDays < 30 || durationDays > MAX_EXPIRY_DAYS) {
    throw new Error(
      `Duration must be between 30 and ${MAX_EXPIRY_DAYS} days`
    );
  }

  const content = sanitizeInput(
    proofText || `Role verification request for ${role}`
  );
  const safeIpfsHash = truncateUtf8Bytes((proofIpfsHash || "").trim(), 128);
  const now = Date.now();

  try {
    const { entityKey, txHash } = await client.createEntity(
      VerificationQuerySchema,
      {
        role,
        wallet_address: addr(walletAddress),
        ipfs_hash: safeIpfsHash,
        status: "pending",
        timestamp: u64(now),
        expiry: u64(now + durationDays * 86400000),
        duration_days: i32(durationDays),
        proof: bytes(stringToBytes(content)),
      },
      {
        expiration: buildExpiration(durationDays),
        flags: { readonly: true },
      }
    );

    return { entityKey, txHash };
  } catch (e) {
    console.error("Verification entity creation failed:", e);
    throw new Error(
      `Failed to submit verification query: ${(e as Error).message}`
    );
  }
}

/**
 * Creates a user verification entity (called by an authorized root verifier).
 */
export async function createUserVerification(
  client: ArkivWalletClient,
  userWalletAddress: string,
  role: string,
  status: "verified" | "rejected",
  reason: string,
  durationDays: number = MAX_EXPIRY_DAYS,
  verificationTier?: string
): Promise<{ entityKey: string; txHash: string }> {
  if (!client.account) {
    throw new Error("WalletClient account is missing for createUserVerification.");
  }

  const verifierAddress = client.account.address;
  const sanitizedReason = sanitizeInput(reason);
  const clampedDuration = Math.min(
    MAX_EXPIRY_DAYS,
    Math.max(
      30,
      Math.round(Number.isFinite(durationDays) ? durationDays : MAX_EXPIRY_DAYS)
    )
  );
  const tierValue = truncateUtf8Bytes(
    verificationTier?.trim() || "standard",
    128
  );
  const now = Date.now();

  try {
    const { entityKey, txHash } = await client.createEntity(
      UserVerificationSchema,
      {
        user_wallet_address: addr(userWalletAddress),
        role,
        status,
        verification_tier: tierValue,
        verifier_addr: addr(verifierAddress),
        timestamp: u64(now),
        verified_on: u64(now),
        expiry: u64(now + clampedDuration * 86400000),
        duration_days: i32(clampedDuration),
        verification_reason: bytes(stringToBytes(sanitizedReason)),
      },
      {
        expiration: buildExpiration(clampedDuration),
        flags: { readonly: true },
      }
    );

    return { entityKey, txHash };
  } catch (e) {
    throw new Error(
      `Failed to create user verification: ${(e as Error).message}`
    );
  }
}

/**
 * Get user's trusted verification decisions from user_verification entities.
 */
export async function getUserVerificationStatus(
  client: ArkivPublicClient,
  userWalletAddress: string
): Promise<ArkivEntity[]> {
  if (!isAddress(userWalletAddress)) {
    return [];
  }

  try {
    const rows = await fetchAllRows(
      client,
      UserVerificationSchema,
      eq("user_wallet_address", addr(userWalletAddress))
    );

    return rows.map(mapUserVerificationRow).filter(isTrustedUserVerification);
  } catch (e) {
    console.error("Error querying user verification:", e);
    throw new Error(
      `Failed to query user verification: ${(e as Error).message}`
    );
  }
}

/**
 * Returns the latest active, trusted, non-rejected user_verification entity for a wallet.
 */
export async function getLatestUserVerification(
  client: ArkivPublicClient,
  userWalletAddress: string
): Promise<ArkivEntity | null> {
  try {
    const verifications = await getUserVerificationStatus(
      client,
      userWalletAddress
    );
    if (verifications.length === 0) {
      return null;
    }

    const sorted = [...verifications].sort((a, b) => {
      const timeA = a.metadata?.numericAnnotations?.timestamp || 0;
      const timeB = b.metadata?.numericAnnotations?.timestamp || 0;
      return timeB - timeA;
    });

    const latest = sorted[0];
    const status = latest.metadata?.stringAnnotations?.status;
    const expiry = latest.metadata?.numericAnnotations?.expiry;

    if (!isVerifiedStatus(status)) {
      return null;
    }

    if (expiry && expiry <= Date.now()) {
      return null;
    }

    return latest;
  } catch (e) {
    console.error("Error getting latest user verification:", e);
    return null;
  }
}

/**
 * Get user's verified role (if active and not revoked).
 */
export async function getUserVerifiedRole(
  client: ArkivPublicClient,
  userWalletAddress: string
): Promise<string | null> {
  const latest = await getLatestUserVerification(client, userWalletAddress);
  return latest?.metadata?.stringAnnotations?.role || null;
}

/**
 * Query verification requests (paginated).
 */
export async function getVerificationQueries(
  client: ArkivPublicClient,
  status?: string
): Promise<ArkivEntity[]> {
  try {
    const rows = await fetchAllRows(
      client,
      VerificationQuerySchema,
      status ? eq("status", status) : undefined
    );
    return rows.map(mapVerificationQueryRow);
  } catch (e) {
    console.error("Error querying verification queries:", e);
    throw new Error(
      `Failed to query verification queries: ${(e as Error).message}`
    );
  }
}

/**
 * Query user verification entities (paginated, optionally filtered to trusted root verifiers).
 */
export async function getUserVerifications(
  client: ArkivPublicClient,
  status?: string,
  trustedOnly: boolean = true
): Promise<ArkivEntity[]> {
  try {
    const rows = await fetchAllRows(
      client,
      UserVerificationSchema,
      status ? eq("status", status) : undefined
    );
    const entities = rows.map(mapUserVerificationRow);
    return trustedOnly ? entities.filter(isTrustedUserVerification) : entities;
  } catch (e) {
    console.error("Error querying user verifications:", e);
    throw new Error(
      `Failed to query user verifications: ${(e as Error).message}`
    );
  }
}

// ----------------------------------------------------------------------
// Sorting and Filtering Utilities
// ----------------------------------------------------------------------

export function sortEntities(
  entities: ArkivEntity[],
  sortOrder: "newest" | "oldest" | "expiry-asc" | "expiry-desc" = "newest"
) {
  return [...entities].sort((a, b) => {
    const getTimestamp = (entity: ArkivEntity) =>
      entity.metadata?.numericAnnotations?.timestamp || 0;
    const getExpiry = (entity: ArkivEntity) =>
      entity.metadata?.numericAnnotations?.expiry || 0;

    const timestampA = getTimestamp(a);
    const timestampB = getTimestamp(b);
    const expiryA = getExpiry(a);
    const expiryB = getExpiry(b);

    switch (sortOrder) {
      case "newest":
        return timestampB - timestampA;
      case "oldest":
        return timestampA - timestampB;
      case "expiry-asc":
        return expiryA - expiryB;
      case "expiry-desc":
        return expiryB - expiryA;
      default:
        return timestampA - timestampB;
    }
  });
}

export function filterEntitiesByRole(entities: ArkivEntity[], role: string) {
  return entities.filter((entity: ArkivEntity) => {
    return entity.metadata?.stringAnnotations?.role === role;
  });
}

export function filterEntitiesBySubmitter(
  entities: ArkivEntity[],
  submitterAddress: string
) {
  return entities.filter((entity: ArkivEntity) => {
    const submitterAddr = entity.metadata?.stringAnnotations?.submitter_addr;
    return submitterAddr?.toLowerCase() === submitterAddress.toLowerCase();
  });
}

export function filterEntitiesByDateRange(
  entities: ArkivEntity[],
  beginDateStr: string,
  endDateStr: string
) {
  try {
    const beginTimestamp = parseDateString(beginDateStr);
    const endTimestamp = parseDateString(endDateStr) + 86399999;

    if (beginTimestamp > endTimestamp) {
      throw new Error(
        `Begin date (${beginDateStr}) must be before or equal to end date (${endDateStr})`
      );
    }

    return entities.filter((entity: ArkivEntity) => {
      const entityTimestamp =
        entity.metadata?.numericAnnotations?.timestamp || 0;
      return entityTimestamp >= beginTimestamp && entityTimestamp <= endTimestamp;
    });
  } catch (error) {
    throw new Error(
      `Date range validation failed: ${(error as Error).message}`
    );
  }
}

export function filterStatementsByVerificationStatus(
  entities: ArkivEntity[],
  status: "pending" | "verified" | "rejected"
) {
  return entities.filter((entity: ArkivEntity) => {
    return entity.metadata?.stringAnnotations?.verification_status === status;
  });
}

export function filterPendingStatements(entities: ArkivEntity[]): ArkivEntity[] {
  return filterStatementsByVerificationStatus(entities, "pending");
}

export function filterVerifiedStatements(entities: ArkivEntity[]): ArkivEntity[] {
  return filterStatementsByVerificationStatus(entities, "verified");
}

export function filterRejectedStatements(entities: ArkivEntity[]): ArkivEntity[] {
  return filterStatementsByVerificationStatus(entities, "rejected");
}
