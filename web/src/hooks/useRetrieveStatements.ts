'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useGolemClient } from './useArkivClient';
import {
  getProjectEntities,
  sortEntities,
  filterEntitiesByRole,
  filterEntitiesBySubmitter,
  filterEntitiesByDateRange,
  ArkivEntity,
} from '@/lib/arkiv-operations';

export interface Statement extends ArkivEntity {
  metadata: ArkivEntity['metadata'] & {
    expiresAtBlock?: string;
  };
}

const RATE_LIMIT_MS = 2000;

export function useRetrieveStatements() {
  const [statements, setStatements] = useState<Statement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { golemClient, loading: clientLoading } = useGolemClient();

  const lastCallTimeRef = useRef(0);
  const allStatementsRef = useRef<Statement[]>([]);

  const retrieveStatements = useCallback(
    async (force = false): Promise<Statement[]> => {
      const now = Date.now();
      if (!force && now - lastCallTimeRef.current < RATE_LIMIT_MS) {
        throw new Error('Please wait some time before a new request');
      }
      lastCallTimeRef.current = now;

      if (!golemClient) {
        throw new Error('Arkiv public client is not available.');
      }

      setLoading(true);
      setError(null);

      try {
        const entities = await getProjectEntities(
          golemClient,
          'CivicCommit',
          'statement'
        );
        const typed = entities as Statement[];
        allStatementsRef.current = typed;
        setStatements(typed);
        return typed;
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : 'Failed to retrieve statements';
        setError(errorMessage);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [golemClient]
  );

  useEffect(() => {
    let cancelled = false;

    if (!clientLoading && !golemClient) {
      setLoading(false);
      setError('Arkiv public client is not available.');
      return;
    }

    if (golemClient && !clientLoading) {
      retrieveStatements(true).catch((e) => {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : 'Failed to retrieve statements');
        }
      });
    }

    return () => {
      cancelled = true;
    };
  }, [golemClient, clientLoading, retrieveStatements]);

  const sortStatements = (
    sortOrder: 'newest' | 'oldest' | 'expiry-asc' | 'expiry-desc'
  ) => {
    const sorted = sortEntities([...statements], sortOrder);
    setStatements(sorted as Statement[]);
  };

  const filterByRole = (role: string) => {
    if (role === 'all') {
      setStatements(allStatementsRef.current);
    } else {
      const filtered = filterEntitiesByRole([...allStatementsRef.current], role);
      setStatements(filtered as Statement[]);
    }
  };

  const filterBySubmitter = (submitterAddress: string) => {
    const filtered = filterEntitiesBySubmitter(
      [...allStatementsRef.current],
      submitterAddress
    );
    setStatements(filtered as Statement[]);
  };

  const filterByDateRange = (beginDate: string, endDate: string) => {
    try {
      const filtered = filterEntitiesByDateRange(
        [...allStatementsRef.current],
        beginDate,
        endDate
      );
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
    hasStatements: statements.length > 0,
  };
}
