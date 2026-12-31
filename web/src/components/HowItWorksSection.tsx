import React from "react";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { BroadsheetRule, PenCircle } from "@/components/ui/Editorial";
import { RABDI_EXPLORER_URL } from "@/lib/wagmi";

const STEPS = [
  {
    num: "01",
    title: "Verify your role",
    copy: "Link a public profile or official bio so independent Root Verifiers can stamp your role on the record.",
  },
  {
    num: "02",
    title: "Pin a commitment",
    copy: "Publish with category and optional evidence. Entries are locked read-only; updates attach as linked amendments.",
  },
  {
    num: "03",
    title: "Track follow-through",
    copy: "Independent reviewers (never the author) validate authenticity and log outcomes: In Progress, Fulfilled, or Broken.",
  },
];

const HowItWorksSection: React.FC = () => {
  return (
    <section
      id="how-it-works"
      className="py-16 sm:py-24 bg-[var(--bg-subtle)] border-b border-[var(--border)] overflow-x-clip"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        {/* Physical Stacked Broadsheet Sheet resting on the desk */}
        <div className="relative">
          {/* Bottom ghost sheet peeking underneath */}
          <div
            aria-hidden="true"
            className="hidden sm:block absolute inset-0 bg-[var(--surface-2)] border border-[var(--border)] rotate-[1.1deg] translate-x-2.5 translate-y-2.5 shadow-[0_18px_36px_-18px_rgba(0,0,0,0.28)] dark:shadow-[0_18px_40px_-14px_rgba(0,0,0,0.85)]"
          />

          {/* Main raised broadsheet insert */}
          <div className="relative bg-[var(--surface)] border-2 border-[var(--border-strong)] sm:rotate-[-0.4deg] px-6 py-8 sm:px-12 sm:py-11 shadow-[0_24px_48px_-18px_rgba(20,20,19,0.26),5px_5px_0_var(--card-offset)] dark:shadow-[0_26px_54px_-16px_rgba(0,0,0,0.9),5px_5px_0_rgba(0,230,118,0.18)]">
            {/* Corner masking-tape strips physically pinning the sheet down */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-3.5 left-5 sm:left-10 w-20 h-6 bg-[var(--tape-bg)] border border-[var(--tape-border)] shadow-sm -rotate-[12deg]"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-3.5 right-5 sm:right-10 w-20 h-6 bg-[var(--tape-bg)] border border-[var(--tape-border)] shadow-sm rotate-[10deg]"
            />

            {/* Edition micro header */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-6 border-b border-dashed border-[var(--border)] font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--fg-subtle)]">
              <span>Desk Guide · Sheet 02</span>
              <span>CivicCommit Standard</span>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-3 mb-4">
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
                How the ledger works
              </h2>
              <Link
                href="/how-verification-works"
                className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--accent)] dark:text-[var(--signal)] hover:underline"
              >
                Trust model →
              </Link>
            </div>

            <BroadsheetRule className="mb-8" />

            <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-dashed divide-[var(--border)]">
              {STEPS.map((step, idx) => (
                <div
                  key={step.num}
                  className={`py-6 md:py-2 ${
                    idx === 0
                      ? "md:pr-8"
                      : idx === 1
                      ? "md:px-8"
                      : "md:pl-8"
                  }`}
                >
                  <div className="mb-4">
                    <PenCircle
                      color={idx === 1 ? "signal" : "pen"}
                      className="font-mono text-xs font-bold tracking-widest text-[var(--fg)]"
                    >
                      {step.num}
                    </PenCircle>
                  </div>
                  <h3 className="font-display text-2xl font-semibold text-[var(--fg)] mb-2">
                    {step.title}
                  </h3>
                  <p className="text-sm text-[var(--fg-muted)] leading-relaxed">
                    {step.copy}
                  </p>
                </div>
              ))}
            </div>

            {/* Calm bottom footnote strip */}
            <div className="mt-8 pt-4 border-t border-dashed border-[var(--border)] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[var(--fg-subtle)]">
              <p>
                Stored read-only without a private backend. Any reader can
                sponsor a 182-day preservation extension.
              </p>
              <a
                href={RABDI_EXPLORER_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-mono font-medium text-[var(--fg-muted)] hover:text-[var(--fg)] dark:hover:text-[var(--signal)] shrink-0"
              >
                Inspect Archive
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HowItWorksSection;
