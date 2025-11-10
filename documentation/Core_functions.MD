# CivicCommit Database Schema

## Overview

CivicCommit uses the **Arkhiv Network** as its decentralized database layer. Data is stored as immutable "Entities" with queryable metadata annotations. Unlike traditional databases, Arkhiv provides:

- **Immutability**: Entities can be updated but maintain a verifiable history
- **Decentralization**: Data stored across a distributed network
- **Expiry Management**: Automatic data lifecycle via BTL (Block Time to Live)
- **Rich Querying**: Annotation-based filtering and searching

---

## Entity Types

The system uses four primary entity types, distinguished by the `type` annotation:

### 1. Statement Entities (`type: "statement"`)
Political statements submitted by users

### 2. Statement Verification Entities (`type: "statement_verification"`)
Verification records for individual statements (created by verifiers)

### 3. Verification Query Entities (`type: "verification_query"`)
Role verification requests submitted by users seeking verified status

### 4. User Verification Entities (`type: "user_verification"`)
User role verification records (created by verifiers after reviewing queries)

---

## Statement Entity Schema

### Core Data Structure

| Field | Type | Description |
|-------|------|-------------|
| `entityKey` | `0x${string}` | Unique identifier (32-byte hex string) |
| `data` | `Uint8Array` | UTF-8 encoded statement text (sanitized) |
| `btl` | `number` | Block Time to Live (expiry in blocks) |
| `owner` | `string` | Wallet address of entity creator |
| `expiresAtBlock` | `number` | Blockchain block number when entity expires |

### String Annotations

| Key | Type | Required | Description | Example |
|-----|------|----------|-------------|---------|
| `project` | string | ✓ | Project identifier | `"CivicCommit"` |
| `type` | string | ✓ | Entity type | `"statement"` |
| `role` | string | ✓ | Submitter's role | `"politician"`, `"citizen"` |
| `submitter_addr` | string | ✓ | Wallet address of submitter | `"0x742d35Cc..."` |
| `author` | string | ✓ | Display name/identifier | `"John Smith"` |
| `verification_status` | string | ✓ | Verification state | `"pending"`, `"verified"`, `"rejected"` |
| `ipfs_hash` | string | ✓ | IPFS hash for additional data | `"QmXyz123..."` or `""` (empty string) |

### Numeric Annotations

| Key | Type | Required | Description | Example |
|-----|------|----------|-------------|---------|
| `timestamp` | number | ✓ | Submission time (Unix ms) | `1729000000000` |
| `expiry` | number | ✓ | Absolute expiry time (Unix ms) | `1731592000000` |

### BTL Calculation

```typescript
// BTL = expiryDays × blocks_per_day × blocks_per_30_seconds
btl = expiryDays × 1440 × 30

// Breakdown:
// - 1 BTL block = 2 seconds
// - 30 blocks = 1 minute (30 × 2s = 60s)
// - 1440 minutes = 24 hours (1 day)
// - Multiply by 30 blocks per minute
```

**Example:**
- 30 days expiry: `30 × 1440 × 30 = 1,296,000 blocks`
- 90 days expiry: `90 × 1440 × 30 = 3,888,000 blocks`

### Expiry Timestamp Calculation

```typescript
expiryTimestamp = Date.now() + (expiryDays × 86400000)

// Breakdown:
// 86400000 ms = 24 hours × 60 minutes × 60 seconds × 1000 milliseconds
```

---

## Statement Verification Entity Schema

Used to record verification decisions for individual statements (separate entities created by verifiers).

### Core Data Structure

| Field | Type | Description |
|-------|------|-------------|
| `entityKey` | `0x${string}` | Unique identifier |
| `data` | `Uint8Array` | UTF-8 encoded verification reason |
| `btl` | `number` | Block Time to Live (default: 90 days) |
| `owner` | `string` | Wallet address of verifier |
| `expiresAtBlock` | `number` | Block number when verification expires |

### String Annotations

| Key | Type | Required | Description | Example |
|-----|------|----------|-------------|---------|
| `project` | string | ✓ | Project identifier | `"CivicCommit"` |
| `type` | string | ✓ | Entity type | `"statement_verification"` |
| `statement_entity_key` | string | ✓ | Entity key of statement being verified | `"0x1234..."` |
| `status` | string | ✓ | Verification decision | `"verified"`, `"rejected"` |
| `verifier_addr` | string | ✓ | Verifier's wallet address | `"0xABC123..."` |
| `verification_reason` | string | ✓ | Reason for verification decision | `"Valid credentials"` |

### Numeric Annotations

| Key | Type | Required | Description | Example |
|-----|------|----------|-------------|---------|
| `timestamp` | number | ✓ | Verification time (Unix ms) | `1729086400000` |
| `verified_on` | number | ✓ | Verification timestamp (Unix ms) | `1729086400000` |

---

## Verification Query Entity Schema

Used for role verification requests submitted by users.

### Core Data Structure

| Field | Type | Description |
|-------|------|-------------|
| `entityKey` | `0x${string}` | Unique identifier |
| `data` | `Uint8Array` | UTF-8 encoded proof text or description |
| `btl` | `number` | Block Time to Live (30-365 days) |
| `owner` | `string` | Wallet address of requester |
| `expiresAtBlock` | `number` | Block number when query expires |

### String Annotations

| Key | Type | Required | Description | Example |
|-----|------|----------|-------------|---------|
| `project` | string | ✓ | Project identifier | `"CivicCommit"` |
| `type` | string | ✓ | Entity type | `"verification_query"` |
| `role` | string | ✓ | Role being requested | `"politician"`, `"activist"` |
| `wallet_address` | string | ✓ | Requester's wallet address | `"0x742d35Cc..."` |
| `ipfs_hash` | string | ✓ | IPFS hash for proof documents | `"QmAbc456..."` or `""` |
| `status` | string | ✓ | Query status | `"pending"` (initial state) |

### Numeric Annotations

| Key | Type | Required | Description | Example |
|-----|------|----------|-------------|---------|
| `timestamp` | number | ✓ | Request time (Unix ms) | `1729000000000` |
| `expiry` | number | ✓ | Expiry time (Unix ms) | `1731592000000` |
| `duration_days` | number | ✓ | Verification duration | `30`, `90`, `365` |

---

## User Verification Entity Schema

Used to record user role verification decisions (created by verifiers).

### Core Data Structure

| Field | Type | Description |
|-------|------|-------------|
| `entityKey` | `0x${string}` | Unique identifier |
| `data` | `Uint8Array` | UTF-8 encoded verification reason |
| `btl` | `number` | Block Time to Live (default: 365 days) |
| `owner` | `string` | Wallet address of verifier |
| `expiresAtBlock` | `number` | Block number when verification expires |

### String Annotations

| Key | Type | Required | Description | Example |
|-----|------|----------|-------------|---------|
| `project` | string | ✓ | Project identifier | `"CivicCommit"` |
| `type` | string | ✓ | Entity type | `"user_verification"` |
| `user_wallet_address` | string | ✓ | User's wallet address | `"0x742d35Cc..."` |
| `role` | string | ✓ | Role being verified | `"politician"`, `"activist"` |
| `status` | string | ✓ | Verification decision | `"verified"`, `"rejected"` |
| `verifier_addr` | string | ✓ | Verifier's wallet address | `"0xABC123..."` |
| `verification_reason` | string | ✓ | Reason for decision | `"Documents verified"` |

### Numeric Annotations

| Key | Type | Required | Description | Example |
|-----|------|----------|-------------|---------|
| `timestamp` | number | ✓ | Verification time (Unix ms) | `1729086400000` |
| `verified_on` | number | ✓ | Verification timestamp (Unix ms) | `1729086400000` |
| `expiry` | number | ✓ | Expiry time (Unix ms) | `1761122400000` |
| `duration_days` | number | ✓ | Verification duration | `365` (default) |

---

## Data Lifecycle

### Statement Submission Flow

```
1. User submits statement via webapp/CLI
   ↓
2. Input validation (role, expiry, content)
   ↓
3. Content sanitization (DOMPurify)
   ↓
4. Entity creation with annotations
   ↓
5. Initial verification_status: "pending"
   ↓
6. Blockchain transaction submitted
   ↓
7. Entity stored on Arkhiv network
   ↓
8. Entity Key returned to user
```

### Statement Verification Flow

```
1. Verifier reviews statement
   ↓
2. Decision made (verify/reject)
   ↓
3. Create separate statement_verification entity
   ↓
4. Link to original statement via statement_entity_key
   ↓
5. Store verification details:
   - status: "verified"/"rejected"
   - verifier_addr: verifier's address
   - verified_on: timestamp
   - verification_reason: reason text
   ↓
6. Verification entity stored on network
   ↓
7. Query verification entities to determine statement status
```

### User Verification Request Flow

```
1. User submits verification query
   ↓
2. Validation (duration 30-365 days)
   ↓
3. Create verification_query entity
   ↓
4. Initial status: "pending"
   ↓
5. Verifier reviews query
   ↓
6. Create user_verification entity
   ↓
7. Store verification decision
   ↓
8. User can now submit as verified role
```

### Expiry Mechanism

- **BTL-based expiry**: Entity automatically expires after BTL blocks
- **Block expiry**: `expiresAtBlock` indicates exact blockchain block
- **Timestamp expiry**: `expiry` annotation for human-readable date
- **No manual deletion**: Entities expire automatically via blockchain

---

## Query Patterns

### Query All Statements

```typescript
query = 'project="CivicCommit" && type="statement"'
```

### Query by Role

```typescript
query = 'project="CivicCommit" && type="statement" && role="politician"'
```

### Query Statement Verifications for a Specific Statement

```typescript
query = 'project="CivicCommit" && type="statement_verification" && statement_entity_key="0x1234..."'
```

### Query User Verification Requests

```typescript
query = 'project="CivicCommit" && type="verification_query" && status="pending"'
```

### Query User's Verification Status

```typescript
query = 'project="CivicCommit" && type="user_verification" && user_wallet_address="0x742d35Cc..."'
```

### Complex Queries (Client-side filtering)

```typescript
// 1. Fetch all project entities
const entities = await getProjectEntities(client);

// 2. Apply filters
const filtered = entities
  .filter(e => filterEntitiesByRole(e, 'politician'))
  .filter(e => filterStatementsByVerificationStatus(e, 'verified'))
  .filter(e => filterEntitiesByDateRange(e, '01-01-2024', '31-12-2024'));

// 3. Sort results
const sorted = sortEntities(filtered, 'newest');
```

---

## Indexing Strategy

### Primary Indexes (via annotations)

1. **Project Index**: `project="CivicCommit"` - Groups all app entities
2. **Type Index**: `type="statement"` / `"statement_verification"` / `"verification_query"` / `"user_verification"` - Separates entity types
3. **Role Index**: `role="politician"` - Filters by role
4. **Status Index**: `status="verified"` - Filters by verification state
5. **Address Indexes**: 
   - `submitter_addr` - Statement submitters
   - `verifier_addr` - Verifiers
   - `wallet_address` - Verification query requesters
   - `user_wallet_address` - User verification subjects

### Secondary Filters (client-side)

- Submitter address (case-insensitive)
- Verifier address (case-insensitive)
- Date ranges (timestamp-based)
- Expiry dates

---

## Data Constraints & Validation

### Statement Constraints

| Field | Constraint |
|-------|-----------|
| Role | Must be valid role ID from `VALID_ROLE_IDS` |
| Expiry Days | Must meet role minimum (0-90 days depending on role) |
| Author | Required, non-empty string |
| Statement Text | Required, sanitized with DOMPurify |
| IPFS Hash | Optional string or empty string |

### Verification Query Constraints

| Field | Constraint |
|-------|-----------|
| Duration | Between 30 and 365 days |
| Wallet Address | Valid Ethereum address |
| Role | Must be valid role ID |
| Proof Text | Optional string |

---

## Data Size Considerations

### Storage Limits

- **Entity Key**: 32 bytes (fixed)
- **Statement Content**: Unlimited (but gas costs scale with size)
- **Annotations**: Limited by blockchain block size
- **IPFS Integration**: Large data stored off-chain, hash on-chain

### Best Practices

- Keep statement text concise (< 1000 characters ideal)
- Use IPFS for documents, images, large files
- Store only hash reference in `ipfs_hash` annotation
- Sanitize all user input before encoding

---

## Security Features

### Input Sanitization

```typescript
const sanitizeInput = (text: string): string => {
  return DOMPurify.sanitize(text.trim());
}
```

- Prevents XSS attacks
- Removes malicious HTML/scripts
- Trims whitespace

### Immutability Guarantee

- Original content preserved in blockchain
- Verification records are separate entities
- Verifiable audit trail via blockchain
- Multiple verifications can exist per statement

### Access Control

- Only entity owner can create entities via their wallet
- Verification entities require verifier wallet signature
- Public read access for transparency

---

## Entity State Diagrams

### Statement Entity Lifecycle

```
[Created] ──────────────> [Pending]
    ↓                         ↓
    │                   [Verifications Created]
    │                     (separate entities)
    │                         ↓
    └──────────────> [Expired] <──┘
```

### User Verification Lifecycle

```
[User Submits Query] ──> [verification_query: pending]
         ↓
    [Verifier Reviews]
         ↓
    ┌────┴────┐
    ↓         ↓
[user_verification: verified] [user_verification: rejected]
    ↓         ↓
[Expired] [Expired]
```

---

## Example Entity JSON

### Statement Entity (Full)

```json
{
  "entityKey": "0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef",
  "content": "I commit to reducing carbon emissions by 50% by 2030",
  "metadata": {
    "expiresAtBlock": "98765432",
    "owner": "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb",
    "stringAnnotations": {
      "project": "CivicCommit",
      "type": "statement",
      "role": "politician",
      "submitter_addr": "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb",
      "author": "Jane Doe",
      "verification_status": "pending",
      "ipfs_hash": ""
    },
    "numericAnnotations": {
      "timestamp": 1729000000000,
      "expiry": 1731592000000
    }
  }
}
```

### Statement Verification Entity (Full)

```json
{
  "entityKey": "0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890",
  "content": "Valid government credentials verified",
  "metadata": {
    "expiresAtBlock": "98901234",
    "owner": "0xABC123def456789ABC123def456789ABC123def4",
    "stringAnnotations": {
      "project": "CivicCommit",
      "type": "statement_verification",
      "statement_entity_key": "0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef",
      "status": "verified",
      "verifier_addr": "0xABC123def456789ABC123def456789ABC123def4",
      "verification_reason": "Valid government credentials verified"
    },
    "numericAnnotations": {
      "timestamp": 1729086400000,
      "verified_on": 1729086400000
    }
  }
}
```

### Verification Query Entity (Full)

```json
{
  "entityKey": "0xfedcba0987654321fedcba0987654321fedcba0987654321fedcba0987654321",
  "content": "Role verification request for politician. Government ID and election certificate attached via IPFS.",
  "metadata": {
    "expiresAtBlock": "99012345",
    "owner": "0x893a24Bb1234567890123456789012345678901234",
    "stringAnnotations": {
      "project": "CivicCommit",
      "type": "verification_query",
      "role": "politician",
      "wallet_address": "0x893a24Bb1234567890123456789012345678901234",
      "ipfs_hash": "QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG",
      "status": "pending"
    },
    "numericAnnotations": {
      "timestamp": 1729000000000,
      "expiry": 1736692800000,
      "duration_days": 90
    }
  }
}
```

### User Verification Entity (Full)

```json
{
  "entityKey": "0x567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef1234",
  "content": "Documents verified. Government ID matches provided information.",
  "metadata": {
    "expiresAtBlock": "99123456",
    "owner": "0xABC123def456789ABC123def456789ABC123def4",
    "stringAnnotations": {
      "project": "CivicCommit",
      "type": "user_verification",
      "user_wallet_address": "0x893a24Bb1234567890123456789012345678901234",
      "role": "politician",
      "status": "verified",
      "verifier_addr": "0xABC123def456789ABC123def456789ABC123def4",
      "verification_reason": "Documents verified. Government ID matches provided information."
    },
    "numericAnnotations": {
      "timestamp": 1729172800000,
      "verified_on": 1729172800000,
      "expiry": 1761122400000,
      "duration_days": 365
    }
  }
}
```

---

## Key API Functions

### Statement Operations

```typescript
// Submit a statement
await submitStatement(client, statementText, role, expiryDays, author, ipfsHash?)

// Create statement verification (by verifier)
await createStatementVerification(client, statementEntityKey, status, reason)

// Get verifications for a statement
await getStatementVerifications(client, statementEntityKey)

// Get latest verification status
await getStatementVerificationStatus(client, statementEntityKey)
```

### User Verification Operations

```typescript
// Submit verification request (by user)
await submitVerificationQuery(client, walletAddress, role, durationDays, proofText?, proofIpfsHash?)

// Create user verification (by verifier)
await createUserVerification(client, userWalletAddress, role, status, reason, durationDays?)

// Get user's verification records
await getUserVerificationStatus(client, userWalletAddress)

// Get latest verification status
await getUserLatestVerificationStatus(client, userWalletAddress)

// Get user's verified role (if any)
await getUserVerifiedRole(client, userWalletAddress)

// Query all verification requests
await getVerificationQueries(client, status?)
```

### Query and Filter Operations

```typescript
// Get project entities (with type filter)
await getProjectEntities(client, projectName?, entityType?)

// Get all entities (debugging)
await getAllEntities(client)

// Sort entities
sortEntities(entities, 'newest' | 'oldest' | 'expiry-asc' | 'expiry-desc')

// Filter by role
filterEntitiesByRole(entities, role)

// Filter by submitter
filterEntitiesBySubmitter(entities, submitterAddress)

// Filter by date range
filterEntitiesByDateRange(entities, beginDateStr, endDateStr)

// Filter by verification status
filterStatementsByVerificationStatus(entities, status)
filterPendingStatements(entities)
filterVerifiedStatements(entities)
filterRejectedStatements(entities)

// Filter by verifier
filterStatementsByVerifier(entities, verifierAddress)
```

---



## Performance Considerations

### Query Optimization

- **Use specific queries**: `project="X" && type="Y"` faster than fetching all
- **Client-side filtering**: Use for complex multi-condition filters
- **Batch operations**: Use `Promise.all()` for parallel metadata fetching
- **Pagination**: Implement for large result sets

### Caching Strategy

- Cache frequently accessed entities client-side
- Invalidate cache on updates
- Use entity key as cache key
- Consider implementing service worker caching

---

## Backup & Recovery

### Data Persistence

- **Primary**: Arkhiv blockchain network
- **Secondary**: IPFS for large files
- **User responsibility**: Save entity keys for later retrieval

### Recovery Process

```typescript
// Retrieve entity by key
const entityKey = "0x1234...";
const storageValue = await client.getStorageValue(entityKey);
const metadata = await client.getEntityMetaData(entityKey);
```

No traditional backup needed - data persists on blockchain until BTL expiry.