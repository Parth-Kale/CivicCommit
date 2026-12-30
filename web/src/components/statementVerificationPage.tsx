'use client';

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useAccount } from "wagmi";
import { Check, Search, TrendingUp, X } from "lucide-react";
import VerifierShell from "@/components/verifier/VerifierShell";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Alert from "@/components/ui/Alert";
import Modal from "@/components/ui/Modal";
import AddressChip from "@/components/ui/AddressChip";
import { Skeleton } from "@/components/ui/Skeleton";
import { useArkivClient } from "@/hooks/useArkivClient";
import {
  useEnrichedStatementsQuery,
  useInvalidateArkiv,
} from "@/hooks/useArkivQueries";
import {
  batchCreateStatementVerifications,
  computeVerificationDurationDays,
  createPromiseUpdate,
  createStatementVerification,
  type StatementRecord,
} from "@/lib/arkiv-operations";
import { canVerifyStatement } from "@/lib/permissions";
import {
  PROMISE_OUTCOMES,
  getCategoryLabel,
  getOutcomeConfig,
  getRoleColor,
  getRoleLabel,
  type PromiseOutcomeId,
} from "@/lib/roles";
import { cn } from "@/lib/utils";

export default function StatementVerificationPage() {
  const { address } = useAccount();
  const { walletClient, isWrongNetwork } = useArkivClient();
  const invalidateArkiv = useInvalidateArkiv();
  const { data, isLoading, isFetching, error, refetch } =
    useEnrichedStatementsQuery();

  const [tab, setTab] = useState<"pending" | "verified" | "rejected" | "all">(
    "pending"
  );
  const [search, setSearch] = useState("");
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);

  const [activeStmt, setActiveStmt] = useState<StatementRecord | null>(null);
  const [modalMode, setModalMode] = useState<
    "verify" | "reject" | "outcome" | "inspect"
  >("inspect");
  const [reason, setReason] = useState("");
  const [outcomeChoice, setOutcomeChoice] =
    useState<PromiseOutcomeId>("in_progress");
  const [outcomeUrl, setOutcomeUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [txFeedback, setTxFeedback] = useState<{
    type: "success" | "error";
    title: string;
    message: string;
  } | null>(null);

  const statements = useMemo(() => data?.statements || [], [data?.statements]);

  const counts = useMemo(
    () => ({
      all: statements.length,
      pending: statements.filter((s) => s.verificationStatus === "pending")
        .length,
      verified: statements.filter((s) => s.verificationStatus === "verified")
        .length,
      rejected: statements.filter((s) => s.verificationStatus === "rejected")
        .length,
    }),
    [statements]
  );

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return statements
      .filter((s) => {
        if (tab !== "all" && s.verificationStatus !== tab) return false;
        if (q) {
          return (
            s.content.toLowerCase().includes(q) ||
            s.author.toLowerCase().includes(q) ||
            s.submitterAddr.toLowerCase().includes(q) ||
            s.role.toLowerCase().includes(q) ||
            s.category.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => b.timestamp - a.timestamp);
  }, [statements, tab, search]);

  const openModal = (
    stmt: StatementRecord,
    mode: "verify" | "reject" | "outcome" | "inspect"
  ) => {
    setActiveStmt(stmt);
    setModalMode(mode);
    setReason(
      mode === "verify"
        ? "Statement verified against public record and author identity."
        : ""
    );
    setOutcomeChoice("in_progress");
    setOutcomeUrl("");
  };

  const handleConfirm = async () => {
    if (!walletClient || isWrongNetwork || !activeStmt || modalMode === "inspect")
      return;
    if (!reason.trim()) return;

    setSubmitting(true);
    setTxFeedback(null);
    try {
      if (modalMode === "outcome") {
        await createPromiseUpdate(walletClient, {
          statementEntityKey: activeStmt.entityKey,
          outcome: outcomeChoice,
          evidenceNote: reason.trim(),
          evidenceUrl: outcomeUrl.trim() || undefined,
          durationDays: computeVerificationDurationDays(activeStmt.expiresAtMs),
        });
        setTxFeedback({
          type: "success",
          title: "Outcome Update Published",
          message: `Recorded "${outcomeChoice}" on the commitment timeline.`,
        });
      } else {
        await createStatementVerification(walletClient, {
          statementEntityKey: activeStmt.entityKey,
          submitterAddr: activeStmt.submitterAddr,
          status: modalMode === "verify" ? "verified" : "rejected",
          reason: reason.trim(),
          durationDays: computeVerificationDurationDays(activeStmt.expiresAtMs),
        });
        setTxFeedback({
          type: "success",
          title:
            modalMode === "verify"
              ? "Statement Verified"
              : "Statement Rejected",
          message: "Verification decision recorded on Arkiv Rabdi.",
        });
      }
      setActiveStmt(null);
      await invalidateArkiv();
    } catch (err) {
      setTxFeedback({
        type: "error",
        title: "Transaction failed",
        message: err instanceof Error ? err.message : "Could not submit tx.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleBatch = async (status: "verified" | "rejected") => {
    if (!walletClient || isWrongNetwork || selectedKeys.length === 0) return;
    const targets = statements.filter(
      (s) =>
        selectedKeys.includes(s.entityKey) &&
        s.verificationStatus === "pending" &&
        canVerifyStatement(address, s.submitterAddr)
    );
    if (targets.length === 0) return;

    setSubmitting(true);
    setTxFeedback(null);
    try {
      await batchCreateStatementVerifications(
        walletClient,
        targets.map((t) => ({
          statementEntityKey: t.entityKey,
          submitterAddr: t.submitterAddr,
          status,
          reason:
            status === "verified"
              ? "Batch validated against author record."
              : "Batch rejected due to insufficient substantiation.",
          durationDays: computeVerificationDurationDays(t.expiresAtMs),
        }))
      );
      setSelectedKeys([]);
      setTxFeedback({
        type: "success",
        title: `Batch ${status === "verified" ? "Verified" : "Rejected"}`,
        message: `Processed ${targets.length} statement(s) in one transaction.`,
      });
      await invalidateArkiv();
    } catch (err) {
      setTxFeedback({
        type: "error",
        title: "Batch failed",
        message: err instanceof Error ? err.message : "Batch transaction failed.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const toggleSelect = (key: string) =>
    setSelectedKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );

  return (
    <VerifierShell
      title="Statement Queue"
      description="Validate statement authenticity and record evidence-backed promise outcome updates. Self-verification is strictly blocked."
      onRefresh={() => refetch()}
      isRefreshing={isFetching && !isLoading}
    >
      {txFeedback && (
        <Alert
          type={txFeedback.type}
          title={txFeedback.title}
          message={txFeedback.message}
          className="mb-5"
        />
      )}

      {error && (
        <Alert
          type="error"
          title="Could not load statements"
          message={error instanceof Error ? error.message : "Arkiv RPC error."}
          action={{ label: "Retry", onClick: () => refetch() }}
          className="mb-5"
        />
      )}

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
                  setSelectedKeys([]);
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
              aria-label="Search statements"
              placeholder="Search text, author, wallet, category…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full h-9 rounded-lg border border-[var(--border)] bg-[var(--bg)] pl-9 pr-3 text-sm"
            />
          </div>
        </div>

        {selectedKeys.length > 0 && (
          <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-[var(--border)] text-xs">
            <span className="font-semibold">{selectedKeys.length} selected</span>
            <Button
              variant="signal"
              size="sm"
              loading={submitting}
              disabled={isWrongNetwork}
              onClick={() => handleBatch("verified")}
            >
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              Batch Verify
            </Button>
            <Button
              variant="danger"
              size="sm"
              loading={submitting}
              disabled={isWrongNetwork}
              onClick={() => handleBatch("rejected")}
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Batch Reject
            </Button>
          </div>
        )}
      </div>

      {isLoading && !data ? (
        <Skeleton className="h-48 w-full rounded-xl" />
      ) : visible.length === 0 ? (
        <div className="card-elevated rounded-xl p-10 text-center text-sm text-[var(--fg-muted)]">
          No statements match this filter.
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
                    Statement
                  </th>
                  <th scope="col" className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)]">
                    Author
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
                {visible.map((stmt) => {
                  const isSelf = !canVerifyStatement(address, stmt.submitterAddr);
                  const isExpired =
                    stmt.expiresAtMs !== undefined &&
                    stmt.expiresAtMs <= Date.now();
                  const outcome = stmt.latestOutcome
                    ? getOutcomeConfig(stmt.latestOutcome.outcome)
                    : null;
                  return (
                    <tr key={stmt.entityKey} className="hover:bg-[var(--surface-2)]">
                      <td className="px-4 py-3.5">
                        {stmt.verificationStatus === "pending" && !isSelf && (
                          <input
                            type="checkbox"
                            aria-label={`Select statement by ${stmt.author}`}
                            checked={selectedKeys.includes(stmt.entityKey)}
                            onChange={() => toggleSelect(stmt.entityKey)}
                          />
                        )}
                      </td>
                      <td className="px-4 py-3.5 max-w-md">
                        <p className="text-sm text-[var(--fg)] line-clamp-2">
                          {stmt.content}
                        </p>
                        <p className="mt-1 text-xs text-[var(--fg-subtle)]">
                          {getCategoryLabel(stmt.category)} ·{" "}
                          {new Date(stmt.timestamp).toLocaleDateString()}
                          {isExpired && (
                            <span className="ml-2 font-semibold text-red-700 dark:text-red-400">
                              Expired
                            </span>
                          )}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <p className="text-sm font-semibold">{stmt.author}</p>
                        <div className="flex items-center gap-1.5 mt-1">
                          <Badge color={getRoleColor(stmt.role)}>
                            {getRoleLabel(stmt.role)}
                          </Badge>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="flex flex-col items-start gap-1">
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
                            <Badge color={outcome.color}>{outcome.label}</Badge>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap text-right">
                        <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openModal(stmt, "inspect")}
                          >
                            Inspect
                          </Button>
                          {stmt.verificationStatus === "pending" &&
                            (isSelf ? (
                              <Badge color="gray">Self-review blocked</Badge>
                            ) : (
                              <>
                                <Button
                                  variant="signal"
                                  size="sm"
                                  disabled={isWrongNetwork}
                                  onClick={() => openModal(stmt, "verify")}
                                >
                                  Verify
                                </Button>
                                <Button
                                  variant="danger"
                                  size="sm"
                                  disabled={isWrongNetwork}
                                  onClick={() => openModal(stmt, "reject")}
                                >
                                  Reject
                                </Button>
                              </>
                            ))}
                          {stmt.verificationStatus === "verified" && (
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={isWrongNetwork}
                              onClick={() => openModal(stmt, "outcome")}
                            >
                              <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
                              Outcome
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        isOpen={Boolean(activeStmt)}
        onClose={() => !submitting && setActiveStmt(null)}
        preventClose={submitting}
        title={
          modalMode === "verify"
            ? "Verify Statement"
            : modalMode === "reject"
            ? "Reject Statement"
            : modalMode === "outcome"
            ? "Record Promise Outcome"
            : "Statement Details"
        }
        maxWidthClass="max-w-lg"
        footer={
          modalMode === "inspect" ? (
            <div className="flex justify-between items-center">
              {activeStmt && (
                <Link
                  href={`/statement/${activeStmt.entityKey}`}
                  className="text-xs font-semibold text-[var(--accent)] dark:text-[var(--signal)] hover:underline"
                >
                  Open Full Record & QR →
                </Link>
              )}
              <Button variant="outline" onClick={() => setActiveStmt(null)}>
                Close
              </Button>
            </div>
          ) : (
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                disabled={submitting}
                onClick={() => setActiveStmt(null)}
              >
                Cancel
              </Button>
              <Button
                variant={modalMode === "reject" ? "danger" : "primary"}
                loading={submitting}
                disabled={!reason.trim() || !walletClient || isWrongNetwork}
                onClick={handleConfirm}
              >
                Sign & Submit
              </Button>
            </div>
          )
        }
      >
        {activeStmt && (
          <div className="space-y-4 text-sm">
            <blockquote className="rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-4 text-[var(--fg)] whitespace-pre-wrap">
              {activeStmt.content}
            </blockquote>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold">{activeStmt.author}</span>
              <AddressChip value={activeStmt.submitterAddr} linkToProfile />
            </div>

            {modalMode === "outcome" && (
              <>
                <div className="grid grid-cols-2 gap-2">
                  {PROMISE_OUTCOMES.map((o) => (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => setOutcomeChoice(o.id)}
                      className={cn(
                        "rounded-lg border p-2.5 text-left cursor-pointer",
                        outcomeChoice === o.id
                          ? "border-[var(--accent)] dark:border-[var(--signal)] bg-[var(--surface-2)]"
                          : "border-[var(--border)]"
                      )}
                    >
                      <span className="block text-xs font-semibold">
                        {o.label}
                      </span>
                    </button>
                  ))}
                </div>
                <div>
                  <label
                    htmlFor="sv-outcome-url"
                    className="block text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)] mb-1"
                  >
                    Source URL (Optional)
                  </label>
                  <input
                    id="sv-outcome-url"
                    type="url"
                    disabled={submitting}
                    value={outcomeUrl}
                    onChange={(e) => setOutcomeUrl(e.target.value)}
                    placeholder="https://…"
                    className="w-full h-9 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 text-sm"
                  />
                </div>
              </>
            )}

            {modalMode !== "inspect" && (
              <div>
                <label
                  htmlFor="sv-reason"
                  className="block text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)] mb-1"
                >
                  {modalMode === "outcome"
                    ? "Evidence Summary *"
                    : "Decision Reason *"}
                </label>
                <textarea
                  id="sv-reason"
                  rows={3}
                  disabled={submitting}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Provide clear, verifiable rationale…"
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3 text-sm"
                />
              </div>
            )}
          </div>
        )}
      </Modal>
    </VerifierShell>
  );
}
