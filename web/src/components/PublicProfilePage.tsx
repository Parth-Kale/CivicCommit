'use client';

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { isAddress } from "viem";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import Badge from "@/components/ui/Badge";
import Alert from "@/components/ui/Alert";
import AddressChip from "@/components/ui/AddressChip";
import { Skeleton } from "@/components/ui/Skeleton";
import StatementModal from "@/components/StatementModal";
import {
  useEnrichedStatementsQuery,
  useUserStatementsQuery,
} from "@/hooks/useArkivQueries";
import { isAuthorizedRootVerifier } from "@/lib/permissions";
import {
  getCategoryLabel,
  getOutcomeConfig,
  getRoleColor,
  getRoleLabel,
} from "@/lib/roles";
import type { StatementRecord } from "@/lib/arkiv-operations";

export default function PublicProfilePage({ address }: { address: string }) {
  const validAddr = isAddress(address);
  const statementsQuery = useUserStatementsQuery(validAddr ? address : undefined);
  const globalQuery = useEnrichedStatementsQuery();
  const [selected, setSelected] = useState<StatementRecord | null>(null);

  const isRoot = validAddr && isAuthorizedRootVerifier(address);

  const latestVerification = useMemo(() => {
    if (!validAddr || !globalQuery.data) return null;
    const matches = globalQuery.data.userVerifications
      .filter(
        (v) => v.userWalletAddress.toLowerCase() === address.toLowerCase()
      )
      .sort((a, b) => b.timestamp - a.timestamp);
    return matches[0] || null;
  }, [validAddr, address, globalQuery.data]);

  const statements = useMemo(
    () => statementsQuery.data || [],
    [statementsQuery.data]
  );
  const counts = useMemo(() => {
    let verified = 0;
    let fulfilled = 0;
    let broken = 0;
    for (const s of statements) {
      if (s.verificationStatus === "verified") verified++;
      if (s.latestOutcome?.outcome === "fulfilled") fulfilled++;
      if (s.latestOutcome?.outcome === "broken") broken++;
    }
    return { total: statements.length, verified, fulfilled, broken };
  }, [statements]);

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--fg)] overflow-x-clip">
      <Navigation />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-10">
        <div className="mb-6">
          <Link
            href="/public-directory"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--fg-muted)] hover:text-[var(--fg)]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Public Directory
          </Link>
        </div>

        {!validAddr ? (
          <Alert
            type="error"
            title="Invalid wallet address"
            message={`"${address}" is not a valid Ethereum address.`}
            action={{ label: "Browse Directory", href: "/public-directory" }}
          />
        ) : (
          <div className="space-y-6">
            <section className="card-elevated card-signal rounded-xl p-6 sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)] dark:text-[var(--signal)] mb-1">
                    Public Accountability Dossier
                  </p>
                  <h1 className="font-display text-3xl font-bold tracking-tight mb-2">
                    Contributor Record
                  </h1>
                  <AddressChip value={address} full />
                </div>
                <div className="flex flex-wrap gap-2">
                  {isRoot && <Badge color="signal">Root Verifier</Badge>}
                  {latestVerification && (
                    <>
                      <Badge color={getRoleColor(latestVerification.role)}>
                        {getRoleLabel(latestVerification.role)}
                      </Badge>
                      <Badge
                        color={
                          latestVerification.status === "verified"
                            ? "green"
                            : "red"
                        }
                      >
                        <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        {latestVerification.status === "verified"
                          ? "Verified Role"
                          : latestVerification.status === "revoked"
                          ? "Revoked"
                          : "Rejected"}
                      </Badge>
                    </>
                  )}
                </div>
              </div>

              <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 pt-6 border-t border-[var(--border)]">
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)]">
                    Total Statements
                  </dt>
                  <dd className="font-mono text-2xl font-semibold mt-1">
                    {counts.total}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)]">
                    Verified
                  </dt>
                  <dd className="font-mono text-2xl font-semibold text-[var(--signal)] mt-1">
                    {counts.verified}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)]">
                    Fulfilled
                  </dt>
                  <dd className="font-mono text-2xl font-semibold text-emerald-700 dark:text-[#00e676] mt-1">
                    {counts.fulfilled}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)]">
                    Broken
                  </dt>
                  <dd className="font-mono text-2xl font-semibold text-red-700 dark:text-red-400 mt-1">
                    {counts.broken}
                  </dd>
                </div>
              </dl>
            </section>

            <section className="space-y-4">
              <h2 className="font-display text-2xl font-semibold">
                Published Commitments
              </h2>
              {statementsQuery.isLoading ? (
                <Skeleton className="h-32 w-full rounded-xl" />
              ) : statements.length === 0 ? (
                <div className="card-elevated rounded-xl p-10 text-center text-sm text-[var(--fg-muted)]">
                  No commitments published by this address yet.
                </div>
              ) : (
                <div className="grid gap-4">
                  {statements.map((stmt) => {
                    const outcome = stmt.latestOutcome
                      ? getOutcomeConfig(stmt.latestOutcome.outcome)
                      : null;
                    return (
                      <article
                        key={stmt.entityKey}
                        className="card-elevated rounded-xl p-5 space-y-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge
                              color={
                                stmt.verificationStatus === "verified"
                                  ? "green"
                                  : stmt.verificationStatus === "rejected"
                                  ? "red"
                                  : "yellow"
                              }
                            >
                              {stmt.verificationStatus}
                            </Badge>
                            {outcome && (
                              <Badge color={outcome.color}>
                                {outcome.label}
                              </Badge>
                            )}
                            <span className="text-xs text-[var(--fg-subtle)]">
                              {getCategoryLabel(stmt.category)}
                            </span>
                          </div>
                          <span className="text-xs font-mono text-[var(--fg-subtle)]">
                            {new Date(stmt.timestamp).toLocaleDateString()}
                          </span>
                        </div>
                        <p className="text-base text-[var(--fg)] leading-relaxed">
                          {stmt.content}
                        </p>
                        <div className="flex items-center gap-4 pt-2 border-t border-[var(--border)]">
                          <button
                            type="button"
                            onClick={() => setSelected(stmt)}
                            className="text-xs font-semibold text-[var(--accent)] dark:text-[var(--signal)] hover:underline cursor-pointer"
                          >
                            Quick Inspect
                          </button>
                          <Link
                            href={`/statement/${stmt.entityKey}`}
                            className="text-xs font-medium text-[var(--fg-muted)] hover:text-[var(--fg)]"
                          >
                            Full Record & QR →
                          </Link>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      <Footer />

      <StatementModal
        statement={selected}
        isOpen={Boolean(selected)}
        onClose={() => setSelected(null)}
      />
    </div>
  );
}
