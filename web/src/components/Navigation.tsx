'use client';

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAccount, useSwitchChain } from "wagmi";
import {
  AlertTriangle,
  ChevronDown,
  Menu,
  ShieldCheck,
  Wallet,
  X,
} from "lucide-react";
import Button from "@/components/ui/Button";
import ThemeToggle from "@/components/ui/ThemeToggle";
import WalletModal from "@/components/ui/WalletModal";
import { formatShortHex } from "@/components/ui/AddressChip";
import { useVerificationStatus } from "@/hooks/useVerificationStatus";
import { isSupportedChainId, rabdi } from "@/lib/wagmi";
import { cn } from "@/lib/utils";

const Navigation: React.FC = () => {
  const pathname = usePathname();
  const { address, isConnected, chain } = useAccount();
  const { switchChain } = useSwitchChain();
  const { canAccessRoleQueue, canAccessStatementQueue } =
    useVerificationStatus();

  const [mounted, setMounted] = useState(false);
  const [showVerifierMenu, setShowVerifierMenu] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [walletModalOpen, setWalletModalOpen] = useState(false);

  const canVerify = canAccessRoleQueue || canAccessStatementQueue;
  const wrongNetwork =
    mounted && isConnected && chain && !isSupportedChainId(chain.id);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setShowVerifierMenu(false);
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!showVerifierMenu) return;
    const onClick = () => setShowVerifierMenu(false);
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [showVerifierMenu]);

  const navLinkClass = (href: string) =>
    cn(
      "text-sm font-medium transition-colors whitespace-nowrap pb-0.5",
      pathname === href
        ? "text-[var(--fg)] font-semibold border-b-2 border-[var(--accent)] dark:border-[var(--signal)]"
        : "text-[var(--fg-muted)] hover:text-[var(--fg)] border-b-2 border-transparent"
    );

  return (
    <>
      <header className="sticky top-0 z-40 w-full bg-[var(--nav-bg)] backdrop-blur-md">
        <div className="max-w-7xl mx-auto h-16 px-4 sm:px-6 flex items-center justify-between gap-6">
          {/* Clean Brand Masthead */}
          <Link
            href="/"
            className="flex items-center gap-2 shrink-0 group"
            aria-label="CivicCommit Home"
          >
            <span
              className="inline-block h-2.5 w-2.5 bg-[var(--accent)] dark:bg-[var(--signal)] rotate-[-8deg] group-hover:rotate-[8deg] transition-transform duration-150 ease-[steps(2,end)]"
              aria-hidden="true"
            />
            <span className="font-display text-2xl font-bold tracking-tight text-[var(--fg)]">
              CivicCommit
            </span>
          </Link>

          {/* Spacious Single-Row Navigation */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7"
          >
            <Link
              href="/public-directory"
              className={navLinkClass("/public-directory")}
            >
              Directory
            </Link>
            <Link href="/submit" className={navLinkClass("/submit")}>
              Submit
            </Link>
            <Link
              href="/how-verification-works"
              className={navLinkClass("/how-verification-works")}
            >
              Verification
            </Link>
            <Link href="/userguide" className={navLinkClass("/userguide")}>
              Guide
            </Link>

            {mounted && canVerify && (
              <div className="relative">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowVerifierMenu((v) => !v);
                  }}
                  aria-expanded={showVerifierMenu}
                  className="inline-flex items-center gap-1 text-sm font-semibold text-[var(--fg)] hover:text-[var(--accent)] dark:hover:text-[var(--signal)] cursor-pointer transition-colors"
                >
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  <span>Verifier</span>
                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                </button>

                {showVerifierMenu && (
                  <div className="absolute right-0 top-9 w-56 border border-[var(--border-strong)] bg-[var(--surface)] shadow-[4px_4px_0_var(--card-offset)] py-1.5 z-50 rounded-[4px]">
                    {canAccessRoleQueue && (
                      <Link
                        href="/verification"
                        className="block px-3.5 py-2 text-sm text-[var(--fg)] hover:bg-[var(--surface-2)]"
                      >
                        Role Requests
                        <span className="block text-[11px] font-mono text-[var(--fg-subtle)]">
                          Root verifier
                        </span>
                      </Link>
                    )}
                    <Link
                      href="/statement-verification"
                      className="block px-3.5 py-2 text-sm text-[var(--fg)] hover:bg-[var(--surface-2)]"
                    >
                      Statement Queue
                      <span className="block text-[11px] font-mono text-[var(--fg-subtle)]">
                        Review & outcomes
                      </span>
                    </Link>
                    <Link
                      href="/user-page"
                      className="block px-3.5 py-2 text-sm text-[var(--fg)] hover:bg-[var(--surface-2)]"
                    >
                      Verified Users
                      <span className="block text-[11px] font-mono text-[var(--fg-subtle)]">
                        Audit & revoke
                      </span>
                    </Link>
                  </div>
                )}
              </div>
            )}
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-2 shrink-0">
            <ThemeToggle />

            {wrongNetwork && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => switchChain({ chainId: rabdi.id })}
                className="hidden sm:inline-flex border-amber-600 text-amber-700 dark:text-amber-300"
              >
                <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                Switch Network
              </Button>
            )}

            {mounted ? (
              isConnected && address ? (
                <button
                  type="button"
                  onClick={() => setWalletModalOpen(true)}
                  className="inline-flex items-center gap-2 rounded-[4px] border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-1.5 text-xs font-mono font-semibold text-[var(--fg)] shadow-[2px_2px_0_var(--card-offset)] hover:bg-[var(--surface-2)] transition-colors cursor-pointer"
                >
                  <span
                    className={cn(
                      "h-2 w-2 rounded-full",
                      wrongNetwork ? "bg-amber-500" : "bg-[var(--signal)]"
                    )}
                    aria-hidden="true"
                  />
                  <span className="hidden sm:inline">
                    {formatShortHex(address, 6, 4)}
                  </span>
                  <Wallet className="h-3.5 w-3.5 sm:hidden" aria-hidden="true" />
                </button>
              ) : (
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() => setWalletModalOpen(true)}
                >
                  Connect
                </Button>
              )
            ) : (
              <div className="h-8 w-24 rounded-[4px] bg-[var(--surface-2)]" />
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
              className="md:hidden inline-flex h-9 w-9 items-center justify-center rounded-[4px] border border-[var(--border)] bg-[var(--surface)] text-[var(--fg)] cursor-pointer"
            >
              {mobileOpen ? (
                <X className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Menu className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Classic Newspaper Double-Rule Bottom Border */}
        <div className="broadsheet-rule" aria-hidden="true" />

        {/* Mobile Drawer */}
        {mobileOpen && (
          <nav
            aria-label="Mobile navigation"
            className="md:hidden border-b border-[var(--border-strong)] bg-[var(--surface)] px-4 py-4 space-y-1"
          >
            {[
              { href: "/public-directory", label: "Public Directory" },
              { href: "/submit", label: "Submit Statement" },
              { href: "/how-verification-works", label: "Verification" },
              { href: "/userguide", label: "Guide" },
              { href: "/profile", label: "My Profile" },
              { href: "/aboutus", label: "About" },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "block rounded-[4px] px-3 py-2 text-sm font-medium",
                  pathname === item.href
                    ? "bg-[var(--accent-soft)] text-[var(--accent)] dark:bg-[var(--signal-soft)] dark:text-[var(--signal)] font-semibold"
                    : "text-[var(--fg)] hover:bg-[var(--surface-2)]"
                )}
              >
                {item.label}
              </Link>
            ))}

            {mounted && canVerify && (
              <div className="pt-2 mt-2 border-t border-[var(--border)] space-y-1">
                <p className="px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-widest text-[var(--fg-subtle)]">
                  Verifier Desk
                </p>
                {canAccessRoleQueue && (
                  <Link
                    href="/verification"
                    className="block rounded-[4px] px-3 py-2 text-sm font-medium hover:bg-[var(--surface-2)]"
                  >
                    Role Requests
                  </Link>
                )}
                <Link
                  href="/statement-verification"
                  className="block rounded-[4px] px-3 py-2 text-sm font-medium hover:bg-[var(--surface-2)]"
                >
                  Statement Queue
                </Link>
                <Link
                  href="/user-page"
                  className="block rounded-[4px] px-3 py-2 text-sm font-medium hover:bg-[var(--surface-2)]"
                >
                  Verified Users
                </Link>
              </div>
            )}
          </nav>
        )}
      </header>

      <WalletModal
        isOpen={walletModalOpen}
        onClose={() => setWalletModalOpen(false)}
      />
    </>
  );
};

export default Navigation;
