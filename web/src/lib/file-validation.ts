/**
 * Pure file extension and magic-byte validation helpers for IPFS uploads.
 */

export const MAX_IPFS_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export const ALLOWED_EXTENSIONS = [
  ".pdf",
  ".txt",
  ".doc",
  ".docx",
  ".png",
  ".jpg",
  ".jpeg",
] as const;

const ALLOWED_EXTENSION_SET = new Set<string>(ALLOWED_EXTENSIONS);

export function getFileExtension(filename: string): string {
  const lastDot = filename.lastIndexOf(".");
  return lastDot >= 0 ? filename.slice(lastDot).toLowerCase() : "";
}

export function isAllowedExtension(filename: string): boolean {
  return ALLOWED_EXTENSION_SET.has(getFileExtension(filename));
}

function startsWithBytes(data: Uint8Array, signature: number[]): boolean {
  if (data.length < signature.length) return false;
  for (let i = 0; i < signature.length; i++) {
    if (data[i] !== signature[i]) return false;
  }
  return true;
}

function isLikelyPlainUtf8Text(data: Uint8Array): boolean {
  if (data.length === 0) return false;
  // Reject binary null bytes
  for (let i = 0; i < Math.min(data.length, 8192); i++) {
    if (data[i] === 0x00) return false;
  }
  try {
    const decoder = new TextDecoder("utf-8", { fatal: true });
    decoder.decode(data.subarray(0, Math.min(data.length, 8192)));
    return true;
  } catch {
    return false;
  }
}

export interface FileValidationResult {
  valid: boolean;
  error?: string;
}

/**
 * Verifies file extension, size, and magic-byte header consistency.
 */
export function validateFileMagicBytes(
  filename: string,
  bytes: Uint8Array
): FileValidationResult {
  if (bytes.length <= 0) {
    return { valid: false, error: "Uploaded file cannot be empty." };
  }
  if (bytes.length > MAX_IPFS_FILE_SIZE_BYTES) {
    return {
      valid: false,
      error: "File size exceeds the 10 MB maximum limit.",
    };
  }

  const ext = getFileExtension(filename);
  if (!ALLOWED_EXTENSION_SET.has(ext)) {
    return {
      valid: false,
      error: `Unsupported file extension "${ext || "none"}". Allowed: ${ALLOWED_EXTENSIONS.join(", ")}`,
    };
  }

  switch (ext) {
    case ".pdf": {
      // %PDF-
      const ok = startsWithBytes(bytes, [0x25, 0x50, 0x44, 0x46, 0x2d]);
      return ok
        ? { valid: true }
        : { valid: false, error: "File contents do not match a valid PDF header." };
    }
    case ".png": {
      // \x89PNG\r\n\x1a\n
      const ok = startsWithBytes(bytes, [
        0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
      ]);
      return ok
        ? { valid: true }
        : { valid: false, error: "File contents do not match a valid PNG header." };
    }
    case ".jpg":
    case ".jpeg": {
      // FF D8 FF
      const ok = startsWithBytes(bytes, [0xff, 0xd8, 0xff]);
      return ok
        ? { valid: true }
        : { valid: false, error: "File contents do not match a valid JPEG header." };
    }
    case ".docx": {
      // ZIP / OOXML container: PK\x03\x04
      const ok = startsWithBytes(bytes, [0x50, 0x4b, 0x03, 0x04]);
      return ok
        ? { valid: true }
        : { valid: false, error: "File contents do not match a valid DOCX container." };
    }
    case ".doc": {
      // OLE Compound File: D0 CF 11 E0 A1 B1 1A E1
      const ok = startsWithBytes(bytes, [
        0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1,
      ]);
      return ok
        ? { valid: true }
        : { valid: false, error: "File contents do not match a valid DOC file header." };
    }
    case ".txt": {
      return isLikelyPlainUtf8Text(bytes)
        ? { valid: true }
        : { valid: false, error: "TXT file must be valid UTF-8 plain text." };
    }
    default:
      return { valid: false, error: "Unsupported file type." };
  }
}

/**
 * Deterministic message signed by the user's wallet before uploading to IPFS.
 */
export function buildIpfsUploadAuthMessage(
  address: string,
  fileSha256Hex: string,
  timestamp: number
): string {
  return [
    "CivicCommit IPFS Upload",
    `Address: ${address.toLowerCase()}`,
    `File-SHA256: ${fileSha256Hex.toLowerCase()}`,
    `Timestamp: ${timestamp}`,
  ].join("\n");
}
