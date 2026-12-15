'use client';

import { useState, useEffect, useMemo } from 'react';
import { useAccount } from 'wagmi';
import { createPublicClient, createWalletClient } from '@arkiv-network/sdk';
import { http, custom } from 'viem';
import { rabdi, isSupportedChainId } from '@/lib/wagmi';
import {
  ArkivPublicClient,
  ArkivWalletClient,
} from '@/lib/arkiv-operations';

let cachedPublicClient: ArkivPublicClient | null = null;

function getPublicClient(): ArkivPublicClient {
  if (cachedPublicClient) return cachedPublicClient;

  cachedPublicClient = createPublicClient({
    chain: rabdi,
    transport: http(rabdi.rpcUrls.default.http[0]),
  }) as unknown as ArkivPublicClient;

  return cachedPublicClient;
}

export function useArkivClient() {
  const { address, connector, status, chain, isConnected } = useAccount();

  const isSupportedNetwork =
    !isConnected || !chain ? true : isSupportedChainId(chain.id);
  const isWrongNetwork =
    status === 'connected' && !!chain && !isSupportedChainId(chain.id);

  // Read-only public client for Rabdi is ALWAYS available, even without a wallet
  const publicClient = useMemo(() => getPublicClient(), []);

  const [walletClient, setWalletClient] = useState<ArkivWalletClient | null>(
    null
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    if (status !== 'connected' || !address || !connector || !chain) {
      setWalletClient(null);
      setLoading(status === 'connecting');
      setError(null);
      return () => {
        cancelled = true;
      };
    }

    if (!isSupportedChainId(chain.id)) {
      setWalletClient(null);
      setLoading(false);
      setError(null);
      return () => {
        cancelled = true;
      };
    }

    const initializeWalletClient = async () => {
      setLoading(true);
      setError(null);

      try {
        if (typeof connector.getProvider !== 'function') {
          throw new Error('Connector is not ready to provide a Web3 provider.');
        }

        const provider = await connector.getProvider();
        if (cancelled) return;

        const walletClientInstance = createWalletClient({
          chain: rabdi,
          transport: custom(provider as any),
          account: address as `0x${string}`,
        }) as unknown as ArkivWalletClient;

        if (!cancelled) {
          setWalletClient(walletClientInstance);
        }
      } catch (err) {
        console.error('Arkiv wallet client initialization error:', err);
        if (!cancelled) {
          setWalletClient(null);
          setError(
            err instanceof Error
              ? err.message
              : 'Failed to initialize Arkiv wallet client'
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    initializeWalletClient();

    return () => {
      cancelled = true;
    };
  }, [status, address, connector, chain]);

  return {
    golemClient: publicClient,
    arkivWalletClient: walletClient,
    loading,
    error,
    currentChain: chain,
    isWrongNetwork,
    isSupportedNetwork,
  };
}

export const useGolemClient = useArkivClient;

export function useNetworkSwitcher() {
  const { chain } = useAccount();

  const getCurrentNetwork = () => {
    if (!chain) return null;

    if (chain.id === rabdi.id) return { name: 'Rabdi', id: rabdi.id };

    return { name: chain.name, id: chain.id };
  };

  return {
    currentNetwork: getCurrentNetwork(),
    isSupportedNetwork: isSupportedChainId(chain?.id),
    supportedNetworks: [{ name: 'Rabdi', id: rabdi.id }],
  };
}
