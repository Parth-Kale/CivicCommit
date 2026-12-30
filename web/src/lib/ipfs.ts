// lib/ipfs.ts - Wallet-authenticated client IPFS helpers (uploads routed through /api/ipfs/upload)

import {
  MAX_IPFS_FILE_SIZE_BYTES,
  buildIpfsUploadAuthMessage,
} from "./file-validation";

export { MAX_IPFS_FILE_SIZE_BYTES };

const DEFAULT_GATEWAY = "gateway.pinata.cloud";

function normalizeGateway(raw?: string): string {
  if (!raw) return DEFAULT_GATEWAY;
  const cleaned = raw
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/\/+$/, "");
  return cleaned || DEFAULT_GATEWAY;
}

const IPFS_GATEWAY = normalizeGateway(process.env.NEXT_PUBLIC_IPFS_GATEWAY);

export interface UploadSigner {
  address: `0x${string}`;
  signMessage: (args: { message: string }) => Promise<`0x${string}`>;
}

async function computeSha256Hex(file: Blob): Promise<string> {
  const buffer = await file.arrayBuffer();
  const digest = await crypto.subtle.digest("SHA-256", buffer);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Upload a file to IPFS via the wallet-authenticated server-side /api/ipfs/upload endpoint.
 */
export async function uploadFileToIPFS(
  file: File | Blob,
  signer: UploadSigner
): Promise<string> {
  if (file.size <= 0) {
    throw new Error("Selected file cannot be empty.");
  }
  if (file.size > MAX_IPFS_FILE_SIZE_BYTES) {
    throw new Error("File size exceeds the 10 MB maximum limit.");
  }

  const uploadFile =
    file instanceof File
      ? file
      : new File([file], "uploaded-file.txt", {
          type: file.type || "application/octet-stream",
        });

  const sha256Hex = await computeSha256Hex(uploadFile);
  const timestamp = Date.now();
  const message = buildIpfsUploadAuthMessage(
    signer.address,
    sha256Hex,
    timestamp
  );
  const signature = await signer.signMessage({ message });

  const formData = new FormData();
  formData.append("file", uploadFile);
  formData.append("address", signer.address);
  formData.append("timestamp", String(timestamp));
  formData.append("signature", signature);

  const response = await fetch("/api/ipfs/upload", {
    method: "POST",
    body: formData,
  });

  let payload: { cid?: string; url?: string; error?: string } = {};
  try {
    payload = await response.json();
  } catch {
    // Non-JSON response handled below
  }

  if (!response.ok || !payload.cid) {
    throw new Error(
      payload.error || `Failed to upload to IPFS (HTTP ${response.status})`
    );
  }

  return payload.cid;
}

/**
 * Validates and normalizes an IPFS CID string. Returns null if malformed.
 */
export function normalizeCid(raw?: string | null): string | null {
  if (!raw) return null;
  let cleaned = raw.trim();
  if (!cleaned) return null;
  if (cleaned.startsWith("ipfs://")) {
    cleaned = cleaned.slice("ipfs://".length).replace(/^ipfs\//i, "");
  }
  if (/^https?:\/\//i.test(cleaned)) {
    return null;
  }
  if (/\s/.test(cleaned)) {
    return null;
  }
  // CIDv0 (Qm...) or CIDv1 (b...) safe character check
  if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]{10,}$/.test(cleaned)) {
    return null;
  }
  return cleaned;
}

/**
 * Get a public IPFS gateway URL for a valid CID. Returns empty string if invalid.
 */
export function getIPFSUrl(cid: string, filename?: string): string {
  const cleanCid = normalizeCid(cid);
  if (!cleanCid) return "";
  const baseUrl = `https://${IPFS_GATEWAY}/ipfs/${encodeURIComponent(cleanCid)}`;
  return filename
    ? `${baseUrl}?filename=${encodeURIComponent(filename)}`
    : baseUrl;
}

export function getAlternativeIPFSUrls(cid: string): string[] {
  const cleanCid = normalizeCid(cid);
  if (!cleanCid) return [];
  const encoded = encodeURIComponent(cleanCid);
  return [
    `https://${IPFS_GATEWAY}/ipfs/${encoded}`,
    `https://ipfs.io/ipfs/${encoded}`,
    `https://gateway.pinata.cloud/ipfs/${encoded}`,
    `https://dweb.link/ipfs/${encoded}`,
  ];
}

export function isPinataConfigured(): boolean {
  return Boolean(IPFS_GATEWAY);
}
