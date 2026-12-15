// lib/ipfs.ts - Safe client-side IPFS helpers (uploads routed through /api/ipfs/upload)

const DEFAULT_GATEWAY = 'gateway.pinata.cloud';
export const MAX_IPFS_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

function normalizeGateway(raw?: string): string {
  if (!raw) return DEFAULT_GATEWAY;
  const cleaned = raw.trim().replace(/^https?:\/\//i, '').replace(/\/+$/, '');
  return cleaned || DEFAULT_GATEWAY;
}

const IPFS_GATEWAY = normalizeGateway(process.env.NEXT_PUBLIC_IPFS_GATEWAY);

/**
 * Upload a file to IPFS via the server-side /api/ipfs/upload endpoint.
 */
export async function uploadFileToIPFS(file: File | Blob): Promise<string> {
  if (file.size > MAX_IPFS_FILE_SIZE_BYTES) {
    throw new Error('File size exceeds the 10 MB maximum limit.');
  }

  let uploadFile: File;
  if (file instanceof File) {
    uploadFile = file;
  } else {
    uploadFile = new File([file], 'uploaded-file', {
      type: file.type || 'application/octet-stream',
    });
  }

  const formData = new FormData();
  formData.append('file', uploadFile);

  const response = await fetch('/api/ipfs/upload', {
    method: 'POST',
    body: formData,
  });

  let payload: { cid?: string; url?: string; error?: string } = {};
  try {
    payload = await response.json();
  } catch {
    // Non-JSON error response handled below
  }

  if (!response.ok || !payload.cid) {
    throw new Error(
      payload.error || `Failed to upload to IPFS (HTTP ${response.status})`
    );
  }

  return payload.cid;
}

/**
 * Get a public IPFS gateway URL for a CID.
 */
export function getIPFSUrl(cid: string, filename?: string): string {
  const cleanCid = cid.trim();
  const baseUrl = `https://${IPFS_GATEWAY}/ipfs/${encodeURIComponent(cleanCid)}`;
  return filename ? `${baseUrl}?filename=${encodeURIComponent(filename)}` : baseUrl;
}

/**
 * Alternative gateway URLs for redundancy.
 */
export function getAlternativeIPFSUrls(cid: string): string[] {
  const cleanCid = encodeURIComponent(cid.trim());
  return [
    `https://${IPFS_GATEWAY}/ipfs/${cleanCid}`,
    `https://ipfs.io/ipfs/${cleanCid}`,
    `https://gateway.pinata.cloud/ipfs/${cleanCid}`,
    `https://dweb.link/ipfs/${cleanCid}`,
  ];
}

/**
 * Retrieve file data from IPFS using the configured gateway.
 */
export async function getFileFromIPFS(cid: string): Promise<Response> {
  const url = getIPFSUrl(cid);
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to retrieve file from IPFS (HTTP ${response.status})`);
  }
  return response;
}

/**
 * Convert CID to gateway URL.
 */
export async function convertCIDToUrl(cid: string): Promise<string> {
  return getIPFSUrl(cid);
}

/**
 * Check if a public IPFS gateway is configured.
 */
export function isPinataConfigured(): boolean {
  return Boolean(IPFS_GATEWAY);
}

/**
 * Upload with metadata (delegates to server-side upload route).
 */
export async function uploadFileWithMetadata(
  file: File | Blob,
  metadata: { name?: string; description?: string; [key: string]: unknown }
): Promise<{ cid: string; uploadData: { cid: string; url: string } }> {
  let uploadFile: File;
  if (file instanceof File) {
    uploadFile = metadata.name
      ? new File([file], metadata.name, { type: file.type })
      : file;
  } else {
    const fileName = metadata.name || 'uploaded-file';
    uploadFile = new File([file], fileName, {
      type: file.type || 'application/octet-stream',
    });
  }

  const cid = await uploadFileToIPFS(uploadFile);
  return {
    cid,
    uploadData: {
      cid,
      url: getIPFSUrl(cid),
    },
  };
}
