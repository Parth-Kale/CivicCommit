import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { PinataSDK } from "pinata";
import { isAddress, isHex, verifyMessage, type Address, type Hex } from "viem";
import {
  buildIpfsUploadAuthMessage,
  validateFileMagicBytes,
} from "@/lib/file-validation";

const AUTH_WINDOW_MS = 5 * 60 * 1000; // ±5 minutes
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const MAX_UPLOADS_PER_WALLET = 10;
const MAX_UPLOADS_PER_IP = 20;

const walletBuckets = new Map<string, number[]>();
const ipBuckets = new Map<string, number[]>();

function normalizeGateway(raw?: string): string {
  if (!raw) return "gateway.pinata.cloud";
  return (
    raw
      .trim()
      .replace(/^https?:\/\//i, "")
      .replace(/\/+$/, "") || "gateway.pinata.cloud"
  );
}

function checkRateLimit(
  store: Map<string, number[]>,
  key: string,
  limit: number,
  now: number
): { allowed: boolean; retryAfterSec: number } {
  const cutoff = now - RATE_LIMIT_WINDOW_MS;
  const recent = (store.get(key) || []).filter((ts) => ts > cutoff);
  if (recent.length >= limit) {
    const oldest = recent[0];
    const retryAfterSec = Math.max(
      1,
      Math.ceil((oldest + RATE_LIMIT_WINDOW_MS - now) / 1000)
    );
    store.set(key, recent);
    return { allowed: false, retryAfterSec };
  }
  recent.push(now);
  store.set(key, recent);

  // Opportunistic cleanup to keep memory bounded
  if (store.size > 2000) {
    for (const [k, timestamps] of store.entries()) {
      const alive = timestamps.filter((ts) => ts > cutoff);
      if (alive.length === 0) store.delete(k);
      else store.set(k, alive);
    }
  }

  return { allowed: true, retryAfterSec: 0 };
}

function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim() || "unknown";
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

export async function POST(request: Request) {
  const pinataJwt = process.env.PINATA_JWT;
  const gateway = normalizeGateway(process.env.NEXT_PUBLIC_IPFS_GATEWAY);

  if (!pinataJwt) {
    return NextResponse.json(
      {
        error:
          "IPFS upload is not configured on the server (missing PINATA_JWT).",
      },
      { status: 503 }
    );
  }

  const now = Date.now();
  const clientIp = getClientIp(request);

  try {
    const formData = await request.formData();
    const entry = formData.get("file");
    const rawAddress = String(formData.get("address") || "").trim();
    const rawTimestamp = String(formData.get("timestamp") || "").trim();
    const rawSignature = String(formData.get("signature") || "").trim();

    if (!entry || !(entry instanceof File)) {
      return NextResponse.json(
        { error: "Missing file in upload request." },
        { status: 400 }
      );
    }

    if (!isAddress(rawAddress)) {
      return NextResponse.json(
        { error: "Missing or invalid wallet address." },
        { status: 401 }
      );
    }

    if (!isHex(rawSignature)) {
      return NextResponse.json(
        { error: "Missing or invalid wallet signature." },
        { status: 401 }
      );
    }

    const timestamp = Number(rawTimestamp);
    if (!Number.isFinite(timestamp) || Math.abs(now - timestamp) > AUTH_WINDOW_MS) {
      return NextResponse.json(
        { error: "Upload signature has expired. Please sign again." },
        { status: 401 }
      );
    }

    // Validate bytes & magic header
    const arrayBuffer = await entry.arrayBuffer();
    const fileBytes = new Uint8Array(arrayBuffer);
    const validation = validateFileMagicBytes(entry.name || "", fileBytes);
    if (!validation.valid) {
      return NextResponse.json(
        { error: validation.error || "Invalid file." },
        { status: validation.error?.includes("10 MB") ? 413 : 400 }
      );
    }

    // Verify EIP-191 wallet signature bound to file SHA-256 + timestamp
    const fileSha256Hex = createHash("sha256").update(fileBytes).digest("hex");
    const expectedMessage = buildIpfsUploadAuthMessage(
      rawAddress,
      fileSha256Hex,
      timestamp
    );

    const isValidSig = await verifyMessage({
      address: rawAddress as Address,
      message: expectedMessage,
      signature: rawSignature as Hex,
    });

    if (!isValidSig) {
      return NextResponse.json(
        { error: "Wallet signature verification failed for this file." },
        { status: 401 }
      );
    }

    // Rate limit per IP and per wallet
    const ipLimit = checkRateLimit(ipBuckets, clientIp, MAX_UPLOADS_PER_IP, now);
    if (!ipLimit.allowed) {
      return NextResponse.json(
        { error: "Too many uploads from this IP. Please try again later." },
        {
          status: 429,
          headers: { "Retry-After": String(ipLimit.retryAfterSec) },
        }
      );
    }

    const walletLimit = checkRateLimit(
      walletBuckets,
      rawAddress.toLowerCase(),
      MAX_UPLOADS_PER_WALLET,
      now
    );
    if (!walletLimit.allowed) {
      return NextResponse.json(
        { error: "Too many uploads from this wallet. Please try again later." },
        {
          status: 429,
          headers: { "Retry-After": String(walletLimit.retryAfterSec) },
        }
      );
    }

    const pinata = new PinataSDK({
      pinataJwt,
      pinataGateway: gateway,
    });

    const upload = await pinata.upload.public.file(
      new File([fileBytes], entry.name || "evidence", {
        type: entry.type || "application/octet-stream",
      })
    );

    return NextResponse.json({
      cid: upload.cid,
      sha256: fileSha256Hex,
      url: `https://${gateway}/ipfs/${upload.cid}`,
    });
  } catch (error) {
    console.error("Server Pinata upload failed:", error);
    return NextResponse.json(
      {
        error: `Failed to upload to IPFS: ${
          error instanceof Error ? error.message : "Unknown server error"
        }`,
      },
      { status: 500 }
    );
  }
}
