import React from 'react';
import { createConfig, http, WagmiProvider } from 'wagmi';
import { holesky } from 'wagmi/chains';
import { metaMask } from 'wagmi/connectors';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

// Configure chains & connectors
export const config = createConfig({
  chains: [holesky], // Focus on Holesky since that's what you have ETH on
  connectors: [metaMask()],
  transports: {
    [holesky.id]: http('https://ethereum-holesky.publicnode.com'),
  },
});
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
