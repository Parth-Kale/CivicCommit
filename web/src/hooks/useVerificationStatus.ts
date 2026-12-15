'use client';

import { useState, useEffect } from 'react';
import { useAccount } from 'wagmi';
import { useGolemClient } from './useArkivClient';
import { getLatestUserVerification } from '@/lib/arkiv-operations';
import { isAuthorizedRootVerifier } from '@/lib/permissions';

export interface VerificationStatus {
  isVerified: boolean;
  isRootVerifier: boolean;
  userRole: string;
  verificationTier: string;
  verifiedAt: number;
  expiry: number;
  entityKey: string;
  isLoading: boolean;
  error: string | null;
}

export const useVerificationStatus = (): VerificationStatus => {
  const { address, isConnected } = useAccount();
  const { golemClient, loading: clientLoading } = useGolemClient();

  const [isVerified, setIsVerified] = useState(false);
  const [userRole, setUserRole] = useState('');
  const [verificationTier, setVerificationTier] = useState('');
  const [verifiedAt, setVerifiedAt] = useState(0);
  const [expiry, setExpiry] = useState(0);
  const [entityKey, setEntityKey] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const isRootVerifier = isAuthorizedRootVerifier(address);

  useEffect(() => {
    let cancelled = false;

    const resetState = () => {
      setIsVerified(false);
      setUserRole('');
      setVerificationTier('');
      setVerifiedAt(0);
      setExpiry(0);
      setEntityKey('');
    };

    const checkUserVerification = async () => {
      if (clientLoading) {
        setIsLoading(true);
        return;
      }

      if (!golemClient || !address || !isConnected) {
        resetState();
        setError(null);
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        setError(null);

        const latestVerification = await getLatestUserVerification(golemClient, address);
        if (cancelled) return;

        if (latestVerification) {
          const role = latestVerification.metadata?.stringAnnotations?.role || '';
          const tier =
            latestVerification.metadata?.stringAnnotations?.verification_tier ||
            (latestVerification.metadata?.stringAnnotations?.status?.startsWith('verified_')
              ? latestVerification.metadata.stringAnnotations.status
              : 'standard');

          setUserRole(role.toLowerCase());
          setVerificationTier(tier);
          setIsVerified(Boolean(role));
          setVerifiedAt(
            latestVerification.metadata?.numericAnnotations?.verified_on ||
              latestVerification.metadata?.numericAnnotations?.timestamp ||
              0
          );
          setExpiry(latestVerification.metadata?.numericAnnotations?.expiry || 0);
          setEntityKey(latestVerification.entityKey);
        } else {
          resetState();
        }
      } catch (err) {
        console.error('Error checking user verification:', err);
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : 'Failed to check verification status'
          );
          resetState();
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    checkUserVerification();

    return () => {
      cancelled = true;
    };
  }, [golemClient, address, isConnected, clientLoading]);

  return {
    isVerified,
    isRootVerifier,
    userRole,
    verificationTier,
    verifiedAt,
    expiry,
    entityKey,
    isLoading,
    error,
  };
};
