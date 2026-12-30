'use client';

import { useMemo } from "react";
import { useEnrichedStatementsQuery } from "./useArkivQueries";
import {
  buildPlatformUsers,
  type PlatformUserRecord,
} from "@/lib/arkiv-operations";

export type PlatformUser = PlatformUserRecord;

export const useAllUsers = () => {
  const query = useEnrichedStatementsQuery();

  const users = useMemo(() => {
    if (!query.data) return [] as PlatformUserRecord[];
    return buildPlatformUsers(
      query.data.userVerifications,
      query.data.statements,
      query.data.timing
    );
  }, [query.data]);

  return {
    users,
    loading: query.isLoading && !query.data,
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
