import React from "react";
import Link from "next/link";
import { FaGithub, FaXTwitter } from "react-icons/fa6";
import { RABDI_EXPLORER_URL, RABDI_FAUCET_URL } from "@/lib/wagmi";

const FOOTER_COLUMNS: Array<{
  title: string;
  links: Array<{ label: string; href: string; external?: boolean }>;
}> = [
  {
    title: "The Record",
    links: [
      { label: "Directory", href: "/public-directory" },
      { label: "Submit Statement", href: "/submit" },
      { label: "Role Verification", href: "/login" },
      { label: "How Verification Works", href: "/how-verification-works" },
    ],
  },
  {
    title: "Edition",
    links: [
      { label: "User Guide", href: "/userguide" },
      { label: "About", href: "/aboutus" },
      { label: "Terms & Disclosures", href: "/terms" },
    ],
  },
  {
    title: "Archive",
    links: [
      { label: "Explorer", href: RABDI_EXPLORER_URL, external: true },
      { label: "Testnet Faucet", href: RABDI_FAUCET_URL, external: true },
      { label: "Arkiv Network", href: "https://arkiv.network/", external: true },
    ],
  },
];

const Footer: React.FC = () => {
  return (
    <footer className="bg-[var(--bg-subtle)] text-[var(--fg)] border-t-2 border-[var(--ink-rule)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-4">
            <Link
              href="/"
              className="inline-flex items-center gap-2 font-display text-2xl font-bold tracking-tight"
            >
              <span
                className="h-2.5 w-2.5 bg-[var(--accent)] dark:bg-[var(--signal)] rotate-[-8deg]"
                aria-hidden="true"
              />
              CivicCommit
            </Link>
            <p className="mt-2.5 text-sm text-[var(--fg-muted)] leading-relaxed max-w-xs">
              An open public ledger for promises, independent verification, and
              outcome tracking.
            </p>
            <div className="mt-4 flex items-center gap-2">
              <a
                href="https://github.com/Parth-Kale/CivicCommit"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="CivicCommit on GitHub"
                className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)] hover:border-[var(--border-strong)] transition-colors"
              >
                <FaGithub className="h-4 w-4" aria-hidden="true" />
              </a>
              <a
                href="https://x.com/CivicCommit"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="CivicCommit on X"
                className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)] hover:border-[var(--border-strong)] transition-colors"
              >
                <FaXTwitter className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="md:col-span-8 grid grid-cols-2 sm:grid-cols-3 gap-6">
            {FOOTER_COLUMNS.map((col) => (
              <nav key={col.title} aria-label={col.title}>
                <h2 className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--fg-subtle)] mb-3">
                  {col.title}
                </h2>
                <ul className="space-y-2">
                  {col.links.map((link) => (
                    <li key={link.label}>
                      {link.external ? (
                        <a
                          href={link.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm text-[var(--fg-muted)] hover:text-[var(--fg)] dark:hover:text-[var(--signal)] transition-colors"
                        >
                          {link.label}
                        </a>
                      ) : (
                        <Link
                          href={link.href}
                          className="text-sm text-[var(--fg-muted)] hover:text-[var(--fg)] dark:hover:text-[var(--signal)] transition-colors"
                        >
                          {link.label}
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>

        <div className="mt-8 pt-5 border-t border-[var(--border)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 font-mono text-[11px] text-[var(--fg-subtle)]">
          <p>CivicCommit · Open-source GPL-3.0</p>
          <p>Powered by Arkiv · Community-extensible records</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
