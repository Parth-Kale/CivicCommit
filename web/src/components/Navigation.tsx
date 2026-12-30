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
import { useTickerQuery } from "@/hooks/useArkivQueries";
import { isSupportedChainId, rabdi } from "@/lib/wagmi";
import { cn } from "@/lib/utils";

const Navigation: React.FC = () => {
  const pathname = usePathname();
  const { address, isConnected, chain } = useAccount();
  const { switchChain } = useSwitchChain();
  const { canAccessRoleQueue, canAccessStatementQueue } =
    useVerificationStatus();
  const { data: tickerItems = [] } = useTickerQuery(5);

  const [mounted, setMounted] = useState(false);
  const [tickerIndex, setTickerIndex] = useState(0);
  const [showVerifierMenu, setShowVerifierMenu] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [walletModalOpen, setWalletModalOpen] = useState(false);

  const canVerify = canAccessRoleQueue || canAccessStatementQueue;
  const wrongNetwork = mounted && isConnected && chain && !isSupportedChainId(chain.id);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setShowVerifierMenu(false);
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (tickerItems.length <= 1) return;
    const interval = setInterval(() => {
      setTickerIndex((prev) => (prev + 1) % tickerItems.length);
    }, 7000);
    return () => clearInterval(interval);
  }, [tickerItems.length]);

  useEffect(() => {
    if (!showVerifierMenu) return;
    const onClick = () => setShowVerifierMenu(false);
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [showVerifierMenu]);

  const activeTicker = tickerItems[tickerIndex % Math.max(1, tickerItems.length)];

  const navLinkClass = (href: string) =>
    cn(
      "text-sm font-medium transition-colors whitespace-nowrap",
      pathname === href
        ? "text-[var(--accent)] dark:text-[var(--signal)] font-semibold"
        : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
    );

  return (
    <>
      <header className="sticky top-0 z-40 w-full bg-[var(--nav-bg)] backdrop-blur-md border-b border-[var(--border)]">
        <div className="signal-rule hidden dark:block h-[1px]" aria-hidden="true" />
        <div className="max-w-7xl mx-auto h-16 px-4 sm:px-6 flex items-center justify-between gap-4">
          {/* Brand + Live Ticker */}
          <div className="flex items-center gap-5 min-w-0">
            <Link
              href="/"
              className="flex items-center gap-2 shrink-0 group"
              aria-label="CivicCommit Home"
            >
              <span
                className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--accent)] dark:bg-[var(--signal)] transition-transform group-hover:scale-125"
                aria-hidden="true"
              />
              <span className="font-display text-2xl font-bold tracking-tight text-[var(--fg)]">
                CivicCommit
              </span>
            </Link>

            {mounted && activeTicker && (
              <Link
                href={`/statement/${activeTicker.entityKey}`}
                className="hidden xl:flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-xs max-w-xs hover:border-[var(--border-strong)] dark:hover:border-[var(--signal-line)] transition-colors min-w-0"
                title={activeTicker.content}
              >
                <span className="inline-flex items-center gap-1 font-semibold text-[var(--accent)] dark:text-[var(--signal)] shrink-0">
                  <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
                  Latest
                </span>
                <span className="text-[var(--fg-muted)] truncate">
                  {activeTicker.content}
                </span>
              </Link>
            )}
          </div>

          {/* Desktop Navigation */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-6"
          >
            <Link href="/public-directory" className={navLinkClass("/public-directory")}>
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
                  <div className="absolute right-0 top-9 w-56 rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-xl py-2 z-50">
                    <div className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--fg-subtle)] border-b border-[var(--border)] mb-1">
                      Verifier Suite
                    </div>
                    {canAccessRoleQueue && (
                      <Link
                        href="/verification"
                        className="block px-3 py-2 text-sm text-[var(--fg)] hover:bg-[var(--surface-2)]"
                      >
                        Role Requests
                        <span className="block text-xs text-[var(--fg-subtle)]">
                          Root verifier only
                        </span>
                      </Link>
                    )}
                    <Link
                      href="/statement-verification"
                      className="block px-3 py-2 text-sm text-[var(--fg)] hover:bg-[var(--surface-2)]"
                    >
                      Statement Queue
                      <span className="block text-xs text-[var(--fg-subtle)]">
                        Validate & track outcomes
                      </span>
                    </Link>
                    <Link
                      href="/user-page"
                      className="block px-3 py-2 text-sm text-[var(--fg)] hover:bg-[var(--surface-2)]"
                    >
                      Verified Users
                      <span className="block text-xs text-[var(--fg-subtle)]">
                        Active, expired & revoked
                      </span>
                    </Link>
                  </div>
                )}
              </div>
            )}
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-2.5 shrink-0">
            <ThemeToggle />

            {wrongNetwork && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => switchChain({ chainId: rabdi.id })}
                className="hidden sm:inline-flex border-amber-500/60 text-amber-700 dark:text-amber-300"
              >
                <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                Switch to Rabdi
              </Button>
            )}

            {mounted ? (
              isConnected && address ? (
                <button
                  type="button"
                  onClick={() => setWalletModalOpen(true)}
                  className="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-sm font-mono font-medium text-[var(--fg)] hover:border-[var(--border-strong)] dark:hover:border-[var(--signal-line)] transition-colors cursor-pointer"
                >
                  <span
                    className={cn(
                      "h-2 w-2 rounded-full",
                      wrongNetwork
                        ? "bg-amber-500"
                        : "bg-[var(--signal)]"
                    )}
                    aria-hidden="true"
                  />
                  <span className="hidden sm:inline">
                    {formatShortHex(address, 6, 4)}
                  </span>
                  <Wallet className="h-4 w-4 sm:hidden" aria-hidden="true" />
                </button>
              ) : (
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() => setWalletModalOpen(true)}
                >
                  <Wallet className="h-4 w-4" aria-hidden="true" />
                  <span className="hidden sm:inline">Connect Wallet</span>
                  <span className="sm:hidden">Connect</span>
                </Button>
              )
            ) : (
              <div className="h-9 w-28 rounded-lg bg-[var(--surface-2)]" />
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
              className="lg:hidden inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--fg)] cursor-pointer"
            >
              {mobileOpen ? (
                <X className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Menu className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <nav
            aria-label="Mobile navigation"
            className="lg:hidden border-t border-[var(--border)] bg-[var(--surface)] px-4 py-4 space-y-1"
          >
            {[
              { href: "/public-directory", label: "Public Directory" },
              { href: "/submit", label: "Submit Statement" },
              { href: "/how-verification-works", label: "How Verification Works" },
              { href: "/userguide", label: "User Guide" },
              { href: "/profile", label: "My Profile" },
              { href: "/aboutus", label: "About" },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "block rounded-lg px-3 py-2.5 text-sm font-medium",
                  pathname === item.href
                    ? "bg-[var(--accent-soft)] text-[var(--accent)] dark:text-[var(--signal)] dark:bg-[var(--signal-soft)]"
                    : "text-[var(--fg)] hover:bg-[var(--surface-2)]"
                )}
              >
                {item.label}
              </Link>
            ))}

            {mounted && canVerify && (
              <div className="pt-2 mt-2 border-t border-[var(--border)] space-y-1">
                <p className="px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--fg-subtle)]">
                  Verifier Suite
                </p>
                {canAccessRoleQueue && (
                  <Link
                    href="/verification"
                    className="block rounded-lg px-3 py-2.5 text-sm font-medium text-[var(--fg)] hover:bg-[var(--surface-2)]"
                  >
                    Role Requests (Root)
                  </Link>
                )}
                <Link
                  href="/statement-verification"
                  className="block rounded-lg px-3 py-2.5 text-sm font-medium text-[var(--fg)] hover:bg-[var(--surface-2)]"
                >
                  Statement Queue
                </Link>
                <Link
                  href="/user-page"
                  className="block rounded-lg px-3 py-2.5 text-sm font-medium text-[var(--fg)] hover:bg-[var(--surface-2)]"
                >
                  Verified Users
                </Link>
              </div>
            )}

            {wrongNetwork && (
              <div className="pt-3">
                <Button
                  size="sm"
                  variant="primary"
                  className="w-full"
                  onClick={() => switchChain({ chainId: rabdi.id })}
                >
                  Switch to Arkiv Rabdi
                </Button>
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
