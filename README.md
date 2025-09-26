# CivicCommit

A decentralized platform for political statements built on the Golem Base network. CivicCommit allows users to submit, manage, and query political statements with role-based authentication and comprehensive filtering capabilities.

## Features

- **Political Statement Submission**: Submit statements with role-based authentication
- **Advanced Filtering**: Filter statements by role, submitter, and date range
- **Comprehensive Validation**: Robust date validation and role verification
- **Environment Configuration**: Flexible configuration through environment variables
- **CLI Interface**: Full-featured command-line interface for all operations
- **Type Safety**: Complete TypeScript support with comprehensive type definitions

## Quick Start

### Prerequisites

- Node.js 18+ 
- npm or yarn
- A private key file for Golem Base authentication

## Getting Started

NOTE: Make sure to run the following command inside the web folder, and not the base folder itself.

First, run the development server inside web folder:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Connecting to wallet

Click Connect Wallet button at the top right to connect your metamask account. It should automatically take the proper chain, and show the proper wallet ID
If facing issues with metamask installed, make sure you log in to the metamask and then refresh the page.

## Submitting Statement

Go to Submit Page from Navigation (or any other location), enter all the details, make sure wallet is connected and has funds, and then submit it. A metamask window should pop up, complete the payment and voila.

## Viewing Statement

Access the public directory, press refresh (it has a known bug to not show everything due to issues with rate limiting implementation).

You should be able to see some statements. Press on one to get additional details.

## Thank You, the CLI is currently deprecated.

### Installation - Deprecated Below this (Will update later)

1. Clone the repository:
```bash
git clone <repository-url>
cd CivicCommit
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment configuration:
```bash
cp env.example .env
# Edit .env with your configuration
```

4. Build the project:
```bash
npm run build
```

### Basic Usage

#### Submit a Statement
```bash
npm run cli submit -s "I support renewable energy initiatives" -r citizen
```

#### List All Statements
```bash
npm run cli list
```

#### Filter Statements
```bash
# Filter by role
npm run cli list -r politician

# Filter by date range
npm run cli list -b 01-01-2023 -e 31-12-2023

# Sort by newest first
npm run cli list --sort newest
```

#### Check Configuration
```bash
npm run cli check-key
```

## Architecture

### Core Modules

#### `src/core/app.ts`
The main application logic containing:
- **`getClient()`**: Lazy-loading Golem Base client initialization
- **`submitStatement()`**: Political statement submission with metadata
- **`getProjectEntities()`**: Entity retrieval and processing
- **`filterEntitiesBy*()`**: Various filtering functions
- **`sortEntities()`**: Entity sorting by multiple criteria

#### `src/cli/cli.ts`
Command-line interface with commands:
- **`submit`**: Submit new political statements
- **`list`**: List and filter statements
- **`roles`**: List available roles
- **`check-key`**: Verify private key configuration

#### `src/config/env.ts`
Environment configuration management:
- **`GolemConfig`**: Configuration interface
- **`golemConfig`**: Loaded configuration object
- **`validateConfig()`**: Configuration validation

#### `src/utils/dateValidation.ts`
Comprehensive date validation utilities:
- **`validateDateString()`**: Single date validation
- **`validateDateRange()`**: Date range validation
- **`parseDateString()`**: Date parsing with validation
- **`formatTimestampToDate()`**: Timestamp formatting

#### `src/systems/roles.ts`
Role-based authentication system:
- **`VALID_ROLES`**: Role definitions and configurations
- **`isRoleValid()`**: Role validation type guard
- **`getRoleConfig()`**: Role configuration retrieval

## Configuration

### Environment Variables

Create a `.env` file based on `env.example`:

```env
# Golem Base Configuration
GOLEM_NODE_ID=60138453025
GOLEM_HTTP_RPC=https://kaolin.holesky.golem-base.io/rpc
GOLEM_WS_RPC=wss://kaolin.holesky.golem-base.io/rpc/ws
PRIVATE_KEY_FILE=private.key
PROJECT_NAME=CivicCommit
```

### Configuration Options

| Variable | Description | Default |
|----------|-------------|---------|
| `GOLEM_NODE_ID` | Golem Base node ID | `60138453025` |
| `GOLEM_HTTP_RPC` | HTTP RPC endpoint | `https://kaolin.holesky.golem-base.io/rpc` |
| `GOLEM_WS_RPC` | WebSocket RPC endpoint | `wss://kaolin.holesky.golem-base.io/rpc/ws` |
| `PRIVATE_KEY_FILE` | Private key file path | `private.key` |
| `PROJECT_NAME` | Project name for annotations | `CivicCommit` |

## API Reference

### Core Functions

#### `submitStatement(statementText, role, expiryDays, ipfsHash?)`
Submits a political statement to the Golem Base network.

```typescript
const receipts = await submitStatement(
  "I support renewable energy initiatives",
  "citizen",
  30,
  "QmHash123..."
);
```

#### `getProjectEntities()`
Retrieves all project entities from the network.

```typescript
const entities = await getProjectEntities();
console.log(`Found ${entities.length} entities`);
```

#### `filterEntitiesByDateRange(entities, beginDate, endDate)`
Filters entities by date range with comprehensive validation.

```typescript
const recentStatements = filterEntitiesByDateRange(
  entities, 
  '01-01-2023', 
  '31-12-2023'
);
```

### Date Validation

#### `validateDateString(dateStr)`
Validates a date string in dd-mm-yyyy format.

```typescript
const result = validateDateString('25-12-2023');
if (result.isValid) {
  console.log('Valid date:', result.timestamp);
} else {
  console.log('Invalid date:', result.error);
}
```

#### `validateDateRange(beginDate, endDate)`
Validates a date range with begin/end date logic.

```typescript
const result = validateDateRange('01-01-2023', '31-12-2023');
if (result.isValid) {
  console.log('Valid date range');
} else {
  console.log('Invalid range:', result.error);
}
```

### Role System

#### `isRoleValid(role)`
Type guard function for role validation.

```typescript
if (isRoleValid(userRole)) {
  const config = getRoleConfig(userRole);
  console.log(`Min expiry: ${config.minExpiryDays} days`);
}
```

#### `getRoleConfig(role)`
Retrieves role configuration.

```typescript
const politicianConfig = getRoleConfig('politician');
console.log(`Label: ${politicianConfig.label}`);
```

## CLI Commands

### Submit Command
```bash
npm run cli submit -s "Statement text" -r citizen -e 30
```

**Options:**
- `-s, --statement <text>`: Statement text (required)
- `-r, --role <role>`: Submitter role (required)
- `-e, --expiry <days>`: Days until expiry (default: 30)
- `-i, --ipfs <hash>`: IPFS hash for additional data

### List Command
```bash
npm run cli list -r citizen --sort newest -b 01-01-2023 -e 31-12-2023
```

**Options:**
- `-j, --json`: Output as JSON
- `-r, --role <role>`: Filter by role
- `-s, --submitter <address>`: Filter by submitter address
- `-o, --sort <order>`: Sort order (newest, oldest, expiry-asc, expiry-desc)
- `-b, --begin-date <date>`: Start date (dd-mm-yyyy)
- `-e, --end-date <date>`: End date (dd-mm-yyyy)

### Roles Command
```bash
npm run cli roles
```

Lists all unique roles found in submitted statements.

### Check Key Command
```bash
npm run cli check-key
```

Verifies if the private key file exists and is accessible.

## Development

### Building
```bash
npm run build
```

### Type Checking
```bash
npm run type-check
```

### Running Tests
```bash
npm test
```

## Error Handling

The application provides comprehensive error handling with clear error messages:

- **Private Key Errors**: Clear guidance when private key file is missing
- **Date Validation Errors**: Specific error messages for invalid dates
- **Role Validation Errors**: Detailed role validation feedback
- **Configuration Errors**: Helpful configuration troubleshooting

## Security Considerations

- Never commit your `.env` file to version control
- Keep your private key file secure and restrict access
- Use different configurations for development and production
- Validate all user inputs before processing

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes with proper JSDoc documentation
4. Add tests for new functionality
5. Submit a pull request

## License

Coming Soon

## Support

For issues and questions:
- Check the documentation in the code comments
- Review the JSDoc documentation for specific functions
- Open an issue on the repository