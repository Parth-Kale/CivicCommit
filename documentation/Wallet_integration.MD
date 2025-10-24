# Wallet Integration Documentation

## Overview

CivicCommit uses **Wagmi v2** and **Viem** for Ethereum wallet integration, providing seamless MetaMask connectivity on the Golem Base L3 Testnet (Kaolin). This document covers the complete wallet integration architecture, from configuration to implementation.

---

## Table of Contents

1. [Technology Stack](#technology-stack)
2. [Network Configuration](#network-configuration)
3. [Wagmi Configuration](#wagmi-configuration)
4. [Provider Setup](#provider-setup)
5. [Wallet Connection Flow](#wallet-connection-flow)
6. [Hooks Usage](#hooks-usage)
7. [Implementation Examples](#implementation-examples)
8. [Error Handling](#error-handling)
9. [Best Practices](#best-practices)

---

## Technology Stack

### Core Libraries

| Library | Version | Purpose |
|---------|---------|---------|
| `wagmi` | v2.x | React hooks for Ethereum |
| `viem` | Latest | TypeScript interface for Ethereum |
| `@tanstack/react-query` | v5.x | Async state management |
| `wagmi/connectors` | Built-in | MetaMask connector |

### Installation

```bash
npm install wagmi viem @tanstack/react-query
```

---

## Network Configuration

### Custom Chain Definition: Kaolin

CivicCommit operates on the **Golem Base L3 Testnet (Kaolin)**, a custom Ethereum L3 chain.

**Location:** `lib/wagmi.tsx`

```typescript
import { defineChain } from 'viem';

export const kaolin = defineChain({
  id: 60138453025,
  name: 'Golem Base L3 Testnet Kaolin',
  network: 'kaolin',
  nativeCurrency: {
    decimals: 18,
    name: 'Ethereum',
    symbol: 'ETH',
  },
  rpcUrls: {
    default: {
      http: ['https://kaolin.hoodi.arkiv.network/rpc'],
    },
    public: {
      http: ['https://kaolin.hoodi.arkiv.network/rpc'],
    },
  },
  blockExplorers: {
    default: {
      name: 'Golem Base Explorer',
      url: 'https://explorer.kaolin.hoodi.arkiv.network/',
    },
  },
  testnet: true,
})
```

### Chain Properties

| Property | Value | Description |
|----------|-------|-------------|
| `id` | `60138453025` | Unique chain identifier |
| `name` | `Golem Base L3 Testnet Kaolin` | Human-readable chain name |
| `network` | `kaolin` | Network identifier |
| `nativeCurrency.symbol` | `ETH` | Native token symbol |
| `nativeCurrency.decimals` | `18` | Token decimal places |
| `testnet` | `true` | Indicates testnet environment |

**RPC Endpoint:** `https://kaolin.hoodi.arkiv.network/rpc`  
**Block Explorer:** `https://explorer.kaolin.hoodi.arkiv.network/`

---

## Wagmi Configuration

### Config Setup

**Location:** `lib/wagmi.tsx`

```typescript
import { createConfig, http } from 'wagmi';
import { metaMask } from 'wagmi/connectors';

export const config = createConfig({
  chains: [kaolin],
  connectors: [metaMask()],
  transports: {
    [kaolin.id]: http('https://kaolin.hoodi.arkiv.network/rpc'),
  },
})
```

### Configuration Breakdown

| Field | Value | Purpose |
|-------|-------|---------|
| `chains` | `[kaolin]` | Array of supported chains |
| `connectors` | `[metaMask()]` | Wallet connector types |
| `transports` | `{ [kaolin.id]: http(...) }` | RPC transport mapping |

**Transport Type:** HTTP (synchronous requests)  
**Alternative:** WebSocket (`webSocket()`) for real-time events

---

## Provider Setup

### Web3Provider Component

Wraps the entire application to provide Wagmi and React Query context.

**Location:** `lib/wagmi.tsx`

```typescript
import { WagmiProvider } from 'wagmi';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const queryClient = new QueryClient();

export function Web3Provider({ children }: { children: React.ReactNode }) {
  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        {children}
      </QueryClientProvider>
    </WagmiProvider>
  );
}
```

### Implementation in App

**Location:** `app/layout.tsx` or `pages/_app.tsx`

```typescript
import { Web3Provider } from '@/lib/wagmi';

export default function RootLayout({ children }) {
  return (
    <html>
      <body>
        <Web3Provider>
          {children}
        </Web3Provider>
      </body>
    </html>
  );
}
```

### QueryClient Configuration

The QueryClient handles caching and synchronization of blockchain data:

- **Default stale time:** 0 (always refetch)
- **Default cache time:** 5 minutes
- **Retry logic:** 3 attempts with exponential backoff

---

## Wallet Connection Flow

### Connection State Machine

```
[Disconnected] 
    ↓
[User clicks "Connect MetaMask"]
    ↓
[MetaMask popup appears]
    ↓
┌─────────────────┬─────────────────┐
│  User Approves  │  User Rejects   │
↓                 ↓                 ↓
[Connected]       [Error State]    [Disconnected]
    ↓
[Address & Balance Available]
    ↓
[User can interact with DApp]
    ↓
[User disconnects]
    ↓
[Disconnected]
```

### Connection Process

1. **Initialization**
   - Web3Provider loads Wagmi config
   - MetaMask connector initializes

2. **User Action**
   - User clicks "Connect MetaMask" button
   - `connect()` function called with MetaMask connector

3. **MetaMask Interaction**
   - MetaMask popup displays
   - User selects account
   - User approves connection

4. **Post-Connection**
   - Wallet address available via `useAccount()`
   - Balance fetched via `useBalance()`
   - Network verified (auto-switch if needed)

5. **Disconnection**
   - User calls `disconnect()` function
   - State resets to disconnected

---

## Hooks Usage

### Core Wagmi Hooks

#### 1. `useAccount()`

Access connected wallet information.

```typescript
import { useAccount } from 'wagmi';

const { address, isConnected, isConnecting, isDisconnected } = useAccount();
```

**Return Values:**

| Property | Type | Description |
|----------|------|-------------|
| `address` | `0x${string} \| undefined` | Connected wallet address |
| `isConnected` | `boolean` | Connection status |
| `isConnecting` | `boolean` | Connection in progress |
| `isDisconnected` | `boolean` | No wallet connected |
| `status` | `'connected' \| 'connecting' \| 'disconnected'` | Connection state |

**Example Usage in LoginPage:**

```typescript
const { address, isConnected } = useAccount();

if (!isConnected) {
  return <button>Connect Wallet</button>;
}

return <p>Connected: {address}</p>;
```

#### 2. `useConnect()`

Initiate wallet connection.

```typescript
import { useConnect } from 'wagmi';

const { 
  connect, 
  connectors, 
  error, 
  isPending,
  isSuccess,
  isError 
} = useConnect();
```

**Return Values:**

| Property | Type | Description |
|----------|------|-------------|
| `connect()` | `function` | Initiates connection |
| `connectors` | `Connector[]` | Available connectors (MetaMask) |
| `error` | `Error \| null` | Connection error |
| `isPending` | `boolean` | Connection in progress |
| `isSuccess` | `boolean` | Successfully connected |
| `isError` | `boolean` | Connection failed |

**Example Usage in LoginPage:**

```typescript
const { connect, connectors, error, isPending } = useConnect();
const metaMaskConnector = connectors[0]; // MetaMask is first connector

<Button
  onClick={() => connect({ connector: metaMaskConnector })}
  disabled={isPending}
>
  {isPending ? 'Connecting...' : 'Connect MetaMask'}
</Button>

{error && <p className="text-red-500">{error.message}</p>}
```

#### 3. `useDisconnect()`

Disconnect wallet.

```typescript
import { useDisconnect } from 'wagmi';

const { disconnect, isPending } = useDisconnect();
```

**Example Usage:**

```typescript
<Button onClick={() => disconnect()}>
  Disconnect Wallet
</Button>
```

#### 4. `useBalance()`

Fetch wallet balance.

```typescript
import { useBalance } from 'wagmi';

const { data: balance, isLoading, isError } = useBalance({
  address: userAddress,
});
```

**Return Values:**

| Property | Type | Description |
|----------|------|-------------|
| `data` | `Balance \| undefined` | Balance information |
| `data.formatted` | `string` | Human-readable balance |
| `data.symbol` | `string` | Token symbol (ETH) |
| `data.value` | `bigint` | Raw balance in wei |
| `isLoading` | `boolean` | Fetching balance |
| `isError` | `boolean` | Fetch failed |

**Example Usage in LoginPage:**

```typescript
const { data: balance } = useBalance({ address });

{balance && (
  <p>
    Balance: {parseFloat(balance.formatted).toFixed(4)} {balance.symbol}
  </p>
)}
```

---

## Implementation Examples

### Complete Login Component Flow

**File:** `app/login/page.tsx`

The LoginPage component handles the full wallet connection and role verification flow:

```typescript
const LoginPage = () => {
  const { address, isConnected } = useAccount();
  const { connect, connectors, error, isPending } = useConnect();
  const { disconnect } = useDisconnect();
  const { data: balance } = useBalance({ address });

  const metaMaskConnector = connectors[0];

  // Connection UI
  if (!isConnected) {
    return (
      <Button
        onClick={() => connect({ connector: metaMaskConnector })}
        disabled={isPending}
      >
        {isPending ? 'Connecting...' : '🦊 Connect MetaMask'}
      </Button>
    );
  }

  // Connected state shows wallet info and role verification form
  return (
    <div>
      {/* Wallet Info Display */}
      <div className="bg-gray-50 rounded-lg p-4">
        <span className="text-sm text-gray-600">Connected Wallet</span>
        <p className="font-mono text-sm">
          {address?.substring(0, 10)}...{address?.substring(address.length - 8)}
        </p>
        {balance && (
          <p className="text-sm text-gray-600">
            Balance: {parseFloat(balance.formatted).toFixed(4)} {balance.symbol}
          </p>
        )}
      </div>

      {/* Role verification form follows... */}
    </div>
  );
};
```

**Key Features:**
- Handles connection/disconnection
- Displays wallet address and balance
- Manages role verification submission
- Error handling with Alert component
- File upload for verification proof (IPFS integration)

---

### Navigation Component with Persistent Connection

**File:** `components/Navigation.tsx`

The Navigation component maintains wallet connection state across the application:

```typescript
const Navigation = () => {
  const { address, isConnected } = useAccount();
  const { connect, connectors } = useConnect();
  const { disconnect } = useDisconnect();
  
  const metaMaskConnector = connectors[0];
  
  // Fix hydration error: Only render address after mount
  const [isMounted, setIsMounted] = useState(false);
  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Connection handlers
  const handleConnect = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    connect({ connector: metaMaskConnector });
  }, [connect, metaMaskConnector]);

  const handleDisconnect = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    disconnect();
  }, [disconnect]);

  return (
    <nav>
      {isConnected ? (
        <>
          {isMounted && (
            <span>
              <Link href="/profile">
                {address?.substring(0, 6)}...{address?.substring(address.length - 4)}
              </Link>
            </span>
          )}
          <Button onClick={handleDisconnect}>Disconnect</Button>
        </>
      ) : (
        <Button onClick={handleConnect}>Connect Wallet</Button>
      )}
    </nav>
  );
};
```

**Key Features:**
- Persistent connection state across routes
- Hydration-safe address rendering (prevents SSR/client mismatch)
- Event handlers with `useCallback` for performance
- Compact address display with truncation
- Link to profile page when connected

---

### Hydration Fix Pattern

**Important:** Both components implement the hydration fix to prevent React SSR/client mismatch errors:

```typescript
const [isMounted, setIsMounted] = useState(false);

useEffect(() => {
  setIsMounted(true);
}, []);

// Only render wallet address after mount
{isMounted && address && (
  <span>{address.substring(0, 6)}...{address.substring(address.length - 4)}</span>
)}
```

This ensures the wallet address only renders on the client side, avoiding hydration errors with Next.js.

---

## Error Handling

### Common Errors and Solutions

#### 1. User Rejected Connection

```typescript
const { connect, error } = useConnect();

if (error?.message.includes('User rejected')) {
  return <Alert type="warning" message="Connection cancelled by user" />;
}
```

#### 2. Wrong Network

```typescript
import { useSwitchChain } from 'wagmi';

const { switchChain } = useSwitchChain();

// Prompt user to switch to Kaolin
if (chainId !== kaolin.id) {
  return (
    <Alert 
      type="warning" 
      message="Please switch to Golem Base L3 Testnet"
      action={{
        label: "Switch Network",
        onClick: () => switchChain({ chainId: kaolin.id })
      }}
    />
  );
}
```

#### 3. MetaMask Not Installed

```typescript
const { connectors } = useConnect();

if (connectors.length === 0) {
  return (
    <Alert 
      type="error" 
      message="MetaMask not detected. Please install MetaMask extension."
      action={{
        label: "Install MetaMask",
        onClick: () => window.open('https://metamask.io/download/')
      }}
    />
  );
}
```

#### 4. Connection Timeout

```typescript
const [connectionTimeout, setConnectionTimeout] = useState(false);

useEffect(() => {
  if (isPending) {
    const timer = setTimeout(() => {
      setConnectionTimeout(true);
    }, 30000); // 30 second timeout
    
    return () => clearTimeout(timer);
  }
}, [isPending]);

if (connectionTimeout) {
  return <Alert type="error" message="Connection timeout. Please try again." />;
}
```

### Error Alert Component

Used in LoginPage for displaying errors:

```typescript
const Alert = ({ type, title, message, action }) => {
  const styles = {
    error: { 
      bg: 'bg-red-50', 
      border: 'border-red-200', 
      text: 'text-red-800' 
    },
    warning: { 
      bg: 'bg-orange-50', 
      border: 'border-orange-200', 
      text: 'text-orange-800' 
    },
  };
  
  const style = styles[type];

  return (
    <div className={`mt-4 p-4 ${style.bg} border ${style.border} rounded-lg`}>
      <p className={`text-sm font-medium ${style.text}`}>{title}</p>
      <p className={`text-sm ${style.text} mt-1`}>{message}</p>
      {action && (
        <button onClick={action.onClick} className="mt-2">
          {action.label}
        </button>
      )}
    </div>
  );
};
```

---

## Best Practices

### 1. Always Check Connection Status

```typescript
const { address, isConnected } = useAccount();

if (!isConnected || !address) {
  return <ConnectWalletPrompt />;
}

// Proceed with blockchain operations
```

### 2. Handle Loading States

```typescript
const { isPending: isConnecting } = useConnect();
const { isLoading: balanceLoading } = useBalance({ address });

if (isConnecting || balanceLoading) {
  return <LoadingSpinner />;
}
```

### 3. Provide Clear User Feedback

```typescript
// Show connection progress
{isPending && <p>Connecting to MetaMask...</p>}

// Show success state
{isConnected && <Badge color="green">Connected</Badge>}

// Show errors clearly
{error && <Alert type="error" message={error.message} />}
```

### 4. Implement Auto-Reconnection

```typescript
// Wagmi automatically handles reconnection on page refresh
// Connection state persists across page reloads
```

### 5. Validate Network Before Actions

```typescript
const { chain } = useAccount();

const handleSubmit = () => {
  if (chain?.id !== kaolin.id) {
    alert('Please switch to Golem Base L3 Testnet');
    return;
  }
  
  // Proceed with submission
};
```

### 6. Use TypeScript for Type Safety

```typescript
import type { Address } from 'viem';

const formatAddress = (address: Address | undefined): string => {
  if (!address) return 'Not connected';
  return `${address.substring(0, 6)}...${address.substring(38)}`;
};
```

### 7. Optimize Re-renders

```typescript
import { useMemo } from 'react';

const formattedAddress = useMemo(() => {
  return address ? formatAddress(address) : 'Not connected';
}, [address]);
```

### 8. Handle Disconnection Gracefully

```typescript
const { disconnect } = useDisconnect();

const handleDisconnect = () => {
  disconnect();
  // Clear any user-specific state
  localStorage.removeItem('userPreferences');
  router.push('/');
};
```

---

## Security Considerations
### 1. Verify Network Before Transactions

```typescript
const { chain } = useAccount();

if (chain?.id !== kaolin.id) {
  throw new Error('Wrong network. Please switch to Kaolin.');
}
```

### 2. Implement Rate Limiting

```typescript
// Prevent spam submissions
const [lastSubmission, setLastSubmission] = useState(0);

const handleSubmit = () => {
  const now = Date.now();
  if (now - lastSubmission < 5000) {
    alert('Please wait before submitting again');
    return;
  }
  setLastSubmission(now);
  // Proceed
};
```

---

## Troubleshooting

### Issue: MetaMask Not Connecting

**Solutions:**
1. Ensure MetaMask is installed and unlocked
2. Check if MetaMask is on the correct network
3. Clear browser cache and reload
4. Disable other wallet extensions

### Issue: Balance Not Updating

**Solutions:**
1. Balance updates are cached - wait for refetch interval
2. Manually refetch: `const { refetch } = useBalance({ address })`
3. Check RPC endpoint health

### Issue: Network Switch Not Working

**Solutions:**
1. Manually add Kaolin network to MetaMask
2. Use `useSwitchChain()` hook
3. Verify chain configuration in wagmi.tsx

### Issue: Connection Persists After Disconnect

**Solutions:**
1. Call `disconnect()` explicitly
2. Clear localStorage: `localStorage.clear()`
3. Check for multiple WagmiProvider instances

---


## Resources

### Official Documentation

- **Wagmi Docs:** https://wagmi.sh/
- **Viem Docs:** https://viem.sh/
- **MetaMask Docs:** https://docs.metamask.io/

### Golem Base Network

- **RPC Endpoint:** https://kaolin.hoodi.arkiv.network/rpc
- **Block Explorer:** https://explorer.kaolin.hoodi.arkiv.network/
- **Chain ID:** 60138453025

### Support

For network issues or questions:
- Check Golem Base documentation
- Contact Kaolin support team
- Review transaction in block explorer