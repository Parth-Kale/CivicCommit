# Custom Hooks Documentation

## Overview

This document provides comprehensive documentation for all custom React hooks used in the CivicCommit project. These hooks manage interactions with the Golem blockchain client, handle user authentication, and manage statement submissions and retrievals.

---

## Table of Contents

1. [useGolemClient](#usegolemclient)
2. [useRetrieveStatements](#useretrievestatements)
3. [useStatementSubmission](#usestatementsubmission)
4. [useUserStatements](#useuserstatements)
5. [useVerificationStatus](#useverificationstatus)
6. [useAllUsers](#useallusers)

---

## useGolemClient

**File:** `useGolemClient.ts`

### Purpose
Initializes and manages the Golem blockchain client connection, wrapping the Ethereum provider with security restrictions.

### Features
- Connects to Golem network when wallet is connected
- Implements method whitelisting for security
- Auto-reconnects when wallet connection changes
- Provides error handling and loading states

### Return Values

```typescript
{
  golemClient: any | null,      // The initialized Golem client instance
  loading: boolean,              // True during initialization
  error: string | null          // Error message if initialization fails
}
```

### Allowed Ethereum Methods

The hook restricts Ethereum provider methods to a whitelist for security:

- `eth_accounts`
- `eth_chainId`
- `eth_sendTransaction`
- `eth_getTransactionReceipt`
- `eth_blockNumber`
- `eth_getTransactionByHash`
- `eth_getBlockByNumber`
- `eth_requestAccounts`
- `eth_call`

### Configuration

- **Chain ID:** `60138453025`
- **RPC URL:** `https://kaolin.hoodi.arkiv.network/rpc`
- **WebSocket URL:** `wss://kaolin.hoodi.arkiv.network/rpc/ws`

### Dependencies
- `wagmi` (useAccount)
- `golem-base-sdk`
- `ethers`

### Usage Example

```typescript
const { golemClient, loading, error } = useGolemClient();

if (loading) return <div>Connecting...</div>;
if (error) return <div>Error: {error}</div>;
if (!golemClient) return <div>Please connect your wallet</div>;
```

---

## useRetrieveStatements

**File:** `useRetrieveStatements.ts`

### Purpose
Manages retrieval, filtering, and sorting of statements from the Golem blockchain.

### Features
- Auto-retrieves statements when client is ready
- Rate limiting (2 second cooldown)
- Multiple filtering options
- Sorting capabilities
- Caches statements in state

### Return Values

```typescript
{
  statements: Statement[],                    // Array of retrieved statements
  loading: boolean,                           // True during retrieval
  error: string | null,                      // Error message if retrieval fails
  retrieveStatements: () => Promise<Statement[]>,  // Fetch statements
  sortStatements: (sortOrder) => void,       // Sort statements
  filterByRole: (role: string) => void,      // Filter by role
  filterBySubmitter: (address: string) => void,    // Filter by submitter
  filterByDateRange: (begin: string, end: string) => void,  // Filter by date
  hasStatements: boolean                     // True if statements exist
}
```

### Statement Interface

```typescript
interface Statement {
  entityKey: string;
  content: string;
  metadata: {
    expiresAtBlock: number;
    owner: string;
    stringAnnotations: {
      project?: string;
      role?: string;
      ipfs_hash?: string;
      submitter_addr?: string;
      author?: string;
    };
    numericAnnotations: {
      timestamp?: number;
      expiry?: number;
    };
  };
}
```

### Sort Options

- `'newest'` - Most recent first
- `'oldest'` - Oldest first
- `'expiry-asc'` - Expiring soonest first
- `'expiry-desc'` - Expiring latest first

### Usage Example

```typescript
const { 
  statements, 
  loading, 
  sortStatements, 
  filterByRole 
} = useRetrieveStatements();

// Sort by newest
sortStatements('newest');

// Filter by role
filterByRole('citizen');

// Filter by date range
filterByDateRange('2025-01-01', '2025-12-31');
```

### Rate Limiting

The hook implements a 2-second rate limit between requests to prevent API overload.

---

## useStatementSubmission

**File:** `useSubmissionStatement.ts`

### Purpose
Handles submission of new statements to the Golem blockchain.

### Features
- Statement submission with metadata
- Transaction tracking
- IPFS hash support
- Error handling
- Reset functionality

### Return Values

```typescript
{
  submit: (statement, role, expiryDays, author, ipfsHash?) => Promise<SubmissionResult>,
  isSubmitting: boolean,           // True during submission
  error: string | null,           // Error message if submission fails
  transactionHash: string | null, // Transaction/entity key
  submissionResult: SubmissionResult | null,  // Full submission result
  canSubmit: boolean,             // True if client is ready
  reset: () => void               // Reset all state
}
```

### SubmissionResult Interface

```typescript
interface SubmissionResult {
  receipts: any[];      // Transaction receipts
  entityKey: string;    // Unique identifier for the statement
  timestamp: number;    // Submission timestamp
}
```

### Parameters for `submit()`

- **statement** (string): The content of the statement
- **role** (string): The role of the submitter (e.g., 'citizen', 'official')
- **expiryDays** (number): Number of days until statement expires
- **author** (string): Name of the author
- **ipfsHash** (string, optional): IPFS hash for additional content

### Usage Example

```typescript
const { submit, isSubmitting, error, reset } = useStatementSubmission();

const handleSubmit = async () => {
  try {
    const result = await submit(
      "My civic commitment statement",
      "citizen",
      30,
      "John Doe",
      "QmXyz..."
    );
    console.log('Submitted:', result.entityKey);
  } catch (err) {
    console.error('Submission failed:', err);
  }
};
```

---

## useUserStatements

**File:** `useUserStatements.ts`

### Purpose
Retrieves all statements submitted by the currently connected wallet address.

### Features
- Auto-fetches when wallet connects
- Filters statements by current user
- Updates when wallet changes

### Return Values

```typescript
{
  userStatements: Statement[],  // Array of user's statements
  loading: boolean,             // True during fetch
  error: string | null         // Error message if fetch fails
}
```

### Usage Example

```typescript
const { userStatements, loading, error } = useUserStatements();

if (loading) return <div>Loading your statements...</div>;
if (error) return <div>Error: {error}</div>;

return (
  <div>
    <h2>Your Statements ({userStatements.length})</h2>
    {userStatements.map(statement => (
      <div key={statement.entityKey}>
        {statement.content}
      </div>
    ))}
  </div>
);
```

---

## useVerificationStatus

**File:** `useVerificationStatus.ts`

### Purpose
Checks the verification status and role of the currently connected user.

### Features
- Real-time verification status checking
- Role validation against VALID_ROLES
- Expiry tracking
- Auto-updates when wallet changes

### Return Values

```typescript
{
  isVerified: boolean,      // True if user is verified
  userRole: string,         // User's verified role
  verifiedAt: number,       // Verification timestamp
  expiry: number,           // Expiration timestamp
  entityKey: string,        // Verification entity key
  isLoading: boolean,       // True during check
  error: string | null     // Error message if check fails
}
```

### Verification Criteria

A user is considered verified if:
1. They have a verification entity with their wallet address
2. Status is "verified" or "approved"
3. Verification has not expired (if expiry is set)
4. Role matches a valid role in VALID_ROLES

### Usage Example

```typescript
const { isVerified, userRole, expiry, isLoading } = useVerificationStatus();

if (isLoading) return <div>Checking verification...</div>;

if (isVerified) {
  return (
    <div>
      <p>Verified as: {userRole}</p>
      <p>Expires: {new Date(expiry).toLocaleDateString()}</p>
    </div>
  );
} else {
  return <div>Not verified. Please apply for verification.</div>;
}
```

---

## useAllUsers

**File:** `useAllUsers.ts`

### Purpose
Retrieves all verified users on the platform with their submission statistics.

### Features
- Fetches all verified users
- Counts submissions per user
- Filters expired verifications
- Provides comprehensive user data

### Return Values

```typescript
{
  users: PlatformUser[],    // Array of all verified users
  loading: boolean,          // True during fetch
  error: string | null      // Error message if fetch fails
}
```

### PlatformUser Interface

```typescript
interface PlatformUser {
  walletAddress: string;           // User's wallet address
  role: string;                    // User's verified role
  verificationEntityKey: string;   // Verification entity key
  verifiedAt: number;              // Verification timestamp
  expiry: number;                  // Expiration timestamp
  submissionCount: number;         // Number of statements submitted
}
```

### Usage Example

```typescript
const { users, loading, error } = useAllUsers();

if (loading) return <div>Loading users...</div>;
if (error) return <div>Error: {error}</div>;

return (
  <div>
    <h2>Verified Users ({users.length})</h2>
    <table>
      <thead>
        <tr>
          <th>Address</th>
          <th>Role</th>
          <th>Submissions</th>
        </tr>
      </thead>
      <tbody>
        {users.map(user => (
          <tr key={user.walletAddress}>
            <td>{user.walletAddress}</td>
            <td>{user.role}</td>
            <td>{user.submissionCount}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);
```

---

## Common Patterns

### Error Handling

All hooks follow a consistent error handling pattern:

```typescript
try {
  // Operation
} catch (err) {
  const errorMessage = err instanceof Error ? err.message : 'Default error message';
  setError(errorMessage);
  throw err; // or handle gracefully
}
```

### Loading States

All hooks provide loading states that should be checked before accessing data:

```typescript
if (loading) return <LoadingSpinner />;
if (error) return <ErrorMessage error={error} />;
// Render data
```

### Dependencies

All hooks depend on:
- `useGolemClient()` being available (except useGolemClient itself)
- Wallet connection via wagmi's `useAccount()`
- Golem SDK operations from `@/lib/golem-operations`

---

## Best Practices

1. **Always check loading and error states** before rendering data
2. **Handle the case where golemClient is null** (user not connected)
3. **Use reset functions** to clear state when appropriate
4. **Be mindful of rate limits** when calling retrieval functions
5. **Cache data appropriately** - most hooks auto-fetch and cache
6. **Watch for wallet changes** - hooks auto-update on wallet connection changes

---

## Dependencies Overview

### External Libraries
- `wagmi` - Ethereum wallet connection management
- `golem-base-sdk` - Golem blockchain SDK
- `ethers` - Ethereum provider interface

### Internal Dependencies
- `@/lib/golem-operations` - Helper functions for Golem operations
- `@/lib/roles` - Valid role definitions (VALID_ROLES)

---

## Security Considerations

1. **Method Whitelisting**: useGolemClient restricts Ethereum methods to a secure whitelist
2. **Address Validation**: All hooks validate wallet addresses before operations
3. **Role Validation**: useVerificationStatus validates roles against VALID_ROLES
4. **Expiry Checking**: Verification and statement expiry is checked before displaying data
5. **Rate Limiting**: useRetrieveStatements implements rate limiting to prevent API abuse

---

## Troubleshooting

### "Golem client not initialized"
- Ensure wallet is connected
- Check that MetaMask is installed
- Verify network configuration

### "Method X is not allowed"
- The method is not in the ALLOWED_METHODS whitelist
- Add the method to the whitelist if it's safe and necessary

### "Please wait some time before a new request"
- Rate limit exceeded (2 seconds between requests)
- Wait before making another retrieval request

### Statements not appearing
- Check that statements have the correct project annotation ("CivicCommit")
- Verify statements haven't expired
- Check console for errors during retrieval

---

## Version Information

**Last Updated:** October 2025  
**Golem SDK Version:** As specified in package.json  
**React Version:** 18+  
**TypeScript:** 5+