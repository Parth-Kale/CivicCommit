'use client';

import { useState, useEffect, useMemo } from "react";
import { useAccount } from "wagmi";
import { createPublicClient, createWalletClient } from "@arkiv-network/sdk";
import { http, custom } from "viem";
import { rabdi, isSupportedChainId } from "@/lib/wagmi";
import type {
  ArkivPublicClient,
  ArkivWalletClient,
} from "@/lib/arkiv-operations";

let cachedPublicClient: ArkivPublicClient | null = null;

export function getArkivPublicClient(): ArkivPublicClient {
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
    status === "connected" && !!chain && !isSupportedChainId(chain.id);

  // Read-only public client for Rabdi is ALWAYS available, even without a wallet
  const publicClient = useMemo(() => getArkivPublicClient(), []);

  const [walletClient, setWalletClient] = useState<ArkivWalletClient | null>(
    null
  );
  const [walletLoading, setWalletLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    if (status !== "connected" || !address || !connector || !chain) {
      setWalletClient(null);
      setWalletLoading(status === "connecting");
      setError(null);
      return () => {
        cancelled = true;
      };
    }

    if (!isSupportedChainId(chain.id)) {
      setWalletClient(null);
      setWalletLoading(false);
      setError(null);
      return () => {
        cancelled = true;
      };
    }

    const initializeWalletClient = async () => {
      setWalletLoading(true);
      setError(null);

      try {
        if (typeof connector.getProvider !== "function") {
          throw new Error("Wallet connector is not ready.");
        }

        const provider = await connector.getProvider();
        if (cancelled) return;

        const instance = createWalletClient({
          chain: rabdi,
          transport: custom(provider as any),
          account: address as `0x${string}`,
        }) as unknown as ArkivWalletClient;

        if (!cancelled) {
          setWalletClient(instance);
        }
      } catch (err) {
        console.error("Arkiv wallet client initialization error:", err);
        if (!cancelled) {
          setWalletClient(null);
          setError(
            err instanceof Error
              ? err.message
              : "Failed to initialize Arkiv wallet client"
          );
        }
      } finally {
        if (!cancelled) {
          setWalletLoading(false);
        }
      }
    };

    initializeWalletClient();

    return () => {
      cancelled = true;
    };
  }, [status, address, connector, chain]);

  return {
    publicClient,
    walletClient,
    walletLoading,
    error,
    currentChain: chain,
    isWrongNetwork,
    isSupportedNetwork,
  };
}
