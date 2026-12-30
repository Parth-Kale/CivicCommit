'use client';

import { useAccount } from "wagmi";
import { useUserStatementsQuery } from "./useArkivQueries";

export const useUserStatements = (targetAddress?: string) => {
  const { address } = useAccount();
  const effectiveAddress = targetAddress || address;
  const query = useUserStatementsQuery(effectiveAddress);

  return {
    userStatements: query.data || [],
    loading: Boolean(effectiveAddress) && query.isLoading && !query.data,
    isFetching: query.isFetching,
    error:
      query.error instanceof Error
        ? query.error.message
        : query.error
        ? String(query.error)
        : null,
    refetch: query.refetch,
  };
};
