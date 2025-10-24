import { useState, useEffect } from 'react';
import { useGolemClient } from './useGolemClient';
import { getProjectEntities } from '@/lib/golem-operations';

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
    const fetchAllUsers = async () => {
      if (!golemClient) return;

      try {
        setLoading(true);
        setError(null);

        // Get all verification entities
        const verificationEntities = await getProjectEntities(
          golemClient,
          "CivicCommit",
          "verification_query"
        );

        // Get all statements to count submissions per user
        const statementEntities = await getProjectEntities(
          golemClient,
          "CivicCommit",
          "statement"
        );

        // Process verified users
        const verifiedUsers = verificationEntities
          .filter((entity: any) => {
            const status = entity.metadata?.stringAnnotations?.status;
            const expiry = entity.metadata?.numericAnnotations?.expiry;
            return (status === "verified" || status === "approved") && 
                   (!expiry || expiry > Date.now());
          })
          .map((entity: any) => {
            const walletAddress = entity.metadata?.stringAnnotations?.wallet_address;
            const role = entity.metadata?.stringAnnotations?.role;
            
            // Count submissions for this user
            const submissionCount = statementEntities.filter((stmt: any) => 
              stmt.metadata?.stringAnnotations?.walletAddress?.toLowerCase() === walletAddress?.toLowerCase()
            ).length;

            return {
              walletAddress,
              role,
              verificationEntityKey: entity.entityKey,
              verifiedAt: entity.metadata?.numericAnnotations?.timestamp || 0,
              expiry: entity.metadata?.numericAnnotations?.expiry || 0,
              submissionCount
            };
          })
          .filter((user: any) => user.walletAddress && user.role); // Remove invalid entries

        setUsers(verifiedUsers);
      } catch (err) {
        console.error('Error fetching users:', err);
        setError(err instanceof Error ? err.message : 'Failed to fetch users');
      } finally {
        setLoading(false);
      }
    };

    fetchAllUsers();
  }, [golemClient]);

  return { users, loading, error };
};