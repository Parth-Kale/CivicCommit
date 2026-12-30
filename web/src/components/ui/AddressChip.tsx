'use client';

import React from "react";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import CopyButton from "./CopyButton";
import { getExplorerAddressUrl, getExplorerEntityUrl } from "@/lib/wagmi";
import { cn } from "@/lib/utils";

interface AddressChipProps {
  value: string;
  type?: "address" | "entity";
  linkToProfile?: boolean;
  showCopy?: boolean;
  showExplorer?: boolean;
  full?: boolean;
  className?: string;
}

export function formatShortHex(hex: string, head = 6, tail = 4): string {
  if (!hex || hex.length <= head + tail + 2) return hex || "—";
  return `${hex.slice(0, head)}…${hex.slice(-tail)}`;
}

export default function AddressChip({
  value,
  type = "address",
  linkToProfile = false,
  showCopy = true,
  showExplorer = true,
  full = false,
  className,
}: AddressChipProps) {
  if (!value) return <span className="text-[var(--fg-subtle)]">—</span>;

  const display = full ? value : formatShortHex(value, 6, 4);
  const explorerUrl =
    type === "entity"
      ? getExplorerEntityUrl(value)
      : getExplorerAddressUrl(value);

  return (
    <span className={cn("inline-flex items-center gap-1.5 min-w-0", className)}>
      {linkToProfile && type === "address" ? (
        <Link
          href={`/profile/${value}`}
          onClick={(e) => e.stopPropagation()}
          title={value}
          className={cn(
            "font-mono text-xs text-[var(--fg)] hover:text-[var(--accent)] dark:hover:text-[var(--signal)] underline decoration-[var(--border-strong)] underline-offset-2",
            full && "break-all"
          )}
        >
          {display}
        </Link>
      ) : (
        <span
          title={value}
          className={cn(
            "font-mono text-xs text-[var(--fg)]",
            full && "break-all"
          )}
        >
          {display}
        </span>
      )}

      {showCopy && <CopyButton value={value} />}

      {showExplorer && (
        <a
          href={explorerUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          title="View on Rabdi Explorer"
          aria-label="View on Rabdi Explorer"
          className="inline-flex items-center justify-center rounded border border-[var(--border)] bg-[var(--surface-2)] p-1 text-[var(--fg-muted)] hover:text-[var(--fg)] hover:border-[var(--border-strong)] transition-colors shrink-0"
        >
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      )}
    </span>
  );
}
