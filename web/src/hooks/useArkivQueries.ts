'use client';

import { useEffect, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useArkivClient } from "./useArkivClient";
import {
  buildAllowedVerifierSet,
  enrichStatements,
  getAllPromiseUpdates,
  getAllStatements,
  getAllStatementVerifications,
  getBlockTimingSafe,
  getPromiseUpdatesByKey,
  getStatementAmendments,
  getStatementByKey,
  getStatementCount,
  getStatementsBySubmitter,
  getStatementVerificationsByKey,
  getTickerStatements,
  getUserVerifications,
  getVerificationQueries,
  type BlockTimingInfo,
  type PromiseUpdateRecord,
  type StatementRecord,
  type StatementTickerItem,
  type StatementVerificationRecord,
  type UserVerificationRecord,
  type VerificationQueryRecord,
} from "@/lib/arkiv-operations";

export const arkivKeys = {
  all: ["arkiv"] as const,
  blockTiming: () => [...arkivKeys.all, "blockTiming"] as const,
  statementCount: () => [...arkivKeys.all, "statementCount"] as const,
  ticker: (limit: number) => [...arkivKeys.all, "ticker", limit] as const,
  statements: () => [...arkivKeys.all, "statements"] as const,
  enrichedStatements: () => [...arkivKeys.all, "enrichedStatements"] as const,
  statement: (key: string) => [...arkivKeys.all, "statement", key.toLowerCase()] as const,
  amendments: (key: string) => [...arkivKeys.all, "amendments", key.toLowerCase()] as const,
  userStatements: (address: string) =>
    [...arkivKeys.all, "userStatements", address.toLowerCase()] as const,
  statementVerifications: () => [...arkivKeys.all, "statementVerifications"] as const,
  statementVerificationsByKey: (key: string) =>
    [...arkivKeys.all, "statementVerifications", key.toLowerCase()] as const,
  promiseUpdates: () => [...arkivKeys.all, "promiseUpdates"] as const,
  promiseUpdatesByKey: (key: string) =>
    [...arkivKeys.all, "promiseUpdates", key.toLowerCase()] as const,
  userVerifications: () => [...arkivKeys.all, "userVerifications"] as const,
  verificationQueries: () => [...arkivKeys.all, "verificationQueries"] as const,
};

export function useBlockTimingQuery() {
  const { publicClient } = useArkivClient();
  return useQuery<BlockTimingInfo | null>({
    queryKey: arkivKeys.blockTiming(),
    queryFn: () => getBlockTimingSafe(publicClient),
    staleTime: 30_000,
    refetchInterval: 60_000,
  });
}

export function useStatementCountQuery() {
  const { publicClient } = useArkivClient();
  return useQuery<number>({
    queryKey: arkivKeys.statementCount(),
    queryFn: () => getStatementCount(publicClient),
    staleTime: 30_000,
  });
}

export function useTickerQuery(limit: number = 5) {
  const { publicClient } = useArkivClient();
  return useQuery<StatementTickerItem[]>({
    queryKey: arkivKeys.ticker(limit),
    queryFn: () => getTickerStatements(publicClient, limit),
    staleTime: 25_000,
    placeholderData: (prev) => prev,
  });
}

export function useUserVerificationsQuery() {
  const { publicClient } = useArkivClient();
  return useQuery<UserVerificationRecord[]>({
    queryKey: arkivKeys.userVerifications(),
    queryFn: () => getUserVerifications(publicClient, { trustedOnly: true }),
    staleTime: 30_000,
    placeholderData: (prev) => prev,
  });
}

export function useVerificationQueriesQuery() {
  const { publicClient } = useArkivClient();
  return useQuery<VerificationQueryRecord[]>({
    queryKey: arkivKeys.verificationQueries(),
    queryFn: () => getVerificationQueries(publicClient),
    staleTime: 20_000,
    placeholderData: (prev) => prev,
  });
}

export function useStatementVerificationsQuery() {
  const { publicClient } = useArkivClient();
  return useQuery<StatementVerificationRecord[]>({
    queryKey: arkivKeys.statementVerifications(),
    queryFn: () => getAllStatementVerifications(publicClient),
    staleTime: 20_000,
    placeholderData: (prev) => prev,
  });
}

export function usePromiseUpdatesQuery() {
  const { publicClient } = useArkivClient();
  return useQuery<PromiseUpdateRecord[]>({
    queryKey: arkivKeys.promiseUpdates(),
    queryFn: () => getAllPromiseUpdates(publicClient),
    staleTime: 20_000,
    placeholderData: (prev) => prev,
  });
}

/**
 * Fetches and enriches all statements with trusted verification status,
 * latest promise outcome, and live on-chain expiry estimates.
 * Uses `placeholderData` so background refreshes never blank the UI.
 */
export function useEnrichedStatementsQuery() {
  const { publicClient } = useArkivClient();
  return useQuery<{
    statements: StatementRecord[];
    allowedVerifiers: Set<string>;
    timing: BlockTimingInfo | null;
    statementVerifications: StatementVerificationRecord[];
    promiseUpdates: PromiseUpdateRecord[];
    userVerifications: UserVerificationRecord[];
  }>({
    queryKey: arkivKeys.enrichedStatements(),
    queryFn: async () => {
      const [timing, rawStatements, statementVerifications, promiseUpdates, userVerifications] =
        await Promise.all([
          getBlockTimingSafe(publicClient),
          getAllStatements(publicClient, null),
          getAllStatementVerifications(publicClient),
          getAllPromiseUpdates(publicClient),
          getUserVerifications(publicClient, { trustedOnly: true }),
        ]);

      const allowedVerifiers = buildAllowedVerifierSet(userVerifications, timing);
      const statements = enrichStatements(
        rawStatements,
        statementVerifications,
        promiseUpdates,
        allowedVerifiers,
        timing
      );

      return {
        statements,
        allowedVerifiers,
        timing,
        statementVerifications,
        promiseUpdates,
        userVerifications,
      };
    },
    staleTime: 20_000,
    refetchInterval: 45_000,
    placeholderData: (prev) => prev,
  });
}

/**
 * Indexed lookup for statements submitted by a single wallet address.
 */
export function useUserStatementsQuery(address?: string) {
  const { publicClient } = useArkivClient();
  return useQuery<StatementRecord[]>({
    queryKey: arkivKeys.userStatements(address || ""),
    enabled: Boolean(address),
    queryFn: async () => {
      if (!address) return [];
      const [timing, rawStatements, statementVerifications, promiseUpdates, userVerifications] =
        await Promise.all([
          getBlockTimingSafe(publicClient),
          getStatementsBySubmitter(publicClient, address, null),
          getAllStatementVerifications(publicClient),
          getAllPromiseUpdates(publicClient),
          getUserVerifications(publicClient, { trustedOnly: true }),
        ]);
      const allowedVerifiers = buildAllowedVerifierSet(userVerifications, timing);
      return enrichStatements(
        rawStatements,
        statementVerifications,
        promiseUpdates,
        allowedVerifiers,
        timing
      );
    },
    staleTime: 20_000,
    placeholderData: (prev) => prev,
  });
}

/**
 * O(1) lookup for a single statement + its trusted verification history,
 * promise outcome timeline, and any amendment statements.
 */
export function useStatementDetailQuery(entityKey?: string) {
  const { publicClient } = useArkivClient();
  return useQuery<{
    statement: StatementRecord | null;
    verifications: StatementVerificationRecord[];
    outcomes: PromiseUpdateRecord[];
    amendments: StatementRecord[];
    parentStatement: StatementRecord | null;
    timing: BlockTimingInfo | null;
  }>({
    queryKey: arkivKeys.statement(entityKey || ""),
    enabled: Boolean(entityKey),
    queryFn: async () => {
      if (!entityKey) {
        return {
          statement: null,
          verifications: [],
          outcomes: [],
          amendments: [],
          parentStatement: null,
          timing: null,
        };
      }
      const [timing, rawStatement, rawVerifications, rawOutcomes, rawAmendments, userVerifications] =
        await Promise.all([
          getBlockTimingSafe(publicClient),
          getStatementByKey(publicClient, entityKey, null),
          getStatementVerificationsByKey(publicClient, entityKey),
          getPromiseUpdatesByKey(publicClient, entityKey),
          getStatementAmendments(publicClient, entityKey, null),
          getUserVerifications(publicClient, { trustedOnly: true }),
        ]);

      if (!rawStatement) {
        return {
          statement: null,
          verifications: [],
          outcomes: [],
          amendments: [],
          parentStatement: null,
          timing,
        };
      }

      const allowedVerifiers = buildAllowedVerifierSet(userVerifications, timing);
      const [enrichedStatement] = enrichStatements(
        [rawStatement],
        rawVerifications,
        rawOutcomes,
        allowedVerifiers,
        timing
      );

      const trustedVerifications = rawVerifications.filter((v) => {
        const owner = v.owner.toLowerCase();
        return (
          allowedVerifiers.has(owner) &&
          owner !== rawStatement.submitterAddr.toLowerCase()
        );
      });

      const trustedOutcomes = rawOutcomes.filter((o) =>
        allowedVerifiers.has(o.owner.toLowerCase())
      );

      let parentStatement: StatementRecord | null = null;
      if (rawStatement.amendmentOf) {
        parentStatement = await getStatementByKey(
          publicClient,
          rawStatement.amendmentOf,
          timing
        );
      }

      return {
        statement: enrichedStatement,
        verifications: trustedVerifications,
        outcomes: trustedOutcomes,
        amendments: rawAmendments,
        parentStatement,
        timing,
      };
    },
    staleTime: 15_000,
  });
}

/**
 * Watches Arkiv entity lifecycle events and debounces TanStack Query invalidation
 * so new commitments, verifications, and extensions reflect across the app automatically.
 */
export function useArkivLiveSync() {
  const { publicClient } = useArkivClient();
  const queryClient = useQueryClient();
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let unwatch: (() => void) | undefined;

    const scheduleInvalidate = () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        queryClient.invalidateQueries({ queryKey: arkivKeys.all });
      }, 1500);
    };

    try {
      unwatch = publicClient.watchEntityEvents({
        onEntityCreated: scheduleInvalidate,
        onExpiryExtended: scheduleInvalidate,
        onEntityDeleted: scheduleInvalidate,
        onError: () => {
          // Silently degrade to periodic polling if RPC endpoint blocks event filters
        },
      });
    } catch {
      // Safe fallback: React Query refetchInterval handles updates
    }

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      try {
        unwatch?.();
      } catch {
        // Ignore cleanup errors
      }
    };
  }, [publicClient, queryClient]);
}

export function useInvalidateArkiv() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: arkivKeys.all });
}
