# CivicCommit

Open-source decentralized political accountability platform built on **Arkiv Rabdi Testnet** (Chain ID `7794095`).

Publish tamper-evident civic commitments, verify contributor roles publicly, validate statement authenticity without self-approval, track real-world promise outcomes, and let anyone sponsor 182-day preservation extensions.

---

## Tech Stack

- **Framework**: Next.js 15 (`App Router`), React 19, TypeScript 5
- **Styling**: Tailwind CSS 4 with dual theme:
  - **Light (default)**: *Civic Editorial* (ivory, deep ink, crimson, emerald)
  - **Dark**: *Obsidian & Crimson with Neon Green signal accents*
- **Web3 / Data Layer**: `@arkiv-network/sdk` v1.0.1, `viem`, `wagmi` v2 (MetaMask + injected browser wallets), `@tanstack/react-query`
- **Storage**: Pinata IPFS via wallet-authenticated `/api/ipfs/upload` (EIP-191 signature + SHA-256 binding + magic-byte validation + rate limiting)
- **QR Proof Codes**: `qr` (SVG generation)

---

## Arkiv v2 Schemas (`web/src/lib/arkiv-schemas.ts`)

All v2 entities are created with `flags: { readonly: true, permissionlessExtension: true }`:
- `civiccommit.v2.statement` — commitments with category, jurisdiction, optional amendment link, and IPFS evidence CID
- `civiccommit.v2.statement_verification` — independent `verified` / `rejected` decisions (`submitter_addr !== verifier_addr`)
- `civiccommit.v2.promise_update` — evidence-backed outcome updates (`in_progress`, `fulfilled`, `compromised`, `broken`)
- `civiccommit.v2.verification_query` — public role verification requests
- `civiccommit.v2.user_verification` — root-verifier-issued `verified` / `rejected` / `revoked` role credentials (linked via `query_entity_key`)

Entity lifetime uses Arkiv's native `$expiresAt` system field and `getBlockTiming()` (max **182 days** per create/extension; extendable permissionlessly by anyone).

---

## Roles & Verifier Model

| Role ID | Label | Min Statement Expiry | Can Verify Statements |
| --- | --- | --- | --- |
| `politician` | Elected Official | 30 days | No |
| `activist` | Community Activist | 7 days | Yes (delegated) |
| `organization` | Non-Profit Organization | 90 days | Yes (delegated) |
| `journalist` | Journalist | 30 days | No |
| `dev` | Developer | 1 day | Yes (delegated) |
| `citizen` | Citizen | 1 day | No |
| `anonymous` | Anonymous Person | 14 days | No |

- **Root Verifiers** (`NEXT_PUBLIC_AUTHORIZED_VERIFIERS`): Exclusively control `/verification` (approve/reject/revoke role credentials) and can also review statements.
- **Delegated Verifiers** (`dev`, `activist`, `organization` with active verified role): Can access `/statement-verification` and `/user-page`, validate statements (except their own), and record promise outcomes.
- **Proof Privacy**: Proofs are **public-by-design** on Arkiv Rabdi / Pinata IPFS. Do not upload private government IDs.

---

## Environment Variables (`web/.env.local`)

```env
# Optional Arkiv Rabdi RPC access key (https://hub.arkiv.network/access-keys)
NEXT_PUBLIC_ARKIV_ACCESS_KEY=

# Server-only Pinata JWT for /api/ipfs/upload (NEVER prefix with NEXT_PUBLIC_)
PINATA_JWT=your_pinata_jwt_here
NEXT_PUBLIC_IPFS_GATEWAY=gateway.pinata.cloud

# Comma-separated list of Authorized Root Verifier wallet addresses
NEXT_PUBLIC_AUTHORIZED_VERIFIERS=0xYourWalletAddress

# Local dev escape hatch ONLY (leave unset or false in production)
# NEXT_PUBLIC_ALLOW_UNRESTRICTED_VERIFIERS=false
```

---

## Project Structure

```text
├── documentation/           # Architecture & roadmap docs
├── web/
│   ├── src/
│   │   ├── app/
│   │   │   ├── api/ipfs/upload/   # Wallet-signed, rate-limited Pinata upload route
│   │   │   ├── public-directory/  # Searchable & filterable statement registry
│   │   │   ├── statement/[key]/   # Shareable commitment page with QR & outcomes
│   │   │   ├── profile/           # Personal wallet workspace
│   │   │   ├── profile/[address]/ # Public accountability dossier
│   │   │   ├── submit/            # Publish & amend statements (with draft save)
│   │   │   ├── login/             # Multi-wallet connect & public role verification
│   │   │   ├── verification/      # Root-verifier Role Requests dashboard
│   │   │   ├── statement-verification/ # Statement validation & outcome tracking
│   │   │   ├── user-page/         # Verified user audit & revocation
│   │   │   ├── how-verification-works/
│   │   │   ├── userguide/
│   │   │   ├── aboutus/
│   │   │   └── terms/
│   │   ├── components/            # UI primitives, shell, directory, verifier suite
│   │   ├── hooks/                 # Arkiv client, TanStack Query cache & live sync
│   │   └── lib/                   # v2 schemas, Arkiv ops, roles, permissions, IPFS
│   └── package.json
└── README.md
```

---

## Development

```bash
cd web
npm install
npm run dev       # Start Next.js dev server
npx tsc --noEmit  # Type check
npm run lint      # ESLint
npm test          # Unit tests
npm run build     # Production build
```

You need free testnet **tGLM** to send transactions on Arkiv Rabdi (`https://hub.arkiv.network/faucet`).

---

## License

Licensed under the [GPL-3.0 License](./LICENSE).
