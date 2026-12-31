'use client';

import React, { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Triggers a boolean once the element enters the viewport (used for stop-motion
 * highlighter sweeps and hand-drawn pen circles/underlines).
 */
function useInViewOnce(ref: React.RefObject<HTMLElement | null>) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);

  return visible;
}

/**
 * Classic broadsheet double-line rule separator.
 */
export function BroadsheetRule({ className }: { className?: string }) {
  return <div className={cn("broadsheet-rule", className)} aria-hidden="true" />;
}

const CUTOUT_TILTS = ["-2deg", "1.4deg", "-1.1deg", "1.9deg", "-1.5deg", "1deg"];

/**
 * Ransom/newspaper cutout word tiles for high-impact headline words.
 */
export function CutoutWord({
  text,
  tone = "accent",
  className,
}: {
  text: string;
  tone?: "accent" | "ink";
  className?: string;
}) {
  const words = text.split(/\s+/).filter(Boolean);
  return (
    <span
      className={cn(
        "inline-flex flex-wrap items-baseline gap-1.5 align-baseline",
        className
      )}
    >
      {words.map((word, idx) => {
        const isAlt = tone === "accent" ? idx % 2 === 0 : idx % 2 === 1;
        const tilt = CUTOUT_TILTS[idx % CUTOUT_TILTS.length];
        return (
          <span
            key={`${word}-${idx}`}
            style={{ "--tile-rot": tilt } as React.CSSProperties}
            className={cn(
              "cutout-tile px-2 py-0.5 leading-[1.05] uppercase tracking-tight border border-[var(--border-strong)] shadow-[2px_2px_0_var(--card-offset)]",
              isAlt
                ? "bg-[var(--cutout-alt-bg)] text-[var(--cutout-alt-fg)] font-cutout text-[0.78em]"
                : "bg-[var(--cutout-bg)] text-[var(--cutout-fg)] font-display italic font-bold text-[0.88em]"
            )}
          >
            {word}
          </span>
        );
      })}
    </span>
  );
}

/**
 * Hand-drawn pen circle around a key word or number, animating in stop-motion steps.
 */
export function PenCircle({
  children,
  color = "pen",
  className,
}: {
  children: React.ReactNode;
  color?: "pen" | "signal";
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInViewOnce(ref);

  return (
    <span
      ref={ref}
      className={cn("relative inline-block whitespace-nowrap px-1.5", className)}
    >
      <span className="relative z-10">{children}</span>
      <svg
        aria-hidden="true"
        viewBox="0 0 140 60"
        preserveAspectRatio="none"
        className="pointer-events-none absolute -inset-x-2 -inset-y-1.5 h-[calc(100%+12px)] w-[calc(100%+16px)] overflow-visible"
      >
        <path
          d="M14,34 C10,12 46,5 86,8 C122,11 136,24 132,37 C127,52 84,56 44,53 C14,51 4,39 19,21"
          fill="none"
          stroke={color === "signal" ? "var(--signal)" : "var(--pen-color)"}
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          pathLength={320}
          style={{ "--pen-len": 320 } as React.CSSProperties}
          className={cn("pen-stroke", inView && "is-drawn")}
        />
      </svg>
    </span>
  );
}

/**
 * Hand-drawn pen underline beneath a subheading or editorial callout.
 */
export function PenUnderline({
  children,
  color = "pen",
  className,
}: {
  children: React.ReactNode;
  color?: "pen" | "signal";
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInViewOnce(ref);

  return (
    <span ref={ref} className={cn("relative inline-block pb-1.5", className)}>
      <span>{children}</span>
      <svg
        aria-hidden="true"
        viewBox="0 0 220 14"
        preserveAspectRatio="none"
        className="pointer-events-none absolute bottom-0 left-0 h-2.5 w-full overflow-visible"
      >
        <path
          d="M2,9 C48,3 116,12 218,5"
          fill="none"
          stroke={color === "signal" ? "var(--signal)" : "var(--pen-color)"}
          strokeWidth="2.6"
          strokeLinecap="round"
          pathLength={240}
          style={{ "--pen-len": 240 } as React.CSSProperties}
          className={cn("pen-stroke", inView && "is-drawn")}
        />
      </svg>
    </span>
  );
}

/**
 * Real-time stepped highlighter marker sweep (warm yellow in light, neon green in dark).
 */
export function Highlighter({
  children,
  delayMs = 0,
  className,
}: {
  children: React.ReactNode;
  delayMs?: number;
  className?: string;
}) {
  const ref = useRef<HTMLElement>(null);
  const inView = useInViewOnce(ref);

  return (
    <mark
      ref={ref}
      style={{ animationDelay: `${delayMs}ms` }}
      className={cn(
        "highlighter-mark bg-transparent text-inherit",
        inView && "is-drawn",
        className
      )}
    >
      {children}
    </mark>
  );
}

const STAMP_COLORS: Record<string, string> = {
  verified:
    "text-emerald-800 border-emerald-700 bg-emerald-50/80 dark:text-[#00e676] dark:border-[#00e676] dark:bg-[#00e676]/10",
  fulfilled:
    "text-emerald-800 border-emerald-700 bg-emerald-50/80 dark:text-[#00e676] dark:border-[#00e676] dark:bg-[#00e676]/10",
  pending:
    "text-amber-800 border-amber-700 bg-amber-50/80 dark:text-amber-300 dark:border-amber-400 dark:bg-amber-400/10",
  in_progress:
    "text-blue-800 border-blue-700 bg-blue-50/80 dark:text-blue-300 dark:border-blue-400 dark:bg-blue-400/10",
  compromised:
    "text-amber-900 border-amber-800 bg-amber-50/80 dark:text-amber-300 dark:border-amber-400 dark:bg-amber-400/10",
  rejected:
    "text-red-800 border-red-700 bg-red-50/80 dark:text-red-400 dark:border-red-400 dark:bg-red-500/10",
  broken:
    "text-red-800 border-red-700 bg-red-50/80 dark:text-red-400 dark:border-red-400 dark:bg-red-500/10",
  revoked:
    "text-red-800 border-red-700 bg-red-50/80 dark:text-red-400 dark:border-red-400 dark:bg-red-500/10",
};

/**
 * Rotated mono rubber-stamp badge for verification & promise outcome statuses.
 */
export function InkStamp({
  status,
  label,
  tilt = "-2deg",
  className,
}: {
  status: string;
  label?: string;
  tilt?: string;
  className?: string;
}) {
  const key = status.toLowerCase();
  const display = label || key.replace(/_/g, " ");
  return (
    <span
      style={{ "--stamp-rot": tilt } as React.CSSProperties}
      className={cn(
        "ink-stamp inline-flex items-center border-2 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] leading-none rounded-[2px]",
        STAMP_COLORS[key] ||
          "text-[var(--fg-muted)] border-[var(--border-strong)] bg-[var(--surface-2)]",
        className
      )}
    >
      {display}
    </span>
  );
}
