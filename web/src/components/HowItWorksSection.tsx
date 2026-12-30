import React from "react";
import { FileSignature, ShieldCheck, TrendingUp } from "lucide-react";
import Button from "@/components/ui/Button";

const STEPS = [
  {
    step: "01",
    Icon: ShieldCheck,
    title: "Verify your role publicly",
    description:
      "Connect any browser wallet and link a publicly verifiable proof (official bio, GitHub, registry entry, or press page). Root verifiers issue an on-chain role credential.",
  },
  {
    step: "02",
    Icon: FileSignature,
    title: "Publish a tamper-evident commitment",
    description:
      "Write a commitment with category, jurisdiction, optional wallet-signed IPFS evidence, and expiry (up to 182 days). Content is locked read-only at creation.",
  },
  {
    step: "03",
    Icon: TrendingUp,
    title: "Validate & track follow-through",
    description:
      "Independent verifiers (never the author) validate authenticity and append evidence-backed outcome updates: In Progress, Fulfilled, Compromised, or Broken.",
  },
];

const HowItWorksSection: React.FC = () => {
  return (
    <section
      id="how-it-works"
      className="py-16 sm:py-20 border-b border-[var(--border)] bg-[var(--bg)]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="max-w-2xl mb-12">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)] dark:text-[var(--signal)] mb-2">
            Process
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[var(--fg)]">
            How CivicCommit works
          </h2>
          <p className="mt-2 text-base text-[var(--fg-muted)] leading-relaxed">
            Every record separates authorship from verification so no speaker
            can approve their own statements.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {STEPS.map(({ step, Icon, title, description }) => (
            <div
              key={step}
              className="card-elevated rounded-xl p-6 flex flex-col"
            >
              <div className="flex items-center justify-between mb-5">
                <span className="font-mono text-xs font-semibold tracking-widest text-[var(--accent)] dark:text-[var(--signal)]">
                  STEP {step}
                </span>
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--surface-2)] border border-[var(--border)] text-[var(--fg)]">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
              </div>
              <h3 className="font-display text-xl font-semibold text-[var(--fg)] mb-2">
                {title}
              </h3>
              <p className="text-sm text-[var(--fg-muted)] leading-relaxed">
                {description}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-10">
          <Button href="/how-verification-works" variant="outline">
            Read the full trust & verification model
          </Button>
        </div>
      </div>
    </section>
  );
};

export default HowItWorksSection;
