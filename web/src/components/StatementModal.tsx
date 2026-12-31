'use client';

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Clock,
  Download,
  ExternalLink,
  GitBranch,
  History,
  Lock,
  RefreshCw,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import { useAccount } from "wagmi";
import { InkStamp } from "@/components/ui/Editorial";
import Modal from "@/components/ui/Modal";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Alert from "@/components/ui/Alert";
import AddressChip from "@/components/ui/AddressChip";
import { useArkivClient } from "@/hooks/useArkivClient";
import {
  useInvalidateArkiv,
  useStatementDetailQuery,
} from "@/hooks/useArkivQueries";
import {
  extendRecordExpiry,
  type StatementRecord,
} from "@/lib/arkiv-operations";
import { getIPFSUrl } from "@/lib/ipfs";
import {
  MAX_EXPIRY_DAYS,
  getCategoryLabel,
  getOutcomeConfig,
  getRoleColor,
  getRoleLabel,
} from "@/lib/roles";

interface StatementModalProps {
  statement: StatementRecord | null;
  isOpen: boolean;
  onClose: () => void;
}

const STATUS_META = {
  verified: { label: "Verified", color: "green" },
  pending: { label: "Pending Review", color: "yellow" },
  rejected: { label: "Rejected", color: "red" },
} as const;

export default function StatementModal({
  statement,
  isOpen,
  onClose,
}: StatementModalProps) {
  const { isConnected } = useAccount();
  const { walletClient, isWrongNetwork } = useArkivClient();
  const invalidateArkiv = useInvalidateArkiv();
  const detailQuery = useStatementDetailQuery(
    isOpen && statement ? statement.entityKey : undefined
  );

  const [extending, setExtending] = useState(false);
  const [extendMsg, setExtendMsg] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const liveStatement = detailQuery.data?.statement || statement;
  const verifications = useMemo(
    () => detailQuery.data?.verifications || [],
    [detailQuery.data?.verifications]
  );
  const outcomes = useMemo(
    () => detailQuery.data?.outcomes || [],
    [detailQuery.data?.outcomes]
  );

  if (!isOpen || !liveStatement) return null;

  const statusMeta = STATUS_META[liveStatement.verificationStatus];
  const latestOutcome = liveStatement.latestOutcome
    ? getOutcomeConfig(liveStatement.latestOutcome.outcome)
    : null;
  const ipfsUrl = liveStatement.ipfsHash
    ? getIPFSUrl(liveStatement.ipfsHash)
    : "";
  const isExpired =
    liveStatement.expiresAtMs !== undefined &&
    liveStatement.expiresAtMs <= Date.now();

  const handleExtend = async () => {
    if (!walletClient || isWrongNetwork) return;
    setExtending(true);
    setExtendMsg(null);
    try {
      const res = await extendRecordExpiry(
        walletClient,
        liveStatement.entityKey,
        MAX_EXPIRY_DAYS
      );
      setExtendMsg({
        type: "success",
        text: `Extended through block ${res.expiresAt.toLocaleString()}.`,
      });
      await invalidateArkiv();
    } catch (err) {
      setExtendMsg({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "Failed to extend entity expiry.",
      });
    } finally {
      setExtending(false);
    }
  };

  const handleExportJson = () => {
    const payload = {
      statement: {
        entityKey: liveStatement.entityKey,
        owner: liveStatement.owner,
        creator: liveStatement.creator,
        createdAtBlock: liveStatement.createdAtBlock.toString(),
        expiresAtBlock: liveStatement.expiresAtBlock.toString(),
        creationFlags: liveStatement.creationFlags,
        author: liveStatement.author,
        submitterAddr: liveStatement.submitterAddr,
        role: liveStatement.role,
        category: liveStatement.category,
        jurisdiction: liveStatement.jurisdiction,
        ipfsHash: liveStatement.ipfsHash,
        amendmentOf: liveStatement.amendmentOf,
        timestamp: liveStatement.timestamp,
        content: liveStatement.content,
        verificationStatus: liveStatement.verificationStatus,
      },
      verifications: verifications.map((v) => ({
        ...v,
        expiresAtBlock: v.expiresAtBlock.toString(),
      })),
      outcomes: outcomes.map((o) => ({
        ...o,
        expiresAtBlock: o.expiresAtBlock.toString(),
      })),
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `civiccommit-${liveStatement.entityKey.slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      preventClose={extending}
      title="Commitment Record"
      subtitle={
        <div className="flex flex-wrap items-center gap-2 mt-1">
          <Badge color={getRoleColor(liveStatement.role)}>
            {getRoleLabel(liveStatement.role)}
          </Badge>
          <InkStamp
            status={liveStatement.verificationStatus}
            label={statusMeta.label}
            tilt="-2deg"
          />
          {latestOutcome && (
            <InkStamp
              status={liveStatement.latestOutcome!.outcome}
              label={latestOutcome.label}
              tilt="1.5deg"
            />
          )}
          <span className="font-mono text-[11px] text-[var(--fg-subtle)]">
            {getCategoryLabel(liveStatement.category)}
          </span>
        </div>
      }
      maxWidthClass="max-w-3xl"
      footer={
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportJson}
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Export JSON
            </Button>
            {isConnected &&
              !isWrongNetwork &&
              liveStatement.creationFlags.permissionlessExtension && (
                <Button
                  variant="signal"
                  size="sm"
                  loading={extending}
                  onClick={handleExtend}
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  Extend +182d
                </Button>
              )}
          </div>
          <div className="flex items-center gap-2">
            <Button
              href={`/statement/${liveStatement.entityKey}`}
              variant="primary"
              size="sm"
              onClick={onClose}
            >
              Open Full Record & QR →
            </Button>
            <Button variant="ghost" size="sm" onClick={onClose}>
              Close
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-6">
        {extendMsg && (
          <Alert
            type={extendMsg.type}
            title={
              extendMsg.type === "success"
                ? "Expiry extended on-chain"
                : "Extension failed"
            }
            message={extendMsg.text}
          />
        )}

        {/* Statement Content */}
        <section>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)] mb-2">
            Statement
          </h3>
          <blockquote className="rounded-[4px] border border-[var(--border)] bg-[var(--bg-subtle)] p-4 sm:p-5 font-display text-xl sm:text-2xl font-medium leading-snug text-[var(--fg)] whitespace-pre-wrap">
            “{liveStatement.content}”
          </blockquote>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-[var(--fg-muted)]">
            <span>
              By{" "}
              <strong className="text-[var(--fg)]">
                {liveStatement.author}
              </strong>
            </span>
            {liveStatement.jurisdiction && (
              <span>Jurisdiction: {liveStatement.jurisdiction}</span>
            )}
            <span>
              Submitted {new Date(liveStatement.timestamp).toLocaleString()}
            </span>
          </div>
          {liveStatement.amendmentOf && (
            <div className="mt-3 inline-flex items-center gap-2 text-xs text-[var(--fg-muted)] bg-[var(--surface-2)] border border-[var(--border)] rounded-md px-3 py-1.5">
              <GitBranch className="h-3.5 w-3.5" aria-hidden="true" />
              Amends{" "}
              <Link
                href={`/statement/${liveStatement.amendmentOf}`}
                onClick={onClose}
                className="font-mono text-[var(--accent)] dark:text-[var(--signal)] hover:underline"
              >
                {liveStatement.amendmentOf.slice(0, 12)}…
              </Link>
            </div>
          )}
        </section>

        {/* Attached Source Link & Extracted Points */}
        {liveStatement.evidenceUrl && (
          <section className="rounded-[2px] border border-[var(--border)] bg-[var(--surface-2)] p-4 space-y-2">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--accent)] dark:text-[var(--signal)]">
                  Linked Source{liveStatement.evidenceMeta?.siteName ? ` · ${liveStatement.evidenceMeta.siteName}` : ""}
                </h3>
                <p className="font-display text-base font-semibold text-[var(--fg)] mt-0.5">
                  {liveStatement.evidenceMeta?.title || liveStatement.evidenceUrl}
                </p>
              </div>
              <Button
                href={liveStatement.evidenceUrl}
                external
                variant="outline"
                size="sm"
              >
                Open Source
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </div>
            {liveStatement.evidenceMeta?.description && (
              <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                {liveStatement.evidenceMeta.description}
              </p>
            )}
            {liveStatement.evidenceMeta?.highlights &&
              liveStatement.evidenceMeta.highlights.length > 0 && (
                <ul className="list-disc list-inside space-y-1 text-xs text-[var(--fg)] pt-1.5 border-t border-dashed border-[var(--border)]">
                  {liveStatement.evidenceMeta.highlights.map((pt, i) => (
                    <li key={i}>{pt}</li>
                  ))}
                </ul>
              )}
          </section>
        )}

        {/* Supporting Document */}
        {ipfsUrl && (
          <section className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)] p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)]">
                Attached IPFS Evidence
              </h3>
              <p className="font-mono text-xs text-[var(--fg)] mt-1 break-all">
                {liveStatement.ipfsHash}
              </p>
            </div>
            <Button href={ipfsUrl} external variant="outline" size="sm">
              View Document
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </section>
        )}

        {/* Verification History */}
        <section>
          <div className="flex items-center gap-2 mb-3">
            <ShieldCheck
              className="h-4 w-4 text-[var(--signal)]"
              aria-hidden="true"
            />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)]">
              Verification History ({verifications.length})
            </h3>
          </div>
          {detailQuery.isLoading ? (
            <p className="text-sm text-[var(--fg-muted)]">
              Loading verification history…
            </p>
          ) : detailQuery.error ? (
            <Alert
              type="warning"
              title="Could not load verification history"
              message="Showing cached statement metadata."
            />
          ) : verifications.length === 0 ? (
            <p className="text-sm text-[var(--fg-muted)] rounded-lg border border-dashed border-[var(--border)] p-4">
              No trusted verification decisions recorded yet.
            </p>
          ) : (
            <div className="space-y-2.5">
              {verifications.map((v) => (
                <div
                  key={v.entityKey}
                  className="rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-2">
                      <Badge color={v.status === "verified" ? "green" : "red"}>
                        {v.status === "verified" ? "Verified" : "Rejected"}
                      </Badge>
                      <AddressChip
                        value={v.verifierAddr}
                        linkToProfile
                        showExplorer={false}
                      />
                    </div>
                    <span className="text-xs font-mono text-[var(--fg-subtle)]">
                      {new Date(v.timestamp).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-sm text-[var(--fg-muted)]">{v.reason}</p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Promise Outcome Timeline */}
        {outcomes.length > 0 && (
          <section>
            <div className="flex items-center gap-2 mb-3">
              <TrendingUp
                className="h-4 w-4 text-[var(--accent)] dark:text-[var(--signal)]"
                aria-hidden="true"
              />
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)]">
                Promise Outcome Updates ({outcomes.length})
              </h3>
            </div>
            <div className="space-y-2.5">
              {outcomes.map((o) => {
                const cfg = getOutcomeConfig(o.outcome);
                return (
                  <div
                    key={o.entityKey}
                    className="rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-3.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                      <Badge color={cfg?.color || "blue"}>
                        {cfg?.label || o.outcome}
                      </Badge>
                      <span className="text-xs font-mono text-[var(--fg-subtle)]">
                        {new Date(o.timestamp).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-sm text-[var(--fg)]">{o.evidenceNote}</p>
                    {o.evidenceUrl && (
                      <a
                        href={o.evidenceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] dark:text-[var(--signal)] hover:underline"
                      >
                        Source Evidence
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* On-Chain Proof Inspector */}
        <section className="rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-4 space-y-3">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-[var(--fg-subtle)]" aria-hidden="true" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)]">
              On-Chain Provenance (Arkiv Rabdi)
            </h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <span className="block text-[var(--fg-subtle)] mb-1">
                Submitter Wallet
              </span>
              <AddressChip
                value={liveStatement.submitterAddr}
                linkToProfile
              />
            </div>
            <div>
              <span className="block text-[var(--fg-subtle)] mb-1">
                Entity Key
              </span>
              <AddressChip value={liveStatement.entityKey} type="entity" />
            </div>
            <div>
              <span className="block text-[var(--fg-subtle)] mb-1">
                Estimated Expiry
              </span>
              <span className="inline-flex items-center gap-1 font-mono text-[var(--fg)]">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                {liveStatement.expiresAtMs
                  ? `${new Date(liveStatement.expiresAtMs).toLocaleDateString()}${
                      isExpired ? " (Expired)" : ""
                    }`
                  : `Block ${liveStatement.expiresAtBlock.toLocaleString()}`}
              </span>
            </div>
            <div>
              <span className="block text-[var(--fg-subtle)] mb-1">
                Entity Flags
              </span>
              <span className="inline-flex flex-wrap items-center gap-1.5 font-mono text-[var(--fg)]">
                {liveStatement.creationFlags.readonly && (
                  <span className="inline-flex items-center gap-1 rounded bg-[var(--surface)] border border-[var(--border)] px-1.5 py-0.5">
                    <Lock className="h-3 w-3" aria-hidden="true" />
                    readonly
                  </span>
                )}
                {liveStatement.creationFlags.permissionlessExtension && (
                  <span className="inline-flex items-center gap-1 rounded bg-[var(--signal-soft)] text-[var(--signal)] border border-[var(--signal-line)] px-1.5 py-0.5">
                    permissionlessExtension
                  </span>
                )}
              </span>
            </div>
          </div>
        </section>
      </div>
    </Modal>
  );
}
