'use client';

import React, { useState } from "react";
import { ChevronDown } from "lucide-react";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import Button from "@/components/ui/Button";

const TERMS_SECTIONS = [
  {
    title: "1. Acceptance of Terms",
    body: "By connecting a wallet or using CivicCommit, you agree to these terms and acknowledge that CivicCommit is an open-source testnet application running on the Arkiv Rabdi Testnet (Chain ID 7794095).",
  },
  {
    title: "2. Public-by-Design Blockchain & IPFS Data",
    body: "All submitted statements, author names, wallet addresses, verification proofs (text/links), verifier decisions, and outcome updates are publicly readable on Arkiv Rabdi. Uploaded files are pinned unencrypted to public Pinata IPFS. Do not submit private government IDs, passwords, or sensitive personal data.",
  },
  {
    title: "3. 182-Day Entity Lifetime & Read-Only Flags",
    body: "Arkiv Rabdi enforces a maximum entity lifetime of 182.5 days (7,884,000 blocks). CivicCommit v2 creates entities with readonly: true (locking attributes against mutation) and permissionlessExtension: true (allowing any third party to sponsor expiry extensions). Note that under Arkiv protocol rules, an entity owner retains protocol-level deleteEntity and changeOwnership permissions.",
  },
  {
    title: "4. Role Verification & Moderation",
    body: "Role verifications are issued exclusively by configured Root Verifiers and may be rejected or revoked on-chain with a documented reason. Statement authenticity validation and promise outcome updates are performed by Root Verifiers and verified delegated verifier roles (Developer, Community Activist, Non-Profit Organization). Self-verification is blocked.",
  },
  {
    title: "5. Acceptable Use",
    body: "Users may not publish illegal content, spam, malware, impersonation claims, doxxing, or private personal information. Uploading files requires an EIP-191 wallet signature and is rate-limited.",
  },
  {
    title: "6. Open-Source License (GPL-3.0)",
    body: "CivicCommit's source code is licensed under the GNU General Public License v3.0 (GPL-3.0). It is provided \"as is\" without warranty of any kind, express or implied.",
  },
  {
    title: "7. No Financial or Legal Advice",
    body: "CivicCommit operates on a testnet using free tGLM tokens and does not provide legal, financial, or identity-assurance guarantees beyond the cryptographic provenance displayed on-chain.",
  },
];

export default function TermsPage() {
  const [openSet, setOpenSet] = useState<Set<number>>(
    () => new Set(TERMS_SECTIONS.map((_, i) => i))
  );

  const toggle = (idx: number) => {
    setOpenSet((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  const expandAll = () =>
    setOpenSet(new Set(TERMS_SECTIONS.map((_, i) => i)));
  const collapseAll = () => setOpenSet(new Set());

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--fg)] overflow-x-clip">
      <Navigation />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-8">
        <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)] dark:text-[var(--signal)] mb-2">
              Legal & Disclosures
            </p>
            <h1 className="font-display text-4xl font-bold tracking-tight">
              Terms of Use
            </h1>
            <p className="mt-2 text-sm text-[var(--fg-muted)]">
              Last updated: December 2026 · GPL-3.0 Open Source
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={expandAll}>
              Expand All
            </Button>
            <Button variant="ghost" size="sm" onClick={collapseAll}>
              Collapse All
            </Button>
          </div>
        </header>

        <div className="space-y-3">
          {TERMS_SECTIONS.map((sec, idx) => {
            const isOpen = openSet.has(idx);
            return (
              <section
                key={sec.title}
                className="card-elevated rounded-xl overflow-hidden"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => toggle(idx)}
                  className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left font-semibold text-base cursor-pointer hover:bg-[var(--surface-2)]"
                >
                  <span>{sec.title}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[var(--fg-muted)] transition-transform ${
                      isOpen ? "rotate-180" : ""
                    }`}
                    aria-hidden="true"
                  />
                </button>
                {isOpen && (
                  <p className="px-5 pb-5 pt-3 text-sm text-[var(--fg-muted)] leading-relaxed border-t border-[var(--border)]">
                    {sec.body}
                  </p>
                )}
              </section>
            );
          })}
        </div>

        <div className="pt-4 flex flex-wrap gap-3">
          <Button href="/how-verification-works" variant="outline">
            How Verification Works
          </Button>
          <Button href="/public-directory" variant="primary">
            Public Directory
          </Button>
        </div>
      </main>

      <Footer />
    </div>
  );
}
