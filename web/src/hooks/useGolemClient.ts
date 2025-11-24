'use client';
import { useState, useEffect } from 'react';
import { useAccount } from 'wagmi'; 
import { 
  createPublicClient, 
  createWalletClient, 
  http, 
  custom, 
  type Chain, 
} from '@arkiv-network/sdk';
import { kaolin } from '@/lib/wagmi'; 

// Import the extended types defined in arkiv-operations.ts
import { 
  ArkivPublicClient, 
  ArkivWalletClient 
} from '@/lib/arkiv-operations';

// The returned client pair interface
interface ClientPair {
  publicClient: ArkivPublicClient;
  walletClient: ArkivWalletClient;
}

export function useGolemClient() {
  const [arkivClientPair, setArkivClientPair] = useState<ClientPair | null>(null); 
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { address, isConnected, connector, status } = useAccount(); // Added status

  useEffect(() => {
    // Check for a stable, connected state
    if (status !== 'connected' || !address || !connector) {
      setArkivClientPair(null);
      setLoading(status === 'connecting'); // Only loading if actively trying to connect
      setError(null);
      return;
    }

    const initializeClients = async () => {
      setLoading(true);
      setError(null);

      try {
        // CRITICAL FIX: Ensure connector has getProvider method, which is generally available
        // only when status is 'connected' and the connector is fully initialized.
        if (typeof connector.getProvider !== 'function') {
           throw new Error('Connector is not ready to provide a Web3 provider.');
        }
        
        const provider = await connector.getProvider();
        
        // 1. Create Arkiv Public Client 
        const publicClientInstance = createPublicClient({
          chain: kaolin as unknown as Chain, 
          transport: http(), 
        });

        // 2. Create Arkiv Wallet Client 
        const walletClientInstance = createWalletClient({
            chain: kaolin as unknown as Chain, 
            transport: custom(provider as any), 
            account: address as `0x${string}`, 
        });

        const arkivPublicClient = publicClientInstance as unknown as ArkivPublicClient;
        const arkivWalletClient = walletClientInstance as unknown as ArkivWalletClient;
        
        await arkivPublicClient.getChainId();

        setArkivClientPair({
            publicClient: arkivPublicClient,
            walletClient: arkivWalletClient,
        });
        
      } catch (err) {
        console.error('Arkiv client initialization error:', err);
        // Clear clients on error
        setArkivClientPair(null);
        setError(err instanceof Error ? err.message : 'Failed to initialize Arkiv client');
      } finally {
        setLoading(false);
      }
    };

    initializeClients();
  // Added 'status' to dependency array for better state tracking
  }, [status, address, connector]); 


  return { 
    golemClient: arkivClientPair?.publicClient || null, 
    arkivWalletClient: arkivClientPair?.walletClient || null, 
    loading, 
    error,
  };
}