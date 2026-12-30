'use client';

import { createConfig, http } from "wagmi";
import { injected, metaMask } from "wagmi/connectors";
import { rabdi as createRabdiChain } from "@arkiv-network/sdk/chains";

const arkivAccessKey = (process.env.NEXT_PUBLIC_ARKIV_ACCESS_KEY || "").trim();

export const rabdi = createRabdiChain({ accessKey: arkivAccessKey });

export const RABDI_CHAIN_ID = rabdi.id;
export const RABDI_RPC_URL = rabdi.rpcUrls.default.http[0];
export const RABDI_FAUCET_URL = "https://hub.arkiv.network/faucet";
export const RABDI_EXPLORER_URL = "https://rabdi.explorer.arkiv.network";
export const ARKIV_ACCESS_KEYS_URL = "https://hub.arkiv.network/access-keys";

export const SUPPORTED_CHAIN_IDS = [rabdi.id] as const;

export function isSupportedChainId(chainId?: number | null): boolean {
  if (!chainId) return false;
  return chainId === rabdi.id;
}

export function getExplorerTxUrl(txHash: string): string {
  return `${RABDI_EXPLORER_URL}/tx/${encodeURIComponent(txHash)}`;
}

export function getExplorerAddressUrl(address: string): string {
  return `${RABDI_EXPLORER_URL}/address/${encodeURIComponent(address)}`;
}

export function getExplorerEntityUrl(entityKey: string): string {
  return `${RABDI_EXPLORER_URL}/entity/${encodeURIComponent(entityKey)}`;
}

export const config = createConfig({
  chains: [rabdi],
  connectors: [injected({ shimDisconnect: true }), metaMask()],
  transports: {
    [rabdi.id]: http(rabdi.rpcUrls.default.http[0]),
  },
  ssr: true,
});

export const getAvailableNetworks = () => [
  { id: rabdi.id, name: "Arkiv Rabdi Testnet", network: "rabdi" as const },
];
