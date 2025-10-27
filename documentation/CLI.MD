# CivicCommit CLI: Developer Documentation

This document provides a comprehensive technical reference for the CivicCommit Command Line Interface (CLI). It details the project structure, data schema, and provides an in-depth guide to all available commands, their options, and usage examples.

## Table of Contents
1.  [Overview](#1-overview)
2.  [Getting Started](#2-getting-started)
3.  [Project Structure](#3-project-structure)
4.  [Data Schema on Golem Base](#4-data-schema-on-golem-base)
5.  [Core Logic (`core/app.ts`)](#5-core-logic-coreappts)
6.  [CLI Command Reference](#6-cli-command-reference)
    *   [6.1 `submit`](#61-submit)
    *   [6.2 `list`](#62-list)
    *   [6.3 `roles`](#63-roles)
    *   [6.4 `check-key`](#64-check-key)

---

## 1. Overview

CivicCommit is a decentralized platform for creating a permanent, publicly verifiable record of political statements and commitments. The CLI is the primary tool for interacting with this platform, allowing users to write data to and read data from the Golem Base network.

---

## 2. Getting Started

**Prerequisites:**
*   Node.js (v16 or higher recommended)
*   NPM (or an equivalent package manager like Yarn)

**Installation & Setup:**

1.  **Clone the Repository:**
    ```bash
    git clone <repository-url>
    cd civic-commit
    ```

2.  **Install Dependencies:**
    ```bash
    npm install
    ```

3.  **Generate a Wallet:** The CLI requires a cryptographic key for authentication. A setup script is provided for this.
    ```bash
    npm run generate-wallet
    ```
    This command executes `wallet.ts` and creates a `private.key` file in the project's root directory.

    **What happens during wallet generation:**
    - Creates a new Ethereum wallet using `@ethereumjs/wallet`
    - Generates a random private key
    - Saves the private key to `private.key` file
    - Displays the public wallet address
    - Prevents overwriting if `private.key` already exists

    ⚠️ **Security Warning:** The `private.key` file is your identity. **NEVER** commit it to version control or share it. Back it up securely.
    
    ⚠️ **Important Note:** This wallet generation is for Phase 1 development purposes. The wallet will need to be topped up with tokens by Kaolin for network operations.

---

## 3. Project Structure

| Path               | Description                                                                                                   |
| ------------------ | ------------------------------------------------------------------------------------------------------------- |
| `cli.ts`           | The CLI entry point. Uses `commander` to define commands, parse arguments, and call the core application logic. |
| `core/app.ts`      | The core application logic. Handles all communication with the Golem Base SDK, including entity creation and queries. |
| `systems/roles.ts` | Defines the business logic for user roles, including validation rules and role-specific configurations.        |
| `config/env.ts`    | Centralized configuration for Golem Base network settings (node ID, RPC endpoints, project name).             |
| `utils/*.ts`       | Utility functions, such as date validation helpers.                                                           |

---

## 4. Data Schema on Golem Base

Statements are stored as "Entities". Each entity contains the raw statement content and a set of queryable metadata "annotations".

*   **Content Data:** The UTF-8 encoded text of the statement.
*   **Block Time to Live (BTL):** Calculated as `expiryDays × 1440 × 30` (BTL lasts 2 seconds, so 1440 = 30 blocks/min × 60 mins × 24 hours)
*   **Metadata Annotations:**

| Annotation Key     | Type      | Description                                                                     |
| ------------------ | --------- | ------------------------------------------------------------------------------- |
| `project`          | `String`  | A static identifier (`"CivicCommit"`) used to query all statements for this app.  |
| `role`             | `String`  | The role of the submitter (e.g., `politician`, `citizen`). See roles section below. |
| `submitter_addr`   | `String`  | The public wallet address of the entity owner.                                    |
| `ipfs_hash`        | `String`  | An optional IPFS hash for linking to external documents or media (empty string if not provided). |
| `timestamp`        | `Numeric` | A Unix timestamp (in milliseconds) of when the statement was submitted.           |
| `expiry`           | `Numeric` | An absolute Unix timestamp (in milliseconds) of when the statement expires (calculated as `Date.now() + expiryDays × 86400000`). |

### 4.1 Valid Roles and Requirements

The system defines six role types, each with specific minimum expiry requirements:

| Role ID        | Label                     | Min Expiry Days | Description                           |
| -------------- | ------------------------- | --------------- | ------------------------------------- |
| `politician`   | Elected Official          | 30              | For elected political representatives |
| `activist`     | Community Activist        | 7               | For community organizers              |
| `organization` | Non-Profit Organization   | 90              | For organizational commitments        |
| `citizen`      | Citizen                   | 1               | For general public statements         |
| `anonymous`    | Anonymous Person          | 14              | For anonymous submissions             |
| `dev`          | Developer                 | 0               | For testing and development           |

**Role Validation Rules:**
- Role must be one of the valid role IDs listed above (case-sensitive)
- Expiry days must meet or exceed the minimum requirement for the selected role
- Invalid role or insufficient expiry days will result in submission failure

---

## 5. Core Logic (`core/app.ts`)

This file acts as the bridge between the CLI and the Golem Base network. Key functions include:

*   **`getClient()`**: Lazily initializes the Golem client, reading `private.key` to establish a connection. Uses singleton pattern for efficient resource usage.
*   **`submitStatement(statementText, role, expiryDays, ipfsHash?)`**: 
    - Validates statement input using role-specific rules
    - Converts expiry days to BTL (Block Time to Live)
    - Constructs and sends the `createEntities` transaction to the network
    - Returns array of `CreateEntityReceipt` objects on success
*   **`getProjectEntities()`**: 
    - Queries the network for all entities tagged with `project="CivicCommit"`
    - Fetches full metadata for each entity asynchronously
    - Decodes entity content from UTF-8
    - Returns processed array with error handling for individual entities
*   **`printBalance()`**: Displays current wallet balance in both Wei and Eth units
*   **Filter Functions**: A suite of pure functions for in-memory data manipulation:
    - `filterEntitiesByRole(entities, role)`: Filters by role annotation
    - `filterEntitiesBySubmitter(entities, address)`: Case-insensitive address filtering
    - `filterEntitiesByDateRange(entities, beginDate, endDate)`: Date range filtering with full-day inclusion
*   **`sortEntities(entities, sortOrder)`**: Supports four sort orders:
    - `'newest'`: Most recent timestamp first
    - `'oldest'`: Earliest timestamp first
    - `'expiry-asc'`: Soonest to expire first
    - `'expiry-desc'`: Latest to expire first
*   **`hasPrivateKey()`**: Non-throwing check for private key file existence

### 5.1 Technical Implementation Details

**Encoding:**
- Text encoder/decoder using UTF-8 for statement content
- Private key stored as raw bytes, wrapped in `Tagged("privatekey", keyBytes)`

**Error Handling:**
- All major functions include try-catch blocks
- Entity processing failures are logged but don't halt the entire query
- Clear error messages for missing files, network issues, and validation failures

**Performance Optimizations:**
- Lazy client initialization (only created when first needed)
- Singleton pattern for client reuse across operations
- Parallel entity metadata fetching using `Promise.all()`

---

## 6. CLI Command Reference

### 6.1 `submit`

This command creates a new, immutable political statement on the Golem Base network.

**Usage:**
```bash
npm run cli submit -s <text> -r <role> [options]
```

**Required Options:**

| Option                   | Description                                           |
| ------------------------ | ----------------------------------------------------- |
| `-s, --statement <text>` | The statement text to submit                          |
| `-r, --role <role>`      | Role of the submitter. Valid options: `politician`, `activist`, `organization`, `citizen`, `anonymous`, `dev` |

**Optional Options:**

| Option                | Default | Description                                    |
| --------------------- | ------- | ---------------------------------------------- |
| `-e, --expiry <days>` | `30`    | Number of days until the statement expires. Must meet role minimum. |
| `-i, --ipfs <hash>`   | None    | IPFS hash for linking additional data/documents |

**Role-Specific Expiry Requirements:**

When submitting, ensure your expiry days meet the minimum for your role:
- `politician`: minimum 30 days
- `organization`: minimum 90 days
- `anonymous`: minimum 14 days
- `activist`: minimum 7 days
- `citizen`: minimum 1 day
- `dev`: minimum 0 days (testing only)

**Examples:**

1. **Basic submission:**
   ```bash
   npm run cli submit -s "I support renewable energy initiatives" -r citizen
   ```

2. **With custom expiry:**
   ```bash
   npm run cli submit -s "We commit to reducing emissions by 50%" -r politician -e 90
   ```

3. **With IPFS reference:**
   ```bash
   npm run cli submit -s "Full policy document attached" -r organization -i QmXyz123...
   ```

**Output:**

On success, the command outputs:
```
Submitting statement: "I support renewable energy initiatives"
Role: citizen, Expiry: 30 days

Success! Statement submitted with the following details:
Entity ID: 0x1234abcd...
Expires at block: 98765432
```

**Error Handling:**

- Invalid role: Displays available valid roles
- Insufficient expiry days: Shows minimum required for the selected role
- Missing private key: Prompts to ensure `private.key` exists
- Network errors: Displays connection/transaction error messages

**Validation Rules:**

The submit command performs the following validations before submission:
1. **Role Validation**: Role must be one of the six valid role IDs (case-sensitive)
2. **Expiry Validation**: Expiry days must meet or exceed the role's minimum requirement
3. **Statement Input**: Statement text is required and cannot be empty
4. **Authentication**: Valid `private.key` file must exist

**Technical Details:**

- Statements are encoded using UTF-8
- BTL (Block Time to Live) is calculated as: `expiryDays × 1440 × 30`
  - BTL blocks last 2 seconds each
  - 1440 blocks = 30 blocks/min × 60 mins × 24 hours (one day)
- Expiry timestamp is absolute: `Date.now() + expiryDays × 86400000`
- Submitter address is automatically captured from your wallet

---

### 6.2 `list`

Retrieves and displays all CivicCommit statements from the Golem Base network with powerful filtering and sorting capabilities.

**Usage:**
```bash
npm run cli list [options]
```

**Options:**

| Option                       | Description                                                    |
| ---------------------------- | -------------------------------------------------------------- |
| `-j, --json`                 | Output results in JSON format                                  |
| `-r, --role <role>`          | Filter statements by submitter role                            |
| `-s, --submitter <address>`  | Filter by specific wallet address                              |
| `-o, --sort <order>`         | Sort order: `newest`, `oldest`, `expiry-asc`, `expiry-desc`    |
| `-b, --begin-date <date>`    | Filter by start date (format: dd-mm-yyyy)                      |
| `-e, --end-date <date>`      | Filter by end date (format: dd-mm-yyyy)                        |

**Sort Orders:**

- `newest` (default): Most recent submissions first
- `oldest`: Earliest submissions first
- `expiry-asc`: Soonest to expire first
- `expiry-desc`: Latest to expire first

**Examples:**

1. **List all statements:**
   ```bash
   npm run cli list
   ```

2. **Filter by role:**
   ```bash
   npm run cli list -r politician
   ```

3. **Filter by date range:**
   ```bash
   npm run cli list -b 01-01-2024 -e 31-12-2024
   ```

4. **Combined filtering and sorting:**
   ```bash
   npm run cli list -r citizen --sort oldest
   ```

5. **Filter by submitter address:**
   ```bash
   npm run cli list -s 0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb
   ```

6. **JSON output for programmatic use:**
   ```bash
   npm run cli list -j > statements.json
   ```

**Output Format (Text):**

```
Fetching CivicCommit statements...

Found 3 statement(s):

1. Statement: "I support renewable energy initiatives"
   Entity ID: 0x1234abcd...
   Role: citizen
   Submitter: 0x742d35Cc...
   Submitted on: 15-10-2024
   Expires at block: 98765432
   Expiry date: 14-11-2024

2. Statement: "We commit to reducing emissions by 50%"
   Entity ID: 0x5678efgh...
   Role: politician
   Submitter: 0x893a24Bb...
   Submitted on: 16-10-2024
   Expires at block: 98801234
   Expiry date: 14-01-2025

3. Statement: "Full policy document attached"
   Entity ID: 0x9012ijkl...
   Role: organization
   Submitter: 0x123def45...
   Submitted on: 17-10-2024
   Expires at block: 98823456
   Expiry date: 16-11-2024
```

**Output Format (JSON):**

```json
[
  {
    "entityKey": "0x1234abcd...",
    "content": "I support renewable energy initiatives",
    "metadata": {
      "expiresAtBlock": 98765432,
      "stringAnnotations": [
        { "key": "role", "value": "citizen" },
        { "key": "submitter_addr", "value": "0x742d35Cc..." }
      ],
      "numericAnnotations": [
        { "key": "timestamp", "value": "1728950400000" },
        { "key": "expiry", "value": "1731542400000" }
      ]
    }
  }
]
```

**Date Range Filtering:**

- Both `--begin-date` and `--end-date` must be provided together
- Date format must be `dd-mm-yyyy` (e.g., `15-03-2024`)
- End date is inclusive (includes all statements from that entire day)
- Begin date must be before or equal to end date
- Invalid date ranges will produce an error message
- Dates are validated for proper format and logical consistency

**Technical Details:**

- Date filtering uses the `timestamp` annotation (Unix milliseconds)
- End date includes full 24 hours: `endTimestamp + 86399999` milliseconds
- Query uses: `project="CivicCommit"` to fetch all CivicCommit entities
- Metadata is fetched asynchronously with parallel processing via `Promise.all()`
- Case-insensitive submitter address filtering
- Entities without required annotations are filtered out

**Error Handling:**

- No statements found: "No statements found."
- Invalid sort order: Lists valid sort orders
- Invalid date format: Provides correct format guidance
- Missing date parameter: Requires both begin and end dates

---

### 6.3 `roles`

Lists all unique roles found in submitted statements. This is useful for discovering what roles are actively being used in the system.

**Usage:**
```bash
npm run cli roles
```

**Options:**

None. This command takes no arguments.

**Examples:**

```bash
npm run cli roles
```

**Output:**

```
Available roles:
  - citizen
  - organization
  - politician
```

**Use Cases:**

- Discovering active roles in the system
- Verifying role consistency across submissions
- Understanding the diversity of statement submitters
- Debugging role-related issues

**Notes:**

- Only displays roles that have been used in submitted statements
- Roles are sorted alphabetically
- If no statements exist, displays: "No roles found in submitted statements."

---

### 6.4 `check-key`

Verifies whether the required `private.key` file exists and is accessible. This is a diagnostic tool to help troubleshoot authentication issues.

**Usage:**
```bash
npm run cli check-key
```

**Options:**

None. This command takes no arguments.

**Examples:**

```bash
npm run cli check-key
```

**Output (Success):**

```
✓ Private key file found
The private.key file exists and can be used for authentication.
```

**Output (Failure):**

```
✗ Private key file not found
Please ensure that "private.key" exists in the current directory.
This file is required for authentication with the Golem Base network.
```

**Use Cases:**

- Troubleshooting authentication errors before submitting
- Verifying setup after cloning the repository
- Confirming key file location in CI/CD environments
- Quick diagnostic for permission issues

**Notes:**

- Does not validate the key content, only checks file existence
- Exit code 0 on success, 1 on failure
- Useful in shell scripts for conditional logic

---

## 7. Common Workflows

### Submitting Your First Statement

```bash
# 1. Check if you have a key
npm run cli check-key

# 2. If not, generate one
npm run generate-wallet

# 3. Submit a statement
npm run cli submit -s "My first political commitment" -r citizen

# 4. Verify it was saved
npm run cli list
```

### Monitoring Statements by Role

```bash
# View all politician statements, sorted by expiry
npm run cli list -r politician --sort expiry-asc

# Export to JSON for analysis
npm run cli list -r politician -j > politician_statements.json
```

### Date-Based Analysis

```bash
# Get all statements from Q4 2024
npm run cli list -b 01-10-2024 -e 31-12-2024

# Combine with role filtering
npm run cli list -r citizen -b 01-01-2024 -e 31-01-2024
```

---

## 8. Troubleshooting

### Private Key Issues

**Problem:** `Error: Private key file not found`

**Solutions:**
1. Run `npm run generate-wallet` to create a new key
2. Ensure you're in the correct directory
3. Check file permissions on `private.key`

### Invalid Role Errors

**Problem:** `Error: Invalid role. Valid roles are: ...`

**Solutions:**
1. Run `npm run cli roles` to see active roles in submitted statements
2. Check the valid role IDs: `politician`, `activist`, `organization`, `citizen`, `anonymous`, `dev`
3. Ensure role name matches exactly (case-sensitive)
4. Verify you're not using the label (e.g., use `politician` not `Elected Official`)

### Expiry Days Validation Error

**Problem:** `Error: Expiry days (X) must be at least Y for role 'Z'`

**Solutions:**
1. Check the minimum expiry requirements for your role:
   - `politician`: 30 days minimum
   - `organization`: 90 days minimum
   - `anonymous`: 14 days minimum
   - `activist`: 7 days minimum
   - `citizen`: 1 day minimum
   - `dev`: 0 days minimum
2. Increase the expiry days to meet the minimum requirement
3. Consider using a different role if the expiry constraint doesn't fit your use case

### Date Format Errors

**Problem:** `Error: Both --begin-date and --end-date must be provided`

**Solutions:**
1. Always provide both dates together
2. Use format: `dd-mm-yyyy`
3. Ensure begin date is before end date

---

## 9. Version History

- **v0.0.2a** - Current version with full command suite

---

## 10. License & Contributing

Please refer to the project's LICENSE file and CONTRIBUTING.md for details on how to contribute to CivicCommit.

---

## 11. API Reference

### Core Functions (from `core/app.ts`)

These functions can be imported and used programmatically:

```typescript
import {
  submitStatement,
  getProjectEntities,
  sortEntities,
  filterEntitiesByRole,
  filterEntitiesBySubmitter,
  filterEntitiesByDateRange,
  hasPrivateKey
} from './core/app.js';
```

#### `submitStatement(statementText, role, expiryDays, ipfsHash?)`

Submits a statement to the Golem Base network.

**Parameters:**
- `statementText` (string): The political statement text
- `role` (string): Valid role ID
- `expiryDays` (number): Days until expiry (must meet role minimum)
- `ipfsHash` (string, optional): IPFS hash for additional data

**Returns:** `Promise<CreateEntityReceipt[]>`

**Throws:** Error if validation fails or submission unsuccessful

#### `getProjectEntities()`

Retrieves all CivicCommit entities from the network.

**Returns:** `Promise<Entity[]>` - Array of processed entities with metadata

#### `sortEntities(entities, sortOrder)`

Sorts entities by timestamp or expiry.

**Parameters:**
- `entities` (any[]): Array of entities to sort
- `sortOrder` ('newest' | 'oldest' | 'expiry-asc' | 'expiry-desc'): Sort preference

**Returns:** Sorted array of entities

#### `filterEntitiesByRole(entities, role)`

Filters entities by role.

**Parameters:**
- `entities` (any[]): Array of entities
- `role` (string): Role to filter by

**Returns:** Filtered array

#### `filterEntitiesBySubmitter(entities, address)`

Filters entities by submitter address (case-insensitive).

**Parameters:**
- `entities` (any[]): Array of entities
- `address` (string): Wallet address

**Returns:** Filtered array

#### `filterEntitiesByDateRange(entities, beginDate, endDate)`

Filters entities by date range.

**Parameters:**
- `entities` (any[]): Array of entities
- `beginDate` (string): Start date (dd-mm-yyyy)
- `endDate` (string): End date (dd-mm-yyyy)

**Returns:** Filtered array

**Throws:** Error if date validation fails

#### `hasPrivateKey()`

Checks if private key file exists.

**Returns:** `boolean` - True if file exists

### Role Validation Functions (from `systems/roles.ts`)

```typescript
import {
  isRoleValid,
  getRoleConfig,
  validateStatementInput,
  VALID_ROLES,
  VALID_ROLE_IDS
} from './systems/roles.js';
```

#### `isRoleValid(role)`

Type guard for role validation.

**Parameters:**
- `role` (string): Role to validate

**Returns:** `boolean` - True if valid

#### `getRoleConfig(role)`

Gets configuration for a role.

**Parameters:**
- `role` (string): Valid role ID

**Returns:** Role configuration object with `id`, `label`, and `minExpiryDays`

**Throws:** Error if role is invalid

#### `validateStatementInput(role, expiryDays)`

Validates statement input before submission.

**Parameters:**
- `role` (string): Role to validate
- `expiryDays` (number): Expiry days to validate

**Throws:** Error if validation fails

---

## 12. Network Configuration

The application connects to the Golem Base network using configuration from `config/env.ts`:

- **Node ID**: Identifies the Golem Base node
- **HTTP RPC**: HTTP endpoint for blockchain queries
- **WebSocket RPC**: WebSocket endpoint for real-time updates
- **Project Name**: "CivicCommit" - used to tag and query all project entities
- **Private Key File**: "private.key" - location of authentication key