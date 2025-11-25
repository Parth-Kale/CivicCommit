'use client';

import { createConfig, http } from 'wagmi';
import { metaMask } from 'wagmi/connectors';
import { defineChain } from 'viem'

// Retrieve environment variables
const golemNodeId = process.env.NEXT_PUBLIC_GOLEM_NODE_ID;
const golemHttpRpc = process.env.NEXT_PUBLIC_GOLEM_HTTP_RPC;
const golemExplorerUrl = process.env.NEXT_PUBLIC_GOLEM_EXPLORER_URL;

// Kaolin configuration (fallback)
const kaolinNodeId = 60138453025;
const kaolinHttpRpc = 'https://kaolin.hoodi.arkiv.network/rpc';
const kaolinExplorerUrl = 'https://explorer.kaolin.hoodi.arkiv.network/';

if (!golemNodeId || !golemHttpRpc || !golemExplorerUrl) {
  console.warn("One or more environment variables are missing");
}


export const mendoza = defineChain({
  id: Number(golemNodeId) || 60138453056,
  name: 'Arkiv L3 Testnet Mendoza',
  network: 'mendoza',
  nativeCurrency: {
    decimals: 18,
    name: 'Ethereum',
    symbol: 'ETH',
  },
  rpcUrls: {
    default: {
      http: [golemHttpRpc || 'https://mendoza.hoodi.arkiv.network/rpc'],
    },
    public: {
      http: [golemHttpRpc || 'https://mendoza.hoodi.arkiv.network/rpc'],
    },
  },
  blockExplorers: {
    default: {
      name: 'Golem Base Explorer',
      url: golemExplorerUrl || 'https://explorer.mendoza.hoodi.arkiv.network/',
    },
  },
  testnet: true,
})

export const kaolin = defineChain({
  id: kaolinNodeId,
  name: 'Arkiv L3 Testnet Kaolin',
  network: 'kaolin',
  nativeCurrency: {
    decimals: 18,
    name: 'Ethereum',
    symbol: 'ETH',
  },
  rpcUrls: {
    default: {
      http: [kaolinHttpRpc],
    },
    public: {
      http: [kaolinHttpRpc],
    },
  },
  blockExplorers: {
    default: {
      name: 'Golem Base Explorer',
      url: kaolinExplorerUrl,
    },
  },
  testnet: true,
})

export const config = createConfig({
  chains: [mendoza, kaolin], // Both networks available
  connectors: [metaMask()],
  transports: {
    [mendoza.id]: http(mendoza.rpcUrls.default.http[0]),
    [kaolin.id]: http(kaolin.rpcUrls.default.http[0]),
  },
})

// Export both chains


// Helper function to get available networks
export const getAvailableNetworks = () => [
  { id: mendoza.id, name: mendoza.name, network: 'mendoza' },
  { id: kaolin.id, name: kaolin.name, network: 'kaolin' }
];

// Helper function to switch network with fallback
export const switchNetworkWithFallback = async (connector: any, preferredNetwork: 'mendoza' | 'kaolin' = 'mendoza') => {
  const networks = {
    mendoza: mendoza.id,
    kaolin: kaolin.id
  };

  try {
    // Try preferred network first
    await connector.switchChain?.({ chainId: networks[preferredNetwork] });
    return preferredNetwork;
  } catch (error) {
    console.warn(`Failed to switch to ${preferredNetwork}, trying fallback...`, error);
    
    // Try fallback network
    const fallbackNetwork = preferredNetwork === 'mendoza' ? 'kaolin' : 'mendoza';
    try {
      await connector.switchChain?.({ chainId: networks[fallbackNetwork] });
      return fallbackNetwork;
    } catch (fallbackError) {
      console.error('Failed to switch to fallback network:', fallbackError);
      throw new Error('Unable to switch to any available network');
    }
  }
};
