import { useState, useEffect } from 'react';
import { useAccount } from 'wagmi';
import { useGolemClient } from './useArkivClient';
import { getUserVerifiedRole, getUserVerificationStatus } from '@/lib/arkiv-operations'; 
import { VALID_ROLES } from '@/lib/roles';

export interface VerificationStatus {
  isVerified: boolean;
  userRole: string;
  verifiedAt: number;
  expiry: number;
  entityKey: string;
  isLoading: boolean;
  error: string | null;
}

export const useVerificationStatus = (): VerificationStatus => {
  const { address, isConnected } = useAccount();
  const { golemClient, loading: clientLoading } = useGolemClient(); // Get client loading state
  
  const [isVerified, setIsVerified] = useState(false);
  const [userRole, setUserRole] = useState('');
  const [verifiedAt, setVerifiedAt] = useState(0);
  const [expiry, setExpiry] = useState(0);
  const [entityKey, setEntityKey] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const checkUserVerification = async () => {
      // FIX 1: If client is actively loading, exit
      if (clientLoading) {
        setIsLoading(true);
        return;
      }
      
      // FIX 2: If not connected or client is null after loading, set ready state
      if (!golemClient || !address || !isConnected) {
        setIsLoading(false);
        setIsVerified(false);
        setUserRole('');
        return;
      }

      try {
        setIsLoading(true);
        setError(null);
        console.log('Checking verification for address:', address);
        
        // Cast client for public/reading operations
        const client = golemClient as any; 

        // Get user's verified role from user_verification entities
        const verifiedRole = await getUserVerifiedRole(client, address);
        
        if (verifiedRole) { 
          // Get verification details (all decisions)
          const verifications = await getUserVerificationStatus(client, address);
          
          // Filter for the specific verified role and check expiry
          const activeVerifications = verifications.filter(v => 
            v.metadata?.stringAnnotations?.status === 'verified' && 
            v.metadata?.stringAnnotations?.role === verifiedRole &&
            (!v.metadata?.numericAnnotations?.expiry || v.metadata.numericAnnotations.expiry > Date.now())
          );
          
          if (activeVerifications.length > 0) {
            const latestVerification = activeVerifications.reduce((latest, current) => {
              const currentTime = current.metadata?.numericAnnotations?.timestamp || 0;
              const latestTime = latest.metadata?.numericAnnotations?.timestamp || 0;
              return currentTime > latestTime ? current : latest;
            });

            setUserRole(verifiedRole.toLowerCase());
            setIsVerified(true);
            setVerifiedAt(latestVerification.metadata?.numericAnnotations?.verified_on || latestVerification.metadata?.numericAnnotations?.timestamp || Date.now());
            setExpiry(latestVerification.metadata?.numericAnnotations?.expiry || 0);
            setEntityKey(latestVerification.entityKey);
            console.log('User verified with role:', verifiedRole);
          } else {
            setIsVerified(false);
            setUserRole('');
            console.log('Role found but no active verifications matched criteria');
          }
        } else {
          setIsVerified(false);
          setUserRole('');
          console.log('User not verified or invalid role');
        }
      } catch (error) {
        console.error('Error checking user verification:', error);
        setError(error instanceof Error ? error.message : 'Failed to check verification status');
        setIsVerified(false);
        setUserRole('');
      } finally {
        setIsLoading(false);
      }
    };

    checkUserVerification();
  // Added clientLoading to dependencies
  }, [golemClient, address, isConnected, clientLoading]); 

  return {
    isVerified,
    userRole,
    verifiedAt,
    expiry,
    entityKey,
    isLoading,
    error
  };
};