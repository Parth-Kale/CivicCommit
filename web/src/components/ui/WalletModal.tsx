'use client';

import React, { useMemo } from "react";
import { useAccount, useBalance, useConnect, useDisconnect, useSwitchChain } from "wagmi";
import { ExternalLink, Fuel, LogOut, Wallet, CheckCircle2, AlertTriangle } from "lucide-react";
import Modal from "./Modal";
import Button from "./Button";
import Alert from "./Alert";
import CopyButton from "./CopyButton";
import { RABDI_FAUCET_URL, RABDI_RPC_URL, isSupportedChainId, rabdi } from "@/lib/wagmi";
import { formatShortHex } from "./AddressChip";

interface WalletModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function WalletModal({ isOpen, onClose }: WalletModalProps) {
  const { address, isConnected, chain } = useAccount();
  const { connect, connectors, error: connectError, isPending } = useConnect();
  const { disconnect } = useDisconnect();
  const { switchChain, isPending: isSwitching } = useSwitchChain();
  const { data: balance } = useBalance({
    address,
    chainId: rabdi.id,
    query: { enabled: Boolean(address) },
  });

  // Deduplicate connectors with identical names (e.g. MetaMask appearing twice via injected + metaMask)
  const uniqueConnectors = useMemo(() => {
    const seen = new Set<string>();
    return connectors.filter((c) => {
      const key = c.name.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [connectors]);

  const wrongNetwork = isConnected && chain && !isSupportedChainId(chain.id);
  const formattedBalance = balance ? parseFloat(balance.formatted) : null;
  const needsFaucet = isConnected && !wrongNetwork && formattedBalance !== null && formattedBalance === 0;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isConnected ? "Wallet & Network" : "Connect Wallet"}
      subtitle={
        isConnected
          ? "Manage your Arkiv Rabdi Testnet connection"
          : "Choose a browser wallet to sign CivicCommit transactions"
      }
      maxWidthClass="max-w-md"
    >
      {!isConnected ? (
        <div className="space-y-3">
          {uniqueConnectors.length === 0 ? (
            <Alert
              type="warning"
              title="No browser wallet detected"
              message="Install MetaMask, Rabby, Coinbase Wallet, or Brave Wallet to connect to CivicCommit."
            />
          ) : (
            uniqueConnectors.map((connector) => (
              <button
                key={connector.uid}
                type="button"
                disabled={isPending}
                onClick={() => {
                  connect(
                    { connector },
                    {
                      onSuccess: () => onClose(),
                    }
                  );
                }}
                className="w-full flex items-center justify-between gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-3.5 text-left hover:border-[var(--accent)] dark:hover:border-[var(--signal-line)] hover:bg-[var(--surface-2)] transition-colors cursor-pointer disabled:opacity-50"
              >
                <span className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-md bg-[var(--surface-2)] border border-[var(--border)] text-[var(--fg)]">
                    <Wallet className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block text-sm font-semibold text-[var(--fg)]">
                      {connector.name === "Injected"
                        ? "Browser Wallet (Injected)"
                        : connector.name}
                    </span>
                    <span className="block text-xs text-[var(--fg-subtle)]">
                      {connector.name === "MetaMask"
                        ? "MetaMask extension or mobile"
                        : "Rabby, Brave, Coinbase, Phantom, etc."}
                    </span>
                  </span>
                </span>
                <span className="text-xs font-medium text-[var(--fg-muted)]">
                  Connect →
                </span>
              </button>
            ))
          )}

          {connectError && (
            <Alert
              type="error"
              title="Connection failed"
              message={connectError.message}
            />
          )}

          <div className="pt-3 border-t border-[var(--border)] text-xs text-[var(--fg-subtle)] space-y-1">
            <p className="font-semibold text-[var(--fg-muted)]">
              Target Network: Arkiv Rabdi Testnet
            </p>
            <p className="font-mono">Chain ID: {rabdi.id} · Currency: tGLM</p>
            <p className="font-mono break-all">RPC: {RABDI_RPC_URL}</p>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-4">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)]">
                Connected Address
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--signal)]">
                <span className="h-2 w-2 rounded-full bg-[var(--signal)]" />
                Connected
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-sm font-medium text-[var(--fg)]">
                {formatShortHex(address || "", 10, 6)}
              </span>
              {address && <CopyButton value={address} label="Copy" />}
            </div>
          </div>

          <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)]">
                Network
              </span>
              {wrongNetwork ? (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600 dark:text-amber-400">
                  <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                  Wrong Network
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--signal)]">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Arkiv Rabdi ({rabdi.id})
                </span>
              )}
            </div>

            {balance && (
              <div className="flex items-center justify-between text-sm pt-2 border-t border-[var(--border)]">
                <span className="text-[var(--fg-muted)]">Testnet Balance</span>
                <span className="font-mono font-semibold text-[var(--fg)]">
                  {parseFloat(balance.formatted).toFixed(4)} {balance.symbol}
                </span>
              </div>
            )}

            {wrongNetwork && (
              <Button
                variant="primary"
                size="sm"
                loading={isSwitching}
                onClick={() => switchChain({ chainId: rabdi.id })}
                className="w-full mt-2"
              >
                Switch to Arkiv Rabdi
              </Button>
            )}
          </div>

          {needsFaucet && (
            <Alert
              type="info"
              title="Need testnet gas (tGLM)?"
              message="Your Rabdi balance is 0 tGLM. Grab free tokens from the Arkiv faucet before submitting transactions."
              action={{
                label: "Open Rabdi Faucet",
                href: RABDI_FAUCET_URL,
                external: true,
              }}
            />
          )}

          <div className="flex flex-col sm:flex-row gap-2 pt-2">
            <Button
              href="/profile"
              variant="secondary"
              className="flex-1"
              onClick={onClose}
            >
              My Profile
            </Button>
            <Button
              href={RABDI_FAUCET_URL}
              external
              variant="outline"
              className="flex-1"
            >
              <Fuel className="h-4 w-4" aria-hidden="true" />
              Faucet
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </Button>
          </div>

          <Button
            variant="ghost"
            className="w-full text-red-700 dark:text-red-400"
            onClick={() => {
              disconnect();
              onClose();
            }}
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Disconnect Wallet
          </Button>
        </div>
      )}
    </Modal>
  );
}
