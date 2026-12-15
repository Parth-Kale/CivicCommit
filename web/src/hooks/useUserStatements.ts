'use client';

import { useState, useEffect } from 'react';
import { useAccount } from 'wagmi';
import { useGolemClient } from './useArkivClient';
import {
  ArkivEntity,
  buildStatementVerificationStatusMap,
  getAllStatementVerifications,
  getAuthorizedStatementVerifiers,
  getProjectEntities,
} from '@/lib/arkiv-operations';

export const useUserStatements = () => {
  const { address } = useAccount();
  const { golemClient } = useGolemClient();
  const [userStatements, setUserStatements] = useState<ArkivEntity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const fetchUserStatements = async () => {
      if (!address) {
        setUserStatements([]);
        setError(null);
        setLoading(false);
        return;
      }

      if (!golemClient) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);

        const [allStatements, allVerifications, allowedVerifiers] =
          await Promise.all([
            getProjectEntities(golemClient, 'CivicCommit', 'statement'),
            getAllStatementVerifications(golemClient),
            getAuthorizedStatementVerifiers(golemClient),
          ]);

        if (cancelled) return;

        const statusMap = buildStatementVerificationStatusMap(
          allVerifications,
          allowedVerifiers
        );

        const filtered = allStatements
          .filter((statement) => {
            const submitterAddr =
              statement.metadata?.stringAnnotations?.submitter_addr;
            return submitterAddr?.toLowerCase() === address.toLowerCase();
          })
          .map((statement) => ({
            ...statement,
            metadata: {
              ...statement.metadata,
              stringAnnotations: {
                ...statement.metadata.stringAnnotations,
                verification_status:
                  statusMap.get(statement.entityKey) || 'pending',
              },
            },
          }))
          .sort(
            (a, b) =>
              (b.metadata?.numericAnnotations?.timestamp || 0) -
              (a.metadata?.numericAnnotations?.timestamp || 0)
          );

        setUserStatements(filtered);
      } catch (err) {
        console.error('Error fetching user statements:', err);
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : 'Failed to fetch your statements'
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchUserStatements();

    return () => {
      cancelled = true;
    };
  }, [golemClient, address]);

  return { userStatements, loading, error };
};
