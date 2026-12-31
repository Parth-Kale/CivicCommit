'use client';

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, PlusCircle } from "lucide-react";
import { useAccount } from "wagmi";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import {
  CutoutWord,
  Highlighter,
  InkStamp,
  PenCircle,
} from "@/components/ui/Editorial";
import StatementModal from "@/components/StatementModal";
import RollingWire from "@/components/ui/RollingWire";
import { useEnrichedStatementsQuery } from "@/hooks/useArkivQueries";
import { getCategoryLabel, getRoleColor, getRoleLabel } from "@/lib/roles";
import type { StatementRecord } from "@/lib/arkiv-operations";

const HeroSection: React.FC = () => {
  const { isConnected } = useAccount();
  const { data } = useEnrichedStatementsQuery();
  const [selected, setSelected] = useState<StatementRecord | null>(null);

  const summary = useMemo(() => {
    const statements = data?.statements || [];
    const verified = statements.filter(
      (s) => s.verificationStatus === "verified"
    ).length;
    const voices = new Set(
      (data?.userVerifications || [])
        .filter((v) => v.status === "verified")
        .map((v) => v.userWalletAddress.toLowerCase())
    ).size;

    return {
      total: statements.length,
      verified,
      voices,
      featured: statements[0] || null,
    };
  }, [data]);

  return (
    <section className="relative overflow-hidden border-b border-[var(--border)] bg-[var(--bg)]">
      {/* Very Low-Opacity Rolling Background Wire */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-14 flex flex-col gap-10 -z-0"
      >
        <RollingWire
          durationSec={64}
          tiltClass="-rotate-1"
          opacityClass="opacity-[0.045] dark:opacity-[0.05]"
        />
        <RollingWire
          reverse
          durationSec={78}
          tiltClass="rotate-[0.6deg]"
          opacityClass="opacity-[0.032] dark:opacity-[0.04]"
        />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 pt-5 pb-12 sm:pt-6 sm:pb-16">
        {/* Compact Newspaper Edition Line */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-8 border-b border-[var(--border)] font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.14em] text-[var(--fg-subtle)]">
          <span>The Public Record</span>
          <span className="hidden sm:inline">Independent Civic Ledger</span>
          <span>Open Edition</span>
        </div>

        {/* Broadsheet Split Grid: Main Story + Pinned Clipping */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-start">
          {/* Left: Headline & Primary Actions */}
          <div className="lg:col-span-7 stop-reveal">
            <h1 className="font-display text-4xl sm:text-5xl xl:text-[3.75rem] font-bold tracking-tight text-[var(--fg)] leading-[1.12]">
              Public promises,{" "}
              <span className="inline-block mt-1 mb-1">
                <CutoutWord text="ON THE RECORD" tone="accent" />
              </span>{" "}
              and open to <PenCircle color="pen">audit</PenCircle>.
            </h1>

            <p className="mt-6 text-lg sm:text-xl text-[var(--fg-muted)] leading-relaxed max-w-2xl">
              An open bulletin board for civic commitments—with{" "}
              <Highlighter delayMs={250}>independent verification</Highlighter>,
              linked amendments, and follow-through tracking.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Button href="/public-directory" variant="primary" size="lg">
                Browse Directory
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
              <Button
                href={isConnected ? "/submit" : "/login"}
                variant="outline"
                size="lg"
              >
                <PlusCircle className="h-4 w-4" aria-hidden="true" />
                {isConnected ? "Submit a Statement" : "Verify Your Role"}
              </Button>
            </div>

            {/* Quiet Human-Readable Metrics Line (no block numbers, no jargon) */}
            {data && (
              <div className="mt-8 pt-4 border-t border-[var(--border)] flex flex-wrap items-center gap-x-5 gap-y-2 font-mono text-xs text-[var(--fg-muted)]">
                <span>
                  <strong className="text-[var(--fg)]">{summary.total}</strong>{" "}
                  {summary.total === 1 ? "commitment" : "commitments"}
                </span>
                <span aria-hidden="true" className="text-[var(--border-strong)]">
                  ·
                </span>
                <span>
                  <strong className="text-[var(--signal)]">
                    {summary.verified}
                  </strong>{" "}
                  verified
                </span>
                <span aria-hidden="true" className="text-[var(--border-strong)]">
                  ·
                </span>
                <span>
                  <strong className="text-[var(--fg)]">{summary.voices}</strong>{" "}
                  verified {summary.voices === 1 ? "voice" : "voices"}
                </span>
              </div>
            )}
          </div>

          {/* Right: Pinned Mood-Board Featured Clipping */}
          <div className="lg:col-span-5 lg:border-l lg:border-[var(--border)] lg:pl-8 pt-2">
            <div className="flex items-center justify-between mb-4">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--fg-subtle)]">
                Pinned Dispatch
              </span>
              {summary.featured && (
                <span className="font-mono text-[10px] text-[var(--fg-subtle)]">
                  {new Date(summary.featured.timestamp).toLocaleDateString()}
                </span>
              )}
            </div>

            {summary.featured ? (
              <article className="paper-card paper-card-interactive p-6 pt-7 rotate-[-0.8deg]">
                <span className="paper-tape" aria-hidden="true" />
                <div className="flex items-start justify-between gap-3 mb-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge color={getRoleColor(summary.featured.role)}>
                      {getRoleLabel(summary.featured.role)}
                    </Badge>
                    <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--fg-subtle)]">
                      {getCategoryLabel(summary.featured.category)}
                    </span>
                  </div>
                  <InkStamp
                    status={summary.featured.verificationStatus}
                    tilt="2.5deg"
                  />
                </div>

                <blockquote className="font-display text-2xl sm:text-[1.7rem] font-semibold leading-snug text-[var(--fg)] line-clamp-4">
                  “{summary.featured.content}”
                </blockquote>

                <div className="mt-5 pt-4 border-t border-dashed border-[var(--border)] flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="text-[var(--fg-muted)]">
                    —{" "}
                    <strong className="text-[var(--fg)]">
                      {summary.featured.author}
                    </strong>
                    {summary.featured.jurisdiction
                      ? `, ${summary.featured.jurisdiction}`
                      : ""}
                  </span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setSelected(summary.featured)}
                      className="font-mono text-xs font-semibold text-[var(--accent)] dark:text-[var(--signal)] hover:underline cursor-pointer"
                    >
                      Inspect
                    </button>
                    <Link
                      href={`/statement/${summary.featured.entityKey}`}
                      className="font-mono text-xs text-[var(--fg-muted)] hover:text-[var(--fg)]"
                    >
                      Full →
                    </Link>
                  </div>
                </div>
              </article>
            ) : (
              <div className="paper-card p-6 pt-7 rotate-[-0.8deg]">
                <span className="paper-tape" aria-hidden="true" />
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--fg-subtle)] mb-3">
                  Space Reserved
                </p>
                <p className="font-display italic text-2xl text-[var(--fg-muted)] leading-snug mb-5">
                  “Pin the first public commitment to the front page.”
                </p>
                <Button href="/submit" variant="outline" size="sm">
                  Submit Statement →
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>

      <StatementModal
        statement={selected}
        isOpen={Boolean(selected)}
        onClose={() => setSelected(null)}
      />
    </section>
  );
};

export default HeroSection;
