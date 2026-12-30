import React from "react";
import Link from "next/link";
import { FaGithub, FaXTwitter } from "react-icons/fa6";
import { RABDI_EXPLORER_URL, RABDI_FAUCET_URL } from "@/lib/wagmi";

const FOOTER_COLUMNS: Array<{
  title: string;
  links: Array<{ label: string; href: string; external?: boolean }>;
}> = [
  {
    title: "Platform",
    links: [
      { label: "Public Directory", href: "/public-directory" },
      { label: "Submit Statement", href: "/submit" },
      { label: "Role Verification", href: "/login" },
      { label: "How Verification Works", href: "/how-verification-works" },
    ],
  },
  {
    title: "Resources",
    links: [
      { label: "User Guide", href: "/userguide" },
      { label: "About CivicCommit", href: "/aboutus" },
      { label: "Terms & Disclosures", href: "/terms" },
    ],
  },
  {
    title: "Arkiv Rabdi",
    links: [
      { label: "Rabdi Explorer", href: RABDI_EXPLORER_URL, external: true },
      { label: "Testnet Faucet (tGLM)", href: RABDI_FAUCET_URL, external: true },
      { label: "Arkiv Network", href: "https://arkiv.network/", external: true },
    ],
  },
];

const Footer: React.FC = () => {
  return (
    <footer className="border-t border-[var(--border)] bg-[var(--bg-subtle)] text-[var(--fg)]">
      <div className="signal-rule hidden dark:block h-[1px]" aria-hidden="true" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          <div className="md:col-span-4">
            <Link
              href="/"
              className="inline-flex items-center gap-2 font-display text-2xl font-bold tracking-tight"
            >
              <span
                className="h-2.5 w-2.5 rounded-full bg-[var(--accent)] dark:bg-[var(--signal)]"
                aria-hidden="true"
              />
              CivicCommit
            </Link>
            <p className="mt-3 text-sm text-[var(--fg-muted)] leading-relaxed max-w-xs">
              Open-source registry for timestamped political commitments,
              community verification, and evidence-based outcome tracking on
              Arkiv Rabdi.
            </p>
            <div className="mt-5 flex items-center gap-3">
              <a
                href="https://github.com/Parth-Kale/CivicCommit"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="CivicCommit on GitHub"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)] hover:border-[var(--border-strong)] dark:hover:text-[var(--signal)] dark:hover:border-[var(--signal-line)] transition-colors"
              >
                <FaGithub className="h-4 w-4" aria-hidden="true" />
              </a>
              <a
                href="https://x.com/CivicCommit"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="CivicCommit on X"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)] hover:border-[var(--border-strong)] dark:hover:text-[var(--signal)] dark:hover:border-[var(--signal-line)] transition-colors"
              >
                <FaXTwitter className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="md:col-span-8 grid grid-cols-2 sm:grid-cols-3 gap-8">
            {FOOTER_COLUMNS.map((col) => (
              <nav key={col.title} aria-label={col.title}>
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)] mb-3">
                  {col.title}
                </h2>
                <ul className="space-y-2.5">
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

        <div className="mt-10 pt-6 border-t border-[var(--border)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[var(--fg-subtle)]">
          <p>CivicCommit · Open-source under GPL-3.0</p>
          <p className="font-mono">
            Arkiv Rabdi Testnet (Chain 7794095) · Max 182-day TTL (extensible)
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
