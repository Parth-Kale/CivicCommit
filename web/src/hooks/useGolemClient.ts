'use client';
import { useState, useEffect } from 'react';
import { useAccount } from 'wagmi';
import { AccountData, createClient, GolemBaseClient } from 'golem-base-sdk';
import { Eip1193Provider } from 'ethers';


// Allowed Method list, add something here if needed.
const ALLOWED_METHODS = new Set([
  'eth_accounts', 'eth_chainId', 'eth_sendTransaction',
  'eth_getTransactionReceipt', 'eth_blockNumber', 'eth_getTransactionByHash',
  'eth_getBlockByNumber','eth_blockNumber', 'eth_requestAccounts', 'eth_call'
]);

export function useGolemClient() {
  const [golemClient, setGolemClient] = useState<GolemBaseClient | null>(null);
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
          request: async (args: { method: string; params?: unknown[] }): Promise<unknown> => {
            

            //Only using allowed methods to be used
            //console.log('Method called:', args.method, 'Params:', args.params);

            if(!ALLOWED_METHODS.has(args.method)){
              throw new Error(`Method ${args.method} is not allowed broski.`);
            }
            
            // console.log("TEST: After the ALLOWED METHODS if statement");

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
        

        try{
          const client = await createClient(
            60138453025,
            accountData,
            'https://kaolin.hoodi.arkiv.network/rpc',
            'wss://kaolin.hoodi.arkiv.network/rpc/ws'
          );

          await client.getOwnerAddress();
          
          setGolemClient(client);
        }
        catch(error){
          throw new Error('Failed to establish connection');
        }
        
      } catch (err) {
        console.error('Golem client initialization error:', err);
        setError(err instanceof Error ? err.message : 'Failed to initialize Golem client');
      } finally {
        setLoading(false);
      }
    };

    initializeClient();
  }, [isConnected, address]);

  const getUserRole = (address: string | undefined): string => {
    if (!address) return 'anonymous';
    
    const ADMIN_ADDRESSES = ['0xYourAdminAddress1', '0xYourAdminAddress2'];
    const MODERATOR_ADDRESSES = ['0xModeratorAddress1', '0xModeratorAddress2'];
    
    if (ADMIN_ADDRESSES.includes(address)) return 'admin';
    if (MODERATOR_ADDRESSES.includes(address)) return 'moderator';
    
    return 'user';
  };

  return { golemClient, loading, error, userRole: getUserRole(address) };
}