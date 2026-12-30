'use client';

import React, { useMemo } from "react";
import { ArrowRight, PlusCircle } from "lucide-react";
import { useAccount } from "wagmi";
import Button from "@/components/ui/Button";
import {
  useBlockTimingQuery,
  useEnrichedStatementsQuery,
} from "@/hooks/useArkivQueries";

const HeroSection: React.FC = () => {
  const { isConnected } = useAccount();
  const { data } = useEnrichedStatementsQuery();
  const { data: timing } = useBlockTimingQuery();

  const stats = useMemo(() => {
    const statements = data?.statements || [];
    const verifiedStatements = statements.filter(
      (s) => s.verificationStatus === "verified"
    ).length;
    const contributors = new Set(
      (data?.userVerifications || [])
        .filter((v) => v.status === "verified")
        .map((v) => v.userWalletAddress.toLowerCase())
    ).size;

    return {
      total: statements.length,
      verified: verifiedStatements,
      contributors,
      block: timing ? timing.currentBlock.toLocaleString() : "—",
    };
  }, [data, timing]);

  return (
    <section className="relative border-b border-[var(--border)] bg-[var(--bg)] civic-grid-bg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-16 pb-14 sm:pt-24 sm:pb-20">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[var(--fg-muted)] mb-6">
            <span
              className="h-2 w-2 rounded-full bg-[var(--signal)]"
              aria-hidden="true"
            />
            Live on Arkiv Rabdi Testnet
          </div>

          <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-[var(--fg)] leading-[1.08]">
            Public commitments,{" "}
            <span className="text-[var(--accent)]">recorded on-chain</span> and
            open to audit.
          </h1>

          <p className="mt-6 text-lg sm:text-xl text-[var(--fg-muted)] leading-relaxed max-w-2xl">
            CivicCommit gives officials, journalists, organizations, and
            citizens a tamper-evident ledger for promises—with independent role
            verification, outcome tracking, and community-extensible storage.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row gap-3">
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
              {isConnected ? "Submit a Statement" : "Connect & Verify Role"}
            </Button>
          </div>
        </div>

        {/* Live On-Chain Stats Strip */}
        <div className="mt-14 pt-8 border-t border-[var(--border)] dark:border-t-[var(--signal-line)]">
          <dl className="grid grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)]">
                Total Commitments
              </dt>
              <dd className="mt-1.5 font-mono text-2xl sm:text-3xl font-semibold text-[var(--fg)]">
                {data ? stats.total : "—"}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)]">
                Verified On-Chain
              </dt>
              <dd className="mt-1.5 font-mono text-2xl sm:text-3xl font-semibold text-[var(--signal)]">
                {data ? stats.verified : "—"}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)]">
                Verified Contributors
              </dt>
              <dd className="mt-1.5 font-mono text-2xl sm:text-3xl font-semibold text-[var(--fg)]">
                {data ? stats.contributors : "—"}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)]">
                Rabdi Block
              </dt>
              <dd className="mt-1.5 font-mono text-2xl sm:text-3xl font-semibold text-[var(--fg)]">
                {stats.block}
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
