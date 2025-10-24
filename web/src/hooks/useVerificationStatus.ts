import { useState, useEffect } from 'react';
import { useAccount } from 'wagmi';
import { useGolemClient } from './useGolemClient';
import { getProjectEntities } from '@/lib/golem-operations';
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
  const { golemClient } = useGolemClient();
  
  const [isVerified, setIsVerified] = useState(false);
  const [userRole, setUserRole] = useState('');
  const [verifiedAt, setVerifiedAt] = useState(0);
  const [expiry, setExpiry] = useState(0);
  const [entityKey, setEntityKey] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const checkUserVerification = async () => {
      if (!golemClient || !address || !isConnected) {
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        setError(null);
        console.log('Checking verification for address:', address);
        
        // Query for verification entities for this wallet address
        const verificationEntities = await getProjectEntities(
          golemClient, 
          "CivicCommit", 
          "verification_query"
        );

        console.log('Found verification entities:', verificationEntities.length);
        
        // Filter for this user's active verifications
        const userVerifications = verificationEntities.filter((entity: any) => {
          const walletAddr = entity.metadata?.stringAnnotations?.wallet_address;
          const status = entity.metadata?.stringAnnotations?.status;
          const expiry = entity.metadata?.numericAnnotations?.expiry;
          
          const isUserEntity = walletAddr?.toLowerCase() === address.toLowerCase();
          const isActive = status === "verified" || status === "approved";
          const isNotExpired = !expiry || expiry > Date.now();
          
          return isUserEntity && isActive;
        });

        console.log('User verifications:', userVerifications);

        if (userVerifications.length > 0) {
          // Get the most recent verification
          const latestVerification = userVerifications.reduce((latest: any, current: any) => {
            const currentTime = current.metadata?.numericAnnotations?.timestamp || 0;
            const latestTime = latest.metadata?.numericAnnotations?.timestamp || 0;
            return currentTime > latestTime ? current : latest;
          });

          if(latestVerification.metadata?.stringAnnotations?.role != null){
            const verifiedRole = (latestVerification.metadata?.stringAnnotations?.role).toLowerCase();
          
          
          if (verifiedRole && VALID_ROLES[verifiedRole.toUpperCase() as keyof typeof VALID_ROLES]) {
            setUserRole(verifiedRole);
            setIsVerified(true);
            setVerifiedAt(latestVerification.metadata?.numericAnnotations?.timestamp || Date.now());
            setExpiry(latestVerification.metadata?.numericAnnotations?.expiry || 0);
            setEntityKey(latestVerification.entityKey);
            console.log('User verified with role:', verifiedRole);
          } else {
            setIsVerified(false);
            setUserRole('');
            console.log('Invalid role found:', verifiedRole);
          }
        } else {
          setIsVerified(false);
          setUserRole('');
          console.log('No active verifications found for user');
        }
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
  }, [golemClient, address, isConnected]);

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