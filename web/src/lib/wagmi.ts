'use client';

import { createConfig, http } from 'wagmi';
import { metaMask } from 'wagmi/connectors';
import { rabdi as createRabdiChain } from '@arkiv-network/sdk/chains';

const arkivAccessKey = (process.env.NEXT_PUBLIC_ARKIV_ACCESS_KEY || '').trim();

export const rabdi = createRabdiChain({ accessKey: arkivAccessKey });

export const RABDI_FAUCET_URL = 'https://hub.arkiv.network/faucet';
export const RABDI_EXPLORER_URL = 'https://rabdi.explorer.arkiv.network';
export const ARKIV_ACCESS_KEYS_URL = 'https://hub.arkiv.network/access-keys';

export const SUPPORTED_CHAIN_IDS = [rabdi.id] as const;

export function isSupportedChainId(chainId?: number | null): boolean {
  if (!chainId) return false;
  return chainId === rabdi.id;
}

export const config = createConfig({
  chains: [rabdi],
  connectors: [metaMask()],
  transports: {
    [rabdi.id]: http(rabdi.rpcUrls.default.http[0]),
  },
});

export const getAvailableNetworks = () => [
  { id: rabdi.id, name: 'Arkiv Rabdi Testnet', network: 'rabdi' as const },
];

export const switchToRabdi = async (connector: {
  switchChain?: (args: { chainId: number }) => Promise<unknown>;
}) => {
  await connector.switchChain?.({ chainId: rabdi.id });
  return 'rabdi' as const;
};
