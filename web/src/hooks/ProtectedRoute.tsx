'use client';

import React, { useEffect, useState } from "react";
import { useAccount } from "wagmi";
import { useRouter } from "next/navigation";
import { ShieldAlert, Loader2 } from "lucide-react";
import { useVerificationStatus } from "@/hooks/useVerificationStatus";
import Button from "@/components/ui/Button";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import {
  canAccessRoleVerificationDashboard,
  canAccessStatementVerificationDashboard,
} from "@/lib/permissions";
import { getRoleLabel } from "@/lib/roles";

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredLevel?: "root" | "verifier";
}

function AccessDeniedFallback({
  title,
  reason,
  hint,
}: {
  title: string;
  reason: string;
  hint?: string;
}) {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--fg)]">
      <Navigation />
      <main className="flex-1 flex items-center justify-center px-4 py-16">
        <div className="max-w-lg w-full bg-[var(--surface)] border border-[var(--border)] rounded-xl p-8 text-center shadow-sm">
          <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-full bg-red-500/10 text-[var(--accent)]">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="font-display text-3xl font-semibold tracking-tight mb-3">
            {title}
          </h1>
          <p className="text-[var(--fg-muted)] leading-relaxed mb-4">{reason}</p>
          {hint && (
            <p className="text-sm text-[var(--fg-subtle)] bg-[var(--surface-2)] border border-[var(--border)] rounded-lg px-4 py-3 mb-6">
              {hint}
            </p>
          )}
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button href="/login" variant="primary">
              Role Verification
            </Button>
            <Button href="/public-directory" variant="outline">
              Browse Directory
            </Button>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  requiredLevel = "verifier",
}) => {
  const { address, isConnected } = useAccount();
  const { isVerified, isRootVerifier, userRole, isLoading } =
    useVerificationStatus();
  const router = useRouter();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isWalletConnected = mounted && isConnected && Boolean(address);
  const isAllowed =
    requiredLevel === "root"
      ? canAccessRoleVerificationDashboard(address)
      : canAccessStatementVerificationDashboard(address, isVerified, userRole);

  useEffect(() => {
    if (!mounted || isLoading) return;
    if (!isWalletConnected) {
      router.replace("/login");
    }
  }, [mounted, isLoading, isWalletConnected, router]);

  if (!mounted || isLoading || !isWalletConnected) {
    return (
      <div className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--fg)]">
        <Navigation />
        <main className="flex-1 flex flex-col items-center justify-center px-4 py-16">
          <Loader2
            className="h-8 w-8 animate-spin text-[var(--accent)] mb-3"
            aria-hidden="true"
          />
          <p className="text-sm text-[var(--fg-muted)]">
            Checking on-chain permissions…
          </p>
        </main>
        <Footer />
      </div>
    );
  }

  if (!isAllowed) {
    if (requiredLevel === "root") {
      return (
        <AccessDeniedFallback
          title="Root Verifier Only"
          reason="Only Authorized Root Verifiers configured in NEXT_PUBLIC_AUTHORIZED_VERIFIERS can issue or revoke role verification credentials."
          hint={
            isVerified && userRole
              ? `You are verified as ${getRoleLabel(userRole)}. You can still review statements in the Statement Verification Queue if your role has verifier permissions.`
              : "Connect a root verifier wallet or request access from the platform operator."
          }
        />
      );
    }

    const reason =
      isVerified && userRole && !isRootVerifier
        ? `Your verified role (${getRoleLabel(userRole)}) does not have verifier privileges. Statement verification requires a verified Developer, Community Activist, Non-Profit Organization, or Root Verifier wallet.`
        : "Your wallet is not verified with a verifier role. Complete role verification to access the verifier dashboards.";

    return (
      <AccessDeniedFallback
        title="Verifier Access Required"
        reason={reason}
      />
    );
  }

  return <>{children}</>;
};
