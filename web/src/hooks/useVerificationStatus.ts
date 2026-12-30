'use client';

import { useMemo } from "react";
import { useAccount } from "wagmi";
import {
  useBlockTimingQuery,
  useUserVerificationsQuery,
  useVerificationQueriesQuery,
} from "./useArkivQueries";
import {
  estimateExpiryTimestamp,
  matchVerificationQueries,
  type MatchedVerificationQuery,
} from "@/lib/arkiv-operations";
import {
  canAccessRoleVerificationDashboard,
  canAccessStatementVerificationDashboard,
  isAuthorizedRootVerifier,
} from "@/lib/permissions";

export interface VerificationStatus {
  isVerified: boolean;
  isRootVerifier: boolean;
  canAccessRoleQueue: boolean;
  canAccessStatementQueue: boolean;
  userRole: string;
  verificationTier: string;
  verifiedAt: number;
  expiresAtMs?: number;
  expiresAtBlock?: bigint;
  entityKey: string;
  rawStatus: string;
  pendingQueries: MatchedVerificationQuery[];
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

export const useVerificationStatus = (): VerificationStatus => {
  const { address, isConnected } = useAccount();
  const userVerificationsQuery = useUserVerificationsQuery();
  const queriesQuery = useVerificationQueriesQuery();
  const timingQuery = useBlockTimingQuery();

  const isRootVerifier = isAuthorizedRootVerifier(address);
  const canAccessRoleQueue = canAccessRoleVerificationDashboard(address);

  const computed = useMemo(() => {
    if (!address || !isConnected) {
      return {
        isVerified: false,
        userRole: "",
        verificationTier: "",
        verifiedAt: 0,
        expiresAtMs: undefined,
        expiresAtBlock: undefined,
        entityKey: "",
        rawStatus: "",
        pendingQueries: [] as MatchedVerificationQuery[],
      };
    }

    const normalized = address.toLowerCase();
    const decisions = userVerificationsQuery.data || [];
    const myDecisions = decisions
      .filter((d) => d.userWalletAddress.toLowerCase() === normalized)
      .sort((a, b) => b.timestamp - a.timestamp);

    const latest = myDecisions[0];
    const timing = timingQuery.data;
    const expiresAtMs = latest
      ? estimateExpiryTimestamp(latest.expiresAtBlock, timing)
      : undefined;
    const isExpired = expiresAtMs !== undefined && expiresAtMs <= Date.now();
    const isVerified =
      Boolean(latest) && latest.status === "verified" && !isExpired;

    const myQueries = (queriesQuery.data || []).filter(
      (q) => q.walletAddress.toLowerCase() === normalized
    );
    const matched = matchVerificationQueries(myQueries, myDecisions);
    const pendingQueries = matched.filter(
      (m) => m.isLatest && m.status === "pending"
    );

    return {
      isVerified,
      userRole: isVerified && latest ? latest.role.toLowerCase() : "",
      verificationTier: latest?.verificationTier || "",
      verifiedAt: latest?.timestamp || 0,
      expiresAtMs,
      expiresAtBlock: latest?.expiresAtBlock,
      entityKey: latest?.entityKey || "",
      rawStatus: latest?.status || "",
      pendingQueries,
    };
  }, [
    address,
    isConnected,
    userVerificationsQuery.data,
    queriesQuery.data,
    timingQuery.data,
  ]);

  const canAccessStatementQueue = canAccessStatementVerificationDashboard(
    address,
    computed.isVerified,
    computed.userRole
  );

  const errorObj = userVerificationsQuery.error || queriesQuery.error;

  return {
    ...computed,
    isRootVerifier,
    canAccessRoleQueue,
    canAccessStatementQueue,
    isLoading:
      isConnected &&
      Boolean(address) &&
      userVerificationsQuery.isLoading &&
      !userVerificationsQuery.data,
    error: errorObj instanceof Error ? errorObj.message : errorObj ? String(errorObj) : null,
    refetch: () => {
      userVerificationsQuery.refetch();
      queriesQuery.refetch();
      timingQuery.refetch();
    },
  };
};
