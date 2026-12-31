'use client';

import React from "react";
import { cn } from "@/lib/utils";

interface VerticalEdgeBannersProps {
  leftPhrases: string[];
  rightPhrases: string[];
  durationSec?: number;
  className?: string;
}

/**
 * Oversized low-opacity counter-scrolling vertical editorial text banners
 * pinned to the left (scrolling up) and right (scrolling down) margins.
 */
export default function VerticalEdgeBanners({
  leftPhrases,
  rightPhrases,
  durationSec = 52,
  className,
}: VerticalEdgeBannersProps) {
  const renderRibbon = (
    phrases: string[],
    suffix: string,
    flipUp: boolean
  ) => (
    <div className="flex flex-col items-center shrink-0" aria-hidden="true">
      {phrases.map((phrase, idx) => (
        <span
          key={`${suffix}-${idx}`}
          className="flex flex-col items-center py-8"
        >
          <span
            className={cn(
              "font-display font-bold uppercase text-7xl 2xl:text-8xl tracking-[0.04em] whitespace-nowrap text-[var(--fg)] leading-none",
              flipUp && "rotate-180"
            )}
            style={{ writingMode: "vertical-rl" }}
          >
            {phrase}
          </span>
          <span
            className="mt-10 inline-block h-3.5 w-3.5 rotate-45 bg-[var(--accent)] dark:bg-[var(--signal)] shrink-0"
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
        "hidden xl:block pointer-events-none select-none fixed inset-0 z-0 overflow-hidden",
        className
      )}
    >
      {/* Left Ribbon — Scrolling Up */}
      <div className="fixed inset-y-0 left-0 w-24 2xl:w-36 flex justify-center overflow-hidden opacity-[0.06] dark:opacity-[0.075] border-r border-[var(--border)]/70">
        <div
          style={{ "--wire-duration": `${durationSec}s` } as React.CSSProperties}
          className="wire-vertical-track"
        >
          {renderRibbon(leftPhrases, "la", true)}
          {renderRibbon(leftPhrases, "lb", true)}
        </div>
      </div>

      {/* Right Ribbon — Scrolling Down */}
      <div className="fixed inset-y-0 right-0 w-24 2xl:w-36 flex justify-center overflow-hidden opacity-[0.06] dark:opacity-[0.075] border-l border-[var(--border)]/70">
        <div
          style={
            { "--wire-duration": `${durationSec + 8}s` } as React.CSSProperties
          }
          className="wire-vertical-track wire-vertical-reverse"
        >
          {renderRibbon(rightPhrases, "ra", false)}
          {renderRibbon(rightPhrases, "rb", false)}
        </div>
      </div>
    </div>
  );
}
