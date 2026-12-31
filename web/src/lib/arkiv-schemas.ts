import {
  addr,
  bytes,
  defineSchema,
  i32,
  key,
  str,
  u64,
} from "@arkiv-network/sdk/schema";

/**
 * CivicCommit v2 Arkiv Schemas (Rabdi Testnet).
 *
 * Design notes for @arkiv-network/sdk v1.0.1:
 * - Only columns used in `.where(...)` are marked `.indexed()` to minimize state overhead.
 * - Entity lifetime / expiry uses Arkiv's native `$expiresAt` system field rather than
 *   duplicating an expiry timestamp column, so `extendEntity()` renewals take effect everywhere.
 * - String columns are capped at 128 UTF-8 bytes; bytes columns at 128 KiB.
 * - All v2 records are created with `flags: { readonly: true, permissionlessExtension: true }`,
 *   locking content against mutation while allowing anyone to sponsor TTL extensions.
 */

export const StatementSchema = defineSchema("civiccommit.v2.statement", {
  role: str().indexed(),
  category: str().indexed().default("general"),
  jurisdiction: str().indexed().default(""),
  author: str(),
  submitter_addr: addr().indexed(),
  ipfs_hash: str().default(""),
  evidence_url: str().optional(),
  evidence_meta: bytes().optional(),
  amendment_of: key().indexed().optional(),
  timestamp: u64().indexed(),
  content: bytes(),
});

export const StatementVerificationSchema = defineSchema(
  "civiccommit.v2.statement_verification",
  {
    statement_entity_key: key().indexed(),
    status: str().indexed(),
    verifier_addr: addr().indexed(),
    timestamp: u64().indexed(),
    verification_reason: bytes(),
  }
);

export const PromiseUpdateSchema = defineSchema("civiccommit.v2.promise_update", {
  statement_entity_key: key().indexed(),
  outcome: str().indexed(),
  verifier_addr: addr().indexed(),
  evidence_url: str().default(""),
  ipfs_hash: str().default(""),
  timestamp: u64().indexed(),
  evidence_note: bytes(),
});

export const VerificationQuerySchema = defineSchema(
  "civiccommit.v2.verification_query",
  {
    role: str().indexed(),
    wallet_address: addr().indexed(),
    proof_type: str().default("text"),
    ipfs_hash: str().default(""),
    timestamp: u64().indexed(),
    duration_days: i32(),
    proof: bytes(),
  }
);

export const UserVerificationSchema = defineSchema(
  "civiccommit.v2.user_verification",
  {
    user_wallet_address: addr().indexed(),
    query_entity_key: key().indexed().optional(),
    role: str().indexed(),
    status: str().indexed(),
    verification_tier: str().default("standard"),
    verifier_addr: addr().indexed(),
    timestamp: u64().indexed(),
    duration_days: i32(),
    verification_reason: bytes(),
  }
);
