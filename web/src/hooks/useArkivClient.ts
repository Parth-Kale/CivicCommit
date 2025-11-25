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
import { kaolin, mendoza } from '@/lib/wagmi'; // Import both chains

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
  const { address, connector, status, chain } = useAccount(); // Added chain

  useEffect(() => {
    // Check for a stable, connected state
    if (status !== 'connected' || !address || !connector || !chain) {
      setArkivClientPair(null);
      setLoading(status === 'connecting'); // Only loading if actively trying to connect
      setError(null);
      return;
    }

    const initializeClients = async () => {
      setLoading(true);
      setError(null);

      try {
        // DYNAMIC CHAIN SELECTION
        const getArkivChain = () => {
          console.log('🔗 Current MetaMask chain:', chain.id, chain.name);
          
          if (chain.id === mendoza.id) {
            console.log('🎯 Using Mendoza network');
            return mendoza;
          }
          if (chain.id === kaolin.id) {
            console.log('🎯 Using Kaolin network');
            return kaolin;
          }
          
          console.log('⚠️ Unknown chain, defaulting to Kaolin');
          return kaolin; // fallback
        };

        const selectedChain = getArkivChain();
        
        console.log('🚀 Initializing Arkiv client with:', {
          chain: selectedChain.name,
          chainId: selectedChain.id,
          rpcUrl: selectedChain.rpcUrls.default.http[0]
        });

        // CRITICAL FIX: Ensure connector has getProvider method
        if (typeof connector.getProvider !== 'function') {
          throw new Error('Connector is not ready to provide a Web3 provider.');
        }
        
        const provider = await connector.getProvider();
        
        // 1. Create Arkiv Public Client with DYNAMIC chain
        const publicClientInstance = createPublicClient({
          chain: selectedChain as unknown as Chain,
          transport: http(selectedChain.rpcUrls.default.http[0]), // Explicit RPC URL
        });

        // 2. Create Arkiv Wallet Client with DYNAMIC chain
        const walletClientInstance = createWalletClient({
          chain: selectedChain as unknown as Chain,
          transport: custom(provider as any), 
          account: address as `0x${string}`, 
        });

        const arkivPublicClient = publicClientInstance as unknown as ArkivPublicClient;
        const arkivWalletClient = walletClientInstance as unknown as ArkivWalletClient;
        
        // Test the connection
        const chainId = await arkivPublicClient.getChainId();
        console.log('✅ Arkiv client connected to chain:', chainId);
        
        // Verify it matches expected chain
        if (chainId !== selectedChain.id) {
          console.warn('⚠️ Chain ID mismatch:', { expected: selectedChain.id, actual: chainId });
        }

        setArkivClientPair({
          publicClient: arkivPublicClient,
          walletClient: arkivWalletClient,
        });
        
      } catch (err) {
        console.error('❌ Arkiv client initialization error:', err);
        // Clear clients on error
        setArkivClientPair(null);
        setError(err instanceof Error ? err.message : 'Failed to initialize Arkiv client');
      } finally {
        setLoading(false);
      }
    };

    initializeClients();
  }, [status, address, connector, chain]); // Added chain to dependency array

  // Debug current state
  useEffect(() => {
    if (arkivClientPair) {
      console.log('🔄 Arkiv Client State:', {
        hasPublicClient: !!arkivClientPair.publicClient,
        hasWalletClient: !!arkivClientPair.walletClient,
        loading,
        error
      });
    }
  }, [arkivClientPair, loading, error]);

  return { 
    golemClient: arkivClientPair?.publicClient || null, 
    arkivWalletClient: arkivClientPair?.walletClient || null, 
    loading, 
    error,
    currentChain: chain // Return current chain for debugging
  };
}

// Optional: Network switcher helper
export function useNetworkSwitcher() {
  const { chain } = useAccount();
  
  const getCurrentNetwork = () => {
    if (!chain) return null;
    
    if (chain.id === mendoza.id) return { name: 'Mendoza', id: mendoza.id };
    if (chain.id === kaolin.id) return { name: 'Kaolin', id: kaolin.id };
    
    return { name: chain.name, id: chain.id };
  };

  const isSupportedNetwork = () => {
    return chain && (chain.id === mendoza.id || chain.id === kaolin.id);
  };

  return {
    currentNetwork: getCurrentNetwork(),
    isSupportedNetwork: isSupportedNetwork(),
    supportedNetworks: [
      { name: 'Mendoza', id: mendoza.id },
      { name: 'Kaolin', id: kaolin.id }
    ]
  };
}