import { useState, useEffect } from 'react';
import { useAccount } from 'wagmi';
import { useGolemClient } from './useArkivClient';
import { getProjectEntities } from '@/lib/arkiv-operations'; 

export const useUserStatements = () => {
  const { address } = useAccount();
  const { golemClient } = useGolemClient();
  const [userStatements, setUserStatements] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchUserStatements = async () => {
      if (!golemClient || !address) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);

        // Get all statements
        const allStatements = await getProjectEntities(
          golemClient as any, 
          "CivicCommit",
          "statement"
        );

        // Filter for current user's statements
        const userStatements = allStatements.filter((statement: any) => {
          // Key is 'submitter_addr'
          const submitterAddr = statement.metadata?.stringAnnotations?.submitter_addr;
          return submitterAddr?.toLowerCase() === address.toLowerCase();
        });

        setUserStatements(userStatements);
      } catch (err) {
        console.error('Error fetching user statements:', err);
        setError(err instanceof Error ? err.message : 'Failed to fetch your statements');
      } finally {
        setLoading(false);
      }
    };

    fetchUserStatements();
  }, [golemClient, address]);

  return { userStatements, loading, error };
};