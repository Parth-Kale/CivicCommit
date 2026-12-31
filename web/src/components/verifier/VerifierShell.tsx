'use client';

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSwitchChain } from "wagmi";
import { RefreshCw, ShieldCheck } from "lucide-react";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import Button from "@/components/ui/Button";
import { BroadsheetRule, Highlighter } from "@/components/ui/Editorial";
import Badge from "@/components/ui/Badge";
import Alert from "@/components/ui/Alert";
import { useArkivClient } from "@/hooks/useArkivClient";
import { useVerificationStatus } from "@/hooks/useVerificationStatus";
import { rabdi } from "@/lib/wagmi";
import { cn } from "@/lib/utils";

interface VerifierShellProps {
  title: string;
  description: string;
  onRefresh?: () => void;
  isRefreshing?: boolean;
  children: React.ReactNode;
}

export default function VerifierShell({
  title,
  description,
  onRefresh,
  isRefreshing = false,
  children,
}: VerifierShellProps) {
  const pathname = usePathname();
  const { isWrongNetwork } = useArkivClient();
  const { switchChain } = useSwitchChain();
  const { isRootVerifier, canAccessRoleQueue } = useVerificationStatus();

  const tabs = [
    ...(canAccessRoleQueue
      ? [{ href: "/verification", label: "Role Requests" }]
      : []),
    { href: "/statement-verification", label: "Statement Queue" },
    { href: "/user-page", label: "Verified Users" },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--fg)] overflow-x-clip">
      <Navigation />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <ShieldCheck
                className="h-4 w-4 text-[var(--signal)]"
                aria-hidden="true"
              />
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)]">
                Verifier Suite
              </span>
              {isRootVerifier && <Badge color="signal">Root Verifier</Badge>}
            </div>
            <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight">
              <Highlighter>{title}</Highlighter>
            </h1>
            <p className="mt-1 text-sm sm:text-base text-[var(--fg-muted)] max-w-2xl">
              {description}
            </p>
          </div>
          {onRefresh && (
            <Button
              variant="outline"
              size="sm"
              loading={isRefreshing}
              onClick={onRefresh}
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Refresh
            </Button>
          )}
        </div>

        <BroadsheetRule className="mb-3" />
        {/* Shared Tab Bar */}
        <nav
          aria-label="Verifier dashboards"
          className="flex flex-wrap gap-4 border-b border-[var(--border)] mb-6 pb-3"
        >
          {tabs.map((tab) => {
            const active = pathname === tab.href;
            return (
              <Link
                key={tab.href}
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "text-sm font-semibold pb-1 border-b-2 transition-colors",
                  active
                    ? "text-[var(--fg)] border-[var(--accent)] dark:border-[var(--signal)]"
                    : "text-[var(--fg-muted)] border-transparent hover:text-[var(--fg)]"
                )}
              >
                {tab.label}
              </Link>
            );
          })}
        </nav>

        {isWrongNetwork && (
          <Alert
            type="warning"
            title="Wrong Network"
            message={`Switch your wallet to Arkiv Rabdi Testnet (Chain ${rabdi.id}) to sign verifier transactions.`}
            action={{
              label: "Switch to Rabdi",
              onClick: () => switchChain({ chainId: rabdi.id }),
            }}
            className="mb-6"
          />
        )}

        {children}
      </main>

      <Footer />
    </div>
  );
}
