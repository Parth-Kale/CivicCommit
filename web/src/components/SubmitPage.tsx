'use client';

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useAccount, useSignMessage, useSwitchChain } from "wagmi";
import {
  CheckCircle2,
  Circle,
  Clock,
  ExternalLink,
  GitBranch,
  Link2,
  Paperclip,
  Quote,
  Sparkles,
  Trash2,
  Upload,
  Wallet,
  X,
} from "lucide-react";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import Alert from "@/components/ui/Alert";
import Modal from "@/components/ui/Modal";
import TxReceiptCard from "@/components/ui/TxReceiptCard";
import VerticalEdgeBanners from "@/components/ui/VerticalEdgeBanners";
import WalletModal from "@/components/ui/WalletModal";
import {
  BroadsheetRule,
  CutoutWord,
  InkStamp,
} from "@/components/ui/Editorial";
import { useArkivClient } from "@/hooks/useArkivClient";
import { useInvalidateArkiv } from "@/hooks/useArkivQueries";
import { useVerificationStatus } from "@/hooks/useVerificationStatus";
import { submitStatement, utf8ByteLength } from "@/lib/arkiv-operations";
import { MAX_IPFS_FILE_SIZE_BYTES, uploadFileToIPFS } from "@/lib/ipfs";
import type { EvidenceLinkMeta } from "@/lib/link-preview";
import {
  MAX_EXPIRY_DAYS,
  STATEMENT_CATEGORIES,
  getCategoryLabel,
  getRoleColor,
  getRoleConfig,
  getRoleLabel,
} from "@/lib/roles";
import { rabdi } from "@/lib/wagmi";
import { cn } from "@/lib/utils";

const DRAFT_KEY = "civiccommit-statement-draft-v2";

function SubmitPageInner() {
  const searchParams = useSearchParams();
  const amendKey = searchParams.get("amend") || "";

  const { address, isConnected } = useAccount();
  const { switchChain } = useSwitchChain();
  const { signMessageAsync } = useSignMessage();
  const { walletClient, isWrongNetwork } = useArkivClient();
  const invalidateArkiv = useInvalidateArkiv();
  const { isVerified, userRole, isLoading: checkingRole } =
    useVerificationStatus();

  const [walletModalOpen, setWalletModalOpen] = useState(false);

  const [statement, setStatement] = useState("");
  const [author, setAuthor] = useState("");
  const [category, setCategory] = useState("general");
  const [jurisdiction, setJurisdiction] = useState("");
  const [expiryDays, setExpiryDays] = useState(30);

  // Evidence state: both link proof & file can be attached
  const [evidenceTab, setEvidenceTab] = useState<"link" | "file">("link");
  const [proofUrlInput, setProofUrlInput] = useState("");
  const [fetchingLink, setFetchingLink] = useState(false);
  const [linkError, setLinkError] = useState("");
  const [evidenceMeta, setEvidenceMeta] = useState<EvidenceLinkMeta | null>(
    null
  );
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const [draftLoaded, setDraftLoaded] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [receipt, setReceipt] = useState<{
    txHash: string;
    entityKey: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const draft = JSON.parse(raw) as {
          statement?: string;
          author?: string;
          category?: string;
          jurisdiction?: string;
          proofUrlInput?: string;
        };
        if (draft.statement) setStatement(draft.statement);
        if (draft.author) setAuthor(draft.author);
        if (draft.category) setCategory(draft.category);
        if (draft.jurisdiction) setJurisdiction(draft.jurisdiction);
        if (draft.proofUrlInput) setProofUrlInput(draft.proofUrlInput);
        setDraftLoaded(Boolean(draft.statement || draft.author));
      }
    } catch {
      // Ignore invalid local draft
    }
  }, []);

  useEffect(() => {
    if (receipt) return;
    try {
      if (statement || author || jurisdiction || proofUrlInput) {
        window.localStorage.setItem(
          DRAFT_KEY,
          JSON.stringify({
            statement,
            author,
            category,
            jurisdiction,
            proofUrlInput,
          })
        );
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [statement, author, category, jurisdiction, proofUrlInput, receipt]);

  const minExpiryDays = useMemo(() => {
    if (!userRole) return 1;
    try {
      return Math.max(1, getRoleConfig(userRole).minExpiryDays);
    } catch {
      return 1;
    }
  }, [userRole]);

  useEffect(() => {
    if (userRole && expiryDays < minExpiryDays) {
      setExpiryDays(minExpiryDays);
    }
  }, [userRole, minExpiryDays, expiryDays]);

  const contentBytes = useMemo(() => utf8ByteLength(statement), [statement]);
  const authorBytes = useMemo(() => utf8ByteLength(author), [author]);

  const formReadyError = useMemo(() => {
    if (!author.trim()) return "Enter the author or organization name.";
    if (authorBytes > 128) return "Author name exceeds the 128-byte limit.";
    if (!statement.trim()) return "Enter your commitment statement.";
    if (contentBytes > 131072) return "Statement exceeds the 128 KiB limit.";
    if (expiryDays < minExpiryDays)
      return `Minimum ${minExpiryDays} days required for ${
        userRole ? getRoleLabel(userRole) : "this role"
      }.`;
    if (expiryDays > MAX_EXPIRY_DAYS)
      return `Maximum ${MAX_EXPIRY_DAYS} days allowed.`;
    return null;
  }, [
    author,
    authorBytes,
    statement,
    contentBytes,
    expiryDays,
    minExpiryDays,
    userRole,
  ]);

  const clearDraft = () => {
    setStatement("");
    setAuthor("");
    setCategory("general");
    setJurisdiction("");
    setProofUrlInput("");
    setEvidenceMeta(null);
    setLinkError("");
    setDraftLoaded(false);
    try {
      window.localStorage.removeItem(DRAFT_KEY);
    } catch {
      // Ignore
    }
  };

  const applyFile = (file: File | null) => {
    if (!file) {
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }
    if (file.size > MAX_IPFS_FILE_SIZE_BYTES) {
      setSubmitError("Selected file exceeds the 10 MB limit.");
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }
    setSubmitError("");
    setSelectedFile(file);
  };

  const handleFetchLink = async () => {
    const trimmed = proofUrlInput.trim();
    if (!trimmed) {
      setLinkError("Paste an http:// or https:// URL first.");
      return;
    }
    setFetchingLink(true);
    setLinkError("");
    try {
      const response = await fetch("/api/link-preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: trimmed }),
      });
      const payload = (await response.json()) as EvidenceLinkMeta & {
        error?: string;
      };
      if (!response.ok) {
        setLinkError(payload.error || "Could not fetch link preview.");
        return;
      }
      setEvidenceMeta(payload);
      setProofUrlInput(payload.url || trimmed);
    } catch {
      setLinkError("Network error while fetching link preview.");
    } finally {
      setFetchingLink(false);
    }
  };

  const handleQuotePoints = () => {
    if (!evidenceMeta) return;
    const summaryParts = [
      evidenceMeta.title && evidenceMeta.title !== evidenceMeta.siteName
        ? evidenceMeta.title
        : "",
      evidenceMeta.description || "",
      ...evidenceMeta.highlights.slice(0, 2),
    ].filter(Boolean);
    if (summaryParts.length === 0) return;

    const snippet = summaryParts.join("\n• ");
    setStatement((prev) =>
      prev.trim() ? `${prev.trim()}\n\n${snippet}` : snippet
    );
  };

  const handleSubmit = async () => {
    if (!walletClient || !address || isWrongNetwork || !userRole) return;
    setIsSubmitting(true);
    setSubmitError("");

    try {
      let ipfsHash: string | undefined;
      if (selectedFile) {
        ipfsHash = await uploadFileToIPFS(selectedFile, {
          address,
          signMessage: ({ message }) => signMessageAsync({ message }),
        });
      }

      const rawLink = proofUrlInput.trim();
      const attachedMeta =
        evidenceMeta ||
        (rawLink && /^https?:\/\//i.test(rawLink)
          ? {
              url: rawLink,
              siteName: (() => {
                try {
                  return new URL(rawLink).hostname.replace(/^www\./i, "");
                } catch {
                  return rawLink;
                }
              })(),
              title: rawLink,
              description: "",
              highlights: [],
            }
          : undefined);

      setShowConfirm(false);
      const res = await submitStatement(walletClient, {
        content: statement,
        role: userRole,
        expiryDays,
        author,
        category,
        jurisdiction,
        ipfsHash,
        evidenceUrl: attachedMeta?.url,
        evidenceMeta: attachedMeta,
        amendmentOf: amendKey || undefined,
      });

      setReceipt({ txHash: res.txHash, entityKey: res.entityKey });
      clearDraft();
      applyFile(null);
      await invalidateArkiv();
    } catch (err) {
      setShowConfirm(false);
      setSubmitError(
        err instanceof Error ? err.message : "Failed to submit statement."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const expiryDatePreview = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + expiryDays);
    return d.toLocaleDateString();
  }, [expiryDays]);

  const presetDays = useMemo(() => {
    const list = [minExpiryDays, 30, 90, MAX_EXPIRY_DAYS];
    return Array.from(new Set(list.filter((d) => d >= minExpiryDays))).sort(
      (a, b) => a - b
    );
  }, [minExpiryDays]);

  const checklist = [
    {
      label: "Wallet connected",
      done: isConnected && Boolean(address) && !isWrongNetwork,
      onClick: isWrongNetwork
        ? () => switchChain({ chainId: rabdi.id })
        : () => setWalletModalOpen(true),
      action: isWrongNetwork ? "Switch network" : "Connect wallet",
    },
    {
      label: userRole
        ? `Verified as ${getRoleLabel(userRole)}`
        : "Verified role active",
      done: isVerified && Boolean(userRole),
      href: "/login",
      action: "Verify role",
    },
    {
      label: "Commitment & author filled",
      done: Boolean(statement.trim() && author.trim()),
    },
  ];

  const activeEvidenceDomain =
    evidenceMeta?.siteName ||
    (() => {
      const trimmed = proofUrlInput.trim();
      if (!/^https?:\/\//i.test(trimmed)) return "";
      try {
        return new URL(trimmed).hostname.replace(/^www\./i, "");
      } catch {
        return "";
      }
    })();

  return (
    <div className="relative min-h-screen flex flex-col bg-[var(--bg)] text-[var(--fg)] overflow-x-clip">
      <VerticalEdgeBanners
        leftPhrases={[
          "PRESS DESK",
          "PUT IT ON PAPER",
          "READ-ONLY FILING",
          "NO SILENT EDITS",
        ]}
        rightPhrases={[
          "PUBLIC RECORD",
          "STAMPED & DATED",
          "OPEN TO AUDIT",
          "LINKED AMENDMENTS",
        ]}
      />
      <Navigation />

      <main className="relative z-10 flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-12">
        {/* Editorial Header */}
        <header className="mb-8">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--accent)] dark:text-[var(--signal)] mb-2">
            Filing Desk · New Dispatch
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight leading-[1.15]">
            {amendKey ? (
              <>
                File an <CutoutWord text="AMENDMENT" tone="accent" />
              </>
            ) : (
              <>
                Submit a <CutoutWord text="STATEMENT" tone="accent" />
              </>
            )}
          </h1>
          <p className="mt-3 text-base text-[var(--fg-muted)] max-w-2xl leading-relaxed">
            Draft your commitment, attach a source link (we&apos;ll pull the key
            points for you) or file, and preview your clipping live.
          </p>
        </header>

        {/* Prominent Wallet / Verification Action Banner */}
        {!isConnected && !receipt && (
          <div className="mb-8 paper-card border-2 border-[var(--accent)] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[5px_5px_0_var(--btn-shadow)]">
            <span className="paper-tape" aria-hidden="true" />
            <div className="flex items-start gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[2px] border-2 border-[var(--border-strong)] bg-[var(--accent-soft)] text-[var(--accent)]">
                <Wallet className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <h2 className="font-display text-xl font-bold text-[var(--fg)]">
                    Connect your wallet to publish
                  </h2>
                  <InkStamp
                    status="pending"
                    label="Required to Sign"
                    tilt="-1.5deg"
                  />
                </div>
                <p className="text-sm text-[var(--fg-muted)]">
                  You can draft freely right now—connect MetaMask, Rabby, or any
                  browser wallet when you&apos;re ready to pin it on the record.
                </p>
              </div>
            </div>
            <Button
              variant="primary"
              size="lg"
              onClick={() => setWalletModalOpen(true)}
              className="shrink-0"
            >
              <Wallet className="h-4 w-4" aria-hidden="true" />
              Connect Wallet
            </Button>
          </div>
        )}

        {isConnected && isWrongNetwork && !receipt && (
          <div className="mb-8 paper-card border-2 border-amber-600 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-bold text-[var(--fg)]">
                Switch to Arkiv Rabdi Testnet
              </h2>
              <p className="text-sm text-[var(--fg-muted)] mt-1">
                Your wallet is on an unsupported network. Switch to publish.
              </p>
            </div>
            <Button
              variant="primary"
              size="md"
              onClick={() => switchChain({ chainId: rabdi.id })}
            >
              Switch to Rabdi
            </Button>
          </div>
        )}

        {isConnected && !isWrongNetwork && !checkingRole && !isVerified && !receipt && (
          <div className="mb-8 paper-card border-2 border-amber-600 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-bold text-[var(--fg)]">
                Verify your role before publishing
              </h2>
              <p className="text-sm text-[var(--fg-muted)] mt-1">
                Your draft is auto-saved. Complete public role verification so
                your statement carries a verified contributor role.
              </p>
            </div>
            <Button href="/login" variant="primary" size="md">
              Verify Your Role →
            </Button>
          </div>
        )}

        <BroadsheetRule className="mb-8" />

        {amendKey && (
          <Alert
            type="info"
            title="Linked Amendment"
            message={
              <span className="inline-flex items-center gap-1.5 flex-wrap">
                <GitBranch className="h-4 w-4" aria-hidden="true" />
                References original entity{" "}
                <code className="font-mono text-xs">{amendKey}</code> without
                altering it.
              </span>
            }
            className="mb-6"
          />
        )}

        {receipt ? (
          <TxReceiptCard
            title="Dispatch Pinned to the Record"
            description="Your commitment is live in the Public Directory with Pending status until reviewed by an independent verifier."
            txHash={receipt.txHash}
            entityKey={receipt.entityKey}
            primaryHref={`/statement/${receipt.entityKey}`}
            primaryLabel="Open Full Record & QR"
            secondaryHref="/public-directory"
            secondaryLabel="Browse Directory"
            onReset={() => setReceipt(null)}
            resetLabel="Draft Another"
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* LEFT: The Taped Filing Sheet */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!isConnected) {
                  setWalletModalOpen(true);
                  return;
                }
                if (isWrongNetwork) {
                  switchChain({ chainId: rabdi.id });
                  return;
                }
                if (!isVerified || !userRole) {
                  setSubmitError(
                    "Complete role verification at /login before publishing."
                  );
                  return;
                }
                if (formReadyError) {
                  setSubmitError(formReadyError);
                  return;
                }
                setSubmitError("");
                setShowConfirm(true);
              }}
              className="lg:col-span-7 paper-card p-6 sm:p-8 pt-8 space-y-6 shadow-[0_20px_40px_-20px_rgba(20,20,19,0.22),5px_5px_0_var(--card-offset)]"
            >
              <span className="paper-tape" aria-hidden="true" />

              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-dashed border-[var(--border)] font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--fg-subtle)]">
                <span>Form 01 · Public Commitment</span>
                {draftLoaded ? (
                  <button
                    type="button"
                    onClick={clearDraft}
                    className="inline-flex items-center gap-1 font-semibold text-[var(--accent)] hover:underline cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" aria-hidden="true" />
                    Discard draft
                  </button>
                ) : (
                  <span>Auto-saves locally</span>
                )}
              </div>

              {/* Statement Composer */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label
                    htmlFor="stmt-content"
                    className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--fg-subtle)]"
                  >
                    Commitment Statement *
                  </label>
                  <span className="font-mono text-[11px] text-[var(--fg-subtle)]">
                    {contentBytes.toLocaleString()} / 131,072 B
                  </span>
                </div>
                <textarea
                  id="stmt-content"
                  rows={5}
                  value={statement}
                  onChange={(e) => setStatement(e.target.value)}
                  placeholder="Write a clear, specific, and verifiable civic promise…"
                  className="w-full rounded-[2px] border-2 border-[var(--border)] bg-[var(--bg)] p-4 font-display text-lg sm:text-xl text-[var(--fg)] leading-relaxed placeholder:italic placeholder:text-[var(--fg-subtle)] focus:border-[var(--border-strong)] focus:outline-none"
                />
              </div>

              {/* Author & Jurisdiction */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="stmt-author"
                      className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--fg-subtle)]"
                    >
                      Author *
                    </label>
                    <span className="font-mono text-[10px] text-[var(--fg-subtle)]">
                      {authorBytes}/128 B
                    </span>
                  </div>
                  <input
                    id="stmt-author"
                    type="text"
                    value={author}
                    onChange={(e) => setAuthor(e.target.value)}
                    placeholder="Name or organization"
                    className="w-full h-11 rounded-[2px] border-2 border-[var(--border)] bg-[var(--bg)] px-3.5 text-sm font-medium text-[var(--fg)] focus:border-[var(--border-strong)] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="stmt-jurisdiction"
                    className="block font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--fg-subtle)] mb-1.5"
                  >
                    Region / Scope
                  </label>
                  <input
                    id="stmt-jurisdiction"
                    type="text"
                    value={jurisdiction}
                    onChange={(e) => setJurisdiction(e.target.value)}
                    placeholder="e.g., Global, US, Berlin"
                    maxLength={100}
                    className="w-full h-11 rounded-[2px] border-2 border-[var(--border)] bg-[var(--bg)] px-3.5 text-sm font-medium text-[var(--fg)] focus:border-[var(--border-strong)] focus:outline-none"
                  />
                </div>
              </div>

              {/* Tactile Category Chips */}
              <div>
                <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--fg-subtle)] mb-2">
                  Policy Beat
                </p>
                <div className="flex flex-wrap gap-2">
                  {STATEMENT_CATEGORIES.map((c) => {
                    const active = category === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setCategory(c.id)}
                        className={cn(
                          "rounded-[2px] border px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-wide transition-transform duration-150 ease-[steps(2,end)] cursor-pointer",
                          active
                            ? "bg-[var(--cutout-bg)] text-[var(--cutout-fg)] border-[var(--border-strong)] shadow-[2px_2px_0_var(--card-offset)] -translate-y-[1px]"
                            : "bg-[var(--bg)] text-[var(--fg-muted)] border-[var(--border)] hover:border-[var(--border-strong)]"
                        )}
                      >
                        {c.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Attach Evidence: Proof Link (with auto-fetch!) OR File Upload */}
              <div className="space-y-3 pt-2 border-t border-dashed border-[var(--border)]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--fg-subtle)]">
                    Attach Proof Evidence (Optional)
                  </span>
                  <div
                    className="inline-flex rounded-[2px] border border-[var(--border)] bg-[var(--bg)] p-0.5"
                    role="group"
                    aria-label="Evidence type"
                  >
                    <button
                      type="button"
                      aria-pressed={evidenceTab === "link"}
                      onClick={() => setEvidenceTab("link")}
                      className={cn(
                        "inline-flex items-center gap-1.5 px-2.5 py-1 font-mono text-[11px] font-semibold cursor-pointer",
                        evidenceTab === "link"
                          ? "bg-[var(--fg)] text-[var(--bg)]"
                          : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
                      )}
                    >
                      <Link2 className="h-3 w-3" aria-hidden="true" />
                      Proof Link
                    </button>
                    <button
                      type="button"
                      aria-pressed={evidenceTab === "file"}
                      onClick={() => setEvidenceTab("file")}
                      className={cn(
                        "inline-flex items-center gap-1.5 px-2.5 py-1 font-mono text-[11px] font-semibold cursor-pointer",
                        evidenceTab === "file"
                          ? "bg-[var(--fg)] text-[var(--bg)]"
                          : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
                      )}
                    >
                      <Upload className="h-3 w-3" aria-hidden="true" />
                      Upload File
                    </button>
                  </div>
                </div>

                {evidenceTab === "link" ? (
                  <div className="space-y-3">
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        id="stmt-proof-url"
                        type="url"
                        aria-label="Proof link URL"
                        value={proofUrlInput}
                        onChange={(e) => {
                          setProofUrlInput(e.target.value);
                          setLinkError("");
                          if (!e.target.value.trim()) setEvidenceMeta(null);
                        }}
                        placeholder="https://official.gov/statement or news article…"
                        className="flex-1 h-11 rounded-[2px] border-2 border-[var(--border)] bg-[var(--bg)] px-3.5 text-sm text-[var(--fg)] focus:border-[var(--border-strong)] focus:outline-none"
                      />
                      <Button
                        variant="outline"
                        size="md"
                        loading={fetchingLink}
                        onClick={handleFetchLink}
                        className="shrink-0"
                      >
                        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                        Fetch Info
                      </Button>
                    </div>

                    {linkError && (
                      <p className="text-xs font-medium text-red-700 dark:text-red-400">
                        {linkError}
                      </p>
                    )}

                    {evidenceMeta && (
                      <div className="rounded-[2px] border-2 border-[var(--border-strong)] bg-[var(--bg-subtle)] p-4 space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <span className="font-mono text-[10px] uppercase tracking-widest text-[var(--accent)] dark:text-[var(--signal)]">
                              {evidenceMeta.siteName}
                              {evidenceMeta.publishedAt
                                ? ` · ${evidenceMeta.publishedAt.slice(0, 10)}`
                                : ""}
                            </span>
                            <p className="font-display text-lg font-semibold text-[var(--fg)] leading-snug mt-0.5">
                              {evidenceMeta.title}
                            </p>
                          </div>
                          <button
                            type="button"
                            aria-label="Clear fetched link"
                            onClick={() => {
                              setEvidenceMeta(null);
                              setProofUrlInput("");
                              setLinkError("");
                            }}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-[2px] border border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-red-600 cursor-pointer shrink-0"
                          >
                            <X className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>

                        {evidenceMeta.fetchWarning && (
                          <p className="text-xs text-amber-800 dark:text-amber-300">
                            {evidenceMeta.fetchWarning}
                          </p>
                        )}

                        {evidenceMeta.description && (
                          <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                            {evidenceMeta.description}
                          </p>
                        )}

                        {evidenceMeta.highlights.length > 0 && (
                          <div className="pt-2 border-t border-dashed border-[var(--border)]">
                            <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--fg-subtle)] mb-1.5">
                              Extracted Main Points
                            </p>
                            <ul className="space-y-1 text-xs text-[var(--fg)] list-disc list-inside leading-relaxed">
                              {evidenceMeta.highlights.map((pt, i) => (
                                <li key={i}>{pt}</li>
                              ))}
                            </ul>
                          </div>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-dashed border-[var(--border)]">
                          <a
                            href={evidenceMeta.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[var(--fg-muted)] hover:text-[var(--fg)]"
                          >
                            Open source
                            <ExternalLink
                              className="h-3 w-3"
                              aria-hidden="true"
                            />
                          </a>
                          {(evidenceMeta.description ||
                            evidenceMeta.highlights.length > 0) && (
                            <button
                              type="button"
                              onClick={handleQuotePoints}
                              className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[var(--accent)] dark:text-[var(--signal)] hover:underline cursor-pointer"
                            >
                              <Quote className="h-3 w-3" aria-hidden="true" />
                              Quote key points in statement
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div>
                    <input
                      ref={fileInputRef}
                      id="stmt-file"
                      type="file"
                      accept=".pdf,.txt,.doc,.docx,.png,.jpg,.jpeg"
                      onChange={(e) => applyFile(e.target.files?.[0] || null)}
                      className="sr-only"
                    />

                    {selectedFile ? (
                      <div className="rounded-[2px] border-2 border-[var(--border-strong)] bg-[var(--bg-subtle)] p-4 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <Paperclip
                            className="h-4 w-4 text-[var(--accent)] dark:text-[var(--signal)] shrink-0"
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold truncate">
                              {selectedFile.name}
                            </p>
                            <p className="font-mono text-[11px] text-[var(--fg-subtle)]">
                              {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                              · Wallet signature requested on publish
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => applyFile(null)}
                          aria-label="Remove attached file"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-[2px] border border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-red-600 cursor-pointer shrink-0"
                        >
                          <X className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    ) : (
                      <label
                        htmlFor="stmt-file"
                        onDragOver={(e) => {
                          e.preventDefault();
                          setIsDragging(true);
                        }}
                        onDragLeave={() => setIsDragging(false)}
                        onDrop={(e) => {
                          e.preventDefault();
                          setIsDragging(false);
                          applyFile(e.dataTransfer.files?.[0] || null);
                        }}
                        className={cn(
                          "flex flex-col items-center justify-center gap-2 rounded-[2px] border-2 border-dashed px-4 py-6 text-center cursor-pointer transition-colors",
                          isDragging
                            ? "border-[var(--accent)] dark:border-[var(--signal)] bg-[var(--accent-soft)] dark:bg-[var(--signal-soft)]"
                            : "border-[var(--border)] bg-[var(--bg)] hover:border-[var(--border-strong)]"
                        )}
                      >
                        <Upload
                          className="h-5 w-5 text-[var(--fg-subtle)]"
                          aria-hidden="true"
                        />
                        <span className="text-sm font-medium text-[var(--fg)]">
                          Drop a document here, or{" "}
                          <span className="underline text-[var(--accent)] dark:text-[var(--signal)]">
                            browse files
                          </span>
                        </span>
                        <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--fg-subtle)]">
                          PDF · DOC · DOCX · TXT · PNG · JPG (max 10 MB)
                        </span>
                      </label>
                    )}
                  </div>
                )}
              </div>

              {/* Expiry Presets + Slider */}
              <div className="pt-2 border-t border-dashed border-[var(--border)] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor="stmt-expiry"
                    className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--fg-subtle)]"
                  >
                    Archive Window
                  </label>
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[var(--fg)]">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    {expiryDays} days · est. {expiryDatePreview}
                  </span>
                </div>

                <div className="flex flex-wrap gap-2">
                  {presetDays.map((days) => (
                    <button
                      key={days}
                      type="button"
                      onClick={() => setExpiryDays(days)}
                      className={cn(
                        "rounded-[2px] border px-2.5 py-1 font-mono text-[11px] font-semibold cursor-pointer",
                        expiryDays === days
                          ? "bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--border-strong)]"
                          : "bg-[var(--bg)] text-[var(--fg-muted)] border-[var(--border)] hover:border-[var(--border-strong)]"
                      )}
                    >
                      {days === MAX_EXPIRY_DAYS ? `${days}d Max` : `${days}d`}
                    </button>
                  ))}
                </div>

                <input
                  id="stmt-expiry"
                  type="range"
                  min={minExpiryDays}
                  max={MAX_EXPIRY_DAYS}
                  value={expiryDays}
                  onChange={(e) => setExpiryDays(Number(e.target.value))}
                  className="w-full accent-[var(--accent)]"
                />
                <p className="text-xs text-[var(--fg-subtle)]">
                  Anyone can sponsor a +182-day extension later without altering
                  your text.
                </p>
              </div>

              {submitError && (
                <Alert
                  type="error"
                  title="Cannot publish"
                  message={submitError}
                />
              )}

              {/* Prominent Context-Aware Primary Action */}
              {!isConnected ? (
                <Button
                  variant="primary"
                  size="lg"
                  className="w-full"
                  onClick={() => setWalletModalOpen(true)}
                >
                  <Wallet className="h-4 w-4" aria-hidden="true" />
                  Connect Wallet to Publish
                </Button>
              ) : isWrongNetwork ? (
                <Button
                  variant="primary"
                  size="lg"
                  className="w-full"
                  onClick={() => switchChain({ chainId: rabdi.id })}
                >
                  Switch to Arkiv Rabdi to Publish
                </Button>
              ) : !checkingRole && !isVerified ? (
                <Button
                  href="/login"
                  variant="primary"
                  size="lg"
                  className="w-full"
                >
                  Verify Your Role to Publish →
                </Button>
              ) : (
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  className="w-full"
                  disabled={Boolean(formReadyError) || isSubmitting || !walletClient}
                >
                  Preview & Publish Record
                </Button>
              )}
            </form>

            {/* RIGHT: Live Mood-Board Clipping Preview + Readiness Checklist */}
            <aside className="lg:col-span-5 lg:sticky lg:top-24 space-y-6">
              <div>
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--fg-subtle)] mb-3">
                  Live Clipping Preview
                </p>

                <article className="paper-card p-6 pt-7 sm:rotate-[-0.9deg] shadow-[0_20px_40px_-20px_rgba(20,20,19,0.24),4px_4px_0_var(--card-offset)]">
                  <span className="paper-tape" aria-hidden="true" />
                  <div className="flex items-start justify-between gap-2 mb-4">
                    <Badge color={userRole ? getRoleColor(userRole) : "gray"}>
                      {userRole ? getRoleLabel(userRole) : "Your Role"}
                    </Badge>
                    <InkStamp status="pending" label="Pending" tilt="2.5deg" />
                  </div>

                  <blockquote
                    className={cn(
                      "font-display text-2xl font-medium leading-snug break-words",
                      statement.trim()
                        ? "text-[var(--fg)]"
                        : "italic text-[var(--fg-subtle)]"
                    )}
                  >
                    “
                    {statement.trim() ||
                      "Your statement appears here as a pinned newspaper clipping…"}
                    ”
                  </blockquote>

                  {evidenceMeta && (
                    <div className="mt-4 rounded-[2px] border border-[var(--border)] bg-[var(--bg-subtle)] p-3 text-xs">
                      <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--accent)] dark:text-[var(--signal)]">
                        Source · {evidenceMeta.siteName}
                      </span>
                      <p className="font-semibold text-[var(--fg)] line-clamp-2 mt-0.5">
                        {evidenceMeta.title}
                      </p>
                    </div>
                  )}

                  <div className="mt-4 flex flex-wrap items-center gap-2 font-mono text-[11px] text-[var(--fg-subtle)]">
                    <span>{getCategoryLabel(category)}</span>
                    {jurisdiction.trim() && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{jurisdiction.trim()}</span>
                      </>
                    )}
                    {!evidenceMeta && activeEvidenceDomain && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 text-[var(--fg)]">
                          <Link2 className="h-3 w-3" aria-hidden="true" />
                          {activeEvidenceDomain}
                        </span>
                      </>
                    )}
                    {selectedFile && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 text-[var(--fg)]">
                          <Paperclip className="h-3 w-3" aria-hidden="true" />
                          File attached
                        </span>
                      </>
                    )}
                  </div>

                  <div className="mt-5 pt-4 border-t border-dashed border-[var(--border)] flex items-center justify-between gap-2 text-xs">
                    <span className="text-[var(--fg-muted)] truncate">
                      —{" "}
                      <strong className="text-[var(--fg)]">
                        {author.trim() || "Author Name"}
                      </strong>
                    </span>
                    <span className="font-mono text-[var(--fg-subtle)] shrink-0">
                      {expiryDays}d window
                    </span>
                  </div>
                </article>
              </div>

              {/* Filing Checklist */}
              <div className="paper-card p-5 space-y-3">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--fg-subtle)] pb-2 border-b border-dashed border-[var(--border)]">
                  Filing Checklist
                </p>
                <ul className="space-y-2.5 text-sm">
                  {checklist.map((item) => (
                    <li
                      key={item.label}
                      className="flex items-center justify-between gap-2"
                    >
                      <span
                        className={cn(
                          "inline-flex items-center gap-2",
                          item.done
                            ? "text-[var(--fg)] font-medium"
                            : "text-[var(--fg-muted)]"
                        )}
                      >
                        {item.done ? (
                          <CheckCircle2
                            className="h-4 w-4 text-[var(--signal)] shrink-0"
                            aria-hidden="true"
                          />
                        ) : (
                          <Circle
                            className="h-4 w-4 text-[var(--fg-subtle)] shrink-0"
                            aria-hidden="true"
                          />
                        )}
                        {item.label}
                      </span>
                      {!item.done && item.onClick ? (
                        <button
                          type="button"
                          onClick={item.onClick}
                          className="font-mono text-xs font-semibold text-[var(--accent)] dark:text-[var(--signal)] hover:underline shrink-0 cursor-pointer"
                        >
                          {item.action} →
                        </button>
                      ) : !item.done && item.href && item.action ? (
                        <Link
                          href={item.href}
                          className="font-mono text-xs font-semibold text-[var(--accent)] dark:text-[var(--signal)] hover:underline shrink-0"
                        >
                          {item.action} →
                        </Link>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </div>
            </aside>
          </div>
        )}
      </main>

      <Footer />

      <WalletModal
        isOpen={walletModalOpen}
        onClose={() => setWalletModalOpen(false)}
      />

      <Modal
        isOpen={showConfirm}
        onClose={() => !isSubmitting && setShowConfirm(false)}
        preventClose={isSubmitting}
        title="Confirm Publication"
        subtitle="Content is locked read-only once pinned to the record."
        maxWidthClass="max-w-lg"
        footer={
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              disabled={isSubmitting}
              onClick={() => setShowConfirm(false)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              loading={isSubmitting}
              onClick={handleSubmit}
            >
              {selectedFile ? "Sign Upload & Publish" : "Sign & Publish"}
            </Button>
          </div>
        }
      >
        <div className="space-y-4 text-sm">
          <blockquote className="rounded-[2px] border border-[var(--border)] bg-[var(--bg-subtle)] p-4 font-display text-lg text-[var(--fg)] whitespace-pre-wrap">
            “{statement}”
          </blockquote>
          <dl className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <dt className="text-[var(--fg-subtle)] font-mono uppercase">
                Author
              </dt>
              <dd className="font-semibold mt-0.5">{author}</dd>
            </div>
            <div>
              <dt className="text-[var(--fg-subtle)] font-mono uppercase">
                Category
              </dt>
              <dd className="font-semibold mt-0.5">
                {getCategoryLabel(category)}
              </dd>
            </div>
            <div>
              <dt className="text-[var(--fg-subtle)] font-mono uppercase">
                Expiry Window
              </dt>
              <dd className="font-mono mt-0.5">
                {expiryDays} days ({expiryDatePreview})
              </dd>
            </div>
            <div>
              <dt className="text-[var(--fg-subtle)] font-mono uppercase">
                Proof Attached
              </dt>
              <dd className="font-mono mt-0.5">
                {evidenceMeta
                  ? evidenceMeta.siteName
                  : proofUrlInput.trim()
                  ? "Link"
                  : selectedFile
                  ? "File"
                  : "None"}
              </dd>
            </div>
          </dl>
        </div>
      </Modal>
    </div>
  );
}

export default function SubmitPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--fg)]">
          <Navigation />
          <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-16 text-sm text-[var(--fg-muted)]">
            Loading filing desk…
          </main>
          <Footer />
        </div>
      }
    >
      <SubmitPageInner />
    </Suspense>
  );
}
