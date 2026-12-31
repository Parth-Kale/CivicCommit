/**
 * Pure SSRF validation and HTML metadata / key-points extraction helpers
 * for proof links attached to CivicCommit statements.
 */

export interface EvidenceLinkMeta {
  url: string;
  siteName: string;
  title: string;
  description: string;
  publishedAt?: string;
  highlights: string[];
  fetchWarning?: string;
}

export function isPrivateIpAddress(ip: string): boolean {
  const normalized = ip.trim().toLowerCase().replace(/^\[|\]$/g, "");

  // IPv6 checks
  if (normalized.includes(":")) {
    if (normalized === "::1" || normalized === "::") return true;
    // IPv4-mapped IPv6 (::ffff:127.0.0.1)
    if (normalized.startsWith("::ffff:")) {
      return isPrivateIpAddress(normalized.slice(7));
    }
    if (
      normalized.startsWith("fc") ||
      normalized.startsWith("fd") ||
      normalized.startsWith("fe80") ||
      normalized.startsWith("fe9") ||
      normalized.startsWith("fea") ||
      normalized.startsWith("feb")
    ) {
      return true;
    }
    return false;
  }

  // IPv4 checks
  const parts = normalized.split(".");
  if (parts.length !== 4) return false;
  const nums = parts.map((p) => Number(p));
  if (nums.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return true;

  const [a, b] = nums;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a >= 224) return true; // Multicast / reserved
  return false;
}

export function validatePublicHttpUrl(
  raw: string
): { valid: true; url: URL } | { valid: false; error: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: false, error: "Please enter a URL." };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      valid: false,
      error: "Invalid URL format. Include https:// or http://.",
    };
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return { valid: false, error: "Only http:// and https:// URLs are allowed." };
  }

  if (parsed.username || parsed.password) {
    return { valid: false, error: "URLs with embedded credentials are not allowed." };
  }

  const host = parsed.hostname.toLowerCase();
  if (
    !host ||
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal")
  ) {
    return { valid: false, error: "Local or private hostnames are not allowed." };
  }

  if (isPrivateIpAddress(host)) {
    return { valid: false, error: "Private or loopback IP addresses are not allowed." };
  }

  return { valid: true, url: parsed };
}

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  mdash: "—",
  ndash: "–",
  rsquo: "’",
  lsquo: "‘",
  rdquo: "”",
  ldquo: "“",
  hellip: "…",
};

export function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&#(\d+);/g, (_, dec) => {
      const code = Number(dec);
      return Number.isFinite(code) && code > 0 && code < 0x110000
        ? String.fromCodePoint(code)
        : "";
    })
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) && code > 0 && code < 0x110000
        ? String.fromCodePoint(code)
        : "";
    })
    .replace(/&([a-z]+);/gi, (match, name) => {
      const key = String(name).toLowerCase();
      return key in NAMED_ENTITIES ? NAMED_ENTITIES[key] : match;
    });
}

function cleanText(raw: string): string {
  return decodeHtmlEntities(raw.replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

function readMetaContent(html: string, names: string[]): string {
  for (const name of names) {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const patterns = [
      new RegExp(
        `<meta[^>]+(?:property|name)=["']${escaped}["'][^>]+content=["']([^"']*)["'][^>]*>`,
        "i"
      ),
      new RegExp(
        `<meta[^>]+content=["']([^"']*)["'][^>]+(?:property|name)=["']${escaped}["'][^>]*>`,
        "i"
      ),
    ];
    for (const re of patterns) {
      const match = html.match(re);
      if (match?.[1]) {
        const cleaned = cleanText(match[1]);
        if (cleaned) return cleaned;
      }
    }
  }
  return "";
}

function truncateText(text: string, maxLen: number): string {
  if (text.length <= maxLen) return text;
  const slice = text.slice(0, maxLen - 1);
  const lastSpace = slice.lastIndexOf(" ");
  return `${(lastSpace > maxLen * 0.6 ? slice.slice(0, lastSpace) : slice).trim()}…`;
}

/**
 * Extracts title, summary description, site name, publish date, and up to 4
 * key highlight snippets from a fetched HTML document.
 */
export function extractLinkMetadataFromHtml(
  html: string,
  finalUrl: string
): EvidenceLinkMeta {
  let host = finalUrl;
  try {
    host = new URL(finalUrl).hostname.replace(/^www\./i, "");
  } catch {
    // Keep finalUrl fallback
  }

  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = truncateText(
    readMetaContent(html, ["og:title", "twitter:title"]) ||
      (titleMatch?.[1] ? cleanText(titleMatch[1]) : "") ||
      host,
    180
  );

  const description = truncateText(
    readMetaContent(html, [
      "og:description",
      "twitter:description",
      "description",
    ]),
    360
  );

  const siteName = truncateText(
    readMetaContent(html, ["og:site_name", "application-name"]) || host,
    64
  );

  const publishedAt =
    readMetaContent(html, [
      "article:published_time",
      "og:article:published_time",
      "datePublished",
      "pubdate",
      "publish-date",
    ]) || undefined;

  // Strip noisy non-body regions before scanning for key points
  const stripped = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<svg[\s\S]*?<\/svg>/gi, " ")
    .replace(/<nav[\s\S]*?<\/nav>/gi, " ")
    .replace(/<footer[\s\S]*?<\/footer>/gi, " ")
    .replace(/<header[\s\S]*?<\/header>/gi, " ");

  const articleMatch =
    stripped.match(/<article[^>]*>([\s\S]*?)<\/article>/i) ||
    stripped.match(/<main[^>]*>([\s\S]*?)<\/main>/i);
  const scope = articleMatch?.[1] || stripped;

  const seen = new Set<string>();
  const addCandidate = (raw: string, out: string[]) => {
    const cleaned = cleanText(raw);
    if (cleaned.length < 40 || cleaned.length > 320) return;
    const norm = cleaned.toLowerCase();
    if (
      norm === title.toLowerCase() ||
      norm === description.toLowerCase() ||
      seen.has(norm)
    ) {
      return;
    }
    if (/cookie|privacy policy|subscribe|sign up|log in|all rights reserved/i.test(norm)) {
      return;
    }
    seen.add(norm);
    out.push(truncateText(cleaned, 220));
  };

  const highlights: string[] = [];

  // Prefer concise list items & body paragraphs inside article/main
  const blockRegex = /<(?:li|p)[^>]*>([\s\S]*?)<\/(?:li|p)>/gi;
  let match: RegExpExecArray | null;
  while ((match = blockRegex.exec(scope)) !== null && highlights.length < 4) {
    addCandidate(match[1], highlights);
  }

  return {
    url: finalUrl,
    siteName,
    title,
    description,
    publishedAt,
    highlights,
  };
}
