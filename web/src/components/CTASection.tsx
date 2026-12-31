'use client';

import React, { useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import Button from "@/components/ui/Button";
import RollingWire from "@/components/ui/RollingWire";
import { cn } from "@/lib/utils";

interface CutoutPiece {
  word: string;
  /** Starting scattered offset (px) and rotation (deg) before scroll assembly */
  fromX: number;
  fromY: number;
  fromRot: number;
  /** Settled subtle newspaper cutout tilt (deg) */
  toRot: number;
  styleClass: string;
  edgeClass: string;
  row: 0 | 1;
}

const CUTOUT_PIECES: CutoutPiece[] = [
  {
    word: "PUT",
    fromX: -170,
    fromY: -120,
    fromRot: -22,
    toRot: -2.2,
    styleClass: "bg-[var(--surface)] text-[var(--fg)] font-display italic font-bold",
    edgeClass: "torn-edge-a",
    row: 0,
  },
  {
    word: "PUBLIC",
    fromX: 15,
    fromY: -155,
    fromRot: 16,
    toRot: 1.4,
    styleClass: "bg-[var(--cutout-bg)] text-[var(--cutout-fg)] font-cutout",
    edgeClass: "torn-edge-b",
    row: 0,
  },
  {
    word: "PROMISES",
    fromX: 185,
    fromY: -105,
    fromRot: 20,
    toRot: -1.3,
    styleClass: "bg-[var(--accent)] text-[var(--accent-fg)] font-cutout",
    edgeClass: "torn-edge-c",
    row: 0,
  },
  {
    word: "ON",
    fromX: -165,
    fromY: 115,
    fromRot: 18,
    toRot: 2.1,
    styleClass: "bg-[var(--cutout-bg)] text-[var(--cutout-fg)] font-mono font-semibold",
    edgeClass: "torn-edge-b",
    row: 1,
  },
  {
    word: "THE",
    fromX: -10,
    fromY: 150,
    fromRot: -17,
    toRot: -1.8,
    styleClass: "bg-[var(--surface)] text-[var(--fg)] font-display italic font-bold",
    edgeClass: "torn-edge-a",
    row: 1,
  },
  {
    word: "RECORD.",
    fromX: 175,
    fromY: 120,
    fromRot: -24,
    toRot: 1.1,
    styleClass: "bg-[var(--accent)] text-[var(--accent-fg)] font-cutout",
    edgeClass: "torn-edge-c",
    row: 1,
  },
];

function clamp01(n: number) {
  return Math.max(0, Math.min(1, n));
}

const CTASection: React.FC = () => {
  const trackRef = useRef<HTMLElement>(null);
  const [steppedProgress, setSteppedProgress] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (reducedMotion) {
      setSteppedProgress(1);
      return;
    }

    let rafId = 0;

    const update = () => {
      rafId = 0;
      const el = trackRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const scrollable = Math.max(1, el.offsetHeight - window.innerHeight * 0.92);
      const raw = clamp01((-rect.top + window.innerHeight * 0.14) / scrollable);
      // Quantize into 12 crisp stop-motion frames
      const frame = Math.round(raw * 12) / 12;
      setSteppedProgress(frame);
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [reducedMotion]);

  // Assembly phases (all stop-motion stepped)
  const sheetT = clamp01(steppedProgress / 0.35);
  const piecesT = clamp01(steppedProgress / 0.66);
  const tapeT = clamp01((steppedProgress - 0.32) / 0.25);
  const penT = clamp01((steppedProgress - 0.5) / 0.28);
  const footerT = clamp01((steppedProgress - 0.58) / 0.24);
  const frameNumber = Math.max(1, Math.min(12, Math.round(steppedProgress * 12)));
  const isReady = steppedProgress >= 0.82;

  const renderPiece = (piece: CutoutPiece) => {
    const x = piece.fromX * (1 - piecesT);
    const y = piece.fromY * (1 - piecesT);
    const rot = piece.fromRot + (piece.toRot - piece.fromRot) * piecesT;
    const scale = 0.82 + 0.18 * piecesT;
    const opacity = 0.18 + 0.82 * clamp01(piecesT * 1.4);

    const isRecord = piece.word === "RECORD.";

    return (
      <span
        key={piece.word}
        className="relative inline-block"
        style={{
          transform: `translate3d(${x}px, ${y}px, 0) rotate(${rot}deg) scale(${scale})`,
          opacity,
          transition: reducedMotion
            ? "none"
            : "transform 0.16s steps(2, end), opacity 0.16s steps(2, end)",
        }}
      >
        <span
          className={cn(
            "inline-block px-3.5 sm:px-5 py-1.5 sm:py-2.5 text-3xl sm:text-5xl lg:text-6xl leading-none uppercase tracking-tight border-2 border-[var(--border-strong)] shadow-[4px_4px_0_var(--btn-shadow)]",
            piece.styleClass,
            piece.edgeClass
          )}
        >
          {piece.word}
        </span>

        {/* Hand-drawn pen circle around RECORD. driven by scroll frames */}
        {isRecord && (
          <svg
            aria-hidden="true"
            viewBox="0 0 220 92"
            preserveAspectRatio="none"
            className="pointer-events-none absolute -inset-x-4 -inset-y-3 h-[calc(100%+24px)] w-[calc(100%+32px)] overflow-visible"
          >
            <path
              d="M18,52 C12,18 66,7 128,11 C188,15 212,35 204,58 C194,82 126,88 64,82 C16,78 4,60 28,28"
              fill="none"
              stroke="var(--signal)"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
              pathLength={360}
              style={{
                strokeDasharray: 360,
                strokeDashoffset: 360 * (1 - penT),
                transition: reducedMotion ? "none" : "stroke-dashoffset 0.14s steps(2, end)",
              }}
            />
          </svg>
        )}
      </span>
    );
  };

  return (
    <section
      ref={trackRef}
      aria-label="Call to action"
      className={cn(
        "relative w-full border-t-2 border-[var(--ink-rule)] bg-[var(--bg-subtle)]",
        reducedMotion ? "min-h-[75vh]" : "min-h-[175vh]"
      )}
    >
      <div className="sticky top-16 h-[calc(100vh-4rem)] w-full overflow-hidden flex flex-col items-center justify-center px-4 sm:px-6">
        {/* Counter-scrolling ultra-low-opacity news wire backdrop */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex flex-col justify-between py-8"
        >
          <RollingWire
            durationSec={52}
            tiltClass="-rotate-2 scale-105"
            opacityClass="opacity-[0.055] dark:opacity-[0.065]"
          />
          <RollingWire
            reverse
            durationSec={64}
            tiltClass="rotate-[1.5deg] scale-105"
            opacityClass="opacity-[0.045] dark:opacity-[0.055]"
            phrases={[
              "PUT IT ON PAPER",
              "OPEN TO AUDIT",
              "NO SILENT EDITS",
              "VERIFY THE SOURCE",
              "TRACK THE OUTCOME",
            ]}
          />
          <RollingWire
            durationSec={72}
            tiltClass="-rotate-1 scale-105"
            opacityClass="opacity-[0.05] dark:opacity-[0.055]"
          />
        </div>

        {/* Broadsheet Sheet that straightens & gets taped down on scroll */}
        <div
          className="relative z-10 w-full max-w-4xl bg-[var(--surface)] border-2 border-[var(--border-strong)] shadow-[8px_8px_0_var(--btn-shadow)] px-5 py-10 sm:px-12 sm:py-14 text-center"
          style={{
            transform: `translate3d(0, ${(1 - sheetT) * 44}px, 0) rotate(${
              (1 - sheetT) * -2.6
            }deg)`,
            transition: reducedMotion ? "none" : "transform 0.16s steps(2, end)",
          }}
        >
          {/* Slapping corner masking-tape strips */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-3.5 left-6 sm:left-10 w-20 h-6 bg-[var(--tape-bg)] border border-[var(--tape-border)] shadow-sm"
            style={{
              opacity: tapeT,
              transform: `rotate(-14deg) scale(${0.7 + 0.3 * tapeT})`,
              transition: reducedMotion ? "none" : "all 0.14s steps(2, end)",
            }}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-3.5 right-6 sm:right-10 w-20 h-6 bg-[var(--tape-bg)] border border-[var(--tape-border)] shadow-sm"
            style={{
              opacity: tapeT,
              transform: `rotate(12deg) scale(${0.7 + 0.3 * tapeT})`,
              transition: reducedMotion ? "none" : "all 0.14s steps(2, end)",
            }}
          />

          {/* Top edition line */}
          <div className="flex items-center justify-between gap-2 pb-4 mb-8 border-b border-dashed border-[var(--border)] font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--fg-subtle)]">
            <span>Special Edition</span>
            <span
              className="border border-[var(--signal)] text-[var(--signal)] px-2 py-0.5 font-semibold"
              style={{
                opacity: footerT,
                transform: `rotate(-2deg) scale(${1.15 - 0.15 * footerT})`,
                transition: reducedMotion ? "none" : "all 0.14s steps(2, end)",
              }}
            >
              Open Ledger
            </span>
            <span>CivicCommit</span>
          </div>

          {/* Assembling Torn Paper Cutout Headline */}
          <h2
            aria-label="Put public promises on the record."
            className="flex flex-col items-center gap-3 sm:gap-4 my-2"
          >
            <span className="flex flex-wrap justify-center items-center gap-2.5 sm:gap-4">
              {CUTOUT_PIECES.filter((p) => p.row === 0).map(renderPiece)}
            </span>
            <span className="flex flex-wrap justify-center items-center gap-2.5 sm:gap-4">
              {CUTOUT_PIECES.filter((p) => p.row === 1).map(renderPiece)}
            </span>
          </h2>

          {/* Deck + Letterpress Buttons settling in */}
          <div
            className="mt-9 sm:mt-11"
            style={{
              opacity: footerT,
              transform: `translate3d(0, ${(1 - footerT) * 18}px, 0)`,
              transition: reducedMotion ? "none" : "all 0.16s steps(2, end)",
            }}
          >
            <p className="text-base sm:text-lg text-[var(--fg-muted)] max-w-xl mx-auto leading-relaxed mb-7">
              Verify your public role in minutes, pin a statement that cannot be
              quietly rewritten, and keep the record open to audit.
            </p>

            <div className="flex flex-col sm:flex-row justify-center gap-4">
              <Button href="/login" variant="primary" size="lg">
                Verify Your Role
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
              <Button href="/public-directory" variant="outline" size="lg">
                Explore Directory
              </Button>
            </div>
          </div>

          {/* Tiny Stop-Motion Frame Indicator */}
          <div className="mt-8 pt-4 border-t border-dashed border-[var(--border)] flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--fg-subtle)]">
            <span>
              {isReady ? "Assembled" : `Frame ${String(frameNumber).padStart(2, "0")} / 12`}
            </span>
            <span className="hidden sm:inline">
              {isReady ? "Ready to publish" : "Keep scrolling to assemble ↓"}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};

export default CTASection;
