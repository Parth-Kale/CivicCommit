# CivicCommit Functions Reference Guide

## Table of Contents

1. [Overview](#overview)
2. [Data Submission Functions](#data-submission-functions)
3. [Query Functions](#query-functions)
4. [Filtering Functions](#filtering-functions)
5. [Sorting Functions](#sorting-functions)
6. [Update Functions](#update-functions)
7. [Helper Functions](#helper-functions)

---

## Overview

This document provides comprehensive documentation for all functions in the CivicCommit system. The functions are built on top of the Golem Base SDK and provide a high-level API for managing political statements and verification queries on the blockchain.

### Key Concepts

- **Entity**: Immutable blockchain data unit with metadata annotations
- **Statement Entity**: Political commitment submitted by users
- **Verification Query Entity**: Role verification request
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
   - **String**: project, type, role, submitter_addr, author, verification_status, verified_by, verification_reason, ipfs_hash
   - **Numeric**: timestamp, expiry, verified_on
5. **Blockchain Submission**: Calls `client.createEntities()` with encoded data

**Initial State**:
- `verification_status`: `"pending"`
- `verified_by`: `"X"` (placeholder)
- `verification_reason`: `"X"` (placeholder)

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
- Admin/verifier must later update status to "verified" or "rejected"
- Proof documents should be uploaded to IPFS first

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
| `entityType` | `string` | ✗ | `"statement"` | Entity type ("statement" or "verification_query") |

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

// Get verification queries
const queries = await getProjectEntities(client, "CivicCommit", "verification_query");

// Get statements from another project
const otherStatements = await getProjectEntities(client, "OtherProject", "statement");
```

**Example Entity Structure**:
```typescript
{
  entityKey: "0x1234567890abcdef...",
  content: "I commit to reducing carbon emissions by 50% by 2030",
  metadata: {
    expiresAtBlock: "98765432",
    owner: "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb",
    stringAnnotations: {
      project: "CivicCommit",
      type: "statement",
      role: "politician",
      author: "Jane Doe",
      verification_status: "verified",
      verified_by: "0xABC123...",
      verification_reason: "Valid credentials"
    },
    numericAnnotations: {
      timestamp: 1729000000000,
      expiry: 1731592000000,
      verified_on: 1729086400000
    }
  }
}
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
```

**Use Cases**:
- Network inspection and debugging
- Cross-project analysis
- Data migration verification
- Testing and development

** Warnings**:
- May return very large result sets
- Use with caution in production
- Consider pagination for large networks
- Network traversal can be slow

---

### `queryVerificationEntities()`

**Purpose**: Advanced query function for verification queries with multiple optional filters.

**Signature**:
```typescript
async function queryVerificationEntities(
  client: GolemBaseClient,
  status?: string,
  role?: string,
  verifier?: string
): Promise<GolemEntity[]>
```

**Parameters**:

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `client` | `GolemBaseClient` | ✓ | Golem Base client instance |
| `status` | `string` | ✗ | Filter by status ("pending", "verified", "rejected") |
| `role` | `string` | ✗ | Filter by requested role |
| `verifier` | `string` | ✗ | Filter by verifier address |

**Returns**:
```typescript
Promise<GolemEntity[]>
```

**Query Construction Logic**:
```typescript
// Base query
let query = 'type="verification_query"';

// Add optional filters
if (status) query += ` AND status="${status}"`;
if (role) query += ` AND role="${role}"`;
if (verifier) query += ` AND verified_by="${verifier}"`;
```

**Example Usage**:
```typescript
// Get all pending verification queries
const pending = await queryVerificationEntities(client, "pending");

// Get all verified politician requests
const verifiedPols = await queryVerificationEntities(
  client, 
  "verified", 
  "politician"
);

// Get all verifications by specific admin
const adminWork = await queryVerificationEntities(
  client,
  undefined,
  undefined,
  "0xAdminAddress123..."
);

// Get pending politician verifications
const pendingPols = await queryVerificationEntities(
  client,
  "pending",
  "politician"
);
```

**Common Patterns**:
```typescript
// Admin dashboard - pending reviews
const pendingReviews = await queryVerificationEntities(client, "pending");

// User profile - their verification history
const userQueries = await queryVerificationEntities(
  client,
  undefined,
  undefined,
  userAddress
);

// Role statistics
const activistVerifications = await queryVerificationEntities(
  client,
  "verified",
  "activist"
);
```

**Throws**:
- `Error`: If blockchain query fails

**Notes**:
- All parameters are optional - can combine any filters
- Undefined parameters are ignored in query
- Returns empty array if no matches found
- Results not sorted - use `sortEntities()` if needed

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
| `beginDateStr` | `string` | ✓ | `dd-mm-yyyy` | Start date (inclusive) |
| `endDateStr` | `string` | ✓ | `dd-mm-yyyy` | End date (inclusive) |

**Returns**: Array of entities with timestamps within the date range

**Date Processing**:
```typescript
// Converts dd-mm-yyyy to Unix milliseconds
beginTimestamp = parseDateString(beginDateStr);
endTimestamp = parseDateString(endDateStr) + 86399999; // End of day

// Filters timestamps
entity.timestamp >= beginTimestamp && entity.timestamp <= endTimestamp
```

**Example Usage**:
```typescript
// Q1 2024 statements
const q1 = filterEntitiesByDateRange(
  allStatements,
  "01-01-2024",
  "31-03-2024"
);

// Single day
const today = filterEntitiesByDateRange(
  allStatements,
  "15-10-2024",
  "15-10-2024"
);

// Year 2024
const year2024 = filterEntitiesByDateRange(
  allStatements,
  "01-01-2024",
  "31-12-2024"
);

// Last 30 days
const now = new Date();
const thirtyDaysAgo = new Date(now.getTime() - 30 * 86400000);
const recent = filterEntitiesByDateRange(
  allStatements,
  formatDate(thirtyDaysAgo),  // Format as dd-mm-yyyy
  formatDate(now)
);
```

**Validation**:
- Begin date must be before or equal to end date
- Date strings must be valid dd-mm-yyyy format
- Throws error for invalid dates or reversed ranges

**Throws**:
- `Error`: If date format is invalid
- `Error`: If begin date is after end date

**Notes**:
- Inclusive of both start and end dates
- End date includes all times up to 23:59:59.999
- Uses `timestamp` numeric annotation for comparison
- Date parsing handles leap years and month boundaries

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

**Returns**: Array of statements matching the verification status

**Valid Status Values**:
- `"pending"`: Awaiting verification
- `"verified"`: Approved by verifier
- `"rejected"`: Rejected by verifier

**Example Usage**:
```typescript
const allStatements = await getProjectEntities(client);

const pending = filterStatementsByVerificationStatus(allStatements, "pending");
const verified = filterStatementsByVerificationStatus(allStatements, "verified");
const rejected = filterStatementsByVerificationStatus(allStatements, "rejected");

console.log(`Pending: ${pending.length}`);
console.log(`Verified: ${verified.length}`);
console.log(`Rejected: ${rejected.length}`);
```

**Common Patterns**:
```typescript
// Verifier dashboard - statements to review
const needsReview = filterStatementsByVerificationStatus(
  allStatements,
  "pending"
);

// Public feed - only show verified
const publicFeed = filterStatementsByVerificationStatus(
  allStatements,
  "verified"
);

// User's rejected submissions
const myRejected = filterStatementsByVerificationStatus(
  filterEntitiesBySubmitter(allStatements, userAddress),
  "rejected"
);
```

**Notes**:
- Works only on statement entities (not verification queries)
- Case-sensitive status matching
- Returns empty array if no matches

---

### Helper Filter Functions

These are convenience wrappers around `filterStatementsByVerificationStatus()`:

#### `filterPendingStatements()`

**Purpose**: Returns all pending statements (shorthand).

**Signature**:
```typescript
function filterPendingStatements(
  entities: GolemEntity[]
): GolemEntity[]
```

**Example**:
```typescript
const pending = filterPendingStatements(allStatements);
```

**Equivalent to**:
```typescript
filterStatementsByVerificationStatus(entities, "pending")
```

---

#### `filterVerifiedStatements()`

**Purpose**: Returns all verified statements (shorthand).

**Signature**:
```typescript
function filterVerifiedStatements(
  entities: GolemEntity[]
): GolemEntity[]
```

**Example**:
```typescript
const verified = filterVerifiedStatements(allStatements);
```

**Equivalent to**:
```typescript
filterStatementsByVerificationStatus(entities, "verified")
```

---

#### `filterRejectedStatements()`

**Purpose**: Returns all rejected statements (shorthand).

**Signature**:
```typescript
function filterRejectedStatements(
  entities: GolemEntity[]
): GolemEntity[]
```

**Example**:
```typescript
const rejected = filterRejectedStatements(allStatements);
```

**Equivalent to**:
```typescript
filterStatementsByVerificationStatus(entities, "rejected")
```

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

**Returns**: Array of statements where `verified_by` matches provided address

**Matching Logic**:
```typescript
// Case-insensitive comparison, excludes unverified
entity.metadata.stringAnnotations.verified_by.toLowerCase() 
  === verifierAddress.toLowerCase()
```

**Example Usage**:
```typescript
// Verifier's work history
const verifierAddress = "0xABC123def456789ABC123def456789ABC123def4";
const myVerifications = filterStatementsByVerifier(
  allStatements,
  verifierAddress
);

// Combine with status filter
const myApprovals = filterStatementsByVerifier(
  filterVerifiedStatements(allStatements),
  verifierAddress
);

const myRejections = filterStatementsByVerifier(
  filterRejectedStatements(allStatements),
  verifierAddress
);

console.log(`Total verifications: ${myVerifications.length}`);
console.log(`Approved: ${myApprovals.length}`);
console.log(`Rejected: ${myRejections.length}`);
```

**Use Cases**:
- Verifier performance metrics
- Audit trails
- Workload distribution
- Quality assurance

**Notes**:
- Case-insensitive address matching
- Excludes statements with `verified_by: "X"` (unverified)
- Works on both verified and rejected statements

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
| `sortOrder` | Sort option | ✗ | `'newest'` | Sort order specification |

**Sort Options**:

| Option | Description | Use Case |
|--------|-------------|----------|
| `'newest'` | Most recent first (timestamp DESC) | Default feed view |
| `'oldest'` | Oldest first (timestamp ASC) | Historical analysis, FIFO processing |
| `'expiry-asc'` | Expiring soonest first (expiry ASC) | Urgency-based views, archive warnings |
| `'expiry-desc'` | Expiring latest first (expiry DESC) | Longest-lasting content first |

**Example Usage**:
```typescript
const statements = await getProjectEntities(client);

// Default - newest first
const recent = sortEntities(statements);
// or explicitly:
const recent = sortEntities(statements, 'newest');

// Oldest first (chronological order)
const chronological = sortEntities(statements, 'oldest');

// Expiring soon (for archive alerts)
const expiringSoon = sortEntities(statements, 'expiry-asc');

// Longest lasting first
const durable = sortEntities(statements, 'expiry-desc');
```

**Common Patterns**:
```typescript
// Latest verified statements
const latestVerified = sortEntities(
  filterVerifiedStatements(statements),
  'newest'
);

// Oldest pending statements (FIFO review queue)
const reviewQueue = sortEntities(
  filterPendingStatements(statements),
  'oldest'
);

// Statements expiring this week
const thisWeek = filterEntitiesByDateRange(
  statements,
  "20-10-2024",
  "27-10-2024"
);
const urgentExpiry = sortEntities(thisWeek, 'expiry-asc');
```

**Sorting Logic**:
```typescript
// For timestamp sorts
timestampB - timestampA  // newest first
timestampA - timestampB  // oldest first

// For expiry sorts
expiryA - expiryB  // soonest first (ascending)
expiryB - expiryA  // latest first (descending)
```

**Notes**:
- Stable sort (maintains relative order of equal elements)
- Handles missing timestamps (treats as 0)
- Does not modify original array
- Default is 'newest' if no order specified

---

## Update Functions

### `updateStatementVerification()`

**Purpose**: Updates a statement's verification status with verifier information.

**Signature**:
```typescript
async function updateStatementVerification(
  client: GolemBaseClient,
  entityKey: `0x${string}`,
  newStatus: 'verified' | 'rejected',
  verifierAddress: string,
  reason?: string
): Promise<UpdateEntityReceipt[]>
```

**Parameters**:

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `client` | `GolemBaseClient` | ✓ | Golem Base client instance |
| `entityKey` | `0x${string}` | ✓ | 32-byte hex entity identifier |
| `newStatus` | `'verified' \| 'rejected'` | ✓ | Verification decision |
| `verifierAddress` | `string` | ✓ | Verifier's wallet address |
| `reason` | `string` | ✗ | Optional explanation for decision |

**Returns**:
```typescript
Promise<UpdateEntityReceipt[]>
```
Array of receipts containing:
- `entityKey`: The updated entity key
- `blockNumber`: Block where update occurred
- `transactionHash`: Update transaction hash

**Process Flow**:
1. **Fetch Current Data**: Retrieves entity content via `getStorageValue()`
2. **Fetch Current Metadata**: Gets all existing annotations via `getEntityMetaData()`
3. **Preserve Existing**: Converts current annotations to key-value objects
4. **Merge Updates**: Combines existing annotations with new verification data
5. **Update Fields**:
   - `verification_status`: Set to new status
   - `verified_by`: Set to verifier address
   - `verified_on`: Set to current timestamp
   - `verification_reason`: Set if reason provided
6. **Submit Update**: Calls `client.updateEntities()` with complete annotation set

**Updated Annotations**:
```typescript
{
  // All existing annotations preserved
  ...existingAnnotations,
  
  // New/updated verification fields
  verification_status: "verified" | "rejected",
  verified_by: "0xVerifierAddress",
  verified_on: 1729086400000,  // Unix milliseconds
  verification_reason: "Reason text" // If provided
}
```

**Example Usage**:
```typescript
// Verify a statement
await updateStatementVerification(
  client,
  "0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef",
  "verified",
  "0xVerifierAddress123",
  "Government credentials confirmed and validated"
);

// Reject a statement
await updateStatementVerification(
  client,
  "0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890",
  "rejected",
  "0xVerifierAddress123",
  "Insufficient proof of identity"
);

// Verify without reason
await updateStatementVerification(
  client,
  "0x9876543210fedcba9876543210fedcba9876543210fedcba9876543210fedcba",
  "verified",
  "0xVerifierAddress123"
);
```

**Common Workflows**:
```typescript
// Verifier reviewing pending statements
const pending = filterPendingStatements(await getProjectEntities(client));

for (const statement of pending) {
  // Review logic here...
  if (shouldVerify) {
    await updateStatementVerification(
      client,
      statement.entityKey,
      "verified",
      verifierAddress,
      "Credentials validated"
    );
  } else {
    await updateStatementVerification(
      client,
      statement.entityKey,
      "rejected",
      verifierAddress,
      "Could not verify credentials"
    );
  }
}
```

**Throws**:
- `Error`: If entity doesn't exist
- `Error`: If blockchain update fails
- `Error`: If caller doesn't own the entity (not authorized)

**Important Notes**:
- **Preserves ALL existing annotations** - critical for data integrity
- Only entity owner can update (wallet must match entity owner)
- BTL (expiry) remains unchanged
- Original content preserved
- Creates new version, old version remains in blockchain history
- Transaction requires gas fees

---

### `batchUpdateStatementVerification()`

**Purpose**: Updates multiple statements' verification status in parallel for efficient bulk operations.

**Signature**:
```typescript
async function batchUpdateStatementVerification(
  client: GolemBaseClient,
  updates: Array<{
    entityKey: `0x${string}`;
    status: 'verified' | 'rejected';
    reason?: string;
  }>,
  verifierAddress: string
): Promise<UpdateEntityReceipt[]>
```

**Parameters**:

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `client` | `GolemBaseClient` | ✓ | Golem Base client instance |
| `updates` | `Array<UpdateSpec>` | ✓ | Array of update specifications |
| `verifierAddress` | `string` | ✓ | Verifier's wallet address for all updates |

**Update Specification**:
```typescript
{
  entityKey: `0x${string}`;      // Entity to update
  status: 'verified' | 'rejected'; // Verification decision
  reason?: string;                 // Optional reason
}
```

**Returns**:
```typescript
Promise<UpdateEntityReceipt[]>
```
Flattened array of all update receipts

**Example Usage**:
```typescript
// Batch verify multiple statements
const updates = [
  {
    entityKey: "0xabc123...",
    status: "verified",
    reason: "Valid government ID"
  },
  {
    entityKey: "0xdef456...",
    status: "verified",
    reason: "Election certificate confirmed"
  },
  {
    entityKey: "0x789ghi...",
    status: "rejected",
    reason: "Insufficient documentation"
  }
];

const receipts = await batchUpdateStatementVerification(
  client,
  updates,
  verifierAddress
);

console.log(`Updated ${receipts.length} statements`);
```

**Practical Workflow**:
```typescript
// Process all pending statements at once
const pending = filterPendingStatements(await getProjectEntities(client));

// Build update list based on review decisions
const updates = pending.map(statement => ({
  entityKey: statement.entityKey,
  status: reviewDecision(statement), // Your review logic
  reason: getReviewReason(statement)
}));

// Execute batch update
await batchUpdateStatementVerification(
  client,
  updates,
  verifierAddress
);
```

**Performance Characteristics**:
- Uses `Promise.all()` for parallel execution
- Significantly faster than sequential updates
- All updates are independent transactions
- Failure of one update doesn't affect others

**Error Handling**:
```typescript
try {
  const receipts = await batchUpdateStatementVerification(
    client,
    updates,
    verifierAddress
  );
  console.log(`Successfully updated ${receipts.length} statements`);
} catch (error) {
  console.error("Batch update failed:", error);
  // Individual failures are logged but don't stop the batch
}
```

**Throws**:
- `Error`: If any individual update fails (contains details of which failed)

**Notes**:
- More efficient than calling `updateStatementVerification()` in a loop
- All updates use the same verifier address
- Each update is a separate blockchain transaction
- Partial success is possible (some updates succeed, others fail)

---

### `updateVerificationEntity()`

**Purpose**: Updates role verification query status (not statement verification).

**Signature**:
```typescript
async function updateVerificationEntity(
  client: GolemBaseClient,
  entityKey: `0x${string}`,
  newStatus: 'verified' | 'rejected' | 'pending_review',
  verifierAddress: string,
  reason?: string
): Promise<UpdateEntityReceipt[]>
```

**Parameters**:

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `client` | `GolemBaseClient` | ✓ | Golem Base client instance |
| `entityKey` | `0x${string}` | ✓ | Verification query entity key |
| `newStatus` | Status option | ✓ | New verification query status |
| `verifierAddress` | `string` | ✓ | Admin/verifier wallet address |
| `reason` | `string` | ✗ | Optional decision explanation |

**Status Options**:
- `"verified"`: Role verification approved
- `"rejected"`: Role verification denied
- `"pending_review"`: Moved to secondary review

**Returns**:
```typescript
Promise<UpdateEntityReceipt[]>
```

**Process Flow**:
1. Fetches current verification query data
2. Preserves all existing annotations
3. Updates status-related fields:
   - `status`: New status
   - `verified_by`: Verifier address
   - `verification_timestamp`: Current time (both string and numeric)
   - `verification_reason`: If provided
4. Submits update to blockchain

**Updated Annotations**:
```typescript
{
  // Existing annotations preserved
  ...existingAnnotations,
  
  // Updated fields
  status: "verified" | "rejected" | "pending_review",
  verified_by: "0xAdminAddress",
  verification_timestamp: "1729086400000", // String version
  verification_reason: "Reason text" // If provided
}

// Numeric annotations
{
  ...existingNumericAnnotations,
  verification_timestamp: 1729086400000  // Numeric version
}
```

**Example Usage**:
```typescript
// Approve role verification
await updateVerificationEntity(
  client,
  "0xVerificationQueryKey...",
  "verified",
  "0xAdminAddress",
  "Government credentials verified. User granted politician role."
);

// Reject verification
await updateVerificationEntity(
  client,
  "0xVerificationQueryKey...",
  "rejected",
  "0xAdminAddress",
  "Insufficient proof of role. Please provide additional documentation."
);

// Move to secondary review
await updateVerificationEntity(
  client,
  "0xVerificationQueryKey...",
  "pending_review",
  "0xAdminAddress",
  "Requires senior admin review"
);
```

**Admin Dashboard Workflow**:
```typescript
// Get pending verification requests
const pendingRequests = await queryVerificationEntities(
  client,
  "pending"
);

// Review and process each
for (const request of pendingRequests) {
  console.log(`Reviewing: ${request.content}`);
  console.log(`IPFS Proof: ${request.metadata.stringAnnotations.ipfs_hash}`);
  
  // Admin reviews proof...
  
  if (proofIsValid) {
    await updateVerificationEntity(
      client,
      request.entityKey,
      "verified",
      adminAddress,
      "Role verified successfully"
    );
  } else {
    await updateVerificationEntity(
      client,
      request.entityKey,
      "rejected",
      adminAddress,
      "Proof documents insufficient"
    );
  }
}
```

**Throws**:
- `Error`: If entity doesn't exist
- `Error`: If update transaction fails
- `Error`: If not authorized to update

**Important Distinctions**:
- **This updates ROLE verification queries, NOT statement verification**
- For statement verification, use `updateStatementVerification()`
- Different annotation structure than statement updates
- Different status values (`pending_review` option available)

**Notes**:
- Typically used by admin/moderator roles
- User can check their verification status via `queryVerificationEntities()`
- Once verified, user can use verified role in statements

---

### `batchUpdateVerificationEntities()`

**Purpose**: Bulk update multiple role verification queries in parallel.

**Signature**:
```typescript
async function batchUpdateVerificationEntities(
  client: GolemBaseClient,
  updates: Array<{
    entityKey: `0x${string}`;
    status: 'verified' | 'rejected' | 'pending_review';
    reason?: string;
  }>,
  verifierAddress: string
): Promise<UpdateEntityReceipt[]>
```

**Parameters**:

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `client` | `GolemBaseClient` | ✓ | Golem Base client instance |
| `updates` | `Array<UpdateSpec>` | ✓ | Array of verification query updates |
| `verifierAddress` | `string` | ✓ | Admin/verifier address |

**Example Usage**:
```typescript
// Batch process verification requests
const updates = [
  {
    entityKey: "0xQuery1...",
    status: "verified",
    reason: "Valid credentials"
  },
  {
    entityKey: "0xQuery2...",
    status: "rejected",
    reason: "Insufficient proof"
  },
  {
    entityKey: "0xQuery3...",
    status: "pending_review",
    reason: "Requires senior review"
  }
];

const receipts = await batchUpdateVerificationEntities(
  client,
  updates,
  adminAddress
);

console.log(`Processed ${receipts.length} verification requests`);
```

**Use Cases**:
- Daily verification queue processing
- Bulk approval of pre-validated requests
- Mass rejection of spam requests
- Workload distribution among admins

**Throws**:
- `Error`: If batch processing fails

**Notes**:
- Parallel execution for performance
- Each update is independent transaction
- Shares verifier address across all updates

---

## Helper Functions

### `sanitizeInput()`

**Purpose**: Sanitizes user input to prevent XSS attacks and malicious code injection.

**Signature**:
```typescript
function sanitizeInput(text: string): string
```

**Parameters**:

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `text` | `string` | ✓ | Raw user input text |

**Returns**: Sanitized string with malicious content removed

**Sanitization Process**:
1. Trims whitespace from both ends
2. Runs through DOMPurify to remove:
   - Script tags
   - Event handlers
   - Malicious HTML
   - XSS vectors
   - Dangerous attributes

**Example Usage**:
```typescript
// Automatically used in submission functions
const userInput = "<script>alert('xss')</script>Valid statement";
const clean = sanitizeInput(userInput);
// Result: "Valid statement"

// Direct usage
const untrustedText = "Hello<img src=x onerror=alert(1)> World";
const safe = sanitizeInput(untrustedText);
// Result: "Hello World"
```

**Security Features**:
- Removes JavaScript execution vectors
- Strips dangerous HTML tags
- Preserves safe formatting
- Prevents DOM manipulation attacks

**Notes**:
- Called automatically by `submitStatement()` and `submitVerificationQuery()`
- Based on DOMPurify library
- Does not need to be called manually for submissions
- Can be used for additional input validation if needed

---

### `validateStatementInput()`

**Purpose**: Validates statement submission parameters against role requirements.

**Signature**:
```typescript
function validateStatementInput(
  role: string,
  expiryDays: number
): void
```

**Parameters**:

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `role` | `string` | ✓ | Role identifier to validate |
| `expiryDays` | `number` | ✓ | Requested expiry duration |

**Returns**: `void` (throws on validation failure)

**Validation Rules**:
1. **Role Validation**: Role must exist in `VALID_ROLE_IDS`
2. **Expiry Validation**: Expiry must meet role's minimum requirement

**Role Minimum Expiry Requirements**:
```typescript
{
  "politician": 90,      // Minimum 90 days
  "activist": 30,        // Minimum 30 days
  "citizen": 0,          // No minimum (can expire immediately)
  "journalist": 60,      // Minimum 60 days
  "organization": 90     // Minimum 90 days
}
```

**Example Usage**:
```typescript
// Valid - politician with 90 days
validateStatementInput("politician", 90);  // ✓ Pass

// Valid - citizen with any duration
validateStatementInput("citizen", 1);      // ✓ Pass

// Invalid - role doesn't exist
validateStatementInput("invalidRole", 30); // ✗ Throws Error

// Invalid - expiry too short for role
validateStatementInput("politician", 30);  // ✗ Throws Error (needs 90)

// Called automatically in submitStatement
await submitStatement(
  client,
  "My statement",
  "politician",
  30,  // Will throw error - too short
  "Author"
);
```

**Throws**:
- `Error`: If role is not in `VALID_ROLE_IDS`
- `Error`: If expiry days is less than role's minimum requirement

**Notes**:
- Automatically called by `submitStatement()`
- Part of the roles module
- Enforces data integrity at submission time
- Different roles have different accountability standards

---

### Encoding/Decoding Utilities

#### Text Encoder
```typescript
const encoder = new TextEncoder();
```

**Purpose**: Converts strings to UTF-8 byte arrays for blockchain storage.

**Usage**:
```typescript
const text = "Political statement";
const bytes = encoder.encode(text);
// Result: Uint8Array
```

**Notes**:
- Used internally by submission functions
- UTF-8 encoding for international character support
- Blockchain stores data as byte arrays

---

#### Text Decoder
```typescript
const decoder = new TextDecoder();
```

**Purpose**: Converts UTF-8 byte arrays back to readable strings.

**Usage**:
```typescript
const bytes = new Uint8Array([72, 101, 108, 108, 111]);
const text = decoder.decode(bytes);
// Result: "Hello"
```

**Notes**:
- Used internally by query functions
- Handles international characters correctly
- Preserves unicode characters

---

