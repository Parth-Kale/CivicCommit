'use client';

import React, { useMemo, useRef, useState } from "react";
import { useAccount, useBalance, useSignMessage, useSwitchChain } from "wagmi";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileUp,
  Fuel,
  Link2,
  MessageSquareText,
  Wallet,
} from "lucide-react";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import Alert from "@/components/ui/Alert";
import { Highlighter } from "@/components/ui/Editorial";
import Modal from "@/components/ui/Modal";
import TxReceiptCard from "@/components/ui/TxReceiptCard";
import WalletModal from "@/components/ui/WalletModal";
import { useArkivClient } from "@/hooks/useArkivClient";
import { useInvalidateArkiv } from "@/hooks/useArkivQueries";
import { useVerificationStatus } from "@/hooks/useVerificationStatus";
import { submitVerificationQuery } from "@/lib/arkiv-operations";
import { MAX_IPFS_FILE_SIZE_BYTES, uploadFileToIPFS } from "@/lib/ipfs";
import {
  MAX_EXPIRY_DAYS,
  VALID_ROLES,
  getRoleColor,
  getRoleLabel,
  getRoleProofHint,
} from "@/lib/roles";
import { RABDI_FAUCET_URL, rabdi } from "@/lib/wagmi";
import { cn } from "@/lib/utils";

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export default function LoginPage() {
  const { address, isConnected } = useAccount();
  const { switchChain } = useSwitchChain();
  const { signMessageAsync } = useSignMessage();
  const { data: balance } = useBalance({
    address,
    chainId: rabdi.id,
    query: { enabled: Boolean(address) },
  });
  const { walletClient, isWrongNetwork } = useArkivClient();
  const invalidateArkiv = useInvalidateArkiv();
  const {
    isVerified,
    isRootVerifier,
    userRole,
    pendingQueries,
    expiresAtMs,
  } = useVerificationStatus();

  const [walletModalOpen, setWalletModalOpen] = useState(false);
  const [selectedRole, setSelectedRole] = useState("");
  const [durationDays, setDurationDays] = useState(90);
  const [proofType, setProofType] = useState<"text" | "link" | "file">("link");
  const [proofText, setProofText] = useState("");
  const [proofLink, setProofLink] = useState("");
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [receipt, setReceipt] = useState<{
    txHash: string;
    entityKey: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const roleOptions = useMemo(() => Object.values(VALID_ROLES), []);
  const activeBalance = balance ? parseFloat(balance.formatted) : null;
  const needsFaucet =
    isConnected && !isWrongNetwork && activeBalance !== null && activeBalance === 0;

  const validationError = useMemo(() => {
    if (!isConnected || !address) return "Connect your wallet first.";
    if (isWrongNetwork) return "Switch your wallet to Arkiv Rabdi Testnet.";
    if (!walletClient) return "Waiting for wallet signer…";
    if (!selectedRole) return "Select a role to request verification for.";
    if (durationDays < 30 || durationDays > MAX_EXPIRY_DAYS)
      return `Duration must be between 30 and ${MAX_EXPIRY_DAYS} days.`;
    if (proofType === "text" && !proofText.trim())
      return "Enter a brief public proof description.";
    if (proofType === "link") {
      if (!proofLink.trim()) return "Enter a publicly accessible proof URL.";
      if (!isValidHttpUrl(proofLink))
        return "Proof URL must start with http:// or https://.";
    }
    if (proofType === "file" && !proofFile)
      return "Select a supporting file (max 10 MB).";
    return null;
  }, [
    isConnected,
    address,
    isWrongNetwork,
    walletClient,
    selectedRole,
    durationDays,
    proofType,
    proofText,
    proofLink,
    proofFile,
  ]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    if (file && file.size > MAX_IPFS_FILE_SIZE_BYTES) {
      setSubmitError("File exceeds the 10 MB maximum limit.");
      setProofFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }
    setSubmitError("");
    setProofFile(file);
  };

  const handleSubmit = async () => {
    if (!walletClient || !address || isWrongNetwork) return;
    setIsSubmitting(true);
    setSubmitError("");

    try {
      let proofIpfsHash: string | undefined;
      let finalProofText = "";

      if (proofType === "file" && proofFile) {
        proofIpfsHash = await uploadFileToIPFS(proofFile, {
          address,
          signMessage: ({ message }) => signMessageAsync({ message }),
        });
        finalProofText = `Uploaded public proof document: ${proofFile.name}`;
      } else if (proofType === "link") {
        finalProofText = proofLink.trim();
      } else {
        finalProofText = proofText.trim();
      }

      setShowConfirm(false);
      const res = await submitVerificationQuery(walletClient, {
        walletAddress: address,
        role: selectedRole,
        durationDays,
        proofType,
        proofText: finalProofText,
        proofIpfsHash,
      });

      setReceipt({ txHash: res.txHash, entityKey: res.entityKey });
      setSelectedRole("");
      setProofText("");
      setProofLink("");
      setProofFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      await invalidateArkiv();
    } catch (err) {
      setShowConfirm(false);
      setSubmitError(
        err instanceof Error
          ? err.message
          : "Failed to submit verification request."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--fg)] overflow-x-clip">
      <Navigation />

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-14">
        <div className="mb-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)] dark:text-[var(--signal)] mb-1.5">
            Step 1 · Identity & Role
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight">
            {isConnected ? (
              <>
                Role <Highlighter>Verification</Highlighter>
              </>
            ) : (
              <>
                Connect & <Highlighter>Verify</Highlighter>
              </>
            )}
          </h1>
          <p className="mt-2 text-base text-[var(--fg-muted)] leading-relaxed">
            Connect any browser wallet on Arkiv Rabdi and submit a publicly
            verifiable proof so Root Verifiers can issue your on-chain role.
          </p>
        </div>

        {/* Public Proof Privacy Warning */}
        <Alert
          type="warning"
          title="Verification proofs are public — do not upload private IDs"
          message="All proof text, links, and uploaded IPFS files are stored publicly and read-only on-chain / IPFS for auditability. Share public links instead: your official website, GitHub profile, press bio, charity registry, or a public social post mentioning your wallet address."
          className="mb-6"
        />

        {/* Current Verification / Pending Status Banners */}
        {isConnected && isRootVerifier && (
          <Alert
            type="success"
            title="Authorized Root Verifier"
            message="This wallet is allowlisted in NEXT_PUBLIC_AUTHORIZED_VERIFIERS. You can review and approve role requests—including your own dev verification—on the Role Requests dashboard."
            action={{ label: "Open Role Requests", href: "/verification" }}
            className="mb-6"
          />
        )}

        {isConnected && isVerified && userRole && (
          <Alert
            type="success"
            title={`Verified as ${getRoleLabel(userRole)}`}
            message={
              expiresAtMs
                ? `Active through ${new Date(expiresAtMs).toLocaleDateString()}. You can publish statements immediately or submit a renewal request below.`
                : "Your wallet holds an active on-chain role verification."
            }
            action={{ label: "Submit a Statement", href: "/submit" }}
            secondaryAction={{ label: "My Profile", href: "/profile" }}
            className="mb-6"
          />
        )}

        {isConnected && pendingQueries.length > 0 && !receipt && (
          <div className="card-elevated rounded-xl p-5 mb-6 border-l-4 border-l-amber-500">
            <div className="flex items-center gap-2 text-sm font-semibold text-amber-700 dark:text-amber-300 mb-2">
              <Clock className="h-4 w-4" aria-hidden="true" />
              Pending Verification Request ({pendingQueries.length})
            </div>
            <div className="space-y-2">
              {pendingQueries.map((q) => (
                <div
                  key={q.entityKey}
                  className="flex flex-wrap items-center justify-between gap-2 text-sm bg-[var(--bg-subtle)] rounded-lg p-3 border border-[var(--border)]"
                >
                  <div className="flex items-center gap-2">
                    <Badge color={getRoleColor(q.role)}>
                      {getRoleLabel(q.role)}
                    </Badge>
                    <span className="text-[var(--fg-muted)]">
                      {q.durationDays} days
                    </span>
                  </div>
                  <span className="font-mono text-xs text-[var(--fg-subtle)]">
                    {new Date(q.timestamp).toLocaleDateString()}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {receipt ? (
          <TxReceiptCard
            title="Verification Request Submitted"
            description="Your public role verification request is live on Arkiv Rabdi and queued for Root Verifier review."
            txHash={receipt.txHash}
            entityKey={receipt.entityKey}
            primaryHref="/profile"
            primaryLabel="View My Profile"
            secondaryHref={isRootVerifier ? "/verification" : "/public-directory"}
            secondaryLabel={
              isRootVerifier ? "Approve on Role Queue" : "Browse Directory"
            }
            onReset={() => setReceipt(null)}
            resetLabel="Submit Another"
          />
        ) : !isConnected ? (
          <div className="card-elevated rounded-xl p-8 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--surface-2)] border border-[var(--border)]">
              <Wallet className="h-6 w-6 text-[var(--fg)]" aria-hidden="true" />
            </div>
            <h2 className="font-display text-2xl font-semibold mb-2">
              Connect your browser wallet
            </h2>
            <p className="text-sm text-[var(--fg-muted)] mb-6 max-w-md mx-auto">
              Supports MetaMask, Rabby, Coinbase Wallet, Brave Wallet, and any
              injected EVM wallet on Arkiv Rabdi (Chain {rabdi.id}).
            </p>
            <Button
              variant="primary"
              size="lg"
              onClick={() => setWalletModalOpen(true)}
            >
              <Wallet className="h-4 w-4" aria-hidden="true" />
              Connect Wallet
            </Button>
          </div>
        ) : (
          <div className="card-elevated rounded-xl p-6 sm:p-8 space-y-6">
            {isWrongNetwork && (
              <Alert
                type="warning"
                title="Wrong Network"
                message={`Switch your wallet to Arkiv Rabdi Testnet (Chain ID ${rabdi.id}) to continue.`}
                action={{
                  label: "Switch to Rabdi",
                  onClick: () => switchChain({ chainId: rabdi.id }),
                }}
              />
            )}

            {needsFaucet && (
              <Alert
                type="info"
                title="0 tGLM balance detected"
                message="You need free testnet tGLM to pay gas on Arkiv Rabdi."
                action={{
                  label: "Open Rabdi Faucet",
                  href: RABDI_FAUCET_URL,
                  external: true,
                }}
              />
            )}

            {/* Step 1: Role Selection */}
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--fg-subtle)] mb-3">
                1. Choose Your Public Role *
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {roleOptions.map((role) => {
                  const selected = selectedRole === role.id;
                  return (
                    <button
                      key={role.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => {
                        setSelectedRole(role.id);
                        setSubmitError("");
                      }}
                      className={cn(
                        "rounded-lg border p-3.5 text-left transition-colors cursor-pointer",
                        selected
                          ? "border-[var(--accent)] dark:border-[var(--signal)] bg-[var(--accent-soft)] dark:bg-[var(--signal-soft)]"
                          : "border-[var(--border)] bg-[var(--bg)] hover:border-[var(--border-strong)]"
                      )}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-sm font-semibold text-[var(--fg)]">
                          {role.label}
                        </span>
                        {selected && (
                          <CheckCircle2
                            className="h-4 w-4 text-[var(--accent)] dark:text-[var(--signal)] shrink-0"
                            aria-hidden="true"
                          />
                        )}
                      </div>
                      <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                        {role.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Public Proof */}
            {selectedRole && (
              <div className="pt-5 border-t border-[var(--border)] space-y-4">
                <div>
                  <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--fg-subtle)] mb-1">
                    2. Provide Public Proof *
                  </h2>
                  <p className="text-sm text-[var(--fg-muted)]">
                    {getRoleProofHint(selectedRole)}
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: "link", label: "Public Link", Icon: Link2 },
                      { id: "text", label: "Text Note", Icon: MessageSquareText },
                      { id: "file", label: "Public File", Icon: FileUp },
                    ] as const
                  ).map(({ id, label, Icon }) => (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={proofType === id}
                      onClick={() => {
                        setProofType(id);
                        setSubmitError("");
                      }}
                      className={cn(
                        "inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs sm:text-sm font-semibold cursor-pointer transition-colors",
                        proofType === id
                          ? "bg-[var(--fg)] text-[var(--bg)] border-[var(--fg)]"
                          : "bg-[var(--bg)] text-[var(--fg-muted)] border-[var(--border)] hover:border-[var(--border-strong)]"
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      {label}
                    </button>
                  ))}
                </div>

                {proofType === "link" && (
                  <div>
                    <label
                      htmlFor="proof-link"
                      className="block text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)] mb-1.5"
                    >
                      Public URL
                    </label>
                    <input
                      id="proof-link"
                      type="url"
                      value={proofLink}
                      onChange={(e) => setProofLink(e.target.value)}
                      placeholder="https://github.com/your-handle or https://official.gov/bio"
                      className="w-full h-11 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3.5 text-sm text-[var(--fg)]"
                    />
                  </div>
                )}

                {proofType === "text" && (
                  <div>
                    <label
                      htmlFor="proof-text"
                      className="block text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)] mb-1.5"
                    >
                      Public Statement of Proof
                    </label>
                    <textarea
                      id="proof-text"
                      rows={4}
                      value={proofText}
                      onChange={(e) => setProofText(e.target.value)}
                      placeholder="Describe verifiable public links or affiliations (never include private ID numbers or home addresses)…"
                      className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3.5 text-sm text-[var(--fg)]"
                    />
                  </div>
                )}

                {proofType === "file" && (
                  <div>
                    <label
                      htmlFor="proof-file"
                      className="block text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)] mb-1.5"
                    >
                      Public Supporting Document (PDF, DOC, DOCX, TXT, PNG, JPG · max 10 MB)
                    </label>
                    <input
                      ref={fileInputRef}
                      id="proof-file"
                      type="file"
                      accept=".pdf,.txt,.doc,.docx,.png,.jpg,.jpeg"
                      onChange={handleFileChange}
                      className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-sm text-[var(--fg)] file:mr-3 file:rounded-md file:border-0 file:bg-[var(--surface-2)] file:px-3 file:py-1 file:text-xs file:font-semibold file:text-[var(--fg)]"
                    />
                    <p className="mt-1.5 text-xs text-[var(--fg-subtle)]">
                      Uploading prompts a free EIP-191 wallet signature to
                      authenticate your request. File is pinned publicly to IPFS.
                    </p>
                  </div>
                )}

                {/* Step 3: Duration */}
                <div className="pt-4">
                  <div className="flex items-center justify-between mb-2">
                    <label
                      htmlFor="duration-slider"
                      className="text-sm font-semibold uppercase tracking-wider text-[var(--fg-subtle)]"
                    >
                      3. Requested Duration
                    </label>
                    <span className="font-mono text-sm font-semibold text-[var(--fg)]">
                      {durationDays} days
                    </span>
                  </div>
                  <input
                    id="duration-slider"
                    type="range"
                    min={30}
                    max={MAX_EXPIRY_DAYS}
                    value={durationDays}
                    onChange={(e) => setDurationDays(Number(e.target.value))}
                    className="w-full accent-[var(--accent)]"
                  />
                  <div className="flex justify-between text-xs font-mono text-[var(--fg-subtle)] mt-1">
                    <span>30d min</span>
                    <span>{MAX_EXPIRY_DAYS}d max (extensible)</span>
                  </div>
                </div>
              </div>
            )}

            {submitError && (
              <Alert
                type="error"
                title="Submission error"
                message={submitError}
              />
            )}

            <div className="pt-4 border-t border-[var(--border)] flex flex-col sm:flex-row gap-3 justify-between items-center">
              <div className="flex items-center gap-2 text-xs text-[var(--fg-subtle)]">
                <Fuel className="h-3.5 w-3.5" aria-hidden="true" />
                {activeBalance !== null
                  ? `Balance: ${activeBalance.toFixed(4)} tGLM`
                  : "Arkiv Rabdi Testnet"}
              </div>
              <Button
                variant="primary"
                size="lg"
                disabled={Boolean(validationError) || isSubmitting}
                onClick={() => {
                  if (validationError) setSubmitError(validationError);
                  else setShowConfirm(true);
                }}
              >
                Review & Submit Request
              </Button>
            </div>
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
        title="Confirm Public Verification Request"
        subtitle="Your proof will be publicly readable on Arkiv Rabdi."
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
              {proofType === "file"
                ? "Sign Upload & Submit"
                : "Sign & Submit Request"}
            </Button>
          </div>
        }
      >
        <div className="space-y-4 text-sm">
          <div className="flex justify-between gap-4">
            <span className="text-[var(--fg-subtle)]">Requested Role</span>
            <Badge color={getRoleColor(selectedRole)}>
              {getRoleLabel(selectedRole)}
            </Badge>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-[var(--fg-subtle)]">Duration</span>
            <span className="font-mono font-medium">{durationDays} days</span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-[var(--fg-subtle)]">Proof Type</span>
            <span className="capitalize font-medium">{proofType}</span>
          </div>
          <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-3 text-xs break-all">
            {proofType === "file"
              ? `${proofFile?.name} (${((proofFile?.size || 0) / 1024 / 1024).toFixed(2)} MB)`
              : proofType === "link"
              ? proofLink
              : proofText}
          </div>
          <div className="flex items-start gap-2 text-xs text-amber-800 dark:text-amber-300">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              Confirm this proof contains no sensitive personal data (such as
              government ID scans or private addresses).
            </span>
          </div>
        </div>
      </Modal>
    </div>
  );
}
