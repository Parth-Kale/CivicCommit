### `README.md`

```markdown
# CivicCommit

A decentralized platform for political statements built on the **Golem Base L3 Testnet Kaolin** network. CivicCommit provides a transparent web interface for citizens to submit, verify, and monitor political commitments with role-based authentication and advanced filtering.

## ✨ Features (Web Interface)

- **Decentralized Statement Submission**: Submit immutable, expiry-based political statements using a verified role.
- **Role Verification**: Secure wallet connection and role-based verification (Citizen, Activist, Organization, etc.) to gate access to submission/verification features.
- **Public Directory & Filtering**: View all on-chain commitments with advanced client-side filtering by role, status, expiry, and search.
- **Auto-Updating Data**: Statements and verification status refresh automatically to ensure near real-time transparency.
- **Hydration & Reliability**: Robust client-server architecture built with Next.js and Wagmi to prevent common data mismatch and connectivity errors.
- **Type Safety**: Complete TypeScript support across all frontend components and hooks.

## 🚀 Quick Start (Web App)

NOTE: Make sure to run the following command inside the **web** folder.

First, run the development server:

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

## 🔗 Connecting to Wallet & Verification

The core function of CivicCommit requires connecting to the Golem Base Testnet.

1.  **Connect Wallet:** Click the **Connect Wallet** button (top right or on the login page). Metamask should automatically prompt you to connect and switch to the required **Golem Base L3 Testnet Kaolin** network.
2.  **Role Verification:** To submit statements, you must verify your role (e.g., Politician, Activist).
    *   Go to the **Connect/Verify** page.
    *   Select your desired role and provide supporting proof (text/link/file).
    *   Complete the transaction to submit your verification query.
3.  **Status:** Once your query is verified by the community, you receive a role badge allowing you to submit statements.

## 📝 Submitting a Statement

1.  Go to the **Submit Statement** page from the Navigation bar.
2.  Enter the commitment text and the author's name.
3.  Select an expiry date (this duration is restricted by your verified role).
4.  Ensure your wallet is connected and has funds for the transaction fee (paid to the Arkiv network).
5.  Complete the payment via Metamask.
    *   **Note on Fees:** The transaction fee covers the cost of storing the immutable data on the Arkiv network. This fee is **not returned** if the statement is rejected during the community verification process.

## 🔎 Viewing & Filtering Statements

1.  Access the **Public Directory**.
2.  Statements automatically load after your wallet connects and the Arkiv client initializes.
3.  Use the **Search, Filter, and Sort** controls to organize statements by Role, Verification Status, Expiry Date, and content.

## 🏛️ Web App Architecture & Core Technology

The web application is built on a modern frontend stack designed for decentralized interactions:

| Module | Description |
| :--- | :--- |
| **Hooks (`/hooks`)** | **Client-side logic:** Manages asynchronous state. Includes `useGolemClient` for safe Arkiv SDK initialization, `useVerificationStatus` for tracking the user's role, and `useRetrieveStatements` for fetching public directory data reliably. |
| **Arkiv SDK Integration** | Uses the official **`@arkiv-network/sdk`** for all on-chain data submission and querying. |
| **Wagmi Integration** | Manages wallet connection, network switching, and account status with the **Wagmi** framework. |
| **Frontend Utilities** | Includes global constants (`/lib/roles.ts`) for all accepted political roles and client-side validation logic. |

---

## ⚙️ Configuration (for Developers)

To configure the application for a different network or environment, you must use environment variables.

### Environment Variables

The web application relies on the configuration defined in your `.env` file (which references `wagmi.ts`):

```env
# Golem Base L3 Testnet Kaolin Configuration (Current Target Network)
NEXT_PUBLIC_GOLEM_NODE_ID=60138453025
NEXT_PUBLIC_GOLEM_HTTP_RPC=https://kaolin.hoodi.arkiv.network/rpc
NEXT_PUBLIC_GOLEM_EXPLORER_URL=https://explorer.kaolin.hoodi.arkiv.network/

# IPFS Configuration (for document uploads)
NEXT_PUBLIC_IPFS_JWC=...
NEXT_PUBLIC_IPFS_GATEWAY=...
```

### Configuration Details

| Variable | Description |
| :--- | :--- |
| `NEXT_PUBLIC_GOLEM_HTTP_RPC` | The HTTP RPC endpoint for the Arkiv Testnet. |
| `NEXT_PUBLIC_GOLEM_NODE_ID` | The Chain ID of the Arkiv Testnet. |s
| `NEXT_PUBLIC_GOLEM_EXPLORER_URL` | The Block Explorer URL for the Arkiv Testnet. |

## 🛡️ Security Considerations

- Never commit your `.env` file or any private keys to version control.
- Validate all user inputs on the frontend and strictly sanitize all data before on-chain submission.

## ❤️ Support & Contributing

- Check the documentation in the code comments for specific functions.
- Open an issue on the repository for bugs or feature requests.

## License

Coming Soon
```