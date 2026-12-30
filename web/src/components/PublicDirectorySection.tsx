'use client';

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Calendar, FileCheck2 } from "lucide-react";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Alert from "@/components/ui/Alert";
import { Skeleton } from "@/components/ui/Skeleton";
import StatementModal from "@/components/StatementModal";
import { useEnrichedStatementsQuery } from "@/hooks/useArkivQueries";
import {
  getCategoryLabel,
  getOutcomeConfig,
  getRoleColor,
  getRoleLabel,
} from "@/lib/roles";
import type { StatementRecord } from "@/lib/arkiv-operations";

const STATUS_BADGE = {
  verified: { color: "green", label: "Verified" },
  pending: { color: "yellow", label: "Pending" },
  rejected: { color: "red", label: "Rejected" },
} as const;

const PublicDirectorySection: React.FC = () => {
  const { data, isLoading, error, refetch } = useEnrichedStatementsQuery();
  const [selected, setSelected] = useState<StatementRecord | null>(null);

  const recent = (data?.statements || []).slice(0, 5);
  const total = data?.statements.length || 0;

  return (
    <section
      id="recent-commitments"
      className="py-16 sm:py-20 border-b border-[var(--border)] bg-[var(--bg-subtle)]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)] dark:text-[var(--signal)] mb-2">
              Live Ledger
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[var(--fg)]">
              Recent Commitments
            </h2>
            <p className="mt-2 text-base text-[var(--fg-muted)] max-w-xl">
              Inspect the latest entries submitted to Arkiv Rabdi. Click any
              record to verify its provenance, history, and outcome status.
            </p>
          </div>
          <Button href="/public-directory" variant="outline" size="md">
            View all {total > 0 ? `(${total})` : ""}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>

        {error && !data ? (
          <Alert
            type="error"
            title="Could not load commitments"
            message={
              error instanceof Error
                ? error.message
                : "Failed to connect to Arkiv Rabdi RPC."
            }
            action={{ label: "Retry", onClick: () => refetch() }}
          />
        ) : isLoading && !data ? (
          <div className="grid gap-4">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-28 w-full rounded-xl" />
            ))}
          </div>
        ) : recent.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface)] p-10 text-center">
            <FileCheck2
              className="h-8 w-8 mx-auto text-[var(--fg-subtle)] mb-3"
              aria-hidden="true"
            />
            <h3 className="font-display text-xl font-semibold text-[var(--fg)]">
              No commitments on v2 yet
            </h3>
            <p className="mt-1 text-sm text-[var(--fg-muted)] mb-5">
              Be the first verified contributor to publish a commitment on Arkiv
              Rabdi.
            </p>
            <Button href="/submit" variant="primary" size="sm">
              Submit Statement
            </Button>
          </div>
        ) : (
          <div className="grid gap-4">
            {recent.map((stmt) => {
              const st = STATUS_BADGE[stmt.verificationStatus];
              const outcome = stmt.latestOutcome
                ? getOutcomeConfig(stmt.latestOutcome.outcome)
                : null;
              return (
                <article
                  key={stmt.entityKey}
                  className="card-elevated rounded-xl p-5 sm:p-6 hover:border-[var(--border-strong)] dark:hover:border-[var(--signal-line)] transition-colors"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge color={getRoleColor(stmt.role)}>
                        {getRoleLabel(stmt.role)}
                      </Badge>
                      <Badge color={st.color}>{st.label}</Badge>
                      {outcome && (
                        <Badge color={outcome.color}>{outcome.label}</Badge>
                      )}
                      <span className="text-xs font-medium text-[var(--fg-subtle)]">
                        {getCategoryLabel(stmt.category)}
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-mono text-[var(--fg-subtle)]">
                      <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                      {new Date(stmt.timestamp).toLocaleDateString()}
                    </span>
                  </div>

                  <p className="text-base text-[var(--fg)] leading-relaxed line-clamp-2 mb-4">
                    {stmt.content}
                  </p>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[var(--border)]">
                    <div className="text-sm text-[var(--fg-muted)]">
                      By{" "}
                      <span className="font-semibold text-[var(--fg)]">
                        {stmt.author}
                      </span>
                      {stmt.jurisdiction && (
                        <span className="text-[var(--fg-subtle)]">
                          {" "}
                          · {stmt.jurisdiction}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setSelected(stmt)}
                        className="text-sm font-semibold text-[var(--accent)] dark:text-[var(--signal)] hover:underline cursor-pointer"
                      >
                        Quick Inspect
                      </button>
                      <Link
                        href={`/statement/${stmt.entityKey}`}
                        className="text-sm font-medium text-[var(--fg-muted)] hover:text-[var(--fg)]"
                      >
                        Full Record →
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      <StatementModal
        statement={selected}
        isOpen={Boolean(selected)}
        onClose={() => setSelected(null)}
      />
    </section>
  );
};

export default PublicDirectorySection;
