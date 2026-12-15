# CivicCommit: Decentralized Political Accountability Platform

A decentralized platform for tracking political statements built on the **Arkiv Rabdi Testnet** (`Chain ID: 7794095`). CivicCommit provides a transparent web interface for citizens to submit, verify, and monitor political commitments with role-based authentication and advanced filtering.

---

## ✨ Features

### Core Platform Principles

*   **Immutability:** All statements are permanently stored on the **Arkiv blockchain**—cannot be altered or deleted.
*   **Transparency:** Complete audit trail of all political commitments and verification decisions.
*   **Role-Based Verification:** Multi-tier verification system for Politicians, Activists, Organizations, Journalists, and Citizens.
*   **Trust Token Ecosystem:** Token-based rewards for promise fulfillment and penalties for broken commitments (future roadmap).

### Web Interface Capabilities

*   **Decentralized Statement Submission:** Submit immutable, expiry-based political statements using verified roles.
*   **Advanced Filtering & Search:** View all on-chain commitments with filtering by Role, Status, Expiry, and full-text search.
*   **Real-Time Updates:** Auto-refreshing data ensures current status visibility.
*   **Wallet Integration:** Seamless MetaMask connection via Wagmi with automatic network switching.
*   **Hydration-Safe Architecture:** Robust Next.js implementation preventing common data mismatch errors.
*   **Type Safety:** Complete TypeScript support across all components and blockchain interactions.

---

## 🚀 Quick Start for Users

### Prerequisites

*   Node.js 18+ and npm/yarn/pnpm/bun
*   MetaMask browser extension
*   Testnet `tGLM` on **Arkiv Rabdi Testnet** (for gas fees, available from [hub.arkiv.network/faucet](https://hub.arkiv.network/faucet))

### 1. Wallet Connection

1.  Click **"Connect Wallet"** in the navigation bar.
2.  MetaMask will prompt you to connect and automatically switch to the correct network.
3.  Ensure you have test ETH for transaction fees.

### 2. Role Verification

To submit statements, you must verify your identity.

| Role | Verification Requirements | Expiry Days |
| :--- | :--- | :--- |
| **Politician** | Government ID, official credentials | 30-182 days |
| **Organization** | Registration documents, tax ID | 90-182 days |
| **Journalist** | Press credentials, published work | 30-182 days |
| **Activist** | Community references, campaign docs | 7-182 days |
| **Citizen** | Basic identity verification | 1-182 days |
| **Anonymous** | No verification required | 14-182 days |

**Verification Process:**

1.  Navigate to the **Connect/Verify** page.
2.  Select your desired role and upload proof documents (stored securely on IPFS).
3.  Submit verification request (requires blockchain transaction fee).
4.  Wait for manual review by CivicCommit verifiers.

### 3. Submitting Statements

Once verified, you can submit political commitments:

1.  Navigate to the **Submit Statement** page.
2.  Enter your commitment text, author name, and set an expiry period.
3.  Confirm and pay the blockchain transaction fee.

> **Important Notes:**
> *   All statements are **immutable**—cannot be edited or deleted.
> *   Statements are publicly visible on the blockchain.
> *   **Transaction Fee Policy:** You pay gas fees directly to the Arkiv network. These fees are **not returned** even if the statement is rejected during the community verification process.

### 4. Viewing & Filtering Statements

Access the **Public Directory** to explore all political commitments:

*   **Filter Options:** By Role, Status, Expiry, Date Range, and Full-Text Search.
*   **Sort Options:** Newest First (default), Oldest First, Expiring Soonest, Expiring Latest.

---

## 🏛️ Technical Architecture

### Frontend Stack

| Technology | Purpose |
| :--- | :--- |
| **Next.js 14** | React framework with App Router |
| **TypeScript** | Type safety across entire codebase |
| **Wagmi v2** | Ethereum wallet connection & hooks |
| **Viem** | TypeScript interface for Ethereum |
| **Arkiv SDK** | Blockchain interaction with Arkiv L3 |
| **Tailwind CSS** | Utility-first styling |

### Core Directories

```
web/
├──src/
    ├── app/                    # Next.js App Router pages (login, submit, directory)
    ├── components/            # Reusable React components
    ├── hooks/                 # Custom React hooks (useGolemClient, useVerificationStatus)
    ├── lib/                   # Configuration & utilities (wagmi.tsx, roles.ts, arkiv-operations.ts)
    └── documentation/         # Project documentation
```

### Blockchain Integration

The platform uses a hybrid architecture:

*   **On-chain:** Immutable statement and verification storage on **Arkiv L3**.
*   **Off-chain:** IPFS for document storage.

**Entity Types on Blockchain:** `statement`, `statement_verification`, `verification_query`, and `user_verification`.

---

## ⚙️ Configuration (for Developers)

### Environment Variables

Create a `.env.local` file in `web/`:

```env
# Arkiv Rabdi Testnet (Chain ID: 7794095)
# Free access key from https://hub.arkiv.network/access-keys (leave blank for public rate-limited RPC)
NEXT_PUBLIC_ARKIV_ACCESS_KEY=

# IPFS Configuration (PINATA_JWT is server-only, never expose with NEXT_PUBLIC_)
PINATA_JWT=your_pinata_jwt_here
NEXT_PUBLIC_IPFS_GATEWAY=gateway.pinata.cloud

# Authorized root verifier wallets (comma-separated)
NEXT_PUBLIC_AUTHORIZED_VERIFIERS=0x0000000000000000000000000000000000000000
```

### Network Configuration

| Parameter | Value |
| :--- | :--- |
| **Chain ID (Rabdi)** | `7794095` |
| **RPC URL** | `https://rpc.rabdi.db-chain.testnet.arkiv.network` |
| **Block Explorer** | `https://rabdi.explorer.arkiv.network` |
| **Currency** | `tGLM` (testnet GLM) |
| **Max Entity Lifetime** | `182` days (`7,884,000` blocks) |

---

## 📈 Roadmap Highlights

*   **Real-time Notification System**
*   **Decentralized Verifier Network**
*   **Promise Tracking & Fulfillment**
*   **Trust Token Ecosystem**
*   **Mobile Application**

---

## 🔒 Security & Compliance

| Warning | Description |
| :--- | :--- |
| **Blockchain Immutability** | All statements are permanent and cannot be deleted (**The right to be forgotten does not apply to blockchain data**). |
| **Private Key Responsibility** | You are solely responsible for wallet security and lost private keys mean permanent account loss. |

**Platform Security Measures:** Input sanitization, rate limiting, role-based access control, and immutable audit trails.

---

## 🤝 Development & Contributing

We welcome contributions from developers, designers, and political accountability advocates.

**Contribution Areas:** Frontend development (React/Next.js), Smart contract development, UI/UX design.

**Installation Commands:**

```bash
# Go to web folder
cd web

# Install Dependencies
npm i

# Run a Local Dev Build
npm run dev

# Build Production Version
npm run build
```

## License

This project is licensed under the **GNU General Public License v3.0 (GPL-3.0)**. The GPL-3.0 ensures the platform remains open and transparent, with all modifications shared under the same license.
