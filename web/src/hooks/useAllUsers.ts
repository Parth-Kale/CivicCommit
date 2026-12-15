'use client';

import { useState, useEffect } from 'react';
import { useGolemClient } from './useArkivClient';
import {
  ArkivEntity,
  getProjectEntities,
  getUserVerifications,
} from '@/lib/arkiv-operations';

export interface PlatformUser {
  walletAddress: string;
  role: string;
  verificationEntityKey: string;
  verifiedAt: number;
  expiry: number;
  submissionCount: number;
}

export const useAllUsers = () => {
  const { golemClient } = useGolemClient();
  const [users, setUsers] = useState<PlatformUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const fetchAllUsers = async () => {
      if (!golemClient) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);

        const [verificationEntities, statementEntities] = await Promise.all([
          getUserVerifications(golemClient, undefined, true),
          getProjectEntities(golemClient, 'CivicCommit', 'statement'),
        ]);

        if (cancelled) return;

        // Deduplicate by wallet+role FIRST (including rejections so revocations are respected)
        const latestDecisionMap = new Map<string, ArkivEntity>();

        verificationEntities.forEach((entity) => {
          const walletAddress =
            entity.metadata?.stringAnnotations?.user_wallet_address
              ?.toLowerCase()
              .trim();
          const role = entity.metadata?.stringAnnotations?.role;
          const timestamp = entity.metadata?.numericAnnotations?.timestamp || 0;

          if (!walletAddress || !role) return;

          const key = `${walletAddress}_${role}`;
          const existing = latestDecisionMap.get(key);
          const existingTimestamp =
            existing?.metadata?.numericAnnotations?.timestamp || 0;

          if (!existing || timestamp > existingTimestamp) {
            latestDecisionMap.set(key, entity);
          }
        });

        // Count submissions once per submitter address
        const submissionCountByWallet = new Map<string, number>();
        statementEntities.forEach((stmt) => {
          const addr = stmt.metadata?.stringAnnotations?.submitter_addr
            ?.toLowerCase()
            .trim();
          if (addr) {
            submissionCountByWallet.set(
              addr,
              (submissionCountByWallet.get(addr) || 0) + 1
            );
          }
        });

        const now = Date.now();
        const activeVerifiedUsers: PlatformUser[] = [];

        latestDecisionMap.forEach((entity) => {
          const walletAddress =
            entity.metadata?.stringAnnotations?.user_wallet_address;
          const role = entity.metadata?.stringAnnotations?.role;
          const status = entity.metadata?.stringAnnotations?.status;
          const expiry = entity.metadata?.numericAnnotations?.expiry || 0;

          const isVerified =
            status === 'verified' ||
            Boolean(status && status.startsWith('verified_'));
          const isActive = isVerified && (!expiry || expiry > now);

          if (walletAddress && role && isActive) {
            activeVerifiedUsers.push({
              walletAddress,
              role,
              verificationEntityKey: entity.entityKey,
              verifiedAt:
                entity.metadata?.numericAnnotations?.verified_on ||
                entity.metadata?.numericAnnotations?.timestamp ||
                0,
              expiry,
              submissionCount:
                submissionCountByWallet.get(walletAddress.toLowerCase().trim()) || 0,
            });
          }
        });

        setUsers(activeVerifiedUsers);
      } catch (err) {
        console.error('Error fetching users:', err);
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to fetch users');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchAllUsers();

    return () => {
      cancelled = true;
    };
  }, [golemClient]);

  return { users, loading, error };
};
