'use client';

import { useState, useEffect, useCallback } from 'react';
import { useGolemClient } from './useArkivClient';
import { 
  getProjectEntities, 
  sortEntities, 
  filterEntitiesByRole, 
  filterEntitiesBySubmitter,
  filterEntitiesByDateRange,
  ArkivEntity 
} from '@/lib/arkiv-operations'; 

// Updated Statement interface to match ArkivEntity structure
export interface Statement extends ArkivEntity {
  metadata: ArkivEntity['metadata'] & {
    expiresAtBlock?: string; 
  };
}

export function useRetrieveStatements() {
  const [statements, setStatements] = useState<Statement[]>([]);
  const [loading, setLoading] = useState(true); 
  const [error, setError] = useState<string | null>(null);
  const { golemClient, loading: clientLoading } = useGolemClient(); 
  const [lastCallTime, setLastCallTime] = useState(0);
  const RATE_LIMIT_MS = 2000;

  const retrieveStatements = useCallback(async (): Promise<Statement[]> => {
    const now = Date.now();
    if (now - lastCallTime < RATE_LIMIT_MS) {
      throw new Error('Please wait some time before a new request');
    }
    setLastCallTime(now);

    if (!golemClient) {
      throw new Error('Arkiv client not initialized. Please connect your wallet.');
    }

    setLoading(true);
    setError(null);

    try {
      // Fetch only statement entities
      const entities = await getProjectEntities(golemClient as any, "CivicCommit", "statement");
      
      setStatements(entities as Statement[]);
      return entities as Statement[];
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to retrieve statements';
      setError(errorMessage);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [golemClient, lastCallTime]);

  // FIX: Initial fetch effect: runs ONLY when the client becomes available for the first time
  useEffect(() => {
    // If client is NOT loading and is NULL, set loading to false immediately to resolve UI block.
    if (!clientLoading && !golemClient) {
        setLoading(false);
        setError('Arkiv client not initialized. Please connect your wallet.');
        return;
    }
    
    // FIX: If client is ready, fetch statements
    if (golemClient && !clientLoading) {
      retrieveStatements().catch(e => {
        // Catch and suppress the rate-limit error on initial load if it occurs
        if (e.message !== 'Please wait some time before a new request') {
            setError(e.message);
        }
      });
    }
  }, [golemClient, clientLoading, retrieveStatements]); 

  // Sorting and Filtering logic is compatible
  const sortStatements = (sortOrder: 'newest' | 'oldest' | 'expiry-asc' | 'expiry-desc') => {
    const sorted = sortEntities([...statements], sortOrder);
    setStatements(sorted as Statement[]);
  };

  const filterByRole = (role: string) => {
    if (role === 'all') {
      retrieveStatements(); // Reset to all statements
    } else {
      const filtered = filterEntitiesByRole([...statements], role);
      setStatements(filtered as Statement[]);
    }
  };

  const filterBySubmitter = (submitterAddress: string) => {
    const filtered = filterEntitiesBySubmitter([...statements], submitterAddress);
    setStatements(filtered as Statement[]);
  };

  const filterByDateRange = (beginDate: string, endDate: string) => {
    try {
      const filtered = filterEntitiesByDateRange([...statements], beginDate, endDate);
      setStatements(filtered as Statement[]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid date range');
    }
  };


  return {
    statements,
    loading,
    error,
    retrieveStatements,
    sortStatements,
    filterByRole,
    filterBySubmitter,
    filterByDateRange,
    hasStatements: statements.length > 0
  };
}