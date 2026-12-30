'use client';

import React, { useMemo, useState } from "react";
import { Ban, Search } from "lucide-react";
import VerifierShell from "@/components/verifier/VerifierShell";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Alert from "@/components/ui/Alert";
import Modal from "@/components/ui/Modal";
import AddressChip from "@/components/ui/AddressChip";
import { Skeleton } from "@/components/ui/Skeleton";
import { useAllUsers, type PlatformUser } from "@/hooks/useAllUsers";
import { useArkivClient } from "@/hooks/useArkivClient";
import { useInvalidateArkiv } from "@/hooks/useArkivQueries";
import { useVerificationStatus } from "@/hooks/useVerificationStatus";
import { createUserVerification } from "@/lib/arkiv-operations";
import { getRoleColor, getRoleLabel } from "@/lib/roles";

const LIFECYCLE_BADGE = {
  active: { label: "Active", color: "green" },
  expiring_soon: { label: "Expiring Soon", color: "yellow" },
  expired: { label: "Expired", color: "gray" },
  revoked: { label: "Revoked", color: "red" },
} as const;

export default function UsersPage() {
  const { users, loading, isFetching, error, refetch } = useAllUsers();
  const { walletClient, isWrongNetwork } = useArkivClient();
  const { isRootVerifier } = useVerificationStatus();
  const invalidateArkiv = useInvalidateArkiv();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [revokeTarget, setRevokeTarget] = useState<PlatformUser | null>(null);
  const [revokeReason, setRevokeReason] = useState("");
  const [revoking, setRevoking] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    title: string;
    message: string;
  } | null>(null);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (statusFilter !== "all" && u.lifecycleStatus !== statusFilter) {
        return false;
      }
      if (q) {
        return (
          u.walletAddress.toLowerCase().includes(q) ||
          u.role.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [users, search, statusFilter]);

  const handleRevoke = async () => {
    if (!walletClient || isWrongNetwork || !revokeTarget || !revokeReason.trim())
      return;
    setRevoking(true);
    setFeedback(null);
    try {
      await createUserVerification(walletClient, {
        userWalletAddress: revokeTarget.walletAddress,
        role: revokeTarget.role,
        status: "revoked",
        reason: revokeReason.trim(),
        durationDays: 182,
      });
      setRevokeTarget(null);
      setRevokeReason("");
      setFeedback({
        type: "success",
        title: "Verification Revoked",
        message: `${revokeTarget.walletAddress} (${getRoleLabel(revokeTarget.role)}) has been revoked on-chain.`,
      });
      await invalidateArkiv();
    } catch (err) {
      setFeedback({
        type: "error",
        title: "Revocation failed",
        message: err instanceof Error ? err.message : "Transaction failed.",
      });
    } finally {
      setRevoking(false);
    }
  };

  return (
    <VerifierShell
      title="Verified Users"
      description="Audit active, expiring, expired, and revoked role credentials. Root Verifiers can revoke compromised accounts on-chain."
      onRefresh={() => refetch()}
      isRefreshing={isFetching && !loading}
    >
      {feedback && (
        <Alert
          type={feedback.type}
          title={feedback.title}
          message={feedback.message}
          className="mb-5"
        />
      )}

      {error && (
        <Alert
          type="error"
          title="Could not load users"
          message={error}
          action={{ label: "Retry", onClick: () => refetch() }}
          className="mb-5"
        />
      )}

      <div className="card-elevated rounded-xl p-4 mb-5 flex flex-col sm:flex-row gap-3 justify-between">
        <div className="relative flex-1 max-w-md">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--fg-subtle)]"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search users"
            placeholder="Search by wallet address or role…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full h-9 rounded-lg border border-[var(--border)] bg-[var(--bg)] pl-9 pr-3 text-sm"
          />
        </div>
        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-9 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 text-sm"
        >
          <option value="all">All statuses ({users.length})</option>
          <option value="active">Active</option>
          <option value="expiring_soon">Expiring ≤14d</option>
          <option value="expired">Expired</option>
          <option value="revoked">Revoked</option>
        </select>
      </div>

      {loading ? (
        <Skeleton className="h-48 w-full rounded-xl" />
      ) : visible.length === 0 ? (
        <div className="card-elevated rounded-xl p-10 text-center text-sm text-[var(--fg-muted)]">
          No users match this filter.
        </div>
      ) : (
        <div className="card-elevated rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-[var(--bg-subtle)] border-b border-[var(--border)]">
                <tr>
                  <th scope="col" className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)]">
                    Wallet
                  </th>
                  <th scope="col" className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)]">
                    Role
                  </th>
                  <th scope="col" className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)]">
                    Status
                  </th>
                  <th scope="col" className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)]">
                    Statements
                  </th>
                  <th scope="col" className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)]">
                    Expiry
                  </th>
                  {isRootVerifier && (
                    <th scope="col" className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)] text-right">
                      Action
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {visible.map((user) => {
                  const st = LIFECYCLE_BADGE[user.lifecycleStatus];
                  return (
                    <tr
                      key={user.verificationEntityKey}
                      className="hover:bg-[var(--surface-2)]"
                    >
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <AddressChip value={user.walletAddress} linkToProfile />
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <Badge color={getRoleColor(user.role)}>
                          {getRoleLabel(user.role)}
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <Badge color={st.color}>{st.label}</Badge>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-sm">
                        {user.submissionCount}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-[var(--fg-muted)] whitespace-nowrap">
                        {user.expiresAtMs
                          ? new Date(user.expiresAtMs).toLocaleDateString()
                          : `Block ${user.expiresAtBlock.toLocaleString()}`}
                      </td>
                      {isRootVerifier && (
                        <td className="px-4 py-3.5 whitespace-nowrap text-right">
                          {user.lifecycleStatus === "active" ||
                          user.lifecycleStatus === "expiring_soon" ? (
                            <Button
                              variant="danger"
                              size="sm"
                              disabled={isWrongNetwork}
                              onClick={() => {
                                setRevokeTarget(user);
                                setRevokeReason("");
                              }}
                            >
                              <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                              Revoke
                            </Button>
                          ) : (
                            <span className="text-xs text-[var(--fg-subtle)]">
                              —
                            </span>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        isOpen={Boolean(revokeTarget)}
        onClose={() => !revoking && setRevokeTarget(null)}
        preventClose={revoking}
        title="Revoke Role Verification"
        subtitle="Publishes a new on-chain revocation entity overriding the active credential."
        maxWidthClass="max-w-md"
        footer={
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              disabled={revoking}
              onClick={() => setRevokeTarget(null)}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              loading={revoking}
              disabled={!revokeReason.trim() || !walletClient || isWrongNetwork}
              onClick={handleRevoke}
            >
              Sign & Revoke
            </Button>
          </div>
        }
      >
        {revokeTarget && (
          <div className="space-y-4">
            <div className="text-sm">
              Revoking{" "}
              <Badge color={getRoleColor(revokeTarget.role)}>
                {getRoleLabel(revokeTarget.role)}
              </Badge>{" "}
              for <code className="font-mono text-xs">{revokeTarget.walletAddress}</code>
            </div>
            <div>
              <label
                htmlFor="revoke-reason"
                className="block text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)] mb-1"
              >
                Reason for Revocation *
              </label>
              <textarea
                id="revoke-reason"
                rows={3}
                disabled={revoking}
                value={revokeReason}
                onChange={(e) => setRevokeReason(e.target.value)}
                placeholder="Document the reason for revoking this role…"
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3 text-sm"
              />
            </div>
          </div>
        )}
      </Modal>
    </VerifierShell>
  );
}
