// lib/ipfs.ts - Pinata SDK integration (hardcoded credentials)
import { PinataSDK } from "pinata";

const IPFS_JWT = process.env.NEXT_PUBLIC_IPFS_JWC;
const IPFS_GATEWAY = process.env.NEXT_PUBLIC_IPFS_GATEWAY;

if (!IPFS_GATEWAY || !IPFS_JWT) {
  throw new Error("IPFS Environment Variables Missing");
}

//this works for now, replace these details in the .env file later
const PINATA_JWT = IPFS_JWT; // Your JWT token here
const PINATA_GATEWAY = IPFS_GATEWAY; 

// Initialize Pinata SDK
const pinata = new PinataSDK({
  pinataJwt: PINATA_JWT,
  pinataGateway: PINATA_GATEWAY,
});

/**
 * Upload a file to IPFS using Pinata SDK
 * @param file - File from <input type="file">
 * @returns CID string  
 */
export async function uploadFileToIPFS(file: File | Blob): Promise<string> {
  if (!PINATA_JWT) {
    throw new Error('PINATA_JWT not configured')
  }

  if (!PINATA_GATEWAY) {
    throw new Error('PINATA_GATEWAY not configured')
  }

  try {
    console.log(`Uploading file to Pinata: ${file instanceof File ? file.name : 'blob'} (${file.size} bytes)`)
    
    // Convert Blob to File if needed (Pinata SDK requires File object)
    let uploadFile: File;
    if (file instanceof File) {
      uploadFile = file;
    } else {
      // Convert Blob to File with a default name
      uploadFile = new File([file], 'uploaded-file', { type: file.type || 'application/octet-stream' });
    }
    
    // Upload file using the modern Pinata SDK
    const upload = await pinata.upload.public.file(uploadFile);
    
    console.log('File uploaded successfully to Pinata!')
    console.log(`CID: ${upload.cid}`)
    console.log(`IPFS URL: https://${PINATA_GATEWAY}/ipfs/${upload.cid}`)
    
    return upload.cid;
    
  } catch (error) {
    console.error('Pinata upload failed:', error)
    throw new Error(`Failed to upload to IPFS: ${error instanceof Error ? error.message : error}`)
  }
}

/**
 * Get a public IPFS gateway URL for a CID using your Pinata gateway
 */
export function getIPFSUrl(cid: string, filename?: string): string {
  if (!PINATA_GATEWAY) {
    throw new Error('PINATA_GATEWAY not configured')
  }
  
  const baseUrl = `https://${PINATA_GATEWAY}/ipfs/${cid}`
  return filename ? `${baseUrl}?filename=${encodeURIComponent(filename)}` : baseUrl
}

/**
 * Alternative gateway URLs for redundancy
 */
export function getAlternativeIPFSUrls(cid: string): string[] {
  return [
    PINATA_GATEWAY ? `https://${PINATA_GATEWAY}/ipfs/${cid}` : null,
    `https://ipfs.io/ipfs/${cid}`,
    `https://gateway.pinata.cloud/ipfs/${cid}`,
    `https://dweb.link/ipfs/${cid}`
  ].filter(Boolean) as string[]
}

/**
 * Retrieve file data from IPFS using Pinata gateway
 */
export async function getFileFromIPFS(cid: string): Promise<any> {
  try {
    const data = await pinata.gateways.public.get(cid)
    return data
  } catch (error) {
    console.error('Error retrieving file from IPFS:', error)
    throw new Error(`Failed to retrieve file: ${error instanceof Error ? error.message : error}`)
  }
}

/**
 * Convert CID to gateway URL using Pinata SDK
 */
export async function convertCIDToUrl(cid: string): Promise<string> {
  try {
    const url = await pinata.gateways.public.convert(cid)
    return url
  } catch (error) {
    console.error('Error converting CID to URL:', error)
    throw new Error(`Failed to convert CID: ${error instanceof Error ? error.message : error}`)
  }
}

/**
 * Check if Pinata is properly configured
 */
export function isPinataConfigured(): boolean {
  return !!(PINATA_JWT && PINATA_GATEWAY)
}

/**
 * Upload with additional metadata
 */
export async function uploadFileWithMetadata(
  file: File | Blob,
  metadata: { name?: string; description?: string; [key: string]: any }
): Promise<{ cid: string; uploadData: any }> {
  try {
    console.log(`Uploading file with metadata to Pinata...`)
    
    // Convert Blob to File if needed, or create new File with custom name
    let uploadFile: File;
    if (file instanceof File) {
      // If it's already a File and we have a custom name, create new File with that name
      uploadFile = metadata.name ? new File([file], metadata.name, { type: file.type }) : file;
    } else {
      // Convert Blob to File with provided name or default name
      const fileName = metadata.name || 'uploaded-file';
      uploadFile = new File([file], fileName, { type: file.type || 'application/octet-stream' });
    }
    
    const upload = await pinata.upload.public.file(uploadFile)
    
    console.log('File with metadata uploaded successfully!')
    console.log('Upload details:', upload)
    
    return {
      cid: upload.cid,
      uploadData: upload
    }
    
  } catch (error) {
    console.error('Upload with metadata failed:', error)
    throw new Error(`Failed to upload with metadata: ${error instanceof Error ? error.message : error}`)
  }
}