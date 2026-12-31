'use client';

import React, { useMemo } from "react";
import { useTickerQuery } from "@/hooks/useArkivQueries";
import { cn } from "@/lib/utils";

const FALLBACK_PHRASES = [
  "PUBLIC PROMISES ON THE RECORD",
  "INDEPENDENT VERIFICATION",
  "TAMPER-EVIDENT ARCHIVE",
  "EVIDENCE-BACKED OUTCOMES",
  "OPEN TO PUBLIC AUDIT",
];

interface RollingWireProps {
  reverse?: boolean;
  durationSec?: number;
  tiltClass?: string;
  sizeClass?: string;
  opacityClass?: string;
  className?: string;
  phrases?: string[];
}

/**
 * Giant very-low-opacity rolling background wire text driven by live
 * commitments (with calm broadsheet fallback phrases).
 */
export default function RollingWire({
  reverse = false,
  durationSec = 58,
  tiltClass = "",
  sizeClass = "text-5xl sm:text-7xl lg:text-8xl",
  opacityClass = "opacity-[0.055] dark:opacity-[0.06]",
  className,
  phrases,
}: RollingWireProps) {
  const { data: tickerItems = [] } = useTickerQuery(6);

  const items = useMemo(() => {
    if (phrases && phrases.length > 0) return phrases;
    const live = tickerItems
      .map((item) => item.content.replace(/\s+/g, " ").trim())
      .filter(Boolean)
      .map((text) => (text.length > 44 ? `${text.slice(0, 41)}…` : text))
      .map((text) => text.toUpperCase());
    if (live.length === 0) return FALLBACK_PHRASES;
    // Pad short live lists so the seamless loop always spans wide screens
    const merged = [...live];
    let i = 0;
    while (merged.length < 5) {
      merged.push(FALLBACK_PHRASES[i % FALLBACK_PHRASES.length]);
      i++;
    }
    return merged;
  }, [phrases, tickerItems]);

  const renderGroup = (suffix: string) => (
    <div className="flex items-center shrink-0" aria-hidden="true">
      {items.map((text, idx) => (
        <span key={`${suffix}-${idx}`} className="inline-flex items-center">
          <span
            className={cn(
              "font-display font-bold uppercase tracking-[-0.02em] whitespace-nowrap text-[var(--fg)] px-6",
              sizeClass
            )}
          >
            {text}
          </span>
          <span
            className="inline-block h-2.5 w-2.5 bg-[var(--accent)] dark:bg-[var(--signal)] rotate-45 shrink-0"
            aria-hidden="true"
          />
        </span>
      ))}
    </div>
  );

  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none select-none overflow-hidden w-full",
        opacityClass,
        tiltClass,
        className
      )}
    >
      <div
        style={{ "--wire-duration": `${durationSec}s` } as React.CSSProperties}
        className={cn("wire-track", reverse && "wire-track-reverse")}
      >
        {renderGroup("a")}
        {renderGroup("b")}
      </div>
    </div>
  );
}
