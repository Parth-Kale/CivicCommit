import React from "react";
import { Clock, Database, ExternalLink, Lock, ShieldCheck } from "lucide-react";
import Button from "@/components/ui/Button";
import { RABDI_EXPLORER_URL } from "@/lib/wagmi";

const PILLARS = [
  {
    Icon: Lock,
    title: "Read-only content",
    detail:
      "Every v2 entity is flagged readonly: true so statements and verification reasons cannot be edited after signing.",
  },
  {
    Icon: Clock,
    title: "182-day TTL + community extension",
    detail:
      "Arkiv caps entity lifetimes at 182 days. With permissionlessExtension enabled, any citizen can pay gas to extend preservation.",
  },
  {
    Icon: ShieldCheck,
    title: "Cryptographic provenance",
    detail:
      "Trust checks read the chain's $owner field—not spoofable payload strings—and block verifier self-approval.",
  },
  {
    Icon: Database,
    title: "Direct chain queries",
    detail:
      "CivicCommit reads indexed schemas straight from Arkiv Rabdi with zero proprietary backend database.",
  },
];

const PoweredByArkiv: React.FC = () => {
  return (
    <section className="py-16 sm:py-20 border-b border-[var(--border)] bg-[var(--bg-subtle)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--signal)] mb-2">
              Infrastructure
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[var(--fg)]">
              Built directly on Arkiv Rabdi
            </h2>
            <p className="mt-3 text-base text-[var(--fg-muted)] leading-relaxed">
              No hidden database. No silent edits. Every commitment, amendment,
              verification decision, and outcome update lives as a typed,
              inspectable on-chain entity.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button href={RABDI_EXPLORER_URL} external variant="outline" size="sm">
                Rabdi Explorer
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
              <Button href="https://arkiv.network/" external variant="ghost" size="sm">
                About Arkiv
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </div>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {PILLARS.map(({ Icon, title, detail }) => (
              <div
                key={title}
                className="card-elevated card-signal rounded-xl p-5"
              >
                <Icon
                  className="h-5 w-5 text-[var(--accent)] dark:text-[var(--signal)] mb-3"
                  aria-hidden="true"
                />
                <h3 className="text-base font-semibold text-[var(--fg)] mb-1.5">
                  {title}
                </h3>
                <p className="text-sm text-[var(--fg-muted)] leading-relaxed">
                  {detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default PoweredByArkiv;
