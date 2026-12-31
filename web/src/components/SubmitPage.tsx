'use client';

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useAccount, useSignMessage, useSwitchChain } from "wagmi";
import { GitBranch, Trash2 } from "lucide-react";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import Alert from "@/components/ui/Alert";
import { Highlighter } from "@/components/ui/Editorial";
import Modal from "@/components/ui/Modal";
import TxReceiptCard from "@/components/ui/TxReceiptCard";
import { useArkivClient } from "@/hooks/useArkivClient";
import { useInvalidateArkiv } from "@/hooks/useArkivQueries";
import { useVerificationStatus } from "@/hooks/useVerificationStatus";
import {
  submitStatement,
  utf8ByteLength,
} from "@/lib/arkiv-operations";
import { MAX_IPFS_FILE_SIZE_BYTES, uploadFileToIPFS } from "@/lib/ipfs";
import {
  MAX_EXPIRY_DAYS,
  STATEMENT_CATEGORIES,
  getCategoryLabel,
  getRoleColor,
  getRoleConfig,
  getRoleLabel,
} from "@/lib/roles";
import { rabdi } from "@/lib/wagmi";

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

  const [statement, setStatement] = useState("");
  const [author, setAuthor] = useState("");
  const [category, setCategory] = useState("general");
  const [jurisdiction, setJurisdiction] = useState("");
  const [expiryDays, setExpiryDays] = useState(30);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [draftLoaded, setDraftLoaded] = useState(false);

  const [showConfirm, setShowConfirm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [receipt, setReceipt] = useState<{
    txHash: string;
    entityKey: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Restore saved draft once on mount
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const draft = JSON.parse(raw) as {
          statement?: string;
          author?: string;
          category?: string;
          jurisdiction?: string;
        };
        if (draft.statement) setStatement(draft.statement);
        if (draft.author) setAuthor(draft.author);
        if (draft.category) setCategory(draft.category);
        if (draft.jurisdiction) setJurisdiction(draft.jurisdiction);
        setDraftLoaded(Boolean(draft.statement || draft.author));
      }
    } catch {
      // Ignore invalid local draft
    }
  }, []);

  // Persist draft automatically
  useEffect(() => {
    if (receipt) return;
    try {
      if (statement || author || jurisdiction) {
        window.localStorage.setItem(
          DRAFT_KEY,
          JSON.stringify({ statement, author, category, jurisdiction })
        );
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [statement, author, category, jurisdiction, receipt]);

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

  const validationError = useMemo(() => {
    if (!isConnected || !address) return "Connect your wallet first.";
    if (isWrongNetwork) return "Switch your wallet to Arkiv Rabdi Testnet.";
    if (!walletClient) return "Initializing wallet signer…";
    if (checkingRole) return "Checking verification status…";
    if (!isVerified || !userRole)
      return "Complete role verification before submitting statements.";
    if (!author.trim()) return "Enter the author or organization name.";
    if (authorBytes > 128) return "Author name exceeds Arkiv's 128-byte limit.";
    if (!statement.trim()) return "Enter your commitment statement.";
    if (contentBytes > 131072)
      return "Statement exceeds Arkiv's 128 KiB limit.";
    if (expiryDays < minExpiryDays)
      return `Minimum ${minExpiryDays} days required for ${getRoleLabel(userRole)}.`;
    if (expiryDays > MAX_EXPIRY_DAYS)
      return `Maximum ${MAX_EXPIRY_DAYS} days allowed on Arkiv Rabdi.`;
    return null;
  }, [
    isConnected,
    address,
    isWrongNetwork,
    walletClient,
    checkingRole,
    isVerified,
    userRole,
    author,
    authorBytes,
    statement,
    contentBytes,
    expiryDays,
    minExpiryDays,
  ]);

  const clearDraft = () => {
    setStatement("");
    setAuthor("");
    setCategory("general");
    setJurisdiction("");
    setDraftLoaded(false);
    try {
      window.localStorage.removeItem(DRAFT_KEY);
    } catch {
      // Ignore
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    if (file && file.size > MAX_IPFS_FILE_SIZE_BYTES) {
      setSubmitError("Selected file exceeds the 10 MB limit.");
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }
    setSubmitError("");
    setSelectedFile(file);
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

      setShowConfirm(false);
      const res = await submitStatement(walletClient, {
        content: statement,
        role: userRole,
        expiryDays,
        author,
        category,
        jurisdiction,
        ipfsHash,
        amendmentOf: amendKey || undefined,
      });

      setReceipt({ txHash: res.txHash, entityKey: res.entityKey });
      clearDraft();
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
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

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--fg)] overflow-x-clip">
      <Navigation />

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-14">
        <div className="mb-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)] dark:text-[var(--signal)] mb-1.5">
            Step 2 · Publish On-Chain
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight">
            {amendKey ? (
              <>
                Publish <Highlighter>Amendment</Highlighter>
              </>
            ) : (
              <>
                Submit a <Highlighter>Statement</Highlighter>
              </>
            )}
          </h1>
          <p className="mt-2 text-base text-[var(--fg-muted)] leading-relaxed">
            Entries are written read-only to Arkiv Rabdi with{" "}
            <code className="font-mono text-xs bg-[var(--surface-2)] px-1.5 py-0.5 rounded">
              permissionlessExtension
            </code>{" "}
            enabled so anyone can preserve them beyond 182 days.
          </p>
        </div>

        {amendKey && (
          <Alert
            type="info"
            title="Linking as Amendment"
            message={
              <span className="inline-flex items-center gap-1.5 flex-wrap">
                <GitBranch className="h-4 w-4" aria-hidden="true" />
                This new statement will reference original entity{" "}
                <code className="font-mono text-xs">{amendKey}</code> without
                altering it.
              </span>
            }
            className="mb-6"
          />
        )}

        {receipt ? (
          <TxReceiptCard
            title="Commitment Published On-Chain"
            description="Your statement is now live in the Public Directory with Pending status until reviewed by an independent verifier."
            txHash={receipt.txHash}
            entityKey={receipt.entityKey}
            primaryHref={`/statement/${receipt.entityKey}`}
            primaryLabel="Open Full Record & QR"
            secondaryHref="/public-directory"
            secondaryLabel="Browse Directory"
            onReset={() => setReceipt(null)}
            resetLabel="Publish Another"
          />
        ) : (
          <div className="card-elevated rounded-xl p-6 sm:p-8 space-y-6">
            {isWrongNetwork && (
              <Alert
                type="warning"
                title="Wrong Network"
                message="Switch your wallet to Arkiv Rabdi Testnet before publishing."
                action={{
                  label: "Switch to Rabdi",
                  onClick: () => switchChain({ chainId: rabdi.id }),
                }}
              />
            )}
            {!isConnected && (
              <Alert
                type="info"
                title="Wallet not connected"
                message="Connect your wallet and verify your role to publish commitments."
                action={{ label: "Connect & Verify", href: "/login" }}
              />
            )}
            {isConnected && !checkingRole && !isVerified && (
              <Alert
                type="warning"
                title="Verification required"
                message="Only wallets with an active on-chain role verification can publish statements."
                action={{ label: "Get Verified", href: "/login" }}
              />
            )}
            {draftLoaded && (
              <div className="flex items-center justify-between gap-2 text-xs text-[var(--fg-muted)] bg-[var(--bg-subtle)] rounded-lg border border-[var(--border)] px-3.5 py-2">
                <span>Draft automatically restored from local browser storage.</span>
                <button
                  type="button"
                  onClick={clearDraft}
                  className="inline-flex items-center gap-1 font-semibold text-[var(--accent)] hover:underline cursor-pointer"
                >
                  <Trash2 className="h-3 w-3" aria-hidden="true" />
                  Discard
                </button>
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (validationError) setSubmitError(validationError);
                else {
                  setSubmitError("");
                  setShowConfirm(true);
                }
              }}
              className="space-y-5"
            >
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="stmt-content"
                    className="text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)]"
                  >
                    Statement / Commitment *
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
                  placeholder="Write a clear, specific, and verifiable civic commitment…"
                  required
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3.5 text-sm sm:text-base text-[var(--fg)] leading-relaxed"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="stmt-author"
                      className="text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)]"
                    >
                      Author / Organization *
                    </label>
                    <span className="font-mono text-[11px] text-[var(--fg-subtle)]">
                      {authorBytes}/128 B
                    </span>
                  </div>
                  <input
                    id="stmt-author"
                    type="text"
                    value={author}
                    onChange={(e) => setAuthor(e.target.value)}
                    placeholder="Display name"
                    required
                    className="w-full h-10 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 text-sm text-[var(--fg)]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="stmt-category"
                    className="block text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)] mb-1.5"
                  >
                    Policy Category
                  </label>
                  <select
                    id="stmt-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full h-10 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 text-sm text-[var(--fg)]"
                  >
                    {STATEMENT_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="stmt-jurisdiction"
                  className="block text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)] mb-1.5"
                >
                  Jurisdiction / Region (Optional)
                </label>
                <input
                  id="stmt-jurisdiction"
                  type="text"
                  value={jurisdiction}
                  onChange={(e) => setJurisdiction(e.target.value)}
                  placeholder="e.g., Global, European Union, California, District 4"
                  maxLength={100}
                  className="w-full h-10 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 text-sm text-[var(--fg)]"
                />
              </div>

              <div>
                <label
                  htmlFor="stmt-file"
                  className="block text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)] mb-1.5"
                >
                  Supporting Evidence File (Optional · max 10 MB)
                </label>
                <input
                  ref={fileInputRef}
                  id="stmt-file"
                  type="file"
                  accept=".pdf,.txt,.doc,.docx,.png,.jpg,.jpeg"
                  onChange={handleFileChange}
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--fg)] file:mr-3 file:rounded-md file:border-0 file:bg-[var(--surface-2)] file:px-3 file:py-1 file:text-xs file:font-semibold file:text-[var(--fg)]"
                />
                {selectedFile && (
                  <p className="mt-1.5 text-xs text-[var(--fg-muted)]">
                    Selected: {selectedFile.name} (
                    {(selectedFile.size / 1024 / 1024).toFixed(2)} MB) — requires
                    wallet signature on upload.
                  </p>
                )}
              </div>

              {userRole && (
                <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-3.5 flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)]">
                    Publishing As
                  </span>
                  <div className="flex items-center gap-2">
                    <Badge color={getRoleColor(userRole)}>
                      {getRoleLabel(userRole)}
                    </Badge>
                    <Badge color="green">Verified Role</Badge>
                  </div>
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label
                    htmlFor="stmt-expiry"
                    className="text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)]"
                  >
                    Initial Expiry Period (Est. {expiryDatePreview})
                  </label>
                  <span className="font-mono text-sm font-semibold text-[var(--fg)]">
                    {expiryDays} days
                  </span>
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
                <div className="flex justify-between text-xs font-mono text-[var(--fg-subtle)] mt-1">
                  <span>{minExpiryDays}d min</span>
                  <span>{MAX_EXPIRY_DAYS}d max (community-extensible)</span>
                </div>
              </div>

              {submitError && (
                <Alert type="error" title="Cannot submit" message={submitError} />
              )}

              <Button
                type="submit"
                variant="primary"
                size="lg"
                className="w-full"
                disabled={Boolean(validationError) || isSubmitting}
              >
                Preview & Publish
              </Button>
            </form>
          </div>
        )}
      </main>

      <Footer />

      <Modal
        isOpen={showConfirm}
        onClose={() => !isSubmitting && setShowConfirm(false)}
        preventClose={isSubmitting}
        title="Confirm On-Chain Publication"
        subtitle="Content is locked read-only once mined on Arkiv Rabdi."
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
          <blockquote className="rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-4 text-[var(--fg)] whitespace-pre-wrap">
            {statement}
          </blockquote>
          <dl className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <dt className="text-[var(--fg-subtle)]">Author</dt>
              <dd className="font-semibold mt-0.5">{author}</dd>
            </div>
            <div>
              <dt className="text-[var(--fg-subtle)]">Category</dt>
              <dd className="font-semibold mt-0.5">
                {getCategoryLabel(category)}
              </dd>
            </div>
            <div>
              <dt className="text-[var(--fg-subtle)]">Initial Expiry</dt>
              <dd className="font-mono mt-0.5">
                {expiryDays} days ({expiryDatePreview})
              </dd>
            </div>
            <div>
              <dt className="text-[var(--fg-subtle)]">Flags</dt>
              <dd className="font-mono mt-0.5">readonly + extensible</dd>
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
          <main className="flex-1 max-w-3xl w-full mx-auto px-4 py-16 text-sm text-[var(--fg-muted)]">
            Loading submission form…
          </main>
          <Footer />
        </div>
      }
    >
      <SubmitPageInner />
    </Suspense>
  );
}
