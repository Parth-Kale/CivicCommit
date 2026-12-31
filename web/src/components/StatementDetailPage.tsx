'use client';

import React, { useMemo, useState } from "react";
import Link from "next/link";
import encodeQR from "qr";
import {
  ArrowLeft,
  Clock,
  Download,
  ExternalLink,
  GitBranch,
  Lock,
  RefreshCw,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import { useAccount } from "wagmi";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Alert from "@/components/ui/Alert";
import AddressChip from "@/components/ui/AddressChip";
import CopyButton from "@/components/ui/CopyButton";
import { InkStamp } from "@/components/ui/Editorial";
import Modal from "@/components/ui/Modal";
import { Skeleton } from "@/components/ui/Skeleton";
import { useArkivClient } from "@/hooks/useArkivClient";
import {
  useInvalidateArkiv,
  useStatementDetailQuery,
} from "@/hooks/useArkivQueries";
import { useVerificationStatus } from "@/hooks/useVerificationStatus";
import {
  createPromiseUpdate,
  extendRecordExpiry,
} from "@/lib/arkiv-operations";
import { getIPFSUrl } from "@/lib/ipfs";
import {
  MAX_EXPIRY_DAYS,
  PROMISE_OUTCOMES,
  getCategoryLabel,
  getOutcomeConfig,
  getRoleColor,
  getRoleLabel,
  type PromiseOutcomeId,
} from "@/lib/roles";

export default function StatementDetailPage({
  entityKey,
}: {
  entityKey: string;
}) {
  const { isConnected } = useAccount();
  const { walletClient, isWrongNetwork } = useArkivClient();
  const { canAccessStatementQueue } = useVerificationStatus();
  const invalidateArkiv = useInvalidateArkiv();
  const { data, isLoading, error, refetch } =
    useStatementDetailQuery(entityKey);

  const [extending, setExtending] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    title: string;
    text: string;
  } | null>(null);

  // Outcome update modal state (for authorized verifiers)
  const [outcomeModalOpen, setOutcomeModalOpen] = useState(false);
  const [outcomeChoice, setOutcomeChoice] =
    useState<PromiseOutcomeId>("in_progress");
  const [outcomeNote, setOutcomeNote] = useState("");
  const [outcomeUrl, setOutcomeUrl] = useState("");
  const [savingOutcome, setSavingOutcome] = useState(false);

  const shareUrl = useMemo(() => {
    if (typeof window === "undefined") {
      return `https://civiccommit.app/statement/${entityKey}`;
    }
    return `${window.location.origin}/statement/${entityKey}`;
  }, [entityKey]);

  const qrSvg = useMemo(() => {
    try {
      return encodeQR(shareUrl, "svg", { ecc: "medium", border: 2 });
    } catch {
      return "";
    }
  }, [shareUrl]);

  const statement = data?.statement;
  const verifications = data?.verifications || [];
  const outcomes = data?.outcomes || [];
  const amendments = data?.amendments || [];
  const parentStatement = data?.parentStatement;

  const handleExtend = async () => {
    if (!walletClient || isWrongNetwork || !statement) return;
    setExtending(true);
    setFeedback(null);
    try {
      const res = await extendRecordExpiry(
        walletClient,
        statement.entityKey,
        MAX_EXPIRY_DAYS
      );
      setFeedback({
        type: "success",
        title: "Preservation Extended",
        text: `Statement now expires at block ${res.expiresAt.toLocaleString()}.`,
      });
      await invalidateArkiv();
    } catch (err) {
      setFeedback({
        type: "error",
        title: "Extension Failed",
        text: err instanceof Error ? err.message : "Transaction failed.",
      });
    } finally {
      setExtending(false);
    }
  };

  const handleSaveOutcome = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!walletClient || isWrongNetwork || !statement || !outcomeNote.trim()) {
      return;
    }
    setSavingOutcome(true);
    setFeedback(null);
    try {
      await createPromiseUpdate(walletClient, {
        statementEntityKey: statement.entityKey,
        outcome: outcomeChoice,
        evidenceNote: outcomeNote,
        evidenceUrl: outcomeUrl.trim() || undefined,
      });
      setOutcomeModalOpen(false);
      setOutcomeNote("");
      setOutcomeUrl("");
      setFeedback({
        type: "success",
        title: "Outcome Recorded On-Chain",
        text: "Your evidence-backed promise update is now visible on the timeline.",
      });
      await invalidateArkiv();
    } catch (err) {
      setFeedback({
        type: "error",
        title: "Failed to record outcome",
        text: err instanceof Error ? err.message : "Transaction failed.",
      });
    } finally {
      setSavingOutcome(false);
    }
  };

  const handleDownloadCitation = () => {
    if (!statement) return;
    const md = [
      `# CivicCommit Record`,
      ``,
      `> ${statement.content}`,
      ``,
      `- **Author**: ${statement.author} (${getRoleLabel(statement.role)})`,
      `- **Submitter Wallet**: \`${statement.submitterAddr}\``,
      `- **Category**: ${getCategoryLabel(statement.category)}`,
      statement.jurisdiction
        ? `- **Jurisdiction**: ${statement.jurisdiction}`
        : null,
      `- **Verification Status**: ${statement.verificationStatus.toUpperCase()}`,
      statement.latestOutcome
        ? `- **Latest Outcome**: ${getOutcomeConfig(statement.latestOutcome.outcome)?.label}`
        : null,
      `- **Published**: ${new Date(statement.timestamp).toISOString()}`,
      `- **Arkiv Entity Key**: \`${statement.entityKey}\``,
      `- **Permalink**: ${shareUrl}`,
    ]
      .filter(Boolean)
      .join("\n");

    const blob = new Blob([md], { type: "text/markdown;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `civiccommit-${statement.entityKey.slice(0, 10)}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--fg)] overflow-x-clip">
      <Navigation />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-10">
        <div className="mb-6">
          <Link
            href="/public-directory"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--fg-muted)] hover:text-[var(--fg)]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Public Directory
          </Link>
        </div>

        {feedback && (
          <Alert
            type={feedback.type}
            title={feedback.title}
            message={feedback.text}
            className="mb-6"
          />
        )}

        {isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-48 w-full rounded-xl" />
            <Skeleton className="h-32 w-full rounded-xl" />
          </div>
        ) : error ? (
          <Alert
            type="error"
            title="Failed to load commitment"
            message={
              error instanceof Error ? error.message : "Arkiv RPC error."
            }
            action={{ label: "Retry", onClick: () => refetch() }}
          />
        ) : !statement ? (
          <Alert
            type="warning"
            title="Statement not found"
            message="This Arkiv entity may have expired, been deleted by its owner, or belongs to an invalid entity key."
            action={{ label: "Browse Directory", href: "/public-directory" }}
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Main Column */}
            <div className="lg:col-span-8 space-y-6">
              <article className="card-elevated rounded-xl p-6 sm:p-8">
                <div className="flex flex-wrap items-center gap-2.5 mb-5">
                  <Badge color={getRoleColor(statement.role)}>
                    {getRoleLabel(statement.role)}
                  </Badge>
                  <InkStamp
                    status={statement.verificationStatus}
                    label={
                      statement.verificationStatus === "verified"
                        ? "Verified"
                        : statement.verificationStatus === "rejected"
                        ? "Rejected"
                        : "Pending Review"
                    }
                    tilt="-2deg"
                  />
                  {statement.latestOutcome && (
                    <InkStamp
                      status={statement.latestOutcome.outcome}
                      label={
                        getOutcomeConfig(statement.latestOutcome.outcome)?.label
                      }
                      tilt="1.5deg"
                    />
                  )}
                  <span className="font-mono text-[11px] text-[var(--fg-subtle)]">
                    {getCategoryLabel(statement.category)}
                    {statement.jurisdiction
                      ? ` · ${statement.jurisdiction}`
                      : ""}
                  </span>
                </div>

                <h1 className="font-display text-2xl sm:text-3xl font-semibold leading-snug text-[var(--fg)] whitespace-pre-wrap">
                  “{statement.content}”
                </h1>

                <div className="mt-6 pt-5 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-base font-semibold text-[var(--fg)]">
                      {statement.author}
                    </p>
                    <AddressChip
                      value={statement.submitterAddr}
                      linkToProfile
                      className="mt-1"
                    />
                  </div>
                  <p className="text-xs font-mono text-[var(--fg-subtle)]">
                    Published {new Date(statement.timestamp).toLocaleString()}
                  </p>
                </div>

                {statement.evidenceUrl && (
                  <div className="mt-5 rounded-[2px] border border-[var(--border)] bg-[var(--bg-subtle)] p-4 space-y-2.5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <span className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--accent)] dark:text-[var(--signal)]">
                          Linked Source Evidence
                          {statement.evidenceMeta?.siteName
                            ? ` · ${statement.evidenceMeta.siteName}`
                            : ""}
                        </span>
                        <p className="font-display text-lg font-semibold text-[var(--fg)] mt-0.5">
                          {statement.evidenceMeta?.title || statement.evidenceUrl}
                        </p>
                      </div>
                      <Button
                        href={statement.evidenceUrl}
                        external
                        variant="outline"
                        size="sm"
                      >
                        Open Source
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                    </div>
                    {statement.evidenceMeta?.description && (
                      <p className="text-sm text-[var(--fg-muted)] leading-relaxed">
                        {statement.evidenceMeta.description}
                      </p>
                    )}
                    {statement.evidenceMeta?.highlights &&
                      statement.evidenceMeta.highlights.length > 0 && (
                        <ul className="list-disc list-inside space-y-1 text-xs text-[var(--fg)] pt-2 border-t border-dashed border-[var(--border)] leading-relaxed">
                          {statement.evidenceMeta.highlights.map((pt, i) => (
                            <li key={i}>{pt}</li>
                          ))}
                        </ul>
                      )}
                  </div>
                )}

                {statement.ipfsHash && getIPFSUrl(statement.ipfsHash) && (
                  <div className="mt-5 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <span className="block text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)]">
                        Supporting IPFS Document
                      </span>
                      <span className="font-mono text-xs text-[var(--fg)] break-all">
                        {statement.ipfsHash}
                      </span>
                    </div>
                    <Button
                      href={getIPFSUrl(statement.ipfsHash)}
                      external
                      variant="outline"
                      size="sm"
                    >
                      Open Evidence
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                  </div>
                )}

                <div className="mt-6 flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleDownloadCitation}
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    Export Citation (.md)
                  </Button>
                  <Button
                    href={`/submit?amend=${statement.entityKey}`}
                    variant="outline"
                    size="sm"
                  >
                    <GitBranch className="h-3.5 w-3.5" aria-hidden="true" />
                    Publish Amendment
                  </Button>
                  {canAccessStatementQueue && (
                    <Button
                      variant="signal"
                      size="sm"
                      onClick={() => setOutcomeModalOpen(true)}
                    >
                      <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
                      Record Outcome Update
                    </Button>
                  )}
                </div>
              </article>

              {/* Parent Amendment Banner */}
              {parentStatement && (
                <div className="card-elevated rounded-xl p-5 border-l-4 border-l-[var(--accent)]">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)] mb-1">
                    Amendment of Original Statement
                  </p>
                  <p className="text-sm text-[var(--fg-muted)] line-clamp-2 mb-2">
                    {parentStatement.content}
                  </p>
                  <Link
                    href={`/statement/${parentStatement.entityKey}`}
                    className="text-xs font-semibold text-[var(--accent)] dark:text-[var(--signal)] hover:underline"
                  >
                    View original record →
                  </Link>
                </div>
              )}

              {/* Verification Provenance */}
              <section className="card-elevated rounded-xl p-6">
                <div className="flex items-center gap-2 mb-4">
                  <ShieldCheck
                    className="h-5 w-5 text-[var(--signal)]"
                    aria-hidden="true"
                  />
                  <h2 className="font-display text-2xl font-semibold">
                    Verification Provenance
                  </h2>
                </div>
                {verifications.length === 0 ? (
                  <p className="text-sm text-[var(--fg-muted)]">
                    No trusted verifier has reviewed this commitment yet.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {verifications.map((v) => (
                      <div
                        key={v.entityKey}
                        className="rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                          <div className="flex items-center gap-2">
                            <Badge
                              color={v.status === "verified" ? "green" : "red"}
                            >
                              {v.status === "verified"
                                ? "Verified"
                                : "Rejected"}
                            </Badge>
                            <AddressChip value={v.verifierAddr} linkToProfile />
                          </div>
                          <span className="text-xs font-mono text-[var(--fg-subtle)]">
                            {new Date(v.timestamp).toLocaleString()}
                          </span>
                        </div>
                        <p className="text-sm text-[var(--fg)] leading-relaxed">
                          {v.reason}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Promise Outcome Timeline */}
              <section className="card-elevated rounded-xl p-6">
                <div className="flex items-center justify-between gap-3 mb-4">
                  <div className="flex items-center gap-2">
                    <TrendingUp
                      className="h-5 w-5 text-[var(--accent)] dark:text-[var(--signal)]"
                      aria-hidden="true"
                    />
                    <h2 className="font-display text-2xl font-semibold">
                      Outcome Timeline
                    </h2>
                  </div>
                  {canAccessStatementQueue && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setOutcomeModalOpen(true)}
                    >
                      + Add Update
                    </Button>
                  )}
                </div>
                {outcomes.length === 0 ? (
                  <p className="text-sm text-[var(--fg-muted)]">
                    No follow-through outcome updates have been recorded yet.
                  </p>
                ) : (
                  <ol className="space-y-3">
                    {outcomes.map((o) => {
                      const cfg = getOutcomeConfig(o.outcome);
                      return (
                        <li
                          key={o.entityKey}
                          className="rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-4"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                            <div className="flex items-center gap-2">
                              <Badge color={cfg?.color || "blue"}>
                                {cfg?.label || o.outcome}
                              </Badge>
                              <AddressChip
                                value={o.verifierAddr}
                                linkToProfile
                                showExplorer={false}
                              />
                            </div>
                            <span className="text-xs font-mono text-[var(--fg-subtle)]">
                              {new Date(o.timestamp).toLocaleString()}
                            </span>
                          </div>
                          <p className="text-sm text-[var(--fg)] leading-relaxed">
                            {o.evidenceNote}
                          </p>
                          {o.evidenceUrl && (
                            <a
                              href={o.evidenceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)] dark:text-[var(--signal)] hover:underline"
                            >
                              Supporting Evidence Link
                              <ExternalLink className="h-3 w-3" aria-hidden="true" />
                            </a>
                          )}
                        </li>
                      );
                    })}
                  </ol>
                )}
              </section>

              {/* Amendments */}
              {amendments.length > 0 && (
                <section className="card-elevated rounded-xl p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <GitBranch className="h-5 w-5 text-[var(--fg-muted)]" aria-hidden="true" />
                    <h2 className="font-display text-2xl font-semibold">
                      Linked Amendments ({amendments.length})
                    </h2>
                  </div>
                  <div className="space-y-3">
                    {amendments.map((a) => (
                      <Link
                        key={a.entityKey}
                        href={`/statement/${a.entityKey}`}
                        className="block rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-4 hover:border-[var(--border-strong)] dark:hover:border-[var(--signal-line)] transition-colors"
                      >
                        <p className="text-sm text-[var(--fg)] line-clamp-2">
                          {a.content}
                        </p>
                        <p className="mt-1.5 text-xs font-mono text-[var(--fg-subtle)]">
                          By {a.author} ·{" "}
                          {new Date(a.timestamp).toLocaleDateString()}
                        </p>
                      </Link>
                    ))}
                  </div>
                </section>
              )}
            </div>

            {/* Sidebar: QR Code & Preservation */}
            <aside className="lg:col-span-4 space-y-5">
              <div className="card-elevated card-signal rounded-xl p-6 text-center">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)] mb-4">
                  Shareable Proof QR
                </h2>
                {qrSvg && (
                  <div
                    className="mx-auto w-44 h-44 bg-white p-2 rounded-lg border border-[var(--border)] [&>svg]:w-full [&>svg]:h-full"
                    dangerouslySetInnerHTML={{ __html: qrSvg }}
                  />
                )}
                <p className="mt-3 text-xs text-[var(--fg-muted)]">
                  Scan to verify this exact Arkiv entity on-chain.
                </p>
                <div className="mt-4 flex justify-center">
                  <CopyButton value={shareUrl} label="Copy Permalink" size="sm" />
                </div>
              </div>

              <div className="card-elevated rounded-xl p-6 space-y-4">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)]">
                  On-Chain Metadata
                </h2>
                <div className="space-y-3 text-xs">
                  <div>
                    <span className="block text-[var(--fg-subtle)] mb-1">
                      Entity Key
                    </span>
                    <AddressChip value={statement.entityKey} type="entity" full />
                  </div>
                  <div>
                    <span className="block text-[var(--fg-subtle)] mb-1">
                      Entity Owner
                    </span>
                    <AddressChip value={statement.owner} linkToProfile />
                  </div>
                  <div className="flex justify-between pt-2 border-t border-[var(--border)]">
                    <span className="text-[var(--fg-subtle)]">Created Block</span>
                    <span className="font-mono text-[var(--fg)]">
                      {statement.createdAtBlock.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--fg-subtle)]">Expiry Block</span>
                    <span className="font-mono text-[var(--fg)]">
                      {statement.expiresAtBlock.toLocaleString()}
                    </span>
                  </div>
                  {statement.expiresAtMs && (
                    <div className="flex justify-between">
                      <span className="text-[var(--fg-subtle)]">Est. Expiry</span>
                      <span className="font-mono text-[var(--fg)]">
                        {new Date(statement.expiresAtMs).toLocaleDateString()}
                      </span>
                    </div>
                  )}
                  <div className="flex flex-wrap gap-1.5 pt-2 border-t border-[var(--border)]">
                    {statement.creationFlags.readonly && (
                      <span className="inline-flex items-center gap-1 rounded bg-[var(--surface-2)] border border-[var(--border)] px-2 py-0.5 font-mono">
                        <Lock className="h-3 w-3" aria-hidden="true" />
                        readonly
                      </span>
                    )}
                    {statement.creationFlags.permissionlessExtension && (
                      <span className="inline-flex items-center gap-1 rounded bg-[var(--signal-soft)] text-[var(--signal)] border border-[var(--signal-line)] px-2 py-0.5 font-mono">
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        extensible
                      </span>
                    )}
                  </div>
                </div>

                {statement.creationFlags.permissionlessExtension && (
                  <div className="pt-3 border-t border-[var(--border)]">
                    <p className="text-xs text-[var(--fg-muted)] mb-3">
                      Anyone can sponsor a 182-day preservation extension on Arkiv
                      Rabdi. Content remains locked read-only.
                    </p>
                    <Button
                      variant="signal"
                      size="sm"
                      className="w-full"
                      disabled={!isConnected || isWrongNetwork}
                      loading={extending}
                      onClick={handleExtend}
                    >
                      <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                      {!isConnected
                        ? "Connect Wallet to Extend"
                        : isWrongNetwork
                        ? "Switch to Rabdi"
                        : "Sponsor Extension (+182d)"}
                    </Button>
                  </div>
                )}
              </div>
            </aside>
          </div>
        )}
      </main>

      <Footer />

      <Modal
        isOpen={outcomeModalOpen}
        onClose={() => !savingOutcome && setOutcomeModalOpen(false)}
        preventClose={savingOutcome}
        title="Record Promise Outcome Update"
        subtitle="Append an immutable, evidence-backed progress update to this commitment."
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleSaveOutcome} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)] mb-2">
              Outcome Status
            </label>
            <div className="grid grid-cols-2 gap-2">
              {PROMISE_OUTCOMES.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => setOutcomeChoice(o.id)}
                  className={`rounded-lg border p-3 text-left cursor-pointer transition-colors ${
                    outcomeChoice === o.id
                      ? "border-[var(--accent)] dark:border-[var(--signal)] bg-[var(--surface-2)]"
                      : "border-[var(--border)] hover:border-[var(--border-strong)]"
                  }`}
                >
                  <span className="block text-sm font-semibold">{o.label}</span>
                  <span className="block text-[11px] text-[var(--fg-subtle)] mt-0.5 line-clamp-2">
                    {o.description}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="outcome-note"
              className="block text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)] mb-1.5"
            >
              Evidence Summary *
            </label>
            <textarea
              id="outcome-note"
              rows={4}
              required
              value={outcomeNote}
              onChange={(e) => setOutcomeNote(e.target.value)}
              placeholder="Explain what happened and cite specific bills, votes, press reports, or public records…"
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3 text-sm text-[var(--fg)]"
            />
          </div>

          <div>
            <label
              htmlFor="outcome-url"
              className="block text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)] mb-1.5"
            >
              Source URL (Optional)
            </label>
            <input
              id="outcome-url"
              type="url"
              value={outcomeUrl}
              onChange={(e) => setOutcomeUrl(e.target.value)}
              placeholder="https://…"
              className="w-full h-10 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 text-sm text-[var(--fg)]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border)]">
            <Button
              variant="outline"
              onClick={() => setOutcomeModalOpen(false)}
              disabled={savingOutcome}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              loading={savingOutcome}
              disabled={!outcomeNote.trim() || !walletClient || isWrongNetwork}
            >
              Sign & Publish Update
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
