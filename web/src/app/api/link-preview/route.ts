import dns from "node:dns/promises";
import { NextResponse } from "next/server";
import {
  extractLinkMetadataFromHtml,
  isPrivateIpAddress,
  validatePublicHttpUrl,
  type EvidenceLinkMeta,
} from "@/lib/link-preview";

const FETCH_TIMEOUT_MS = 6000;
const MAX_HTML_BYTES = 512 * 1024; // 512 KiB

function fallbackMeta(url: string, warning: string): EvidenceLinkMeta {
  let host = url;
  try {
    host = new URL(url).hostname.replace(/^www\./i, "");
  } catch {
    // Keep raw
  }
  return {
    url,
    siteName: host,
    title: host,
    description: "",
    highlights: [],
    fetchWarning: warning,
  };
}

async function readBoundedText(
  response: Response,
  maxBytes: number
): Promise<string> {
  if (!response.body) {
    const text = await response.text();
    return text.slice(0, maxBytes);
  }
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      const remaining = maxBytes - total;
      if (remaining <= 0) break;
      if (value.byteLength > remaining) {
        chunks.push(value.subarray(0, remaining));
        total += remaining;
        break;
      }
      chunks.push(value);
      total += value.byteLength;
    }
  }
  try {
    await reader.cancel();
  } catch {
    // Ignore cancel errors
  }

  const combined = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder("utf-8", { fatal: false }).decode(combined);
}

export async function POST(request: Request) {
  let body: { url?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const rawUrl = typeof body?.url === "string" ? body.url : "";
  const validated = validatePublicHttpUrl(rawUrl);
  if (!validated.valid) {
    return NextResponse.json({ error: validated.error }, { status: 400 });
  }

  const targetUrl = validated.url;

  // Resolve DNS and block private/loopback/link-local targets (SSRF guard)
  try {
    const records = await dns.lookup(targetUrl.hostname, { all: true });
    if (
      records.length === 0 ||
      records.some((rec) => isPrivateIpAddress(rec.address))
    ) {
      return NextResponse.json(
        { error: "Target host resolves to a disallowed private address." },
        { status: 400 }
      );
    }
  } catch {
    return NextResponse.json(
      fallbackMeta(
        targetUrl.toString(),
        "Could not resolve hostname right now. The link can still be attached."
      )
    );
  }

  try {
    const response = await fetch(targetUrl.toString(), {
      method: "GET",
      redirect: "follow",
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      headers: {
        "User-Agent": "CivicCommitLinkPreview/2.0 (+https://github.com/Parth-Kale/CivicCommit)",
        Accept: "text/html,text/plain;q=0.8,*/*;q=0.5",
      },
    });

    if (!response.ok) {
      return NextResponse.json(
        fallbackMeta(
          targetUrl.toString(),
          `Source responded with HTTP ${response.status}. You can still attach this link as proof.`
        )
      );
    }

    const finalCheck = validatePublicHttpUrl(response.url || targetUrl.toString());
    if (!finalCheck.valid) {
      return NextResponse.json(
        { error: "Redirect target is not allowed." },
        { status: 400 }
      );
    }

    const contentType = (response.headers.get("content-type") || "").toLowerCase();
    if (!contentType.includes("text/html") && !contentType.includes("text/plain")) {
      return NextResponse.json(
        fallbackMeta(
          finalCheck.url.toString(),
          `Direct preview is unavailable for "${contentType || "unknown"}" files, but the link can still be attached.`
        )
      );
    }

    const rawBody = await readBoundedText(response, MAX_HTML_BYTES);

    if (contentType.includes("text/plain")) {
      const host = finalCheck.url.hostname.replace(/^www\./i, "");
      const lines = rawBody
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter((l) => l.length >= 25)
        .slice(0, 4)
        .map((l) => (l.length > 220 ? `${l.slice(0, 219)}…` : l));
      return NextResponse.json({
        url: finalCheck.url.toString(),
        siteName: host,
        title: host,
        description: lines[0] || "",
        highlights: lines.slice(1),
      } satisfies EvidenceLinkMeta);
    }

    const meta = extractLinkMetadataFromHtml(rawBody, finalCheck.url.toString());
    return NextResponse.json(meta);
  } catch (err) {
    const message =
      err instanceof Error && err.name === "TimeoutError"
        ? "Timed out fetching preview. You can still attach this link."
        : "Could not fetch page preview automatically. You can still attach this link.";
    return NextResponse.json(fallbackMeta(targetUrl.toString(), message));
  }
}
