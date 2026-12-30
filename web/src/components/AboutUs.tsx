import React from "react";
import { CheckCircle2, Clock, Eye, Lock, ShieldCheck } from "lucide-react";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";

const PRINCIPLES = [
  {
    Icon: Eye,
    title: "Publicly auditable by default",
    description:
      "Every statement, role credential, verification decision, and promise update is queried directly from Arkiv Rabdi with zero proprietary backend database.",
  },
  {
    Icon: Lock,
    title: "Tamper-evident records",
    description:
      "Content is written with readonly: true and linked to the signer's wallet. Follow-up clarifications publish as linked amendments rather than silent edits.",
  },
  {
    Icon: ShieldCheck,
    title: "Independent verification",
    description:
      "Root Verifiers manage role credentials while verified developers, activists, and organizations validate statements—with self-verification blocked in code.",
  },
  {
    Icon: Clock,
    title: "Community-extensible lifespan",
    description:
      "Arkiv Rabdi enforces a 182-day entity TTL cap. With permissionlessExtension enabled, anyone can sponsor another 182 days of preservation.",
  },
];

const MILESTONES = [
  {
    date: "2025 Q4",
    status: "Shipped",
    color: "green" as const,
    title: "Initial CivicCommit prototype & Rabdi migration",
    description:
      "Launched wallet connection, role verification requests, statement submission, and migration from Golem Mendoza to Arkiv Rabdi.",
  },
  {
    date: "2026 Q4",
    status: "Shipped",
    color: "green" as const,
    title: "CivicCommit v2 overhaul",
    description:
      "Fresh civiccommit.v2.* Arkiv schemas, wallet-signed IPFS uploads, multi-wallet support, TanStack Query caching, live event sync, permissionless TTL extension, batch verification, promise outcome tracking, shareable /statement/[key] QR pages, and public dossiers.",
  },
  {
    date: "Next",
    status: "Planned",
    color: "blue" as const,
    title: "Multi-sig root governance & archival tooling",
    description:
      "Decentralize Root Verifier governance beyond env allowlists and add automated archival snapshots before entity expiry.",
  },
];

export default function AboutUsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--fg)] overflow-x-clip">
      <Navigation />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-14">
        <header className="max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)] dark:text-[var(--signal)] mb-2">
            About CivicCommit
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight">
            Making public accountability verifiable.
          </h1>
          <p className="mt-4 text-lg text-[var(--fg-muted)] leading-relaxed">
            CivicCommit is an open-source (GPL-3.0) civic accountability project
            built on Arkiv Rabdi. It exists to give communities a clean,
            transparent ledger where commitments are timestamped, independently
            verified, and tracked through delivery.
          </p>
        </header>

        <section>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold mb-5">
            Core Principles
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {PRINCIPLES.map(({ Icon, title, description }) => (
              <div key={title} className="card-elevated rounded-xl p-6">
                <Icon
                  className="h-5 w-5 text-[var(--accent)] dark:text-[var(--signal)] mb-3"
                  aria-hidden="true"
                />
                <h3 className="text-base font-semibold mb-1.5">{title}</h3>
                <p className="text-sm text-[var(--fg-muted)] leading-relaxed">
                  {description}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold mb-5">
            Milestones
          </h2>
          <ol className="space-y-4">
            {MILESTONES.map((m) => (
              <li
                key={m.title}
                className="card-elevated rounded-xl p-5 sm:p-6 flex flex-col sm:flex-row gap-4"
              >
                <div className="sm:w-36 shrink-0 flex sm:flex-col items-start gap-2">
                  <span className="font-mono text-xs font-semibold text-[var(--fg-subtle)]">
                    {m.date}
                  </span>
                  <Badge color={m.color}>
                    {m.status === "Shipped" && (
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                    )}
                    {m.status}
                  </Badge>
                </div>
                <div>
                  <h3 className="font-display text-xl font-semibold mb-1">
                    {m.title}
                  </h3>
                  <p className="text-sm text-[var(--fg-muted)] leading-relaxed">
                    {m.description}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <div className="flex flex-wrap gap-3">
          <Button href="/public-directory" variant="primary" size="lg">
            Explore Public Directory
          </Button>
          <Button
            href="https://github.com/Parth-Kale/CivicCommit"
            external
            variant="outline"
            size="lg"
          >
            View Source on GitHub
          </Button>
        </div>
      </main>

      <Footer />
    </div>
  );
}
