# CivicCommit Database Schema

## Overview

CivicCommit uses the **Golem Base Network** as its decentralized database layer. Data is stored as immutable "Entities" with queryable metadata annotations. Unlike traditional databases, Golem Base provides:

- **Immutability**: Entities can be updated but maintain a verifiable history
- **Decentralization**: Data stored across a distributed network
- **Expiry Management**: Automatic data lifecycle via BTL (Block Time to Live)
- **Rich Querying**: Annotation-based filtering and searching

---

## Entity Types

The system uses two primary entity types, distinguished by the `type` annotation:

### 1. Statement Entities (`type: "statement"`)
Political statements submitted by users

### 2. Verification Query Entities (`type: "verification_query"`)
Role verification requests for users seeking verified status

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
| `verified_by` | string | ✓ | Verifier's wallet address | `"0xABC123..."` or `"X"` (unverified) |
| `verification_reason` | string | ✓ | Reason for verification decision | `"Valid credentials"` or `"X"` (none) |
| `ipfs_hash` | string | ✗ | IPFS hash for additional data | `"QmXyz123..."` or `""` |

### Numeric Annotations

| Key | Type | Required | Description | Example |
|-----|------|----------|-------------|---------|
| `timestamp` | number | ✓ | Submission time (Unix ms) | `1729000000000` |
| `expiry` | number | ✓ | Absolute expiry time (Unix ms) | `1731592000000` |
| `verified_on` | number | ✓ | Verification timestamp (Unix ms) | `1729086400000` |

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

## Verification Query Entity Schema

Used for role verification requests (separate from statement verification).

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
| `ipfs_hash` | string | ✗ | IPFS hash for proof documents | `"QmAbc456..."` or `""` |
| `status` | string | ✓ | Query status | `"pending"`, `"verified"`, `"rejected"`, `"pending_review"` |
| `verified_by` | string | ✗ | Verifier's address (after review) | `"0xDEF789..."` |
| `verification_reason` | string | ✗ | Reason for decision | `"Documents verified"` |

### Numeric Annotations

| Key | Type | Required | Description | Example |
|-----|------|----------|-------------|---------|
| `timestamp` | number | ✓ | Request time (Unix ms) | `1729000000000` |
| `expiry` | number | ✓ | Expiry time (Unix ms) | `1731592000000` |
| `duration_days` | number | ✓ | Verification duration | `30`, `90`, `365` |
| `verification_timestamp` | number | ✗ | When verified (Unix ms) | `1729086400000` |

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
7. Entity stored on Golem Base network
   ↓
8. Entity Key returned to user
```

### Verification Update Flow

```
1. Verifier reviews statement
   ↓
2. Decision made (verify/reject)
   ↓
3. Current entity data fetched
   ↓
4. Existing annotations preserved
   ↓
5. New verification annotations added:
   - verification_status: "verified"/"rejected"
   - verified_by: verifier address
   - verified_on: timestamp
   - verification_reason: optional reason
   ↓
6. Entity updated via updateEntities()
   ↓
7. Updated entity stored on network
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

### Query by Verification Status

```typescript
query = 'project="CivicCommit" && type="statement" && verification_status="verified"'
```

### Query Verification Requests

```typescript
query = 'project="CivicCommit" && type="verification_query" && status="pending"'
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
2. **Type Index**: `type="statement"` or `type="verification_query"` - Separates entity types
3. **Role Index**: `role="politician"` - Filters by role
4. **Status Index**: `verification_status="verified"` - Filters by verification state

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
| IPFS Hash | Optional, string or empty |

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
- Updates create new versions, old versions remain
- Verifiable audit trail via blockchain

### Access Control

- Only entity owner can update via their wallet
- Verification updates require verifier wallet signature
- Public read access for transparency

---

## Entity State Diagram

```
Statement Entity Lifecycle:

[Created] ──────────────> [Pending]
    ↓                         ↓
    │                    [Under Review]
    │                         ↓
    │                    ┌────┴────┐
    │                    ↓         ↓
    │                [Verified] [Rejected]
    │                    ↓         ↓
    └──────────────> [Expired] <──┘
```

---

## Example Entity JSON

### Statement Entity (Full)

```json
{
  "entityKey": "0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef",
  "content": "I commit to reducing carbon emissions by 50% by 2030",
  "metadata": {
    "expiresAtBlock": 98765432,
    "owner": "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb",
    "stringAnnotations": {
      "project": "CivicCommit",
      "type": "statement",
      "role": "politician",
      "submitter_addr": "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb",
      "author": "Jane Doe",
      "verification_status": "verified",
      "verified_by": "0xABC123def456789ABC123def456789ABC123def4",
      "verification_reason": "Valid government credentials verified",
      "ipfs_hash": ""
    },
    "numericAnnotations": {
      "timestamp": 1729000000000,
      "expiry": 1731592000000,
      "verified_on": 1729086400000
    }
  }
}
```

### Verification Query Entity (Full)

```json
{
  "entityKey": "0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890",
  "content": "Role verification request for politician. Government ID and election certificate attached via IPFS.",
  "metadata": {
    "expiresAtBlock": 98901234,
    "owner": "0x893a24Bb1234567890123456789012345678901234",
    "stringAnnotations": {
      "project": "CivicCommit",
      "type": "verification_query",
      "role": "politician",
      "wallet_address": "0x893a24Bb1234567890123456789012345678901234",
      "ipfs_hash": "QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG",
      "status": "pending",
      "verified_by": "",
      "verification_reason": ""
    },
    "numericAnnotations": {
      "timestamp": 1729000000000,
      "expiry": 1736692800000,
      "duration_days": 90,
      "verification_timestamp": 0
    }
  }
}
```

---

## Migration & Versioning

### Schema Evolution

Currently using **v1.0** schema. Future changes should:

1. Add new annotations without removing old ones
2. Use version annotation to track schema updates
3. Maintain backward compatibility with queries
4. Document all changes in changelog

### Suggested Version Annotation

```typescript
new Annotation("schema_version", "1.0")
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

- **Primary**: Golem Base blockchain network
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