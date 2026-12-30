'use client';

import { useEnrichedStatementsQuery } from "./useArkivQueries";

export function useRetrieveStatements() {
  const query = useEnrichedStatementsQuery();

  return {
    statements: query.data?.statements || [],
    allowedVerifiers: query.data?.allowedVerifiers || new Set<string>(),
    timing: query.data?.timing || null,
    statementVerifications: query.data?.statementVerifications || [],
    promiseUpdates: query.data?.promiseUpdates || [],
    userVerifications: query.data?.userVerifications || [],
    loading: query.isLoading && !query.data,
    isFetching: query.isFetching,
    error:
      query.error instanceof Error
        ? query.error.message
        : query.error
        ? String(query.error)
        : null,
    refetch: query.refetch,
    hasStatements: (query.data?.statements.length || 0) > 0,
  };
}
