'use client';

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Alert from "@/components/ui/Alert";
import { InkStamp, PenUnderline } from "@/components/ui/Editorial";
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
import { cn } from "@/lib/utils";

const CARD_TILTS = [
  "md:rotate-[-0.6deg]",
  "md:rotate-[0.5deg]",
  "md:rotate-[-0.4deg]",
  "md:rotate-[0.6deg]",
  "md:rotate-[-0.5deg]",
  "md:rotate-[0.4deg]",
];

const PublicDirectorySection: React.FC = () => {
  const { data, isLoading, error, refetch } = useEnrichedStatementsQuery();
  const [selected, setSelected] = useState<StatementRecord | null>(null);

  const recent = (data?.statements || []).slice(0, 6);
  const total = data?.statements.length || 0;

  return (
    <section
      id="recent-commitments"
      className="py-14 sm:py-16 border-b border-[var(--border)] bg-[var(--bg-subtle)]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--fg-subtle)] mb-2">
              Pinned Board
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[var(--fg)]">
              <PenUnderline color="signal">Recent Clippings</PenUnderline>
            </h2>
          </div>
          <Button href="/public-directory" variant="outline" size="sm">
            Full archive{total > 0 ? ` (${total})` : ""}
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
        </div>

        {error && !data ? (
          <Alert
            type="error"
            title="Could not load commitments"
            message={
              error instanceof Error
                ? error.message
                : "Could not reach the record archive."
            }
            action={{ label: "Retry", onClick: () => refetch() }}
          />
        ) : isLoading && !data ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-44 w-full" />
            ))}
          </div>
        ) : recent.length === 0 ? (
          <div className="paper-card p-10 text-center max-w-xl mx-auto">
            <span className="paper-tape" aria-hidden="true" />
            <h3 className="font-display text-2xl font-semibold text-[var(--fg)]">
              The board is clean.
            </h3>
            <p className="mt-2 text-sm text-[var(--fg-muted)] mb-5">
              Publish the first verified civic commitment to start the public
              archive.
            </p>
            <Button href="/submit" variant="primary" size="sm">
              Submit Statement
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {recent.map((stmt, idx) => {
              const outcome = stmt.latestOutcome
                ? getOutcomeConfig(stmt.latestOutcome.outcome)
                : null;
              return (
                <article
                  key={stmt.entityKey}
                  style={{ animationDelay: `${idx * 60}ms` }}
                  className={cn(
                    "paper-card paper-card-interactive stop-reveal p-5 pt-6 flex flex-col justify-between gap-4",
                    CARD_TILTS[idx % CARD_TILTS.length]
                  )}
                >
                  <span
                    className={idx % 2 === 0 ? "paper-tape" : "paper-pin"}
                    aria-hidden="true"
                  />

                  <div>
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <Badge color={getRoleColor(stmt.role)}>
                        {getRoleLabel(stmt.role)}
                      </Badge>
                      <InkStamp
                        status={stmt.verificationStatus}
                        tilt={idx % 2 === 0 ? "-2.5deg" : "2deg"}
                      />
                    </div>

                    <p className="font-display text-xl font-medium leading-snug text-[var(--fg)] line-clamp-3">
                      “{stmt.content}”
                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] font-mono text-[var(--fg-subtle)]">
                      <span>{getCategoryLabel(stmt.category)}</span>
                      {outcome && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-[var(--fg)]">
                            {outcome.label}
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-dashed border-[var(--border)] flex items-center justify-between gap-2 text-xs">
                    <span className="text-[var(--fg-muted)] truncate">
                      <strong className="text-[var(--fg)]">{stmt.author}</strong>
                      {" · "}
                      {new Date(stmt.timestamp).toLocaleDateString()}
                    </span>
                    <div className="flex items-center gap-2.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setSelected(stmt)}
                        className="font-mono font-semibold text-[var(--accent)] dark:text-[var(--signal)] hover:underline cursor-pointer"
                      >
                        Open
                      </button>
                      <Link
                        href={`/statement/${stmt.entityKey}`}
                        aria-label="Open full statement record"
                        className="font-mono text-[var(--fg-muted)] hover:text-[var(--fg)]"
                      >
                        →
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
