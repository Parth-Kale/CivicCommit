import { useState, useEffect } from 'react';
import { useAccount } from 'wagmi';
import { useGolemClient } from './useGolemClient';
import { getUserVerifiedRole, getUserVerificationStatus } from '@/lib/golem-operations';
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
        
        // Get user's verified role from user_verification entities
        const verifiedRole = await getUserVerifiedRole(golemClient, address);
        
        if (verifiedRole && VALID_ROLES[verifiedRole.toUpperCase() as keyof typeof VALID_ROLES]) {
          // Get verification details
          const verifications = await getUserVerificationStatus(golemClient, address);
          const activeVerifications = verifications.filter(v => 
            v.metadata?.stringAnnotations?.status === 'verified' && 
            v.metadata?.stringAnnotations?.role === verifiedRole
          );
          
          if (activeVerifications.length > 0) {
            const latestVerification = activeVerifications.reduce((latest, current) => {
              const currentTime = current.metadata?.numericAnnotations?.timestamp || 0;
              const latestTime = latest.metadata?.numericAnnotations?.timestamp || 0;
              return currentTime > latestTime ? current : latest;
            });

            setUserRole(verifiedRole.toLowerCase());
            setIsVerified(true);
            setVerifiedAt(latestVerification.metadata?.numericAnnotations?.verified_on || Date.now());
            setExpiry(latestVerification.metadata?.numericAnnotations?.expiry || 0);
            setEntityKey(latestVerification.entityKey);
            console.log('User verified with role:', verifiedRole);
          } else {
            setIsVerified(false);
            setUserRole('');
            console.log('No active verifications found');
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