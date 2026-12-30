'use client';

import React, { useMemo, useState } from "react";
import { Check, ExternalLink, Search, X } from "lucide-react";
import VerifierShell from "@/components/verifier/VerifierShell";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Alert from "@/components/ui/Alert";
import Modal from "@/components/ui/Modal";
import AddressChip from "@/components/ui/AddressChip";
import { Skeleton } from "@/components/ui/Skeleton";
import { useArkivClient } from "@/hooks/useArkivClient";
import {
  useInvalidateArkiv,
  useUserVerificationsQuery,
  useVerificationQueriesQuery,
} from "@/hooks/useArkivQueries";
import {
  batchCreateUserVerifications,
  createUserVerification,
  matchVerificationQueries,
  type MatchedVerificationQuery,
} from "@/lib/arkiv-operations";
import { getIPFSUrl } from "@/lib/ipfs";
import { MAX_EXPIRY_DAYS, getRoleColor, getRoleLabel } from "@/lib/roles";
import { cn } from "@/lib/utils";

export default function VerifierDashboard() {
  const { walletClient, isWrongNetwork } = useArkivClient();
  const invalidateArkiv = useInvalidateArkiv();
  const queriesQuery = useVerificationQueriesQuery();
  const decisionsQuery = useUserVerificationsQuery();

  const [tab, setTab] = useState<"pending" | "verified" | "rejected" | "all">(
    "pending"
  );
  const [search, setSearch] = useState("");
  const [showDuplicates, setShowDuplicates] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Modal state
  const [inspectItem, setInspectItem] =
    useState<MatchedVerificationQuery | null>(null);
  const [modalAction, setModalAction] = useState<
    "verify" | "reject" | "inspect"
  >("inspect");
  const [reason, setReason] = useState("");
  const [tier, setTier] = useState("standard");
  const [durationDays, setDurationDays] = useState(MAX_EXPIRY_DAYS);
  const [submitting, setSubmitting] = useState(false);
  const [txFeedback, setTxFeedback] = useState<{
    type: "success" | "error";
    title: string;
    message: string;
  } | null>(null);

  const matched = useMemo(() => {
    return matchVerificationQueries(
      queriesQuery.data || [],
      decisionsQuery.data || []
    );
  }, [queriesQuery.data, decisionsQuery.data]);

  const counts = useMemo(() => {
    const latest = matched.filter((m) => m.isLatest);
    return {
      all: latest.length,
      pending: latest.filter((m) => m.status === "pending").length,
      verified: latest.filter((m) => m.status === "verified").length,
      rejected: latest.filter(
        (m) => m.status === "rejected" || m.status === "revoked"
      ).length,
      superseded: matched.length - latest.length,
    };
  }, [matched]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return matched.filter((m) => {
      if (!showDuplicates && !m.isLatest) return false;
      if (tab === "pending" && m.status !== "pending") return false;
      if (tab === "verified" && m.status !== "verified") return false;
      if (
        tab === "rejected" &&
        m.status !== "rejected" &&
        m.status !== "revoked"
      ) {
        return false;
      }
      if (q) {
        return (
          m.walletAddress.toLowerCase().includes(q) ||
          m.role.toLowerCase().includes(q) ||
          m.proof.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [matched, tab, showDuplicates, search]);

  const openModal = (
    item: MatchedVerificationQuery,
    action: "verify" | "reject" | "inspect"
  ) => {
    setInspectItem(item);
    setModalAction(action);
    setDurationDays(
      Math.min(MAX_EXPIRY_DAYS, Math.max(30, item.durationDays || MAX_EXPIRY_DAYS))
    );
    setTier("standard");
    setReason(
      action === "verify"
        ? `Verified ${getRoleLabel(item.role)} based on public proof.`
        : action === "reject"
        ? ""
        : ""
    );
  };

  const handleConfirmDecision = async () => {
    if (!walletClient || isWrongNetwork || !inspectItem || modalAction === "inspect")
      return;
    if (!reason.trim()) return;

    setSubmitting(true);
    setTxFeedback(null);
    try {
      await createUserVerification(walletClient, {
        userWalletAddress: inspectItem.walletAddress,
        queryEntityKey: inspectItem.entityKey,
        role: inspectItem.role,
        status: modalAction === "verify" ? "verified" : "rejected",
        reason: reason.trim(),
        durationDays,
        verificationTier: tier.trim() || "standard",
      });
      setInspectItem(null);
      setTxFeedback({
        type: "success",
        title:
          modalAction === "verify" ? "Role Verified On-Chain" : "Request Rejected",
        message: `${getRoleLabel(inspectItem.role)} decision recorded for ${inspectItem.walletAddress}.`,
      });
      await invalidateArkiv();
    } catch (err) {
      setTxFeedback({
        type: "error",
        title: "Transaction failed",
        message: err instanceof Error ? err.message : "Could not record decision.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleBatch = async (action: "verify" | "reject") => {
    if (!walletClient || isWrongNetwork || selectedIds.length === 0) return;
    const targets = matched.filter(
      (m) => selectedIds.includes(m.entityKey) && m.status === "pending"
    );
    if (targets.length === 0) return;

    setSubmitting(true);
    setTxFeedback(null);
    try {
      await batchCreateUserVerifications(
        walletClient,
        targets.map((t) => ({
          userWalletAddress: t.walletAddress,
          queryEntityKey: t.entityKey,
          role: t.role,
          status: action === "verify" ? "verified" : "rejected",
          reason:
            action === "verify"
              ? `Batch verified as ${getRoleLabel(t.role)}`
              : `Batch rejected for ${getRoleLabel(t.role)}`,
          durationDays: Math.min(MAX_EXPIRY_DAYS, Math.max(30, t.durationDays)),
        }))
      );
      setSelectedIds([]);
      setTxFeedback({
        type: "success",
        title: `Batch ${action === "verify" ? "Approved" : "Rejected"}`,
        message: `Processed ${targets.length} request(s) in a single Arkiv transaction.`,
      });
      await invalidateArkiv();
    } catch (err) {
      setTxFeedback({
        type: "error",
        title: "Batch transaction failed",
        message: err instanceof Error ? err.message : "Batch failed.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const toggleSelect = (key: string) =>
    setSelectedIds((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );

  const isLoading =
    (queriesQuery.isLoading && !queriesQuery.data) ||
    (decisionsQuery.isLoading && !decisionsQuery.data);
  const loadError = queriesQuery.error || decisionsQuery.error;

  return (
    <VerifierShell
      title="Role Verifications"
      description="Root Verifier queue. Approve or reject public role verification requests individually or in a single batch transaction."
      onRefresh={() => {
        queriesQuery.refetch();
        decisionsQuery.refetch();
      }}
      isRefreshing={queriesQuery.isFetching || decisionsQuery.isFetching}
    >
      {txFeedback && (
        <Alert
          type={txFeedback.type}
          title={txFeedback.title}
          message={txFeedback.message}
          className="mb-5"
        />
      )}

      {loadError && (
        <Alert
          type="error"
          title="Could not load requests"
          message={
            loadError instanceof Error ? loadError.message : "Arkiv RPC error."
          }
          action={{
            label: "Retry",
            onClick: () => {
              queriesQuery.refetch();
              decisionsQuery.refetch();
            },
          }}
          className="mb-5"
        />
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        {[
          { label: "Total Latest", value: counts.all, tone: "text-[var(--fg)]" },
          {
            label: "Pending",
            value: counts.pending,
            tone: "text-amber-600 dark:text-amber-400",
          },
          { label: "Verified", value: counts.verified, tone: "text-[var(--signal)]" },
          {
            label: "Rejected / Revoked",
            value: counts.rejected,
            tone: "text-red-700 dark:text-red-400",
          },
        ].map((card) => (
          <div key={card.label} className="card-elevated rounded-xl p-4">
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)]">
              {card.label}
            </span>
            <span
              className={cn(
                "mt-1 block font-mono text-2xl font-semibold",
                card.tone
              )}
            >
              {card.value}
            </span>
          </div>
        ))}
      </div>

      {/* Controls */}
      <div className="card-elevated rounded-xl p-4 mb-5 space-y-3">
        <div className="flex flex-col sm:flex-row gap-3 justify-between">
          <div className="flex flex-wrap gap-1.5" role="tablist">
            {(
              [
                { id: "pending", label: `Pending (${counts.pending})` },
                { id: "verified", label: `Verified (${counts.verified})` },
                { id: "rejected", label: `Rejected (${counts.rejected})` },
                { id: "all", label: `All (${counts.all})` },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => {
                  setTab(t.id);
                  setSelectedIds([]);
                }}
                className={cn(
                  "rounded-md border px-3 py-1.5 text-xs font-semibold cursor-pointer",
                  tab === t.id
                    ? "bg-[var(--fg)] text-[var(--bg)] border-[var(--fg)]"
                    : "bg-[var(--bg)] text-[var(--fg-muted)] border-[var(--border)]"
                )}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="relative sm:w-72">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--fg-subtle)]"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search requests"
              placeholder="Search wallet, role, or proof…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full h-9 rounded-lg border border-[var(--border)] bg-[var(--bg)] pl-9 pr-3 text-sm"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--border)] text-xs">
          <label className="inline-flex items-center gap-2 text-[var(--fg-muted)] cursor-pointer">
            <input
              type="checkbox"
              checked={showDuplicates}
              onChange={(e) => setShowDuplicates(e.target.checked)}
            />
            Show superseded requests ({counts.superseded})
          </label>

          {selectedIds.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="font-semibold">
                {selectedIds.length} selected
              </span>
              <Button
                variant="signal"
                size="sm"
                loading={submitting}
                disabled={isWrongNetwork}
                onClick={() => handleBatch("verify")}
              >
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                Batch Approve
              </Button>
              <Button
                variant="danger"
                size="sm"
                loading={submitting}
                disabled={isWrongNetwork}
                onClick={() => handleBatch("reject")}
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Batch Reject
              </Button>
            </div>
          )}
        </div>
      </div>

      {isLoading ? (
        <Skeleton className="h-48 w-full rounded-xl" />
      ) : visible.length === 0 ? (
        <div className="card-elevated rounded-xl p-10 text-center text-sm text-[var(--fg-muted)]">
          No verification requests match this view.
        </div>
      ) : (
        <div className="card-elevated rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-[var(--bg-subtle)] border-b border-[var(--border)]">
                <tr>
                  <th scope="col" className="w-10 px-4 py-3">
                    <span className="sr-only">Select</span>
                  </th>
                  <th scope="col" className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)]">
                    Wallet & Role
                  </th>
                  <th scope="col" className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)]">
                    Public Proof
                  </th>
                  <th scope="col" className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)]">
                    Status
                  </th>
                  <th scope="col" className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)] text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {visible.map((item) => (
                  <tr
                    key={item.entityKey}
                    className={cn(
                      "hover:bg-[var(--surface-2)]",
                      !item.isLatest && "opacity-65"
                    )}
                  >
                    <td className="px-4 py-3.5">
                      {item.status === "pending" && item.isLatest && (
                        <input
                          type="checkbox"
                          aria-label={`Select ${item.walletAddress}`}
                          checked={selectedIds.includes(item.entityKey)}
                          onChange={() => toggleSelect(item.entityKey)}
                        />
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <AddressChip value={item.walletAddress} linkToProfile />
                      <div className="mt-1.5 flex items-center gap-1.5">
                        <Badge color={getRoleColor(item.role)}>
                          {getRoleLabel(item.role)}
                        </Badge>
                        <span className="text-xs font-mono text-[var(--fg-subtle)]">
                          {item.durationDays}d
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 max-w-sm">
                      <p className="text-xs text-[var(--fg)] line-clamp-2 break-words">
                        {item.proof}
                      </p>
                      {item.ipfsHash && getIPFSUrl(item.ipfsHash) && (
                        <a
                          href={getIPFSUrl(item.ipfsHash)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)] dark:text-[var(--signal)] hover:underline"
                        >
                          IPFS Document
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      )}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <Badge
                        color={
                          item.status === "verified"
                            ? "green"
                            : item.status === "pending"
                            ? "yellow"
                            : "red"
                        }
                      >
                        {item.status}
                      </Badge>
                      {!item.isLatest && (
                        <span className="block text-[11px] text-[var(--fg-subtle)] mt-1">
                          Superseded
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openModal(item, "inspect")}
                        >
                          Inspect
                        </Button>
                        {item.status === "pending" && item.isLatest && (
                          <>
                            <Button
                              variant="signal"
                              size="sm"
                              disabled={isWrongNetwork}
                              onClick={() => openModal(item, "verify")}
                            >
                              Verify
                            </Button>
                            <Button
                              variant="danger"
                              size="sm"
                              disabled={isWrongNetwork}
                              onClick={() => openModal(item, "reject")}
                            >
                              Reject
                            </Button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        isOpen={Boolean(inspectItem)}
        onClose={() => !submitting && setInspectItem(null)}
        preventClose={submitting}
        title={
          modalAction === "verify"
            ? "Approve Role Verification"
            : modalAction === "reject"
            ? "Reject Verification Request"
            : "Request Details"
        }
        maxWidthClass="max-w-lg"
        footer={
          modalAction === "inspect" ? (
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setInspectItem(null)}>
                Close
              </Button>
            </div>
          ) : (
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                disabled={submitting}
                onClick={() => setInspectItem(null)}
              >
                Cancel
              </Button>
              <Button
                variant={modalAction === "verify" ? "primary" : "danger"}
                loading={submitting}
                disabled={!reason.trim() || !walletClient || isWrongNetwork}
                onClick={handleConfirmDecision}
              >
                {modalAction === "verify"
                  ? "Sign & Approve"
                  : "Sign & Reject"}
              </Button>
            </div>
          )
        }
      >
        {inspectItem && (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <AddressChip value={inspectItem.walletAddress} full linkToProfile />
              <Badge color={getRoleColor(inspectItem.role)}>
                {getRoleLabel(inspectItem.role)}
              </Badge>
            </div>

            <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)] mb-1">
                Submitted Proof ({inspectItem.proofType})
              </p>
              <p className="text-sm text-[var(--fg)] break-words whitespace-pre-wrap">
                {inspectItem.proof}
              </p>
              {inspectItem.ipfsHash && getIPFSUrl(inspectItem.ipfsHash) && (
                <a
                  href={getIPFSUrl(inspectItem.ipfsHash)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)] dark:text-[var(--signal)] hover:underline"
                >
                  Open IPFS Document
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              )}
            </div>

            {inspectItem.decision && modalAction === "inspect" && (
              <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)] mb-1">
                  Recorded Decision ({inspectItem.decision.status})
                </p>
                <p className="text-sm">{inspectItem.decision.reason}</p>
                <p className="mt-2 text-xs text-[var(--fg-subtle)]">
                  By {inspectItem.decision.verifierAddr} ·{" "}
                  {new Date(inspectItem.decision.timestamp).toLocaleString()}
                </p>
              </div>
            )}

            {modalAction !== "inspect" && (
              <>
                {modalAction === "verify" && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="verify-duration"
                        className="block text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)] mb-1"
                      >
                        Duration (days)
                      </label>
                      <input
                        id="verify-duration"
                        type="number"
                        min={30}
                        max={MAX_EXPIRY_DAYS}
                        value={durationDays}
                        onChange={(e) =>
                          setDurationDays(
                            Math.min(
                              MAX_EXPIRY_DAYS,
                              Math.max(30, Number(e.target.value) || 30)
                            )
                          )
                        }
                        className="w-full h-9 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 text-sm"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="verify-tier"
                        className="block text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)] mb-1"
                      >
                        Verification Tier
                      </label>
                      <input
                        id="verify-tier"
                        type="text"
                        value={tier}
                        onChange={(e) => setTier(e.target.value)}
                        className="w-full h-9 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 text-sm"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="verify-reason"
                    className="block text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)] mb-1"
                  >
                    Decision Reason *
                  </label>
                  <textarea
                    id="verify-reason"
                    rows={3}
                    disabled={submitting}
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Document what evidence you checked…"
                    className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3 text-sm"
                  />
                </div>
              </>
            )}
          </div>
        )}
      </Modal>
    </VerifierShell>
  );
}
