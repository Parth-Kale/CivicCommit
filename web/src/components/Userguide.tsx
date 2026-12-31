'use client';

import React, { useState } from "react";
import { ChevronDown, ExternalLink } from "lucide-react";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import Button from "@/components/ui/Button";
import CopyButton from "@/components/ui/CopyButton";
import VerticalEdgeBanners from "@/components/ui/VerticalEdgeBanners";
import {
  RABDI_CHAIN_ID,
  RABDI_EXPLORER_URL,
  RABDI_FAUCET_URL,
} from "@/lib/wagmi";

const PUBLIC_RABDI_RPC_URL = "https://rpc.rabdi.db-chain.testnet.arkiv.network";

const GUIDE_FAQS = [
  {
    q: "How do I get free tGLM tokens?",
    a: "Visit the Arkiv Rabdi faucet, paste your wallet address, and request testnet tGLM. Transactions on Rabdi cost a tiny fraction of a tGLM.",
  },
  {
    q: "Which wallets work with CivicCommit?",
    a: "Any injected EVM browser wallet—including MetaMask, Rabby, Brave Wallet, Coinbase Wallet, and Phantom (EVM mode).",
  },
  {
    q: "Can I verify my own statement?",
    a: "No. Even if your wallet is a Root Verifier or verified Developer/Activist/Organization, self-verification is blocked in both the dashboard and trust resolver.",
  },
  {
    q: "How can I preserve a statement past 182 days?",
    a: "Open the statement's detail page (/statement/<entityKey>) and click 'Sponsor Extension (+182d)'. Anyone with a Rabdi wallet and tGLM can extend it without altering its content.",
  },
];

export default function UserGuide() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="relative min-h-screen flex flex-col bg-[var(--bg)] text-[var(--fg)] overflow-x-clip">
      <VerticalEdgeBanners
        leftPhrases={[
          "SETUP GUIDE",
          "VERIFY YOUR ROLE",
          "PIN COMMITMENTS",
          "SPONSOR PRESERVATION",
        ]}
        rightPhrases={[
          "OPEN ARCHIVE",
          "GET STARTED",
          "PUBLIC LEDGER",
          "AUDIT EVERYTHING",
        ]}
      />
      <Navigation />

      <main className="relative z-10 flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-12">
        <header>
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)] dark:text-[var(--signal)] mb-2">
            Onboarding
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight">
            User Guide
          </h1>
          <p className="mt-3 text-lg text-[var(--fg-muted)] leading-relaxed">
            Everything you need to connect to Arkiv Rabdi Testnet, get verified,
            publish statements, and audit commitments.
          </p>
        </header>

        {/* Section 1: Network Setup */}
        <section className="card-elevated rounded-xl p-6 sm:p-8 space-y-4">
          <h2 className="font-display text-2xl font-semibold">
            1. Add Arkiv Rabdi Testnet & Get tGLM
          </h2>
          <p className="text-sm text-[var(--fg-muted)] leading-relaxed">
            Click <strong>Connect Wallet</strong> in the top navigation bar. If
            your wallet is on another network, click{" "}
            <strong>Switch to Rabdi</strong>—or add it manually with these exact
            parameters:
          </p>

          <dl className="rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-4 space-y-2.5 text-sm">
            {[
              { label: "Network Name", value: "Arkiv Rabdi Testnet" },
              { label: "Chain ID", value: String(RABDI_CHAIN_ID) },
              { label: "RPC URL", value: PUBLIC_RABDI_RPC_URL },
              { label: "Currency Symbol", value: "tGLM" },
              { label: "Block Explorer", value: RABDI_EXPLORER_URL },
            ].map((row) => (
              <div
                key={row.label}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b last:border-b-0 border-[var(--border)] pb-2 last:pb-0"
              >
                <dt className="text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)]">
                  {row.label}
                </dt>
                <dd className="flex items-center gap-2 min-w-0">
                  <span className="font-mono text-xs text-[var(--fg)] break-all">
                    {row.value}
                  </span>
                  <CopyButton value={row.value} />
                </dd>
              </div>
            ))}
          </dl>

          <Button href={RABDI_FAUCET_URL} external variant="outline" size="sm">
            Open Rabdi Faucet (tGLM)
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
        </section>

        {/* Section 2: Role Verification */}
        <section className="card-elevated rounded-xl p-6 sm:p-8 space-y-3">
          <h2 className="font-display text-2xl font-semibold">
            2. Verify Your Role
          </h2>
          <ol className="list-decimal list-inside space-y-2 text-sm text-[var(--fg-muted)] leading-relaxed">
            <li>
              Open <strong>/login</strong> and select your role card (Elected
              Official, Community Activist, Non-Profit Organization, Journalist,
              Developer, Citizen, or Anonymous Person).
            </li>
            <li>
              Choose a <strong>public proof</strong> type: Public Link, Text
              Note, or Public File (max 10 MB; requires a free EIP-191 signature).
            </li>
            <li>
              Select a verification duration between <strong>30 and 182 days</strong>{" "}
              and click <strong>Review & Submit Request</strong>.
            </li>
            <li>
              Track pending requests on <strong>/profile</strong>. Once a Root
              Verifier approves it, your verified badge activates automatically.
            </li>
          </ol>
        </section>

        {/* Section 3: Publish Statements */}
        <section className="card-elevated rounded-xl p-6 sm:p-8 space-y-3">
          <h2 className="font-display text-2xl font-semibold">
            3. Publish & Amend Commitments
          </h2>
          <ol className="list-decimal list-inside space-y-2 text-sm text-[var(--fg-muted)] leading-relaxed">
            <li>
              Navigate to <strong>Submit</strong> (<code>/submit</code>). Drafts
              are auto-saved locally in your browser.
            </li>
            <li>
              Enter your statement, author display name (max 128 bytes), policy
              category, optional jurisdiction, and optional supporting file.
            </li>
            <li>
              Choose an expiry period (from your role&apos;s minimum up to 182
              days), click <strong>Preview & Publish</strong>, and confirm in your
              wallet.
            </li>
            <li>
              After confirmation, you receive a transaction hash, Arkiv entity
              key, and shareable permalink (<code>/statement/&lt;key&gt;</code>)
              with a verifiable QR code.
            </li>
          </ol>
        </section>

        {/* Section 4: Browse Directory */}
        <section className="card-elevated rounded-xl p-6 sm:p-8 space-y-3">
          <h2 className="font-display text-2xl font-semibold">
            4. Audit the Public Directory
          </h2>
          <p className="text-sm text-[var(--fg-muted)] leading-relaxed">
            Visit <strong>Directory</strong> (<code>/public-directory</code>) to
            search by statement text, author, wallet address, or entity key. Open
            the <strong>Filters</strong> panel to narrow by role, policy
            category, verification status, promise outcome, expiry status, or
            date range, and export filtered results as CSV or individual records
            as JSON/Markdown.
          </p>
        </section>

        {/* FAQs */}
        <section>
          <h2 className="font-display text-2xl font-semibold mb-4">FAQs</h2>
          <div className="space-y-2.5">
            {GUIDE_FAQS.map((faq, idx) => {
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
                    className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold cursor-pointer hover:bg-[var(--surface-2)]"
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
                    <div className="px-5 pb-4 pt-3 text-sm text-[var(--fg-muted)] border-t border-[var(--border)] leading-relaxed">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        <div className="flex flex-wrap gap-3">
          <Button href="/login" variant="primary">
            Verify Your Role
          </Button>
          <Button href="/public-directory" variant="outline">
            Browse Directory
          </Button>
        </div>
      </main>

      <Footer />
    </div>
  );
}
