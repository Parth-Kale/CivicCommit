'use client';

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useAccount } from "wagmi";
import {
  Clock,
  ExternalLink,
  GitBranch,
  PlusCircle,
  RefreshCw,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Alert from "@/components/ui/Alert";
import AddressChip from "@/components/ui/AddressChip";
import WalletModal from "@/components/ui/WalletModal";
import { Skeleton } from "@/components/ui/Skeleton";
import StatementModal from "@/components/StatementModal";
import { useVerificationStatus } from "@/hooks/useVerificationStatus";
import { useUserStatements } from "@/hooks/useUserStatements";
import {
  getCategoryLabel,
  getOutcomeConfig,
  getRoleColor,
  getRoleLabel,
} from "@/lib/roles";
import type { StatementRecord } from "@/lib/arkiv-operations";

const EXPIRING_SOON_MS = 14 * 24 * 60 * 60 * 1000;

export default function ProfilePage() {
  const { address, isConnected } = useAccount();
  const [mounted, setMounted] = useState(false);
  const [walletModalOpen, setWalletModalOpen] = useState(false);
  const [selectedStatement, setSelectedStatement] =
    useState<StatementRecord | null>(null);

  const verification = useVerificationStatus();
  const {
    userStatements,
    loading: statementsLoading,
    error: statementsError,
    refetch: refetchStatements,
  } = useUserStatements();

  useEffect(() => {
    setMounted(true);
  }, []);

  const isExpiringSoon =
    verification.expiresAtMs !== undefined &&
    verification.expiresAtMs > Date.now() &&
    verification.expiresAtMs - Date.now() <= EXPIRING_SOON_MS;

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--fg)] overflow-x-clip">
      <Navigation />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-12">
        {!mounted ? (
          <Skeleton className="h-48 w-full rounded-xl" />
        ) : !isConnected || !address ? (
          <div className="max-w-lg mx-auto card-elevated rounded-xl p-10 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--surface-2)] border border-[var(--border)]">
              <Wallet className="h-6 w-6 text-[var(--fg)]" aria-hidden="true" />
            </div>
            <h1 className="font-display text-3xl font-bold mb-2">
              Your Profile
            </h1>
            <p className="text-sm text-[var(--fg-muted)] mb-6">
              Connect your wallet to view your verified role, pending requests,
              and published commitments.
            </p>
            <Button
              variant="primary"
              size="lg"
              onClick={() => setWalletModalOpen(true)}
            >
              Connect Wallet
            </Button>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)] dark:text-[var(--signal)] mb-1">
                  Accountability Workspace
                </p>
                <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
                  My Profile
                </h1>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  href={`/profile/${address}`}
                  variant="outline"
                  size="sm"
                >
                  Public Dossier
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    verification.refetch();
                    refetchStatements();
                  }}
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  Refresh
                </Button>
                <Button href="/submit" variant="primary" size="sm">
                  <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  New Statement
                </Button>
              </div>
            </div>

            {verification.error && (
              <Alert
                type="error"
                title="Could not verify on-chain status"
                message={verification.error}
                action={{ label: "Retry", onClick: verification.refetch }}
              />
            )}

            {/* Identity & Verification Card */}
            <section className="card-elevated card-signal rounded-xl p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)] mb-2">
                  Connected Wallet
                </h2>
                <AddressChip value={address} full />
                <div className="mt-4 flex flex-wrap gap-2">
                  {verification.isRootVerifier && (
                    <Badge color="signal">Root Verifier</Badge>
                  )}
                  {verification.canAccessStatementQueue && (
                    <Button
                      href="/statement-verification"
                      variant="outline"
                      size="sm"
                    >
                      Open Statement Queue
                    </Button>
                  )}
                  {verification.canAccessRoleQueue && (
                    <Button href="/verification" variant="secondary" size="sm">
                      Open Role Requests
                    </Button>
                  )}
                </div>
              </div>

              <div className="md:border-l md:border-[var(--border)] md:pl-6">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)] mb-2">
                  Verification Status
                </h2>
                {verification.isLoading ? (
                  <Skeleton className="h-10 w-48" />
                ) : verification.isVerified ? (
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge color={getRoleColor(verification.userRole)}>
                        {getRoleLabel(verification.userRole)}
                      </Badge>
                      <Badge color="green">
                        <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        Verified
                      </Badge>
                      {verification.verificationTier && (
                        <Badge color="gray">
                          Tier: {verification.verificationTier}
                        </Badge>
                      )}
                    </div>
                    {verification.expiresAtMs && (
                      <p className="text-xs font-mono text-[var(--fg-muted)] flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        Expires{" "}
                        {new Date(verification.expiresAtMs).toLocaleDateString()}
                      </p>
                    )}
                    {isExpiringSoon && (
                      <Button href="/login" variant="outline" size="sm">
                        Renew Role Verification
                      </Button>
                    )}
                  </div>
                ) : verification.isRootVerifier ? (
                  <div className="space-y-2">
                    <p className="text-sm text-[var(--fg-muted)]">
                      Allowlisted as a <strong>Root Verifier</strong>. Submit a{" "}
                      <code>dev</code> role request and approve it on{" "}
                      <strong>/verification</strong> if you also want to publish
                      statements as a verified developer.
                    </p>
                    <Button href="/login" variant="outline" size="sm">
                      Request Developer Badge
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <p className="text-sm text-[var(--fg-muted)]">
                      {verification.rawStatus === "revoked"
                        ? "Your previous role verification was revoked."
                        : verification.rawStatus === "rejected"
                        ? "Your most recent verification request was rejected."
                        : "Not yet verified for statement publishing."}
                    </p>
                    <Button href="/login" variant="primary" size="sm">
                      Get Verified
                    </Button>
                  </div>
                )}
              </div>
            </section>

            {/* Pending Verification Requests */}
            {verification.pendingQueries.length > 0 && (
              <section className="card-elevated rounded-xl p-6 border-l-4 border-l-amber-500">
                <h2 className="font-display text-xl font-semibold mb-3 flex items-center gap-2">
                  <Clock className="h-5 w-5 text-amber-500" aria-hidden="true" />
                  Pending Verification Requests
                </h2>
                <div className="space-y-2">
                  {verification.pendingQueries.map((q) => (
                    <div
                      key={q.entityKey}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-3.5"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge color={getRoleColor(q.role)}>
                          {getRoleLabel(q.role)}
                        </Badge>
                        <Badge color="yellow">Pending Review</Badge>
                        <span className="text-xs text-[var(--fg-muted)]">
                          {q.durationDays} days requested
                        </span>
                      </div>
                      <span className="text-xs font-mono text-[var(--fg-subtle)]">
                        Submitted {new Date(q.timestamp).toLocaleDateString()}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* My Statements */}
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl font-semibold">
                  My Commitments ({userStatements.length})
                </h2>
              </div>

              {statementsError && (
                <Alert
                  type="error"
                  title="Failed to load your statements"
                  message={statementsError}
                  action={{ label: "Retry", onClick: () => refetchStatements() }}
                />
              )}

              {statementsLoading ? (
                <Skeleton className="h-36 w-full rounded-xl" />
              ) : userStatements.length === 0 ? (
                <div className="card-elevated rounded-xl p-10 text-center">
                  <p className="text-sm text-[var(--fg-muted)] mb-4">
                    You have not published any commitments on Arkiv Rabdi v2 yet.
                  </p>
                  <Button href="/submit" variant="primary" size="sm">
                    Publish Your First Statement
                  </Button>
                </div>
              ) : (
                <div className="grid gap-3">
                  {userStatements.map((stmt) => {
                    const isExpired =
                      stmt.expiresAtMs !== undefined &&
                      stmt.expiresAtMs <= Date.now();
                    const outcome = stmt.latestOutcome
                      ? getOutcomeConfig(stmt.latestOutcome.outcome)
                      : null;
                    return (
                      <article
                        key={stmt.entityKey}
                        className="card-elevated rounded-xl p-5 flex flex-col gap-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge
                              color={
                                stmt.verificationStatus === "verified"
                                  ? "green"
                                  : stmt.verificationStatus === "rejected"
                                  ? "red"
                                  : "yellow"
                              }
                            >
                              {stmt.verificationStatus}
                            </Badge>
                            {outcome && (
                              <Badge color={outcome.color}>
                                {outcome.label}
                              </Badge>
                            )}
                            {isExpired && <Badge color="red">Expired</Badge>}
                            <span className="text-xs text-[var(--fg-subtle)]">
                              {getCategoryLabel(stmt.category)}
                            </span>
                          </div>
                          <span className="text-xs font-mono text-[var(--fg-subtle)]">
                            {new Date(stmt.timestamp).toLocaleDateString()}
                          </span>
                        </div>
                        <p className="text-sm sm:text-base text-[var(--fg)] leading-relaxed line-clamp-2">
                          {stmt.content}
                        </p>
                        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--border)]">
                          <div className="flex items-center gap-4">
                            <button
                              type="button"
                              onClick={() => setSelectedStatement(stmt)}
                              className="text-xs font-semibold text-[var(--accent)] dark:text-[var(--signal)] hover:underline cursor-pointer"
                            >
                              Inspect
                            </button>
                            <Link
                              href={`/statement/${stmt.entityKey}`}
                              className="text-xs font-medium text-[var(--fg-muted)] hover:text-[var(--fg)]"
                            >
                              Full Record & QR →
                            </Link>
                          </div>
                          <Button
                            href={`/submit?amend=${stmt.entityKey}`}
                            variant="outline"
                            size="sm"
                          >
                            <GitBranch className="h-3.5 w-3.5" aria-hidden="true" />
                            Amend
                          </Button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      <Footer />

      <WalletModal
        isOpen={walletModalOpen}
        onClose={() => setWalletModalOpen(false)}
      />

      <StatementModal
        statement={selectedStatement}
        isOpen={Boolean(selectedStatement)}
        onClose={() => setSelectedStatement(null)}
      />
    </div>
  );
}
