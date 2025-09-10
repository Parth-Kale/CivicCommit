'use client';
import { useState, useEffect } from 'react';
import { useAccount } from 'wagmi';
import { AccountData, createClient } from 'golem-base-sdk';
import { Eip1193Provider } from 'ethers';

export function useGolemClient() {
  const [golemClient, setGolemClient] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { address, isConnected } = useAccount();

  useEffect(() => {
    // If not connected, reset state
    if (!isConnected || !address) {
      setGolemClient(null);
      setLoading(false);
      setError(null);
      return;
    }

    const initializeClient = async () => {
      setLoading(true);
      setError(null);

      try {
        if (typeof window === 'undefined' || !(window as any).ethereum) {
          throw new Error('MetaMask not found');
        }

        const ethereum = (window as any).ethereum;
        
        const ethereumProvider: Eip1193Provider = {
          request: async (args: { method: string; params?: any[] }): Promise<any> => {
            // Validate that method is a non-empty string
            if (!args.method || typeof args.method !== 'string') {
              throw new Error('Method must be a non-empty string');
            }
            
            try {
              return await ethereum.request(args);
            } catch (err) {
              console.error('Ethereum request failed:', args.method, err);
              throw err;
            }
          }
        };

        const accountData: AccountData = {
          tag: 'ethereumprovider',
          data: ethereumProvider
        };

        const client = await createClient(
          60138453025,
          accountData,
          'https://kaolin.holesky.golem-base.io/rpc',
          'wss://kaolin.holesky.golem-base.io/ws'
        );
        
        setGolemClient(client);
        
      } catch (err) {
        console.error('Golem client initialization error:', err);
        setError(err instanceof Error ? err.message : 'Failed to initialize Golem client');
      } finally {
        setLoading(false);
      }
    };

    initializeClient();
  }, [isConnected, address]);

  return { golemClient, loading, error };
}