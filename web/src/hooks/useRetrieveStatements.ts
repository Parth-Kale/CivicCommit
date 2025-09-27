'use client';

import { useState, useEffect } from 'react';
import { useGolemClient } from './useGolemClient';
import { 
  getProjectEntities, 
  sortEntities, 
  filterEntitiesByRole, 
  filterEntitiesBySubmitter,
  filterEntitiesByDateRange 
} from '@/lib/golem-operations';

export interface Statement {
  entityKey: string;
  content: string;
  metadata: {
    expiresAtBlock: number;
    owner: string;
    stringAnnotations: {
      project?: string;
      role?: string;
      ipfs_hash?: string;
      submitter_addr?: string;
      author?: string;
    };
    numericAnnotations: {
      timestamp?: number;
      expiry?: number;
    };
  };
}

export function useRetrieveStatements() {
  const [statements, setStatements] = useState<Statement[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { golemClient } = useGolemClient();
  const [lastCallTime, setLastCallTime] = useState(0);
  const RATE_LIMIT_MS = 2000; // 2 second time for rate limits



  const retrieveStatements = async (): Promise<Statement[]> => {
    setLastCallTime(0); //Temp Fix
    const now = Date.now();
    if(now - lastCallTime < RATE_LIMIT_MS){
      throw new Error('Please wait some time before a new request');
    }
    setLastCallTime(now);


    if (!golemClient) {
      throw new Error('Golem client not initialized. Please connect your wallet.');
    }

    setLoading(true);
    setError(null);

    try {
      const entities = await getProjectEntities(golemClient, "CivicCommit");
      setStatements(entities);
      return entities;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to retrieve statements';
      setError(errorMessage);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const sortStatements = (sortOrder: 'newest' | 'oldest' | 'expiry-asc' | 'expiry-desc') => {
    const sorted = sortEntities([...statements], sortOrder);
    setStatements(sorted);
  };

  const filterByRole = (role: string) => {
    if (role === 'all') {
      retrieveStatements(); // Reset to all statements
    } else {
      const filtered = filterEntitiesByRole([...statements], role);
      setStatements(filtered);
    }
  };

  const filterBySubmitter = (submitterAddress: string) => {
    const filtered = filterEntitiesBySubmitter([...statements], submitterAddress);
    setStatements(filtered);
  };

  const filterByDateRange = (beginDate: string, endDate: string) => {
    try {
      const filtered = filterEntitiesByDateRange([...statements], beginDate, endDate);
      setStatements(filtered);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid date range');
    }
  };

  // Auto-retrieve statements when component mounts and golemClient is available
  useEffect(() => {
    if (golemClient) {
      retrieveStatements();
    }
  }, [golemClient]);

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