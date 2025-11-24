import { useState, useEffect } from 'react';
import { useGolemClient } from './useGolemClient';
import { getProjectEntities } from '@/lib/arkiv-operations'; 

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
      // Client is now ArkivClient, used for querying
      if (!golemClient) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);

        // Get all user verification *decisions* (user_verification)
        const verificationEntities = await getProjectEntities(
          golemClient as any, 
          "CivicCommit",
          "user_verification" // Changed to user_verification to filter decisions
        );

        // Get all statements to count submissions per user
        const statementEntities = await getProjectEntities(
          golemClient as any, 
          "CivicCommit",
          "statement"
        );
        
        const verificationMap = new Map<string, any>(); // Map to store the LATEST verification per wallet+role

        // Process all verification decisions to get the *latest* active one for each user+role
        verificationEntities.forEach((entity: any) => {
            const walletAddress = entity.metadata?.stringAnnotations?.user_wallet_address?.toLowerCase();
            const role = entity.metadata?.stringAnnotations?.role;
            const status = entity.metadata?.stringAnnotations?.status;
            const timestamp = entity.metadata?.numericAnnotations?.timestamp || 0;
            const expiry = entity.metadata?.numericAnnotations?.expiry || 0;
            
            const isVerified = status === "verified";
            const isActive = isVerified && (!expiry || expiry > Date.now());

            if (walletAddress && role && isActive) {
                const key = `${walletAddress}_${role}`;
                const existing = verificationMap.get(key);
                
                // Keep only the LATEST verified entity for this user+role
                if (!existing || timestamp > (existing.metadata?.numericAnnotations?.timestamp || 0)) {
                    verificationMap.set(key, entity);
                }
            }
        });

        // Convert map values to list of users
        const activeVerifiedUsers = Array.from(verificationMap.values()).map((entity: any) => {
            const walletAddress = entity.metadata?.stringAnnotations?.user_wallet_address;
            const role = entity.metadata?.stringAnnotations?.role;
            
            // Count submissions for this user (using 'submitter_addr' key from statement entity)
            const submissionCount = statementEntities.filter((stmt: any) => 
              stmt.metadata?.stringAnnotations?.submitter_addr?.toLowerCase() === walletAddress?.toLowerCase()
            ).length;

            return {
              walletAddress,
              role,
              verificationEntityKey: entity.entityKey,
              verifiedAt: entity.metadata?.numericAnnotations?.verified_on || 0,
              expiry: entity.metadata?.numericAnnotations?.expiry || 0,
              submissionCount
            };
          })
          .filter((user: any) => user.walletAddress && user.role); // Final sanity check

        setUsers(activeVerifiedUsers);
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