import {
  ExpirationTime,
  type FullRow,
  type PublicArkivClient,
  type WalletArkivClient,
} from "@arkiv-network/sdk";
import { asc, desc, eq, gt, or, type Expression } from "@arkiv-network/sdk/query";
import {
  addr,
  bytes,
  i32,
  key,
  MAX_BYTES_LENGTH,
  MAX_STRING_BYTES,
  u64,
  type Schema,
} from "@arkiv-network/sdk/schema";
import { hexToString, isAddress, isHex, stringToBytes, type Hex } from "viem";

import {
  MAX_EXPIRY_DAYS,
  isValidCategory,
  isValidOutcome,
  validateStatementInput,
  type PromiseOutcomeId,
  type StatementCategoryId,
} from "./roles";
import {
  canVerifyStatement,
  getAuthorizedVerifiers,
  isAuthorizedRootVerifier,
  isUnrestrictedDevMode,
  isVerifierRole,
} from "./permissions";
import {
  PromiseUpdateSchema,
  StatementSchema,
  StatementVerificationSchema,
  UserVerificationSchema,
  VerificationQuerySchema,
} from "./arkiv-schemas";
import type { EvidenceLinkMeta } from "./link-preview";

export type ArkivPublicClient = PublicArkivClient;
export type ArkivWalletClient = WalletArkivClient;

export type VerificationStatusValue = "pending" | "verified" | "rejected";
export type UserVerificationStatusValue = "verified" | "rejected" | "revoked";

export interface CreationFlagsInfo {
  readonly: boolean;
  permissionlessExtension: boolean;
  raw?: number;
}

export interface BlockTimingInfo {
  currentBlock: bigint;
  currentBlockTime: number; // seconds or ms depending on node; use estimateExpiryTimestamp()
  blockDuration: number; // seconds per block
}

export interface StatementRecord {
  entityKey: Hex;
  owner: Hex;
  creator: Hex;
  createdAtBlock: bigint;
  expiresAtBlock: bigint;
  creationFlags: CreationFlagsInfo;
  role: string;
  category: string;
  jurisdiction: string;
  author: string;
  submitterAddr: Hex;
  ipfsHash: string;
  evidenceUrl?: string;
  evidenceMeta?: EvidenceLinkMeta;
  amendmentOf?: Hex;
  timestamp: number;
  content: string;
  expiresAtMs?: number;
  verificationStatus: VerificationStatusValue;
  latestVerification?: StatementVerificationRecord;
  latestOutcome?: PromiseUpdateRecord;
}

export interface StatementTickerItem {
  entityKey: Hex;
  content: string;
  author: string;
  role: string;
  timestamp: number;
}

export interface StatementVerificationRecord {
  entityKey: Hex;
  owner: Hex;
  expiresAtBlock: bigint;
  statementEntityKey: Hex;
  status: "verified" | "rejected";
  verifierAddr: Hex;
  timestamp: number;
  reason: string;
}

export interface PromiseUpdateRecord {
  entityKey: Hex;
  owner: Hex;
  expiresAtBlock: bigint;
  statementEntityKey: Hex;
  outcome: PromiseOutcomeId;
  verifierAddr: Hex;
  evidenceUrl: string;
  ipfsHash: string;
  timestamp: number;
  evidenceNote: string;
}

export interface VerificationQueryRecord {
  entityKey: Hex;
  owner: Hex;
  expiresAtBlock: bigint;
  role: string;
  walletAddress: Hex;
  proofType: string;
  ipfsHash: string;
  timestamp: number;
  durationDays: number;
  proof: string;
}

export interface UserVerificationRecord {
  entityKey: Hex;
  owner: Hex;
  expiresAtBlock: bigint;
  userWalletAddress: Hex;
  queryEntityKey?: Hex;
  role: string;
  status: UserVerificationStatusValue;
  verificationTier: string;
  verifierAddr: Hex;
  timestamp: number;
  durationDays: number;
  reason: string;
}

export interface MatchedVerificationQuery extends VerificationQueryRecord {
  status: "pending" | "verified" | "rejected" | "revoked";
  decision?: UserVerificationRecord;
  isLatest: boolean;
}

export interface PlatformUserRecord {
  walletAddress: Hex;
  role: string;
  verificationEntityKey: Hex;
  verificationTier: string;
  verifiedAt: number;
  expiresAtMs?: number;
  expiresAtBlock: bigint;
  rawStatus: UserVerificationStatusValue;
  lifecycleStatus: "active" | "expiring_soon" | "expired" | "revoked";
  verifierAddr: Hex;
  submissionCount: number;
}

const DEFAULT_CREATION_FLAGS = {
  readonly: true,
  permissionlessExtension: true,
} as const;

const PAGE_SIZE = 100;
const EXPIRING_SOON_MS = 14 * 24 * 60 * 60 * 1000;

let warnedMissingAllowlist = false;

function warnAllowlistIfUnconfigured(): void {
  if (warnedMissingAllowlist) return;
  if (getAuthorizedVerifiers().size === 0 && !isUnrestrictedDevMode()) {
    warnedMissingAllowlist = true;
    console.warn(
      "SECURITY: NEXT_PUBLIC_AUTHORIZED_VERIFIERS is not configured and NEXT_PUBLIC_ALLOW_UNRESTRICTED_VERIFIERS is not 'true'. External verification entities will be rejected as untrusted."
    );
  }
}

/**
 * Normalizes plain text without HTML-entity encoding (React safely escapes text nodes on render).
 * Strips null bytes and trims surrounding whitespace.
 */
export function normalizeText(input: string): string {
  return input.replace(/\0/g, "").replace(/\r\n/g, "\n").trim();
}

export function utf8ByteLength(input: string): number {
  return new TextEncoder().encode(input).length;
}

/**
 * Safely truncates a string so its UTF-8 byte length never exceeds maxBytes (default 128 for Arkiv str()).
 * Avoids splitting UTF-16 surrogate pairs.
 */
export function truncateUtf8Bytes(
  input: string,
  maxBytes: number = MAX_STRING_BYTES
): string {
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

function assertBytesBudget(content: string, label: string): void {
  const len = utf8ByteLength(content);
  if (len > MAX_BYTES_LENGTH) {
    throw new Error(
      `${label} exceeds Arkiv's maximum size of ${MAX_BYTES_LENGTH} bytes (got ${len} bytes).`
    );
  }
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

function normalizeCreationFlags(flags: unknown): CreationFlagsInfo {
  if (flags && typeof flags === "object") {
    const obj = flags as {
      readonly?: boolean;
      permissionlessExtension?: boolean;
      raw?: number;
    };
    return {
      readonly: Boolean(obj.readonly),
      permissionlessExtension: Boolean(obj.permissionlessExtension),
      raw: obj.raw,
    };
  }
  return { readonly: false, permissionlessExtension: false };
}

export function buildExpiration(days: number) {
  const clamped = Math.min(
    MAX_EXPIRY_DAYS,
    Math.max(1, Math.round(Number.isFinite(days) ? days : MAX_EXPIRY_DAYS))
  );
  return clamped >= MAX_EXPIRY_DAYS
    ? ExpirationTime.max()
    : ExpirationTime.fromDays(clamped);
}

/**
 * Estimates wall-clock expiry timestamp (ms) from an Arkiv `$expiresAt` block height
 * using live `getBlockTiming()` telemetry.
 */
export function estimateExpiryTimestamp(
  expiresAtBlock: bigint,
  timing?: BlockTimingInfo | null
): number | undefined {
  if (!timing || timing.blockDuration <= 0) return undefined;
  const blockTimeMs =
    timing.currentBlockTime > 1e12
      ? timing.currentBlockTime
      : timing.currentBlockTime * 1000;
  const deltaBlocks = Number(expiresAtBlock - timing.currentBlock);
  return blockTimeMs + deltaBlocks * timing.blockDuration * 1000;
}

/**
 * Keyset-paginated reader over `$key` ASC so concurrent writes never shift offsets.
 * Falls back safely if an entire page consists of schema-mismatched skipped entities.
 */
async function fetchAllRows<S extends Schema>(
  client: ArkivPublicClient,
  schema: S,
  whereExpr?: Expression,
  ownerFilter?: Hex
): Promise<FullRow<S>[]> {
  const allRows: FullRow<S>[] = [];
  let lastKey: Hex | null = null;
  let offsetFallback = 0;

  while (true) {
    let qb: any = client.select().from(schema);
    const filters: Expression[] = [];
    if (whereExpr) filters.push(whereExpr);
    if (lastKey) filters.push(gt("$key", key(lastKey)));
    if (filters.length > 0) {
      qb = qb.where(...filters);
    }
    if (ownerFilter) {
      qb = qb.ownedBy(ownerFilter);
    }
    qb = qb.orderBy(asc("$key")).limit(PAGE_SIZE);
    if (!lastKey && offsetFallback > 0) {
      qb = qb.offset(offsetFallback);
    }

    const page = await qb.fetch();
    if (page.entities.length > 0) {
      const typed = page.entities as FullRow<S>[];
      allRows.push(...typed);
      lastKey = (typed[typed.length - 1] as { $key: Hex }).$key;
      offsetFallback = 0;
    }

    const covered = page.entities.length + page.skipped;
    if (covered < PAGE_SIZE) {
      break;
    }

    if (page.entities.length === 0 && page.skipped > 0) {
      // Entire page was skipped: advance offset so loop terminates cleanly.
      offsetFallback += covered;
    }
  }

  return allRows;
}

function parseEvidenceMeta(hex?: Hex): EvidenceLinkMeta | undefined {
  const raw = decodeBytesValue(hex);
  if (!raw) return undefined;
  try {
    const parsed = JSON.parse(raw) as Partial<EvidenceLinkMeta>;
    if (!parsed || typeof parsed.url !== "string" || !parsed.url) return undefined;
    return {
      url: parsed.url,
      siteName: typeof parsed.siteName === "string" ? parsed.siteName : "",
      title: typeof parsed.title === "string" ? parsed.title : parsed.url,
      description:
        typeof parsed.description === "string" ? parsed.description : "",
      publishedAt:
        typeof parsed.publishedAt === "string" ? parsed.publishedAt : undefined,
      highlights: Array.isArray(parsed.highlights)
        ? parsed.highlights.filter((h): h is string => typeof h === "string")
        : [],
    };
  } catch {
    return undefined;
  }
}

function mapStatementRow(
  row: FullRow<typeof StatementSchema>,
  timing?: BlockTimingInfo | null
): StatementRecord {
  const evidenceMeta = parseEvidenceMeta(row.evidence_meta?.value);
  const evidenceUrl = evidenceMeta?.url || row.evidence_url?.value || undefined;
  return {
    entityKey: row.$key,
    owner: row.$owner,
    creator: row.$creator,
    createdAtBlock: row.$createdAt,
    expiresAtBlock: row.$expiresAt,
    creationFlags: normalizeCreationFlags(row.$creationFlags),
    role: row.role.value,
    category: row.category.value || "general",
    jurisdiction: row.jurisdiction.value || "",
    author: row.author.value,
    submitterAddr: row.submitter_addr.value,
    ipfsHash: row.ipfs_hash.value || "",
    evidenceUrl,
    evidenceMeta,
    amendmentOf: row.amendment_of?.value,
    timestamp: Number(row.timestamp.value),
    content: decodeBytesValue(row.content.value),
    expiresAtMs: estimateExpiryTimestamp(row.$expiresAt, timing),
    verificationStatus: "pending",
  };
}

function mapStatementVerificationRow(
  row: FullRow<typeof StatementVerificationSchema>
): StatementVerificationRecord {
  return {
    entityKey: row.$key,
    owner: row.$owner,
    expiresAtBlock: row.$expiresAt,
    statementEntityKey: row.statement_entity_key.value,
    status: row.status.value === "rejected" ? "rejected" : "verified",
    verifierAddr: row.verifier_addr.value,
    timestamp: Number(row.timestamp.value),
    reason: decodeBytesValue(row.verification_reason.value),
  };
}

function mapPromiseUpdateRow(
  row: FullRow<typeof PromiseUpdateSchema>
): PromiseUpdateRecord {
  const rawOutcome = row.outcome.value.toLowerCase();
  const outcome: PromiseOutcomeId = isValidOutcome(rawOutcome)
    ? rawOutcome
    : "in_progress";
  return {
    entityKey: row.$key,
    owner: row.$owner,
    expiresAtBlock: row.$expiresAt,
    statementEntityKey: row.statement_entity_key.value,
    outcome,
    verifierAddr: row.verifier_addr.value,
    evidenceUrl: row.evidence_url.value || "",
    ipfsHash: row.ipfs_hash.value || "",
    timestamp: Number(row.timestamp.value),
    evidenceNote: decodeBytesValue(row.evidence_note.value),
  };
}

function mapVerificationQueryRow(
  row: FullRow<typeof VerificationQuerySchema>
): VerificationQueryRecord {
  return {
    entityKey: row.$key,
    owner: row.$owner,
    expiresAtBlock: row.$expiresAt,
    role: row.role.value,
    walletAddress: row.wallet_address.value,
    proofType: row.proof_type.value || "text",
    ipfsHash: row.ipfs_hash.value || "",
    timestamp: Number(row.timestamp.value),
    durationDays: Number(row.duration_days.value),
    proof: decodeBytesValue(row.proof.value),
  };
}

function mapUserVerificationRow(
  row: FullRow<typeof UserVerificationSchema>
): UserVerificationRecord {
  const rawStatus = row.status.value.toLowerCase();
  const status: UserVerificationStatusValue =
    rawStatus === "rejected"
      ? "rejected"
      : rawStatus === "revoked"
      ? "revoked"
      : "verified";

  return {
    entityKey: row.$key,
    owner: row.$owner,
    expiresAtBlock: row.$expiresAt,
    userWalletAddress: row.user_wallet_address.value,
    queryEntityKey: row.query_entity_key?.value,
    role: row.role.value,
    status,
    verificationTier: row.verification_tier.value || "standard",
    verifierAddr: row.verifier_addr.value,
    timestamp: Number(row.timestamp.value),
    durationDays: Number(row.duration_days.value),
    reason: decodeBytesValue(row.verification_reason.value),
  };
}

// ----------------------------------------------------------------------
// Trust Checks & Pure Aggregation Reducers (Unit-Tested)
// ----------------------------------------------------------------------

export function isTrustedUserVerification(record: UserVerificationRecord): boolean {
  warnAllowlistIfUnconfigured();
  if (isUnrestrictedDevMode()) return true;
  return isAuthorizedRootVerifier(record.owner);
}

export function isTrustedStatementVerification(
  record: StatementVerificationRecord,
  allowedVerifiers: Set<string>
): boolean {
  warnAllowlistIfUnconfigured();
  if (isUnrestrictedDevMode()) return true;
  const owner = record.owner.toLowerCase().trim();
  if (!owner || !allowedVerifiers.has(owner)) return false;
  return true;
}

export function isTrustedPromiseUpdate(
  record: PromiseUpdateRecord,
  allowedVerifiers: Set<string>
): boolean {
  warnAllowlistIfUnconfigured();
  if (isUnrestrictedDevMode()) return true;
  const owner = record.owner.toLowerCase().trim();
  return Boolean(owner && allowedVerifiers.has(owner));
}

export function buildAllowedVerifierSet(
  userVerifications: UserVerificationRecord[],
  timing?: BlockTimingInfo | null,
  nowMs: number = Date.now()
): Set<string> {
  const allowed = new Set<string>(getAuthorizedVerifiers());
  const latestByWallet = new Map<string, UserVerificationRecord>();

  for (const record of userVerifications) {
    if (!isTrustedUserVerification(record)) continue;
    const wallet = record.userWalletAddress.toLowerCase().trim();
    if (!wallet) continue;
    const existing = latestByWallet.get(wallet);
    if (!existing || record.timestamp > existing.timestamp) {
      latestByWallet.set(wallet, record);
    }
  }

  for (const [wallet, latest] of latestByWallet.entries()) {
    const expiresAtMs = estimateExpiryTimestamp(latest.expiresAtBlock, timing);
    const isExpired = expiresAtMs !== undefined && expiresAtMs <= nowMs;
    if (
      latest.status === "verified" &&
      !isExpired &&
      isVerifierRole(latest.role)
    ) {
      allowed.add(wallet);
    }
  }

  return allowed;
}

export function buildStatementVerificationStatusMap(
  verifications: StatementVerificationRecord[],
  allowedVerifiers: Set<string>,
  submitterByStatement?: Map<string, string>
): Map<string, StatementVerificationRecord> {
  const latestByStatement = new Map<string, StatementVerificationRecord>();

  for (const verification of verifications) {
    if (!isTrustedStatementVerification(verification, allowedVerifiers)) {
      continue;
    }

    const stmtKey = verification.statementEntityKey.toLowerCase();
    const submitter = submitterByStatement?.get(stmtKey);
    if (submitter && !canVerifyStatement(verification.owner, submitter)) {
      continue;
    }

    const existing = latestByStatement.get(stmtKey);
    if (!existing || verification.timestamp > existing.timestamp) {
      latestByStatement.set(stmtKey, verification);
    }
  }

  return latestByStatement;
}

export function buildLatestPromiseOutcomeMap(
  updates: PromiseUpdateRecord[],
  allowedVerifiers: Set<string>
): Map<string, PromiseUpdateRecord> {
  const latestByStatement = new Map<string, PromiseUpdateRecord>();

  for (const update of updates) {
    if (!isTrustedPromiseUpdate(update, allowedVerifiers)) continue;
    const stmtKey = update.statementEntityKey.toLowerCase();
    const existing = latestByStatement.get(stmtKey);
    if (!existing || update.timestamp > existing.timestamp) {
      latestByStatement.set(stmtKey, update);
    }
  }

  return latestByStatement;
}

/**
 * Matches verification requests to root-verifier decisions.
 * - Tracks `isLatest` per `(wallet, role)` so multi-role applications aren't suppressed.
 * - Matches explicit `queryEntityKey` first; falls back to the closest `(wallet, role)` decision
 *   without failing on small client clock skew.
 */
export function matchVerificationQueries(
  queries: VerificationQueryRecord[],
  decisions: UserVerificationRecord[]
): MatchedVerificationQuery[] {
  const decisionByQueryKey = new Map<string, UserVerificationRecord>();
  const decisionsByWalletRole = new Map<string, UserVerificationRecord[]>();

  for (const decision of decisions) {
    if (decision.queryEntityKey) {
      const qk = decision.queryEntityKey.toLowerCase();
      const prev = decisionByQueryKey.get(qk);
      if (!prev || decision.timestamp > prev.timestamp) {
        decisionByQueryKey.set(qk, decision);
      }
    }
    const wrKey = `${decision.userWalletAddress.toLowerCase()}_${decision.role.toLowerCase()}`;
    const list = decisionsByWalletRole.get(wrKey) || [];
    list.push(decision);
    decisionsByWalletRole.set(wrKey, list);
  }

  // Sort each decision list newest-first
  for (const list of decisionsByWalletRole.values()) {
    list.sort((a, b) => b.timestamp - a.timestamp);
  }

  // Find latest query per (wallet, role)
  const latestQueryByWalletRole = new Map<string, Hex>();
  const sortedQueries = [...queries].sort((a, b) => b.timestamp - a.timestamp);

  for (const q of sortedQueries) {
    const wrKey = `${q.walletAddress.toLowerCase()}_${q.role.toLowerCase()}`;
    if (!latestQueryByWalletRole.has(wrKey)) {
      latestQueryByWalletRole.set(wrKey, q.entityKey);
    }
  }

  const CLOCK_SKEW_GRACE_MS = 5 * 60 * 1000;

  return sortedQueries.map((q) => {
    const wrKey = `${q.walletAddress.toLowerCase()}_${q.role.toLowerCase()}`;
    const isLatest = latestQueryByWalletRole.get(wrKey) === q.entityKey;

    let decision = decisionByQueryKey.get(q.entityKey.toLowerCase());
    if (!decision) {
      const candidates = decisionsByWalletRole.get(wrKey) || [];
      // For the latest query, allow a small clock-skew grace window
      const cutoff = isLatest
        ? q.timestamp - CLOCK_SKEW_GRACE_MS
        : q.timestamp;
      decision = candidates.find(
        (d) => !d.queryEntityKey && d.timestamp >= cutoff
      );
    }

    return {
      ...q,
      isLatest,
      decision,
      status: decision ? decision.status : "pending",
    };
  });
}

export function buildPlatformUsers(
  verifications: UserVerificationRecord[],
  statements: StatementRecord[],
  timing?: BlockTimingInfo | null,
  nowMs: number = Date.now()
): PlatformUserRecord[] {
  const latestByWalletRole = new Map<string, UserVerificationRecord>();
  for (const v of verifications) {
    const wallet = v.userWalletAddress.toLowerCase().trim();
    const role = v.role.toLowerCase().trim();
    if (!wallet || !role) continue;
    const keyStr = `${wallet}_${role}`;
    const existing = latestByWalletRole.get(keyStr);
    if (!existing || v.timestamp > existing.timestamp) {
      latestByWalletRole.set(keyStr, v);
    }
  }

  const submissionCounts = new Map<string, number>();
  for (const stmt of statements) {
    const addrLower = stmt.submitterAddr.toLowerCase().trim();
    submissionCounts.set(addrLower, (submissionCounts.get(addrLower) || 0) + 1);
  }

  const users: PlatformUserRecord[] = [];
  for (const latest of latestByWalletRole.values()) {
    const expiresAtMs = estimateExpiryTimestamp(latest.expiresAtBlock, timing);
    let lifecycleStatus: PlatformUserRecord["lifecycleStatus"];
    if (latest.status === "revoked" || latest.status === "rejected") {
      lifecycleStatus = "revoked";
    } else if (expiresAtMs !== undefined && expiresAtMs <= nowMs) {
      lifecycleStatus = "expired";
    } else if (
      expiresAtMs !== undefined &&
      expiresAtMs - nowMs <= EXPIRING_SOON_MS
    ) {
      lifecycleStatus = "expiring_soon";
    } else {
      lifecycleStatus = "active";
    }

    users.push({
      walletAddress: latest.userWalletAddress,
      role: latest.role.toLowerCase(),
      verificationEntityKey: latest.entityKey,
      verificationTier: latest.verificationTier,
      verifiedAt: latest.timestamp,
      expiresAtMs,
      expiresAtBlock: latest.expiresAtBlock,
      rawStatus: latest.status,
      lifecycleStatus,
      verifierAddr: latest.verifierAddr,
      submissionCount:
        submissionCounts.get(latest.userWalletAddress.toLowerCase().trim()) || 0,
    });
  }

  return users.sort((a, b) => b.verifiedAt - a.verifiedAt);
}

export function computeVerificationDurationDays(
  statementExpiresAtMs?: number
): number {
  if (!statementExpiresAtMs || !Number.isFinite(statementExpiresAtMs)) {
    return MAX_EXPIRY_DAYS;
  }
  const remainingMs = statementExpiresAtMs - Date.now();
  if (remainingMs <= 0) {
    return 90;
  }
  const remainingDays = Math.ceil(remainingMs / 86400000);
  return Math.min(MAX_EXPIRY_DAYS, Math.max(90, remainingDays));
}

// ----------------------------------------------------------------------
// Read Operations (Optimized for @arkiv-network/sdk v1.0.1)
// ----------------------------------------------------------------------

export async function getBlockTimingSafe(
  client: ArkivPublicClient
): Promise<BlockTimingInfo | null> {
  try {
    return await client.getBlockTiming();
  } catch (e) {
    console.warn("Could not fetch Arkiv block timing:", e);
    return null;
  }
}

export async function getStatementCount(
  client: ArkivPublicClient
): Promise<number> {
  try {
    const count = await client.count().from(StatementSchema).fetch();
    return Number(count);
  } catch (e) {
    console.warn("Count query failed:", e);
    return 0;
  }
}

/**
 * Lightweight projected ticker query (only fetches top N rows, sorted server-side).
 */
export async function getTickerStatements(
  client: ArkivPublicClient,
  limitCount: number = 5
): Promise<StatementTickerItem[]> {
  const page = await client
    .select({
      $key: true,
      content: true,
      author: true,
      role: true,
      timestamp: true,
    })
    .from(StatementSchema)
    .orderBy(desc("timestamp"))
    .limit(Math.min(100, Math.max(1, limitCount)))
    .fetch();

  return page.entities.map((row) => ({
    entityKey: row.$key,
    content: decodeBytesValue(row.content.value),
    author: row.author.value,
    role: row.role.value,
    timestamp: Number(row.timestamp.value),
  }));
}

/**
 * O(1) lookup for a single statement entity by its 32-byte key.
 */
export async function getStatementByKey(
  client: ArkivPublicClient,
  entityKey: string,
  timing?: BlockTimingInfo | null
): Promise<StatementRecord | null> {
  if (!isHex(entityKey) || entityKey.length !== 66) return null;
  try {
    const row = await client.getEntity(entityKey as Hex, StatementSchema);
    return mapStatementRow(row, timing);
  } catch (e) {
    if (e instanceof Error && e.name === "NoEntityFoundError") {
      return null;
    }
    throw e;
  }
}

export async function getAllStatements(
  client: ArkivPublicClient,
  timing?: BlockTimingInfo | null
): Promise<StatementRecord[]> {
  const rows = await fetchAllRows(client, StatementSchema);
  return rows
    .map((row) => mapStatementRow(row, timing))
    .sort((a, b) => b.timestamp - a.timestamp);
}

export async function getStatementsBySubmitter(
  client: ArkivPublicClient,
  submitterAddress: string,
  timing?: BlockTimingInfo | null
): Promise<StatementRecord[]> {
  if (!isAddress(submitterAddress)) return [];
  const rows = await fetchAllRows(
    client,
    StatementSchema,
    eq("submitter_addr", addr(submitterAddress))
  );
  return rows
    .map((row) => mapStatementRow(row, timing))
    .sort((a, b) => b.timestamp - a.timestamp);
}

export async function getStatementAmendments(
  client: ArkivPublicClient,
  parentEntityKey: string,
  timing?: BlockTimingInfo | null
): Promise<StatementRecord[]> {
  if (!isHex(parentEntityKey) || parentEntityKey.length !== 66) return [];
  const rows = await fetchAllRows(
    client,
    StatementSchema,
    eq("amendment_of", key(parentEntityKey as Hex))
  );
  return rows
    .map((row) => mapStatementRow(row, timing))
    .sort((a, b) => b.timestamp - a.timestamp);
}

export async function getAllStatementVerifications(
  client: ArkivPublicClient
): Promise<StatementVerificationRecord[]> {
  const rows = await fetchAllRows(client, StatementVerificationSchema);
  return rows
    .map(mapStatementVerificationRow)
    .sort((a, b) => b.timestamp - a.timestamp);
}

export async function getStatementVerificationsByKey(
  client: ArkivPublicClient,
  statementEntityKey: string
): Promise<StatementVerificationRecord[]> {
  if (!isHex(statementEntityKey) || statementEntityKey.length !== 66) return [];
  const rows = await fetchAllRows(
    client,
    StatementVerificationSchema,
    eq("statement_entity_key", key(statementEntityKey as Hex))
  );
  return rows
    .map(mapStatementVerificationRow)
    .sort((a, b) => b.timestamp - a.timestamp);
}

export async function getAllPromiseUpdates(
  client: ArkivPublicClient
): Promise<PromiseUpdateRecord[]> {
  const rows = await fetchAllRows(client, PromiseUpdateSchema);
  return rows.map(mapPromiseUpdateRow).sort((a, b) => b.timestamp - a.timestamp);
}

export async function getPromiseUpdatesByKey(
  client: ArkivPublicClient,
  statementEntityKey: string
): Promise<PromiseUpdateRecord[]> {
  if (!isHex(statementEntityKey) || statementEntityKey.length !== 66) return [];
  const rows = await fetchAllRows(
    client,
    PromiseUpdateSchema,
    eq("statement_entity_key", key(statementEntityKey as Hex))
  );
  return rows.map(mapPromiseUpdateRow).sort((a, b) => b.timestamp - a.timestamp);
}

export async function getVerificationQueries(
  client: ArkivPublicClient,
  walletAddress?: string
): Promise<VerificationQueryRecord[]> {
  const whereExpr =
    walletAddress && isAddress(walletAddress)
      ? eq("wallet_address", addr(walletAddress))
      : undefined;
  const rows = await fetchAllRows(client, VerificationQuerySchema, whereExpr);
  return rows
    .map(mapVerificationQueryRow)
    .sort((a, b) => b.timestamp - a.timestamp);
}

/**
 * Fetches user verification records.
 * When `trustedOnly` is true (default), pushes the root-verifier `$owner` filter directly
 * into the Arkiv node query so untrusted spam wallets can never pollute pagination.
 */
export async function getUserVerifications(
  client: ArkivPublicClient,
  options: {
    walletAddress?: string;
    status?: UserVerificationStatusValue;
    trustedOnly?: boolean;
  } = {}
): Promise<UserVerificationRecord[]> {
  const { walletAddress, status, trustedOnly = true } = options;
  const filters: Expression[] = [];

  if (walletAddress && isAddress(walletAddress)) {
    filters.push(eq("user_wallet_address", addr(walletAddress)));
  }
  if (status) {
    filters.push(eq("status", status));
  }

  let ownerFilter: Hex | undefined;
  if (trustedOnly && !isUnrestrictedDevMode()) {
    const roots = Array.from(getAuthorizedVerifiers()) as Hex[];
    if (roots.length === 0) {
      warnAllowlistIfUnconfigured();
      return [];
    }
    if (roots.length === 1) {
      ownerFilter = roots[0];
    } else {
      filters.push(or(...roots.map((r) => eq("$owner", addr(r)))));
    }
  }

  const allRows: FullRow<typeof UserVerificationSchema>[] = [];
  let lastKey: Hex | null = null;
  let offsetFallback = 0;

  while (true) {
    let qb: any = client.select().from(UserVerificationSchema);
    const pageFilters = [...filters];
    if (lastKey) pageFilters.push(gt("$key", key(lastKey)));
    if (pageFilters.length > 0) {
      qb = qb.where(...pageFilters);
    }
    if (ownerFilter) {
      qb = qb.ownedBy(ownerFilter);
    }
    qb = qb.orderBy(asc("$key")).limit(PAGE_SIZE);
    if (!lastKey && offsetFallback > 0) {
      qb = qb.offset(offsetFallback);
    }
    const page = await qb.fetch();
    if (page.entities.length > 0) {
      const typed = page.entities as FullRow<typeof UserVerificationSchema>[];
      allRows.push(...typed);
      lastKey = (typed[typed.length - 1] as { $key: Hex }).$key;
      offsetFallback = 0;
    }
    const covered = page.entities.length + page.skipped;
    if (covered < PAGE_SIZE) break;
    if (page.entities.length === 0 && page.skipped > 0) {
      offsetFallback += covered;
    }
  }

  const records = allRows
    .map(mapUserVerificationRow)
    .sort((a, b) => b.timestamp - a.timestamp);

  return trustedOnly ? records.filter(isTrustedUserVerification) : records;
}

export async function getAuthorizedStatementVerifiers(
  client: ArkivPublicClient,
  timing?: BlockTimingInfo | null
): Promise<Set<string>> {
  const userVerifications = await getUserVerifications(client, {
    trustedOnly: true,
  });
  return buildAllowedVerifierSet(userVerifications, timing);
}

/**
 * Enriches statement records with their latest trusted verification decision,
 * latest trusted promise outcome update, and estimated expiry timestamp.
 */
export function enrichStatements(
  statements: StatementRecord[],
  verifications: StatementVerificationRecord[],
  outcomes: PromiseUpdateRecord[],
  allowedVerifiers: Set<string>,
  timing?: BlockTimingInfo | null
): StatementRecord[] {
  const submitterByStatement = new Map<string, string>();
  for (const stmt of statements) {
    submitterByStatement.set(stmt.entityKey.toLowerCase(), stmt.submitterAddr);
  }

  const verificationMap = buildStatementVerificationStatusMap(
    verifications,
    allowedVerifiers,
    submitterByStatement
  );
  const outcomeMap = buildLatestPromiseOutcomeMap(outcomes, allowedVerifiers);

  return statements.map((stmt) => {
    const keyLower = stmt.entityKey.toLowerCase();
    const latestVerification = verificationMap.get(keyLower);
    const latestOutcome = outcomeMap.get(keyLower);
    return {
      ...stmt,
      expiresAtMs:
        stmt.expiresAtMs ?? estimateExpiryTimestamp(stmt.expiresAtBlock, timing),
      verificationStatus: latestVerification ? latestVerification.status : "pending",
      latestVerification,
      latestOutcome,
    };
  });
}

// ----------------------------------------------------------------------
// Write Operations (Arkiv v2 — readonly + permissionlessExtension)
// ----------------------------------------------------------------------

export interface SubmitStatementInput {
  content: string;
  role: string;
  expiryDays: number;
  author: string;
  category?: string;
  jurisdiction?: string;
  ipfsHash?: string;
  evidenceUrl?: string;
  evidenceMeta?: EvidenceLinkMeta;
  amendmentOf?: string;
}

export async function submitStatement(
  client: ArkivWalletClient,
  input: SubmitStatementInput
): Promise<{ entityKey: Hex; txHash: Hex; expiresAt: bigint }> {
  validateStatementInput(input.role, input.expiryDays);
  if (!client.account) {
    throw new Error("WalletClient account is missing for submitStatement.");
  }

  const normalizedContent = normalizeText(input.content);
  if (!normalizedContent) {
    throw new Error("Statement content cannot be empty.");
  }
  assertBytesBudget(normalizedContent, "Statement");

  const normalizedAuthor = truncateUtf8Bytes(normalizeText(input.author));
  if (!normalizedAuthor) {
    throw new Error("Author name cannot be empty.");
  }

  const category: StatementCategoryId =
    input.category && isValidCategory(input.category)
      ? (input.category.toLowerCase() as StatementCategoryId)
      : "general";
  const jurisdiction = truncateUtf8Bytes(
    normalizeText(input.jurisdiction || "")
  );
  const safeIpfsHash = truncateUtf8Bytes(normalizeText(input.ipfsHash || ""));
  const amendmentKey =
    input.amendmentOf &&
    isHex(input.amendmentOf) &&
    input.amendmentOf.length === 66
      ? key(input.amendmentOf as Hex)
      : undefined;

  const values: any = {
    role: input.role.toLowerCase(),
    category,
    jurisdiction,
    author: normalizedAuthor,
    submitter_addr: addr(client.account.address),
    ipfs_hash: safeIpfsHash,
    timestamp: u64(Date.now()),
    content: bytes(stringToBytes(normalizedContent)),
  };
  if (amendmentKey) {
    values.amendment_of = amendmentKey;
  }
  const cleanEvidenceUrl = normalizeText(
    input.evidenceMeta?.url || input.evidenceUrl || ""
  );
  if (cleanEvidenceUrl) {
    values.evidence_url = truncateUtf8Bytes(cleanEvidenceUrl);
    const metaPayload: EvidenceLinkMeta = {
      url: cleanEvidenceUrl,
      siteName: normalizeText(input.evidenceMeta?.siteName || "").slice(0, 80),
      title: normalizeText(input.evidenceMeta?.title || cleanEvidenceUrl).slice(
        0,
        200
      ),
      description: normalizeText(input.evidenceMeta?.description || "").slice(
        0,
        400
      ),
      publishedAt: input.evidenceMeta?.publishedAt
        ? normalizeText(input.evidenceMeta.publishedAt).slice(0, 64)
        : undefined,
      highlights: (input.evidenceMeta?.highlights || [])
        .map((h) => normalizeText(h).slice(0, 240))
        .filter(Boolean)
        .slice(0, 4),
    };
    const encoded = JSON.stringify(metaPayload);
    if (utf8ByteLength(encoded) <= 8192) {
      values.evidence_meta = bytes(stringToBytes(encoded));
    }
  }

  const { entityKey, txHash, expiresAt } = await client.createEntity(
    StatementSchema,
    values,
    {
      expiration: buildExpiration(input.expiryDays),
      flags: DEFAULT_CREATION_FLAGS,
    }
  );

  return { entityKey, txHash, expiresAt };
}

export interface CreateStatementVerificationInput {
  statementEntityKey: string;
  submitterAddr?: string;
  status: "verified" | "rejected";
  reason: string;
  durationDays?: number;
}

export async function createStatementVerification(
  client: ArkivWalletClient,
  input: CreateStatementVerificationInput
): Promise<{ entityKey: Hex; txHash: Hex; expiresAt: bigint }> {
  if (!client.account) {
    throw new Error(
      "WalletClient account is missing for createStatementVerification."
    );
  }
  if (
    !isHex(input.statementEntityKey) ||
    input.statementEntityKey.length !== 66
  ) {
    throw new Error("Invalid statement entity key format.");
  }
  if (
    input.submitterAddr &&
    !canVerifyStatement(client.account.address, input.submitterAddr)
  ) {
    throw new Error("Self-verification is not permitted.");
  }

  const reason = normalizeText(input.reason);
  if (!reason) throw new Error("Verification reason cannot be empty.");
  assertBytesBudget(reason, "Verification reason");

  const { entityKey, txHash, expiresAt } = await client.createEntity(
    StatementVerificationSchema,
    {
      statement_entity_key: key(input.statementEntityKey as Hex),
      status: input.status,
      verifier_addr: addr(client.account.address),
      timestamp: u64(Date.now()),
      verification_reason: bytes(stringToBytes(reason)),
    },
    {
      expiration: buildExpiration(input.durationDays ?? MAX_EXPIRY_DAYS),
      flags: DEFAULT_CREATION_FLAGS,
    }
  );

  return { entityKey, txHash, expiresAt };
}

export async function batchCreateStatementVerifications(
  client: ArkivWalletClient,
  items: CreateStatementVerificationInput[]
): Promise<{ txHash: Hex; createdEntities: Hex[] }> {
  if (!client.account) {
    throw new Error("WalletClient account is missing for batch verification.");
  }
  const verifierAddress = client.account.address;

  const validItems = items.filter((item) => {
    if (!isHex(item.statementEntityKey) || item.statementEntityKey.length !== 66) {
      return false;
    }
    if (
      item.submitterAddr &&
      !canVerifyStatement(verifierAddress, item.submitterAddr)
    ) {
      return false;
    }
    return Boolean(normalizeText(item.reason));
  });

  if (validItems.length === 0) {
    throw new Error("No eligible statements to verify in this batch.");
  }

  const now = Date.now();
  const result = await client.executeBatch({
    creates: validItems.map((item) => ({
      schema: StatementVerificationSchema,
      values: {
        statement_entity_key: key(item.statementEntityKey as Hex),
        status: item.status,
        verifier_addr: addr(verifierAddress),
        timestamp: u64(now),
        verification_reason: bytes(stringToBytes(normalizeText(item.reason))),
      },
      expiration: buildExpiration(item.durationDays ?? MAX_EXPIRY_DAYS),
      flags: DEFAULT_CREATION_FLAGS,
    })),
  });

  return { txHash: result.txHash, createdEntities: result.createdEntities };
}

export interface CreatePromiseUpdateInput {
  statementEntityKey: string;
  outcome: PromiseOutcomeId;
  evidenceNote: string;
  evidenceUrl?: string;
  ipfsHash?: string;
  durationDays?: number;
}

export async function createPromiseUpdate(
  client: ArkivWalletClient,
  input: CreatePromiseUpdateInput
): Promise<{ entityKey: Hex; txHash: Hex; expiresAt: bigint }> {
  if (!client.account) {
    throw new Error("WalletClient account is missing for createPromiseUpdate.");
  }
  if (
    !isHex(input.statementEntityKey) ||
    input.statementEntityKey.length !== 66
  ) {
    throw new Error("Invalid statement entity key format.");
  }
  if (!isValidOutcome(input.outcome)) {
    throw new Error(`Invalid outcome status: ${input.outcome}`);
  }

  const note = normalizeText(input.evidenceNote);
  if (!note) throw new Error("Evidence note cannot be empty.");
  assertBytesBudget(note, "Evidence note");

  const evidenceUrl = truncateUtf8Bytes(
    normalizeText(input.evidenceUrl || "")
  );
  const ipfsHash = truncateUtf8Bytes(normalizeText(input.ipfsHash || ""));

  const { entityKey, txHash, expiresAt } = await client.createEntity(
    PromiseUpdateSchema,
    {
      statement_entity_key: key(input.statementEntityKey as Hex),
      outcome: input.outcome,
      verifier_addr: addr(client.account.address),
      evidence_url: evidenceUrl,
      ipfs_hash: ipfsHash,
      timestamp: u64(Date.now()),
      evidence_note: bytes(stringToBytes(note)),
    },
    {
      expiration: buildExpiration(input.durationDays ?? MAX_EXPIRY_DAYS),
      flags: DEFAULT_CREATION_FLAGS,
    }
  );

  return { entityKey, txHash, expiresAt };
}

export interface SubmitVerificationQueryInput {
  walletAddress: string;
  role: string;
  durationDays: number;
  proofType: "text" | "link" | "file";
  proofText: string;
  proofIpfsHash?: string;
}

export async function submitVerificationQuery(
  client: ArkivWalletClient,
  input: SubmitVerificationQueryInput
): Promise<{ entityKey: Hex; txHash: Hex; expiresAt: bigint }> {
  if (input.durationDays < 30 || input.durationDays > MAX_EXPIRY_DAYS) {
    throw new Error(
      `Duration must be between 30 and ${MAX_EXPIRY_DAYS} days.`
    );
  }
  const proof = normalizeText(
    input.proofText || `Role verification request for ${input.role}`
  );
  assertBytesBudget(proof, "Verification proof");

  const safeIpfsHash = truncateUtf8Bytes(
    normalizeText(input.proofIpfsHash || "")
  );

  const { entityKey, txHash, expiresAt } = await client.createEntity(
    VerificationQuerySchema,
    {
      role: input.role.toLowerCase(),
      wallet_address: addr(input.walletAddress),
      proof_type: input.proofType,
      ipfs_hash: safeIpfsHash,
      timestamp: u64(Date.now()),
      duration_days: i32(Math.round(input.durationDays)),
      proof: bytes(stringToBytes(proof)),
    },
    {
      expiration: buildExpiration(input.durationDays),
      flags: DEFAULT_CREATION_FLAGS,
    }
  );

  return { entityKey, txHash, expiresAt };
}

export interface CreateUserVerificationInput {
  userWalletAddress: string;
  queryEntityKey?: string;
  role: string;
  status: UserVerificationStatusValue;
  reason: string;
  durationDays?: number;
  verificationTier?: string;
}

export async function createUserVerification(
  client: ArkivWalletClient,
  input: CreateUserVerificationInput
): Promise<{ entityKey: Hex; txHash: Hex; expiresAt: bigint }> {
  if (!client.account) {
    throw new Error(
      "WalletClient account is missing for createUserVerification."
    );
  }
  if (!isAddress(input.userWalletAddress)) {
    throw new Error("Invalid user wallet address.");
  }

  const reason = normalizeText(input.reason);
  if (!reason) throw new Error("Decision reason cannot be empty.");
  assertBytesBudget(reason, "Decision reason");

  const clampedDuration = Math.min(
    MAX_EXPIRY_DAYS,
    Math.max(
      30,
      Math.round(
        Number.isFinite(input.durationDays)
          ? (input.durationDays as number)
          : MAX_EXPIRY_DAYS
      )
    )
  );
  const tierValue = truncateUtf8Bytes(
    normalizeText(input.verificationTier || "standard") || "standard"
  );

  const values: any = {
    user_wallet_address: addr(input.userWalletAddress),
    role: input.role.toLowerCase(),
    status: input.status,
    verification_tier: tierValue,
    verifier_addr: addr(client.account.address),
    timestamp: u64(Date.now()),
    duration_days: i32(clampedDuration),
    verification_reason: bytes(stringToBytes(reason)),
  };
  if (
    input.queryEntityKey &&
    isHex(input.queryEntityKey) &&
    input.queryEntityKey.length === 66
  ) {
    values.query_entity_key = key(input.queryEntityKey as Hex);
  }

  const { entityKey, txHash, expiresAt } = await client.createEntity(
    UserVerificationSchema,
    values,
    {
      expiration: buildExpiration(clampedDuration),
      flags: DEFAULT_CREATION_FLAGS,
    }
  );

  return { entityKey, txHash, expiresAt };
}

export async function batchCreateUserVerifications(
  client: ArkivWalletClient,
  items: CreateUserVerificationInput[]
): Promise<{ txHash: Hex; createdEntities: Hex[] }> {
  if (!client.account) {
    throw new Error("WalletClient account is missing for batch verification.");
  }
  const verifierAddress = client.account.address;
  const now = Date.now();

  if (items.length === 0) {
    throw new Error("No verification requests selected.");
  }

  const result = await client.executeBatch({
    creates: items.map((item) => {
      const clampedDuration = Math.min(
        MAX_EXPIRY_DAYS,
        Math.max(
          30,
          Math.round(
            Number.isFinite(item.durationDays)
              ? (item.durationDays as number)
              : MAX_EXPIRY_DAYS
          )
        )
      );
      const values: any = {
        user_wallet_address: addr(item.userWalletAddress),
        role: item.role.toLowerCase(),
        status: item.status,
        verification_tier: truncateUtf8Bytes(
          normalizeText(item.verificationTier || "standard") || "standard"
        ),
        verifier_addr: addr(verifierAddress),
        timestamp: u64(now),
        duration_days: i32(clampedDuration),
        verification_reason: bytes(stringToBytes(normalizeText(item.reason))),
      };
      if (
        item.queryEntityKey &&
        isHex(item.queryEntityKey) &&
        item.queryEntityKey.length === 66
      ) {
        values.query_entity_key = key(item.queryEntityKey as Hex);
      }

      return {
        schema: UserVerificationSchema,
        values,
        expiration: buildExpiration(clampedDuration),
        flags: DEFAULT_CREATION_FLAGS,
      };
    }),
  });

  return { txHash: result.txHash, createdEntities: result.createdEntities };
}

/**
 * Permissionlessly extends any CivicCommit v2 entity's expiry (up to +182 days from now).
 */
export async function extendRecordExpiry(
  client: ArkivWalletClient,
  entityKey: string,
  durationDays: number = MAX_EXPIRY_DAYS
): Promise<{ entityKey: Hex; txHash: Hex; expiresAt: bigint }> {
  if (!isHex(entityKey) || entityKey.length !== 66) {
    throw new Error("Invalid entity key format.");
  }
  return client.extendEntity({
    entityKey: entityKey as Hex,
    expiration: buildExpiration(durationDays),
  });
}
