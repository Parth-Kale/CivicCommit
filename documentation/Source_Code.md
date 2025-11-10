# CivicCommit Functions Reference Guide

## Table of Contents

1. [Overview](#overview)
2. [Data Submission Functions](#data-submission-functions)
3. [Query Functions](#query-functions)
4. [Filtering Functions](#filtering-functions)
5. [Sorting Functions](#sorting-functions)
6. [Helper Functions](#helper-functions)

---

## Overview

This document provides comprehensive documentation for all functions in the CivicCommit system. The functions are built on top of the Golem Base SDK and provide a high-level API for managing political statements, statement verifications, user verification queries, and user verifications on the blockchain.

### Key Concepts

- **Entity**: Immutable blockchain data unit with metadata annotations
- **Statement Entity**: Political commitment submitted by users
- **Statement Verification Entity**: Verification record for a specific statement (created by verifiers)
- **Verification Query Entity**: Role verification request (submitted by users)
- **User Verification Entity**: User role verification record (created by verifiers)
- **Annotations**: Key-value metadata attached to entities (string or numeric)
- **BTL**: Block Time to Live - determines entity lifespan on blockchain

---

## Data Submission Functions

### `submitStatement()`

**Purpose**: Creates a new political statement entity on the Golem Base blockchain.

**Signature**:
```typescript
async function submitStatement(
  client: GolemBaseClient,
  statementText: string,
  role: string,
  expiryDays: number,
  author: string,
  ipfsHash?: string
): Promise<CreateEntityReceipt[]>
```

**Parameters**:

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `client` | `GolemBaseClient` | ✓ | Initialized Golem Base SDK client |
| `statementText` | `string` | ✓ | The political commitment text (will be sanitized) |
| `role` | `string` | ✓ | Submitter's role (must be from `VALID_ROLE_IDS`) |
| `expiryDays` | `number` | ✓ | Days until statement expires (role-dependent minimum) |
| `author` | `string` | ✓ | Display name or identifier for the submitter |
| `ipfsHash` | `string` | ✗ | Optional IPFS hash for supporting documents |

**Returns**: 
```typescript
Promise<CreateEntityReceipt[]>
```
Array of receipts containing:
- `entityKey`: Unique 32-byte hex identifier
- `blockNumber`: Block number where entity was created
- `transactionHash`: Blockchain transaction hash

**Process Flow**:
1. **Input Validation**: Validates role against `VALID_ROLE_IDS` and checks expiry meets role requirements
2. **BTL Calculation**: `btl = expiryDays × 1440 × 30`
   - 1440 minutes per day
   - 30 blocks per minute (1 block = 2 seconds)
3. **Sanitization**: Cleans input text with DOMPurify to prevent XSS
4. **Annotation Creation**: Creates string and numeric annotations:
   - **String**: project, type, role, submitter_addr, author, verification_status, ipfs_hash
   - **Numeric**: timestamp, expiry
5. **Blockchain Submission**: Calls `client.createEntities()` with encoded data

**Initial State**:
- `verification_status`: `"pending"`
- No verification information yet (separate entity will be created by verifier)

**Example Usage**:
```typescript
import { createClient } from "golem-base-sdk";
import { submitStatement } from "./golem-operations";

const client = createClient({
  privateKey: process.env.PRIVATE_KEY,
  networkUrl: process.env.NETWORK_URL
});

const receipts = await submitStatement(
  client,
  "I commit to reducing carbon emissions by 50% by 2030",
  "politician",
  90, // 90 days expiry
  "Jane Doe",
  "QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG" // Optional IPFS hash
);

console.log("Statement created with Entity Key:", receipts[0].entityKey);
console.log("Transaction Hash:", receipts[0].transactionHash);
```

**Throws**:
- `Error`: If role is invalid
- `Error`: If expiry days doesn't meet role minimum
- `Error`: If blockchain transaction fails

**Notes**:
- Statement text is automatically sanitized for security
- Entity owner is automatically set to connected wallet address
- All entities start in "pending" verification status
- BTL ensures automatic expiry after specified days
- Verification is handled separately via `createStatementVerification()`

---

### `createStatementVerification()`

**Purpose**: Creates a verification entity for a specific statement (called by verifier).

**Signature**:
```typescript
async function createStatementVerification(
  client: GolemBaseClient,
  statementEntityKey: string,
  status: 'verified' | 'rejected',
  reason: string
): Promise<CreateEntityReceipt[]>
```

**Parameters**:

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `client` | `GolemBaseClient` | ✓ | Initialized Golem Base SDK client |
| `statementEntityKey` | `string` | ✓ | Entity key of the statement being verified |
| `status` | `'verified' \| 'rejected'` | ✓ | Verification decision |
| `reason` | `string` | ✓ | Explanation for the verification decision |

**Returns**: 
```typescript
Promise<CreateEntityReceipt[]>
```

**Process Flow**:
1. Sanitizes the reason text
2. Calculates BTL (default 90 days for verification records)
3. Creates a new entity with type `"statement_verification"`
4. Links to original statement via `statement_entity_key` annotation
5. Records verifier address, status, and reason
6. Submits to blockchain as separate entity

**Created Annotations**:
```typescript
{
  stringAnnotations: {
    project: "CivicCommit",
    type: "statement_verification",
    statement_entity_key: "0x1234...",  // Links to statement
    status: "verified" | "rejected",
    verifier_addr: "0xVerifier...",
    verification_reason: "Reason text"
  },
  numericAnnotations: {
    timestamp: Date.now(),
    verified_on: Date.now()
  }
}
```

**Example Usage**:
```typescript
// Verify a statement
await createStatementVerification(
  client,
  "0x1234567890abcdef...",  // Statement entity key
  "verified",
  "Government credentials confirmed and validated"
);

// Reject a statement
await createStatementVerification(
  client,
  "0xabcdef1234567890...",
  "rejected",
  "Insufficient proof of identity"
);
```

**Throws**:
- `Error`: If blockchain transaction fails

**Notes**:
- Creates a **separate entity**, does not update the original statement
- Multiple verifications can exist for one statement
- 90-day BTL for verification records (configurable)
- Verifier address automatically set from connected wallet

---

### `submitVerificationQuery()`

**Purpose**: Submits a role verification request for users seeking verified status.

**Signature**:
```typescript
async function submitVerificationQuery(
  client: GolemBaseClient,
  walletAddress: string,
  role: string,
  durationDays: number,
  proofText?: string,
  proofIpfsHash?: string
): Promise<CreateEntityReceipt[]>
```

**Parameters**:

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `client` | `GolemBaseClient` | ✓ | Initialized Golem Base SDK client |
| `walletAddress` | `string` | ✓ | User's wallet address requesting verification |
| `role` | `string` | ✓ | Role being requested (e.g., "politician", "activist") |
| `durationDays` | `number` | ✓ | Verification validity period (30-365 days) |
| `proofText` | `string` | ✗ | Optional description of credentials/proof |
| `proofIpfsHash` | `string` | ✗ | Optional IPFS hash of proof documents |

**Returns**: 
```typescript
Promise<CreateEntityReceipt[]>
```

**Validation**:
- `durationDays` must be between 30 and 365
- `walletAddress` must be valid Ethereum address
- `role` must exist in system

**Process Flow**:
1. Validates duration is within 30-365 day range
2. Calculates BTL based on duration
3. Sanitizes proof text if provided
4. Creates entity with `type: "verification_query"`
5. Sets initial `status: "pending"`
6. Submits to blockchain

**Example Usage**:
```typescript
const receipt = await submitVerificationQuery(
  client,
  "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb",
  "politician",
  90, // Request valid for 90 days
  "Government official with verified credentials. ID and election certificate attached.",
  "QmProofDocumentHash123..."
);

console.log("Verification query submitted:", receipt[0].entityKey);
```

**Throws**:
- `Error`: If duration is outside 30-365 day range
- `Error`: If blockchain submission fails

**Notes**:
- Used for requesting role verification, not statement verification
- Verifier must later create a `user_verification` entity
- Proof documents should be uploaded to IPFS first

---

### `createUserVerification()`

**Purpose**: Creates a user verification entity (called by verifier after reviewing query).

**Signature**:
```typescript
async function createUserVerification(
  client: GolemBaseClient,
  userWalletAddress: string,
  role: string,
  status: 'verified' | 'rejected',
  reason: string,
  durationDays: number = 365
): Promise<CreateEntityReceipt[]>
```

**Parameters**:

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `client` | `GolemBaseClient` | ✓ | - | Initialized Golem Base SDK client |
| `userWalletAddress` | `string` | ✓ | - | User's wallet address being verified |
| `role` | `string` | ✓ | - | Role being verified |
| `status` | `'verified' \| 'rejected'` | ✓ | - | Verification decision |
| `reason` | `string` | ✓ | - | Explanation for decision |
| `durationDays` | `number` | ✗ | `365` | Verification validity duration |

**Returns**: 
```typescript
Promise<CreateEntityReceipt[]>
```

**Process Flow**:
1. Sanitizes the reason text
2. Calculates BTL based on duration
3. Creates entity with type `"user_verification"`
4. Links to user via `user_wallet_address`
5. Records verifier, status, reason, and expiry
6. Submits to blockchain

**Created Annotations**:
```typescript
{
  stringAnnotations: {
    project: "CivicCommit",
    type: "user_verification",
    user_wallet_address: "0xUser...",
    role: "politician",
    status: "verified" | "rejected",
    verifier_addr: "0xVerifier...",
    verification_reason: "Reason text"
  },
  numericAnnotations: {
    timestamp: Date.now(),
    verified_on: Date.now(),
    expiry: Date.now() + durationDays * 86400000,
    duration_days: durationDays
  }
}
```

**Example Usage**:
```typescript
// Verify user role
await createUserVerification(
  client,
  "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb",
  "politician",
  "verified",
  "Documents verified. Government ID matches provided information.",
  365  // Valid for 1 year
);

// Reject user verification
await createUserVerification(
  client,
  "0x893a24Bb1234567890123456789012345678901234",
  "journalist",
  "rejected",
  "Insufficient proof of press credentials",
  90
);
```

**Throws**:
- `Error`: If blockchain transaction fails

**Notes**:
- Creates a **separate entity**, not an update
- Multiple verifications can exist per user (history)
- Default 365-day duration for verified users
- Verifier address automatically set from connected wallet

---

## Query Functions

### `getProjectEntities()`

**Purpose**: Retrieves and processes entities from the blockchain with filtering by project and type.

**Signature**:
```typescript
async function getProjectEntities(
  client: GolemBaseClient,
  projectName: string = "CivicCommit",
  entityType: string = "statement"
): Promise<GolemEntity[]>
```

**Parameters**:

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `client` | `GolemBaseClient` | ✓ | - | Golem Base client instance |
| `projectName` | `string` | ✗ | `"CivicCommit"` | Project identifier to filter by |
| `entityType` | `string` | ✗ | `"statement"` | Entity type to filter |

**Valid Entity Types**:
- `"statement"` - Political statements
- `"statement_verification"` - Statement verification records
- `"verification_query"` - User verification requests
- `"user_verification"` - User verification records

**Returns**:
```typescript
Promise<GolemEntity[]>
```

Where `GolemEntity` is:
```typescript
interface GolemEntity {
  entityKey: string;              // Unique identifier
  content: string;                // Decoded UTF-8 content
  metadata: {
    expiresAtBlock: string;       // Block number when expires
    owner: string;                // Entity owner address
    stringAnnotations?: Record<string, string>;  // String metadata
    numericAnnotations?: Record<string, number>; // Numeric metadata
  };
}
```

**Process Flow**:
1. **Query Construction**: Builds query string: `project="${projectName}" && type="${entityType}"`
2. **Blockchain Query**: Calls `client.queryEntities()` to get matching entities
3. **Parallel Processing**: Uses `Promise.all()` to process entities concurrently
4. **Metadata Fetching**: For each entity, calls `client.getEntityMetaData()`
5. **Annotation Conversion**: Converts SDK Annotation objects to plain key-value objects
6. **Content Decoding**: Decodes UTF-8 byte arrays to readable strings
7. **Error Handling**: Skips entities that fail processing, logs errors
8. **Filtering**: Returns only successfully processed entities

**Example Usage**:
```typescript
// Get all statements
const statements = await getProjectEntities(client);
console.log(`Found ${statements.length} statements`);

// Get statement verifications
const verifications = await getProjectEntities(client, "CivicCommit", "statement_verification");

// Get verification queries
const queries = await getProjectEntities(client, "CivicCommit", "verification_query");

// Get user verifications
const userVerifications = await getProjectEntities(client, "CivicCommit", "user_verification");
```

**Throws**:
- `Error`: If blockchain query fails
- Logs errors for individual entity processing failures (doesn't throw)

**Notes**:
- Default behavior queries all CivicCommit statements
- Failed entity processing doesn't stop entire query
- Results are not sorted by default - use `sortEntities()` for ordering

---

### `getAllEntities()`

**Purpose**: Debug function that retrieves ALL entities from the blockchain without any filtering.

**Signature**:
```typescript
async function getAllEntities(
  client: GolemBaseClient
): Promise<GolemEntity[]>
```

**Parameters**:

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `client` | `GolemBaseClient` | ✓ | Golem Base client instance |

**Returns**:
```typescript
Promise<GolemEntity[]>
```

**Process Flow**:
1. Queries with empty string: `client.queryEntities("")` - returns ALL entities
2. Processes each entity (same as `getProjectEntities()`)
3. Returns complete list without filtering

**Example Usage**:
```typescript
const allEntities = await getAllEntities(client);
console.log(`Total entities in network: ${allEntities.length}`);

// Inspect different projects
const projects = [...new Set(
  allEntities.map(e => e.metadata.stringAnnotations?.project)
)];
console.log("Projects found:", projects);

// Count by type
const types = allEntities.reduce((acc, e) => {
  const type = e.metadata.stringAnnotations?.type || 'unknown';
  acc[type] = (acc[type] || 0) + 1;
  return acc;
}, {});
console.log("Entity types:", types);
```

**Use Cases**:
- Network inspection and debugging
- Cross-project analysis
- Data migration verification
- Testing and development

**Warnings**:
- May return very large result sets
- Use with caution in production
- Consider pagination for large networks
- Network traversal can be slow

---

### `getStatementVerifications()`

**Purpose**: Query all verification entities for a specific statement.

**Signature**:
```typescript
async function getStatementVerifications(
  client: GolemBaseClient,
  statementEntityKey: string
): Promise<GolemEntity[]>
```

**Parameters**:

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `client` | `GolemBaseClient` | ✓ | Golem Base client instance |
| `statementEntityKey` | `string` | ✓ | Entity key of the statement |

**Returns**:
```typescript
Promise<GolemEntity[]>
```
Array of verification entities linked to the statement

**Query Logic**:
```typescript
const query = `project="CivicCommit" && type="statement_verification" && statement_entity_key="${statementEntityKey}"`;
```

**Example Usage**:
```typescript
const statementKey = "0x1234567890abcdef...";
const verifications = await getStatementVerifications(client, statementKey);

console.log(`Found ${verifications.length} verifications`);

verifications.forEach(v => {
  const { status, verifier_addr, verification_reason } = v.metadata.stringAnnotations;
  const { verified_on } = v.metadata.numericAnnotations;
  
  console.log(`Status: ${status}`);
  console.log(`Verifier: ${verifier_addr}`);
  console.log(`Reason: ${verification_reason}`);
  console.log(`Date: ${new Date(verified_on).toLocaleString()}`);
});
```

**Use Cases**:
- Display verification history for a statement
- Audit trail viewing
- Multi-verifier consensus checking
- Verification timestamp tracking

**Throws**:
- `Error`: If blockchain query fails

**Notes**:
- Returns all verifications (can be multiple per statement)
- Includes both verified and rejected verifications
- Results are not sorted - use `sortEntities()` if needed

---

### `getStatementVerificationStatus()`

**Purpose**: Get the latest verification status for a statement.

**Signature**:
```typescript
async function getStatementVerificationStatus(
  client: GolemBaseClient,
  statementEntityKey: string
): Promise<'verified' | 'rejected' | 'pending'>
```

**Parameters**:

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `client` | `GolemBaseClient` | ✓ | Golem Base client instance |
| `statementEntityKey` | `string` | ✓ | Entity key of the statement |

**Returns**: 
Current verification status (most recent verification)

**Process Flow**:
1. Calls `getStatementVerifications()` to get all verifications
2. Returns `'pending'` if no verifications found
3. Finds most recent verification by timestamp
4. Returns status from most recent verification

**Example Usage**:
```typescript
const statementKey = "0x1234567890abcdef...";
const status = await getStatementVerificationStatus(client, statementKey);

if (status === 'verified') {
  console.log('Statement is verified');
} else if (status === 'rejected') {
  console.log('Statement was rejected');
} else {
  console.log('Statement is pending verification');
}
```

**Use Cases**:
- Display statement verification badge
- Filter statements by status
- Conditional UI rendering
- Access control based on verification

**Notes**:
- Returns latest verification if multiple exist
- Defaults to 'pending' if no verifications found
- Does not throw errors (returns 'pending' on failure)

---

### `getUserVerificationStatus()`

**Purpose**: Get all verification records for a specific user.

**Signature**:
```typescript
async function getUserVerificationStatus(
  client: GolemBaseClient,
  userWalletAddress: string
): Promise<GolemEntity[]>
```

**Parameters**:

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `client` | `GolemBaseClient` | ✓ | Golem Base client instance |
| `userWalletAddress` | `string` | ✓ | User's wallet address |

**Returns**:
```typescript
Promise<GolemEntity[]>
```
Array of all user verification entities for this address

**Query Logic**:
```typescript
const query = `project="CivicCommit" && type="user_verification" && user_wallet_address="${userWalletAddress}"`;
```

**Example Usage**:
```typescript
const userAddress = "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb";
const verifications = await getUserVerificationStatus(client, userAddress);

console.log(`User has ${verifications.length} verification records`);

verifications.forEach(v => {
  const { role, status, verification_reason } = v.metadata.stringAnnotations;
  const { expiry } = v.metadata.numericAnnotations;
  
  console.log(`Role: ${role}`);
  console.log(`Status: ${status}`);
  console.log(`Expires: ${new Date(expiry).toLocaleDateString()}`);
});
```

**Throws**:
- `Error`: If blockchain query fails

**Notes**:
- Returns all verification records (historical)
- Includes both verified and rejected records
- May include expired verifications

---

### `getUserLatestVerificationStatus()`

**Purpose**: Get the latest verification status for a user.

**Signature**:
```typescript
async function getUserLatestVerificationStatus(
  client: GolemBaseClient,
  userWalletAddress: string
): Promise<'verified' | 'rejected' | 'pending'>
```

**Parameters**:

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `client` | `GolemBaseClient` | ✓ | Golem Base client instance |
| `userWalletAddress` | `string` | ✓ | User's wallet address |

**Returns**: 
Latest verification status

**Process Flow**:
1. Calls `getUserVerificationStatus()` to get all verifications
2. Returns `'pending'` if no verifications found
3. Finds most recent verification by timestamp
4. Returns status from most recent verification

**Example Usage**:
```typescript
const userAddress = "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb";
const status = await getUserLatestVerificationStatus(client, userAddress);

if (status === 'verified') {
  console.log('User is verified');
} else if (status === 'rejected') {
  console.log('User verification was rejected');
} else {
  console.log('User has no verification');
}
```

**Notes**:
- Returns latest status if multiple verifications exist
- Defaults to 'pending' if no records found
- Does not throw errors (returns 'pending' on failure)
- Does not check expiry dates

---

### `getUserVerifiedRole()`

**Purpose**: Get the user's currently verified role (if any active verification exists).

**Signature**:
```typescript
async function getUserVerifiedRole(
  client: GolemBaseClient,
  userWalletAddress: string
): Promise<string | null>
```

**Parameters**:

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `client` | `GolemBaseClient` | ✓ | Golem Base client instance |
| `userWalletAddress` | `string` | ✓ | User's wallet address |

**Returns**: 
- Role string if user has active verified role
- `null` if no active verification

**Process Flow**:
1. Gets all user verifications via `getUserVerificationStatus()`
2. Filters for **active** verifications:
   - Status must be `'verified'`
   - Expiry must be in the future (or no expiry set)
3. Returns `null` if no active verifications
4. Finds most recent active verification
5. Returns role from that verification

**Example Usage**:
```typescript
const userAddress = "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb";
const role = await getUserVerifiedRole(client, userAddress);

if (role) {
  console.log(`User is verified as: ${role}`);
  // Allow submission with verified role
} else {
  console.log('User has no active verification');
  // Restrict to citizen role only
}
```

**Common Pattern**:
```typescript
// Check if user can submit as politician
const verifiedRole = await getUserVerifiedRole(client, userAddress);

if (verifiedRole === 'politician') {
  await submitStatement(client, statementText, 'politician', 90, author);
} else {
  console.error('User not verified as politician');
}
```

**Notes**:
- Checks expiry dates - expired verifications are ignored
- Returns most recent active verification
- Returns `null` on errors (does not throw)
- Useful for access control and role-based permissions

---

### `getVerificationQueries()`

**Purpose**: Query verification request entities with optional status filtering.

**Signature**:
```typescript
async function getVerificationQueries(
  client: GolemBaseClient,
  status?: string
): Promise<GolemEntity[]>
```

**Parameters**:

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `client` | `GolemBaseClient` | ✓ | Golem Base client instance |
| `status` | `string` | ✗ | Optional filter by status ("pending", etc.) |

**Returns**:
```typescript
Promise<GolemEntity[]>
```

**Query Construction**:
```typescript
// Base query
let query = 'project="CivicCommit" && type="verification_query"';

// Add status filter if provided
if (status) {
  query += ` && status="${status}"`;
}
```

**Example Usage**:
```typescript
// Get all verification queries
const allQueries = await getVerificationQueries(client);

// Get pending queries (admin dashboard)
const pendingQueries = await getVerificationQueries(client, "pending");

console.log(`Found ${pendingQueries.length} pending verification requests`);

pendingQueries.forEach(query => {
  const { wallet_address, role, ipfs_hash } = query.metadata.stringAnnotations;
  const { timestamp } = query.metadata.numericAnnotations;
  
  console.log(`User: ${wallet_address}`);
  console.log(`Requested Role: ${role}`);
  console.log(`Proof: ${ipfs_hash}`);
  console.log(`Submitted: ${new Date(timestamp).toLocaleDateString()}`);
});
```

**Use Cases**:
- Admin verification queue
- User's own query status tracking
- Statistics on verification requests
- Workload management

**Throws**:
- `Error`: If blockchain query fails

**Notes**:
- Returns all queries if no status filter provided
- Status parameter is optional
- Results not sorted by default

---

## Filtering Functions

All filtering functions operate on arrays of entities in memory (client-side filtering). They are pure functions that don't modify the original array.

### `filterEntitiesByRole()`

**Purpose**: Filters entities by the submitter's role.

**Signature**:
```typescript
function filterEntitiesByRole(
  entities: GolemEntity[],
  role: string
): GolemEntity[]
```

**Parameters**:

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `entities` | `GolemEntity[]` | ✓ | Array of entities to filter |
| `role` | `string` | ✓ | Role identifier to match |

**Returns**: Array of entities where `stringAnnotations.role === role`

**Example Usage**:
```typescript
const allStatements = await getProjectEntities(client);

const politicians = filterEntitiesByRole(allStatements, "politician");
const activists = filterEntitiesByRole(allStatements, "activist");
const citizens = filterEntitiesByRole(allStatements, "citizen");

console.log(`Politicians: ${politicians.length}`);
console.log(`Activists: ${activists.length}`);
console.log(`Citizens: ${citizens.length}`);
```

**Valid Role Values**:
- `"politician"`
- `"activist"`
- `"citizen"`
- `"journalist"`
- `"organization"`

**Notes**:
- Case-sensitive exact match
- Returns empty array if no matches
- Does not validate role existence

---

### `filterEntitiesBySubmitter()`

**Purpose**: Filters entities by submitter wallet address with case-insensitive matching.

**Signature**:
```typescript
function filterEntitiesBySubmitter(
  entities: GolemEntity[],
  submitterAddress: string
): GolemEntity[]
```

**Parameters**:

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `entities` | `GolemEntity[]` | ✓ | Array of entities to filter |
| `submitterAddress` | `string` | ✓ | Wallet address to match (case-insensitive) |

**Returns**: Array of entities where `submitter_addr` matches provided address

**Matching Logic**:
```typescript
// Case-insensitive comparison
entity.metadata.stringAnnotations.submitter_addr.toLowerCase() 
  === submitterAddress.toLowerCase()
```

**Example Usage**:
```typescript
// User's own statements
const userAddress = await client.getOwnerAddress();
const myStatements = filterEntitiesBySubmitter(allStatements, userAddress);

// Check another user's statements
const otherUser = "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb";
const theirStatements = filterEntitiesBySubmitter(allStatements, otherUser);

// Works with any address format
const mixed = filterEntitiesBySubmitter(
  allStatements,
  "0xabc123..."  // Will match "0xABC123..."
);
```

**Use Cases**:
- User profile pages
- Personal dashboards
- Author verification
- Activity tracking

**Notes**:
- Case-insensitive for address comparison
- Ethereum addresses should start with "0x"
- Does not validate address format

---

### `filterEntitiesByDateRange()`

**Purpose**: Filters entities by submission date range using dd-mm-yyyy format.

**Signature**:
```typescript
function filterEntitiesByDateRange(
  entities: GolemEntity[],
  beginDateStr: string,
  endDateStr: string
): GolemEntity[]
```

**Parameters**:

| Parameter | Type | Required | Format | Description |
|-----------|------|----------|--------|-------------|
| `entities` | `GolemEntity[]` | ✓ | - | Array of entities to filter |
| `beginDateStr` | `string` | ✓ | `dd-mm-yyyy` | Start date of range (inclusive) |
| `endDateStr` | `string` | ✓ | `dd-mm-yyyy` | End date of range (inclusive) |

**Returns**: Array of entities with timestamps within the specified date range

**Date Format**:
- Must use `dd-mm-yyyy` format (e.g., "15-03-2024")
- Begin date must be before or equal to end date
- End date automatically includes full day (23:59:59.999)

**Process Flow**:
1. Parses date strings using `parseDateString()`
2. Converts to Unix timestamps (milliseconds)
3. Adds 86399999ms (23:59:59.999) to end date for inclusive range
4. Validates begin date ≤ end date
5. Filters entities where `timestamp` is within range

**Example Usage**:
```typescript
const allStatements = await getProjectEntities(client);

// Get statements from March 2024
const marchStatements = filterEntitiesByDateRange(
  allStatements,
  "01-03-2024",
  "31-03-2024"
);

// Get last 30 days
const today = new Date();
const thirtyDaysAgo = new Date(today.getTime() - 30 * 86400000);

const formatDate = (date: Date) => {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${day}-${month}-${year}`;
};

const recentStatements = filterEntitiesByDateRange(
  allStatements,
  formatDate(thirtyDaysAgo),
  formatDate(today)
);

// Get statements from a specific week
const weekStatements = filterEntitiesByDateRange(
  allStatements,
  "01-11-2024",
  "07-11-2024"
);
```

**Throws**:
- `Error`: If date format is invalid
- `Error`: If begin date is after end date
- `Error`: If date parsing fails

**Notes**:
- Date format is strictly `dd-mm-yyyy`
- End date is inclusive (includes full day)
- Uses `parseDateString()` utility for validation
- Timezone considerations based on system local time

---

### `filterStatementsByVerificationStatus()`

**Purpose**: Filters statements by their verification status.

**Signature**:
```typescript
function filterStatementsByVerificationStatus(
  entities: GolemEntity[],
  status: 'pending' | 'verified' | 'rejected'
): GolemEntity[]
```

**Parameters**:

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `entities` | `GolemEntity[]` | ✓ | Array of entities to filter |
| `status` | `'pending' \| 'verified' \| 'rejected'` | ✓ | Verification status to match |

**Returns**: Array of entities with matching verification status

**Example Usage**:
```typescript
const allStatements = await getProjectEntities(client);

// Get statements by status
const pending = filterStatementsByVerificationStatus(allStatements, 'pending');
const verified = filterStatementsByVerificationStatus(allStatements, 'verified');
const rejected = filterStatementsByVerificationStatus(allStatements, 'rejected');

console.log(`Pending: ${pending.length}`);
console.log(`Verified: ${verified.length}`);
console.log(`Rejected: ${rejected.length}`);

// Build verification dashboard
const stats = {
  pending: pending.length,
  verified: verified.length,
  rejected: rejected.length,
  total: allStatements.length,
  verificationRate: (verified.length / allStatements.length * 100).toFixed(1) + '%'
};
```

**Use Cases**:
- Admin dashboards
- Verification queues
- Public statement feeds (verified only)
- Quality metrics

---

### `filterPendingStatements()`

**Purpose**: Convenience function to filter statements awaiting verification.

**Signature**:
```typescript
function filterPendingStatements(
  entities: GolemEntity[]
): GolemEntity[]
```

**Parameters**:

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `entities` | `GolemEntity[]` | ✓ | Array of entities to filter |

**Returns**: Array of statements with `verification_status === 'pending'`

**Example Usage**:
```typescript
const allStatements = await getProjectEntities(client);
const pendingQueue = filterPendingStatements(allStatements);

// Show verification queue
pendingQueue.forEach(statement => {
  console.log(`Statement: ${statement.content.substring(0, 50)}...`);
  console.log(`Submitted by: ${statement.metadata.stringAnnotations?.author}`);
  console.log(`Date: ${new Date(statement.metadata.numericAnnotations?.timestamp).toLocaleString()}`);
  console.log('---');
});
```

**Use Cases**:
- Verifier work queues
- Pending statement counters
- Auto-refresh dashboards

**Notes**:
- Wrapper around `filterStatementsByVerificationStatus(entities, 'pending')`
- Cleaner API for common use case

---

### `filterVerifiedStatements()`

**Purpose**: Convenience function to filter verified statements.

**Signature**:
```typescript
function filterVerifiedStatements(
  entities: GolemEntity[]
): GolemEntity[]
```

**Parameters**:

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `entities` | `GolemEntity[]` | ✓ | Array of entities to filter |

**Returns**: Array of statements with `verification_status === 'verified'`

**Example Usage**:
```typescript
const allStatements = await getProjectEntities(client);
const verifiedStatements = filterVerifiedStatements(allStatements);

// Display public feed (verified only)
verifiedStatements.forEach(statement => {
  console.log(`✓ ${statement.content}`);
  console.log(`By: ${statement.metadata.stringAnnotations?.author}`);
  console.log(`Role: ${statement.metadata.stringAnnotations?.role}`);
});
```

**Use Cases**:
- Public statement feeds
- Trusted content display
- Analytics on verified content
- Quality-controlled exports

**Notes**:
- Wrapper around `filterStatementsByVerificationStatus(entities, 'verified')`
- Recommended for public-facing displays

---

### `filterRejectedStatements()`

**Purpose**: Convenience function to filter rejected statements.

**Signature**:
```typescript
function filterRejectedStatements(
  entities: GolemEntity[]
): GolemEntity[]
```

**Parameters**:

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `entities` | `GolemEntity[]` | ✓ | Array of entities to filter |

**Returns**: Array of statements with `verification_status === 'rejected'`

**Example Usage**:
```typescript
const allStatements = await getProjectEntities(client);
const rejectedStatements = filterRejectedStatements(allStatements);

// Analyze rejection patterns
rejectedStatements.forEach(statement => {
  console.log(`✗ ${statement.content.substring(0, 50)}...`);
  console.log(`Reason: ${statement.metadata.stringAnnotations?.verification_reason}`);
});

// Count rejection reasons
const rejectionReasons = rejectedStatements.reduce((acc, stmt) => {
  const reason = stmt.metadata.stringAnnotations?.verification_reason || 'Unknown';
  acc[reason] = (acc[reason] || 0) + 1;
  return acc;
}, {});
```

**Use Cases**:
- User feedback on rejections
- Moderation analytics
- Quality improvement insights
- Appeal management

**Notes**:
- Wrapper around `filterStatementsByVerificationStatus(entities, 'rejected')`
- Useful for moderation review and appeals

---

### `filterStatementsByVerifier()`

**Purpose**: Filters statements verified by a specific verifier address.

**Signature**:
```typescript
function filterStatementsByVerifier(
  entities: GolemEntity[],
  verifierAddress: string
): GolemEntity[]
```

**Parameters**:

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `entities` | `GolemEntity[]` | ✓ | Array of entities to filter |
| `verifierAddress` | `string` | ✓ | Verifier's wallet address (case-insensitive) |

**Returns**: Array of statements verified by the specified address

**Matching Logic**:
```typescript
// Case-insensitive comparison
entity.metadata.stringAnnotations.verified_by?.toLowerCase() 
  === verifierAddress.toLowerCase()
```

**Example Usage**:
```typescript
const allStatements = await getProjectEntities(client);
const verifierAddress = "0x1234567890abcdef...";

const verifiedByMe = filterStatementsByVerifier(allStatements, verifierAddress);

console.log(`Verified ${verifiedByMe.length} statements`);

// Verifier performance metrics
const verificationStats = {
  total: verifiedByMe.length,
  verified: verifiedByMe.filter(s => 
    s.metadata.stringAnnotations?.verification_status === 'verified'
  ).length,
  rejected: verifiedByMe.filter(s => 
    s.metadata.stringAnnotations?.verification_status === 'rejected'
  ).length
};
```

**Use Cases**:
- Verifier performance tracking
- Audit trails
- Workload distribution analysis
- Verifier accountability

**Notes**:
- Case-insensitive address matching
- Returns empty array if verifier has no verifications
- Annotation key is `verified_by`, not `verifier_addr`

---

## Sorting Functions

### `sortEntities()`

**Purpose**: Sorts entities by timestamp or expiry date in various orders.

**Signature**:
```typescript
function sortEntities(
  entities: GolemEntity[],
  sortOrder: 'newest' | 'oldest' | 'expiry-asc' | 'expiry-desc' = 'newest'
): GolemEntity[]
```

**Parameters**:

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `entities` | `GolemEntity[]` | ✓ | - | Array of entities to sort |
| `sortOrder` | `'newest' \| 'oldest' \| 'expiry-asc' \| 'expiry-desc'` | ✗ | `'newest'` | Sort order |

**Sort Order Options**:

| Order | Description | Sort Key | Direction |
|-------|-------------|----------|-----------|
| `'newest'` | Most recent first | `timestamp` | Descending |
| `'oldest'` | Oldest first | `timestamp` | Ascending |
| `'expiry-asc'` | Expiring soonest first | `expiry` | Ascending |
| `'expiry-desc'` | Expiring latest first | `expiry` | Descending |

**Returns**: Sorted array of entities (does not modify original)

**Example Usage**:
```typescript
const allStatements = await getProjectEntities(client);

// Most recent statements first (default)
const newest = sortEntities(allStatements);
const newestExplicit = sortEntities(allStatements, 'newest');

// Oldest statements first
const oldest = sortEntities(allStatements, 'oldest');

// Statements expiring soon
const expiringSoon = sortEntities(allStatements, 'expiry-asc');
console.log('Next to expire:', expiringSoon[0]);

// Statements with longest validity
const longestValidity = sortEntities(allStatements, 'expiry-desc');

// Combine filtering and sorting
const recentPoliticians = sortEntities(
  filterEntitiesByRole(allStatements, 'politician'),
  'newest'
);
```

**Process Flow**:
1. Extracts `timestamp` or `expiry` from `numericAnnotations`
2. Defaults to `0` if annotation missing
3. Sorts using standard JavaScript `Array.sort()`
4. Returns new sorted array (original unchanged)

**Use Cases**:
- Timeline displays
- Priority queues (by expiry)
- Chronological archives
- Recent activity feeds

**Notes**:
- Does not modify the original array
- Missing timestamps default to 0 (sorted to beginning/end depending on order)
- Can be chained with filter functions
- Default sort is 'newest' (most recent first)

---

## Helper Functions

### `parseDateString()`

**Purpose**: Utility function to parse dd-mm-yyyy date strings into Unix timestamps.

**Signature**:
```typescript
function parseDateString(dateStr: string): number
```

**Parameters**:

| Parameter | Type | Required | Format | Description |
|-----------|------|----------|--------|-------------|
| `dateStr` | `string` | ✓ | `dd-mm-yyyy` | Date string to parse |

**Returns**: Unix timestamp in milliseconds

**Validation**:
- Format must be exactly `dd-mm-yyyy`
- Day must be 1-31
- Month must be 1-12
- Year must be 4 digits
- Date must be valid (e.g., no February 30)

**Example Usage**:
```typescript
// Parse various dates
const timestamp1 = parseDateString("15-03-2024");
const timestamp2 = parseDateString("01-01-2025");
const timestamp3 = parseDateString("31-12-2024");

// Use in date range filtering
const beginTimestamp = parseDateString("01-01-2024");
const endTimestamp = parseDateString("31-12-2024");

// Convert back to Date object
const date = new Date(parseDateString("15-03-2024"));
console.log(date.toLocaleDateString()); // 3/15/2024
```

**Throws**:
- `Error`: If format is invalid
- `Error`: If date components are out of range
- `Error`: If date is invalid (e.g., February 30)

**Notes**:
- Used internally by `filterEntitiesByDateRange()`
- Returns midnight (00:00:00.000) of the specified date
- Timezone is based on system local time
- Does not validate future dates

---

### `sanitizeInput()`

**Purpose**: Sanitizes user input to prevent XSS attacks.

**Signature**:
```typescript
function sanitizeInput(text: string): string
```

**Parameters**:

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `text` | `string` | ✓ | Text to sanitize |

**Returns**: Sanitized string with HTML/script tags removed

**Process Flow**:
1. Trims whitespace from input
2. Passes through DOMPurify.sanitize()
3. Returns cleaned string

**Example Usage**:
```typescript
// Remove malicious content
const unsafe = '<script>alert("XSS")</script>Hello';
const safe = sanitizeInput(unsafe);
console.log(safe); // "Hello"

// Preserve safe content
const text = 'This is a <b>bold</b> statement';
const cleaned = sanitizeInput(text);
console.log(cleaned); // DOMPurify decides what's safe
```

**Use Cases**:
- Input validation before blockchain submission
- Display user-generated content safely
- Prevent script injection attacks

**Notes**:
- Used automatically by `submitStatement()` and other submission functions
- Uses DOMPurify library
- Removes potentially dangerous HTML/JavaScript
- May remove some legitimate formatting

---

## Type Definitions

### `GolemEntity`

**Interface**:
```typescript
interface GolemEntity {
  entityKey: string;
  content: string;
  metadata: {
    expiresAtBlock: string;
    owner: string;
    stringAnnotations?: Record<string, string>;
    numericAnnotations?: Record<string, number>;
  };
}
```

**Fields**:

| Field | Type | Description |
|-------|------|-------------|
| `entityKey` | `string` | Unique 32-byte hex identifier for the entity |
| `content` | `string` | Decoded UTF-8 content of the entity |
| `metadata.expiresAtBlock` | `string` | Block number when entity expires |
| `metadata.owner` | `string` | Ethereum address of entity owner |
| `metadata.stringAnnotations` | `Record<string, string>` | String key-value metadata |
| `metadata.numericAnnotations` | `Record<string, number>` | Numeric key-value metadata |

**Common String Annotations**:
- `project`: "CivicCommit"
- `type`: "statement" | "statement_verification" | "verification_query" | "user_verification"
- `role`: User's role
- `submitter_addr`: Submitter's wallet address
- `author`: Display name
- `verification_status`: "pending" | "verified" | "rejected"
- `verifier_addr`: Verifier's wallet address
- `verification_reason`: Explanation for verification decision
- `ipfs_hash`: IPFS content hash

**Common Numeric Annotations**:
- `timestamp`: Unix timestamp (ms) when created
- `expiry`: Unix timestamp (ms) when expires
- `verified_on`: Unix timestamp (ms) when verified
- `duration_days`: Duration in days

---

### `CreateEntityReceipt`

**Interface**:
```typescript
interface CreateEntityReceipt {
  entityKey: string;
  blockNumber: number;
  transactionHash: string;
}
```

**Fields**:

| Field | Type | Description |
|-------|------|-------------|
| `entityKey` | `string` | Unique identifier of created entity |
| `blockNumber` | `number` | Block number where entity was created |
| `transactionHash` | `string` | Blockchain transaction hash |

**Example**:
```typescript
const receipts = await submitStatement(client, text, role, expiry, author);
const receipt = receipts[0];

console.log(`Entity Key: ${receipt.entityKey}`);
console.log(`Block: ${receipt.blockNumber}`);
console.log(`TX: ${receipt.transactionHash}`);
```

---

## Best Practices

### Querying and Performance

1. **Use specific queries**: Always specify project and type when possible
   ```typescript
   // Good: Specific query
   const statements = await getProjectEntities(client, "CivicCommit", "statement");
   
   // Avoid: Too broad
   const allEntities = await getAllEntities(client);
   ```

2. **Filter client-side when possible**: Use filter functions after querying
   ```typescript
   const statements = await getProjectEntities(client);
   const verified = filterVerifiedStatements(statements);
   const recent = sortEntities(verified, 'newest');
   ```

3. **Cache query results**: Avoid repeated identical queries
   ```typescript
   // Cache for multiple filters
   const cachedStatements = await getProjectEntities(client);
   const politicians = filterEntitiesByRole(cachedStatements, 'politician');
   const activists = filterEntitiesByRole(cachedStatements, 'activist');
   ```

### Error Handling

1. **Always use try-catch for blockchain operations**:
   ```typescript
   try {
     const receipts = await submitStatement(client, text, role, expiry, author);
     console.log('Success:', receipts[0].entityKey);
   } catch (error) {
     console.error('Submission failed:', error.message);
     // Handle error appropriately
   }
   ```

2. **Validate inputs before submission**:
   ```typescript
   // Validate before submitting
   if (!text || text.trim().length === 0) {
     throw new Error('Statement text cannot be empty');
   }
   
   if (expiryDays < 30) {
     throw new Error('Expiry must be at least 30 days');
   }
   
   await submitStatement(client, text, role, expiryDays, author);
   ```

### Verification Workflow

1. **Statement verification flow**:
   ```typescript
   // User submits statement
   const receipt = await submitStatement(client, text, role, expiry, author);
   const statementKey = receipt[0].entityKey;
   
   // Verifier reviews and verifies
   await createStatementVerification(
     client,
     statementKey,
     'verified',
     'Credentials confirmed'
   );
   
   // Check status
   const status = await getStatementVerificationStatus(client, statementKey);
   console.log('Status:', status); // 'verified'
   ```

2. **User verification flow**:
   ```typescript
   // User submits verification request
   await submitVerificationQuery(
     client,
     userAddress,
     'politician',
     365,
     'Government ID attached',
     ipfsHash
   );
   
   // Verifier processes request
   await createUserVerification(
     client,
     userAddress,
     'politician',
     'verified',
     'Documents verified',
     365
   );
   
   // Check user's verified role
   const role = await getUserVerifiedRole(client, userAddress);
   console.log('Verified as:', role); // 'politician'
   ```

### Filtering and Sorting Combinations

```typescript
// Complex filtering example
const allStatements = await getProjectEntities(client);

// Get verified politician statements from last 30 days, sorted by newest
const result = sortEntities(
  filterEntitiesByDateRange(
    filterVerifiedStatements(
      filterEntitiesByRole(allStatements, 'politician')
    ),
    '01-10-2024',
    '31-10-2024'
  ),
  'newest'
);

// Or chain with variables for clarity
const politicians = filterEntitiesByRole(allStatements, 'politician');
const verified = filterVerifiedStatements(politicians);
const october = filterEntitiesByDateRange(verified, '01-10-2024', '31-10-2024');
const sorted = sortEntities(october, 'newest');
```

---

## Common Patterns

### Admin Dashboard

```typescript
async function buildAdminDashboard(client: GolemBaseClient) {
  const statements = await getProjectEntities(client);
  const queries = await getVerificationQueries(client, 'pending');
  
  const stats = {
    totalStatements: statements.length,
    pendingStatements: filterPendingStatements(statements).length,
    verifiedStatements: filterVerifiedStatements(statements).length,
    rejectedStatements: filterRejectedStatements(statements).length,
    pendingQueries: queries.length
  };
  
  return stats;
}
```

### User Profile

```typescript
async function getUserProfile(client: GolemBaseClient, userAddress: string) {
  const allStatements = await getProjectEntities(client);
  const userStatements = filterEntitiesBySubmitter(allStatements, userAddress);
  const role = await getUserVerifiedRole(client, userAddress);
  
  return {
    address: userAddress,
    verifiedRole: role,
    statements: sortEntities(userStatements, 'newest'),
    statementCount: userStatements.length,
    verifiedCount: filterVerifiedStatements(userStatements).length
  };
}
```

### Public Feed

```typescript
async function getPublicFeed(client: GolemBaseClient, limit: number = 20) {
  const allStatements = await getProjectEntities(client);
  const verified = filterVerifiedStatements(allStatements);
  const sorted = sortEntities(verified, 'newest');
  
  return sorted.slice(0, limit);
}
```

---

## Troubleshooting

### Common Issues

**Issue**: Entity not found after submission
```typescript
// Wait for blockchain confirmation
const receipts = await submitStatement(client, text, role, expiry, author);
await new Promise(resolve => setTimeout(resolve, 5000)); // Wait 5 seconds
const statement = await client.getEntityMetaData(receipts[0].entityKey);
```

**Issue**: Date filtering returns no results
```typescript
// Check date format is dd-mm-yyyy
filterEntitiesByDateRange(entities, '15-03-2024', '20-03-2024'); // Correct
// Not: '2024-03-15' or '03-15-2024'
```

**Issue**: Case-sensitive address matching
```typescript
// Use filterEntitiesBySubmitter (case-insensitive)
const userStatements = filterEntitiesBySubmitter(entities, address);

// Not: Manual filtering with ===
```

---

## Summary

This reference guide covers all major functions in the CivicCommit system:

- **Data Submission**: Submit statements, create verifications, submit verification queries
- **Querying**: Retrieve entities, verifications, and user statuses
- **Filtering**: Filter by role, submitter, date, verification status
- **Sorting**: Sort by timestamp or expiry date
- **Helper Functions**: Date parsing, input sanitization

For additional support or questions, refer to the Golem Base SDK documentation or contact the development team.