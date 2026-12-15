import {
  addr,
  bytes,
  defineSchema,
  i32,
  key,
  str,
  u64,
} from "@arkiv-network/sdk/schema";

export const StatementSchema = defineSchema("civiccommit.statement", {
  role: str().indexed(),
  author: str(),
  submitter_addr: addr().indexed(),
  ipfs_hash: str().default(""),
  timestamp: u64().indexed(),
  expiry: u64().indexed(),
  content: bytes(),
});

export const StatementVerificationSchema = defineSchema(
  "civiccommit.statement_verification",
  {
    statement_entity_key: key().indexed(),
    status: str().indexed(),
    verifier_addr: addr().indexed(),
    timestamp: u64().indexed(),
    verified_on: u64(),
    verification_reason: bytes(),
  }
);

export const VerificationQuerySchema = defineSchema(
  "civiccommit.verification_query",
  {
    role: str().indexed(),
    wallet_address: addr().indexed(),
    ipfs_hash: str().default(""),
    status: str().indexed().default("pending"),
    timestamp: u64().indexed(),
    expiry: u64(),
    duration_days: i32(),
    proof: bytes(),
  }
);

export const UserVerificationSchema = defineSchema(
  "civiccommit.user_verification",
  {
    user_wallet_address: addr().indexed(),
    role: str().indexed(),
    status: str().indexed(),
    verification_tier: str().default("standard"),
    verifier_addr: addr().indexed(),
    timestamp: u64().indexed(),
    verified_on: u64(),
    expiry: u64(),
    duration_days: i32(),
    verification_reason: bytes(),
  }
);
