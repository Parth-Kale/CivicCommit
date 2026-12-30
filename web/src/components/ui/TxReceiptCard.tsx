'use client';

import React from "react";
import { CheckCircle2, ExternalLink } from "lucide-react";
import Button from "./Button";
import CopyButton from "./CopyButton";
import { getExplorerEntityUrl, getExplorerTxUrl } from "@/lib/wagmi";

interface TxReceiptCardProps {
  title: string;
  description: string;
  txHash: string;
  entityKey?: string;
  primaryHref?: string;
  primaryLabel?: string;
  secondaryHref?: string;
  secondaryLabel?: string;
  onReset?: () => void;
  resetLabel?: string;
}

export default function TxReceiptCard({
  title,
  description,
  txHash,
  entityKey,
  primaryHref,
  primaryLabel,
  secondaryHref,
  secondaryLabel,
  onReset,
  resetLabel,
}: TxReceiptCardProps) {
  return (
    <div className="rounded-xl border border-emerald-300 dark:border-[var(--signal-line)] bg-[var(--surface)] p-6 sm:p-8">
      <div className="flex items-start gap-3 mb-5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--signal-soft)] text-[var(--signal)]">
          <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
        </div>
        <div>
          <h2 className="font-display text-2xl font-semibold text-[var(--fg)]">
            {title}
          </h2>
          <p className="mt-1 text-sm text-[var(--fg-muted)]">{description}</p>
        </div>
      </div>

      <div className="space-y-3 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-4 mb-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)]">
            Transaction Hash
          </span>
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-mono text-xs text-[var(--fg)] truncate">
              {txHash}
            </span>
            <CopyButton value={txHash} />
            <a
              href={getExplorerTxUrl(txHash)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] dark:text-[var(--signal)] hover:underline shrink-0"
            >
              Explorer <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
          </div>
        </div>

        {entityKey && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-3 border-t border-[var(--border)]">
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)]">
              Arkiv Entity Key
            </span>
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-mono text-xs text-[var(--fg)] truncate">
                {entityKey}
              </span>
              <CopyButton value={entityKey} />
              <a
                href={getExplorerEntityUrl(entityKey)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] dark:text-[var(--signal)] hover:underline shrink-0"
              >
                Entity <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-3">
        {primaryHref && primaryLabel && (
          <Button href={primaryHref} variant="primary">
            {primaryLabel}
          </Button>
        )}
        {secondaryHref && secondaryLabel && (
          <Button href={secondaryHref} variant="outline">
            {secondaryLabel}
          </Button>
        )}
        {onReset && resetLabel && (
          <Button onClick={onReset} variant="ghost">
            {resetLabel}
          </Button>
        )}
      </div>
    </div>
  );
}
