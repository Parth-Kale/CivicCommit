'use client';

import React, { useState } from "react";
import { ChevronDown, Lock, ShieldAlert, ShieldCheck, Users } from "lucide-react";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Alert from "@/components/ui/Alert";
import VerticalEdgeBanners from "@/components/ui/VerticalEdgeBanners";
import { VALID_ROLES, getRoleColor } from "@/lib/roles";

const TRUST_TIERS = [
  {
    Icon: ShieldAlert,
    title: "Authorized Root Verifiers",
    description:
      "Configured explicitly via NEXT_PUBLIC_AUTHORIZED_VERIFIERS. Only Root Verifiers can approve, reject, or revoke role verification credentials (civiccommit.v2.user_verification).",
  },
  {
    Icon: Users,
    title: "Delegated Statement Verifiers",
    description:
      "Wallets with an active, non-expired verified role in Developer, Community Activist, or Non-Profit Organization can validate submitted statements and append outcome updates.",
  },
  {
    Icon: Lock,
    title: "Self-Verification Blocked",
    description:
      "No verifier can validate or reject their own statements. Both the UI and SDK aggregation reducers enforce verifierAddress !== submitterAddress using the on-chain $owner field.",
  },
];

const FAQS = [
  {
    q: "Are my verification proofs private or deleted after approval?",
    a: "No. CivicCommit is intentionally public-by-design so anyone can audit why a role was verified. Proof text, links, and uploaded IPFS files are stored publicly and read-only. Never upload private government IDs—share public bios, official domain statements, GitHub profiles, or registry links.",
  },
  {
    q: "How long does role verification last?",
    a: "Between 30 and 182 days—matching Arkiv Rabdi's maximum entity lifetime cap. Entities are created with permissionlessExtension: true, and users can renew by submitting a fresh request before expiry.",
  },
  {
    q: "Are statements permanent forever?",
    a: "Arkiv Rabdi caps entity lifetimes at 182.5 days (7,884,000 blocks). Because CivicCommit v2 flags entities with permissionlessExtension: true, any citizen, journalist, or author can pay testnet gas to extend an entity for another 182 days.",
  },
  {
    q: "What does readonly: true mean on Arkiv?",
    a: "Read-only prevents modifying or patching an entity's attributes after signing. Note that on Arkiv, the entity owner retains protocol-level deleteEntity and changeOwnership permissions.",
  },
  {
    q: "Does verification cost real money?",
    a: "No. CivicCommit runs on the Arkiv Rabdi Testnet (Chain ID 7794095), which uses free tGLM tokens available from the Arkiv faucet.",
  },
  {
    q: "Why do I see a wallet signature prompt when uploading a file?",
    a: "The /api/ipfs/upload endpoint verifies an EIP-191 signature bound to your file's SHA-256 digest and timestamp to prevent anonymous spam and protect IPFS pinning capacity.",
  },
];

export default function HowVerificationWorks() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="relative min-h-screen flex flex-col bg-[var(--bg)] text-[var(--fg)] overflow-x-clip">
      <VerticalEdgeBanners
        leftPhrases={[
          "TRUST MODEL",
          "PUBLIC PROOFS",
          "NO SELF-APPROVAL",
          "INDEPENDENT REVIEW",
        ]}
        rightPhrases={[
          "OPEN TO AUDIT",
          "VERIFIED ROLES",
          "READ-ONLY RECORDS",
          "EVIDENCE FIRST",
        ]}
      />
      <Navigation />

      <main className="relative z-10 flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-12">
        <header className="max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)] dark:text-[var(--signal)] mb-2">
            Trust Model
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight">
            How Verification Works
          </h1>
          <p className="mt-3 text-lg text-[var(--fg-muted)] leading-relaxed">
            CivicCommit separates role issuance from statement validation,
            verifies provenance cryptographically via Arkiv&apos;s{" "}
            <code className="font-mono text-sm bg-[var(--surface-2)] px-1.5 py-0.5 rounded">
              $owner
            </code>{" "}
            field, and keeps every decision publicly auditable.
          </p>
        </header>

        <Alert
          type="warning"
          title="Public-by-design proofs"
          message="Never upload sensitive personal IDs, passports, or home addresses. All verification proofs are stored publicly on Arkiv Rabdi and/or public Pinata IPFS."
        />

        {/* Trust Tiers */}
        <section>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold mb-5">
            Two-Tier Verifier Hierarchy
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {TRUST_TIERS.map(({ Icon, title, description }) => (
              <div key={title} className="card-elevated rounded-xl p-5">
                <Icon
                  className="h-5 w-5 text-[var(--accent)] dark:text-[var(--signal)] mb-3"
                  aria-hidden="true"
                />
                <h3 className="text-base font-semibold mb-2">{title}</h3>
                <p className="text-sm text-[var(--fg-muted)] leading-relaxed">
                  {description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* All 7 Roles */}
        <section>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold mb-2">
            Supported Roles & Requirements
          </h2>
          <p className="text-sm text-[var(--fg-muted)] mb-5">
            Role verification duration is <strong>30–182 days</strong> for all
            roles. Minimum statement expiry days vary by role:
          </p>
          <div className="card-elevated rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-[var(--bg-subtle)] border-b border-[var(--border)]">
                  <tr>
                    <th scope="col" className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)]">
                      Role
                    </th>
                    <th scope="col" className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)]">
                      Min Statement Expiry
                    </th>
                    <th scope="col" className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)]">
                      Can Verify Statements
                    </th>
                    <th scope="col" className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)]">
                      Suggested Public Proof
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)] text-sm">
                  {Object.values(VALID_ROLES).map((role) => {
                    const canVerify =
                      role.id === "dev" ||
                      role.id === "activist" ||
                      role.id === "organization";
                    return (
                      <tr key={role.id}>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <Badge color={getRoleColor(role.id)}>
                            {role.label}
                          </Badge>
                        </td>
                        <td className="px-4 py-3.5 font-mono text-xs whitespace-nowrap">
                          {role.minExpiryDays} day
                          {role.minExpiryDays !== 1 ? "s" : ""}
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          {canVerify ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--signal)]">
                              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                              Yes
                            </span>
                          ) : (
                            <span className="text-xs text-[var(--fg-subtle)]">
                              No
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-[var(--fg-muted)] max-w-sm">
                          {role.proofHint}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold mb-4">
            Frequently Asked Questions
          </h2>
          <div className="space-y-2.5">
            {FAQS.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={faq.q}
                  className="card-elevated rounded-xl overflow-hidden"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left font-semibold text-sm sm:text-base cursor-pointer hover:bg-[var(--surface-2)]"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[var(--fg-muted)] transition-transform ${
                        isOpen ? "rotate-180" : ""
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-sm text-[var(--fg-muted)] leading-relaxed border-t border-[var(--border)] pt-3">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        <div className="flex flex-wrap gap-3 pt-4">
          <Button href="/login" variant="primary" size="lg">
            Start Role Verification
          </Button>
          <Button href="/userguide" variant="outline" size="lg">
            Read Setup Guide
          </Button>
        </div>
      </main>

      <Footer />
    </div>
  );
}
