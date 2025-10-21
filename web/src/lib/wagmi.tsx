import React from 'react';
import { createConfig, http, WagmiProvider } from 'wagmi';
import { holesky } from 'wagmi/chains';
import { metaMask } from 'wagmi/connectors';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { defineChain } from 'viem';


// Retrieve environment variables
const golemNodeId = process.env.NEXT_PUBLIC_GOLEM_NODE_ID;
const golemHttpRpc = process.env.NEXT_PUBLIC_GOLEM_HTTP_RPC;
const golemExplorerUrl = process.env.NEXT_PUBLIC_GOLEM_EXPLORER_URL;

if (!golemNodeId || !golemHttpRpc || !golemExplorerUrl) {
  console.warn("One or more environment Variables Missing");
}

export const kaolin = defineChain({
  id: Number(golemNodeId) || 60138453025,
  name: 'Golem Base L3 Testnet Kaolin',
  network: 'kaolin',
  nativeCurrency: {
    decimals: 18,
    name: 'Ethereum',
    symbol: 'ETH',
  },
  rpcUrls: {
    default: {
      http: [golemHttpRpc || 'https://kaolin.hoodi.arkiv.network/rpc'],
    },
    public: {
      http: [golemHttpRpc || 'https://kaolin.hoodi.arkiv.network/rpc'],
    },
  },
  blockExplorers: {
    default: {
      name: 'Golem Base Explorer',
      url: golemExplorerUrl || 'https://explorer.kaolin.hoodi.arkiv.network/',
    },
  },
  testnet: true,
})


// Configure chains & connectors
export const config = createConfig({
  chains: [kaolin], // Include both chains
  connectors: [metaMask()],
  transports: {
    [kaolin.id]: http(golemHttpRpc || 'https://kaolin.hoodi.arkiv.network/rpc'),
  },
})

// Create query client
const queryClient = new QueryClient();

// Wrap your app with this provider
export function Web3Provider({ children }: { children: React.ReactNode }) {
  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        {children}
      </QueryClientProvider>
    </WagmiProvider>
  );
}
