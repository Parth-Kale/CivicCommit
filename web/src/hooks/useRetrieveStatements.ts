'use client';

import { useState, useEffect, useCallback } from 'react';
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
    expiresAtBlock: string; // Fixed: blockchain returns string
    owner: string;
    stringAnnotations: Record<string, string>; // Simplified
    numericAnnotations: Record<string, number>; // Simplified
  };
}

export function useRetrieveStatements() {
  const [statements, setStatements] = useState<Statement[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { golemClient } = useGolemClient();
  const [lastCallTime, setLastCallTime] = useState(0);
  const RATE_LIMIT_MS = 2000;

  // Fixed: Added useCallback and proper dependencies
  const retrieveStatements = useCallback(async (): Promise<Statement[]> => {
    const now = Date.now();
    if (now - lastCallTime < RATE_LIMIT_MS) {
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
      // Fixed: Type assertion to match Statement interface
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

  // Fixed: Added proper typing for sortOrder
  const sortStatements = (sortOrder: 'newest' | 'oldest' | 'expiry-asc' | 'expiry-desc') => {
    const sorted = sortEntities([...statements], sortOrder);
    setStatements(sorted as Statement[]);
  };

  // Fixed: Added proper typing for role
  const filterByRole = (role: string) => {
    if (role === 'all') {
      retrieveStatements(); // Reset to all statements
    } else {
      const filtered = filterEntitiesByRole([...statements], role);
      setStatements(filtered as Statement[]);
    }
  };

  // Fixed: Added proper typing
  const filterBySubmitter = (submitterAddress: string) => {
    const filtered = filterEntitiesBySubmitter([...statements], submitterAddress);
    setStatements(filtered as Statement[]);
  };

  // Fixed: Added proper typing
  const filterByDateRange = (beginDate: string, endDate: string) => {
    try {
      const filtered = filterEntitiesByDateRange([...statements], beginDate, endDate);
      setStatements(filtered as Statement[]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid date range');
    }
  };

  // Fixed: Added proper dependencies
  useEffect(() => {
    if (golemClient) {
      retrieveStatements();
    }
  }, [golemClient, retrieveStatements]);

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