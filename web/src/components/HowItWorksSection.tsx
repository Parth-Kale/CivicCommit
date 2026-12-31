import React from "react";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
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
      className="py-12 sm:py-16 bg-[var(--bg)] border-b border-[var(--border)]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 pb-4 mb-8 border-b-2 border-[var(--ink-rule)]">
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
            How the ledger works
          </h2>
          <Link
            href="/how-verification-works"
            className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--accent)] dark:text-[var(--signal)] hover:underline"
          >
            Trust model →
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[var(--border)]">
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
              <span className="font-mono text-xs font-semibold text-[var(--accent)] dark:text-[var(--signal)] tracking-widest">
                {step.num}
              </span>
              <h3 className="font-display text-2xl font-semibold text-[var(--fg)] mt-1.5 mb-2">
                {step.title}
              </h3>
              <p className="text-sm text-[var(--fg-muted)] leading-relaxed">
                {step.copy}
              </p>
            </div>
          ))}
        </div>

        {/* Single calm infrastructure footnote */}
        <div className="mt-8 pt-4 border-t border-dashed border-[var(--border)] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[var(--fg-subtle)]">
          <p>
            Stored read-only without a private backend. Any reader can sponsor
            a 182-day preservation extension.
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
    </section>
  );
};

export default HowItWorksSection;
