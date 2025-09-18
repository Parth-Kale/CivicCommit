// lib/ipfs.ts - Pinata SDK integration (hardcoded credentials)
import { PinataSDK } from "pinata";

//this works for now, replace these details in the .env file later
const PINATA_JWT = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySW5mb3JtYXRpb24iOnsiaWQiOiI4OTIxYWU0Ny0yZjZiLTRjZGMtOWUzMy0zOTc2NDFiYjNkZTAiLCJlbWFpbCI6Im5pbWFpLmFzdGFrYWxhQGdtYWlsLmNvbSIsImVtYWlsX3ZlcmlmaWVkIjp0cnVlLCJwaW5fcG9saWN5Ijp7InJlZ2lvbnMiOlt7ImRlc2lyZWRSZXBsaWNhdGlvbkNvdW50IjoxLCJpZCI6IkZSQTEifSx7ImRlc2lyZWRSZXBsaWNhdGlvbkNvdW50IjoxLCJpZCI6Ik5ZQzEifV0sInZlcnNpb24iOjF9LCJtZmFfZW5hYmxlZCI6ZmFsc2UsInN0YXR1cyI6IkFDVElWRSJ9LCJhdXRoZW50aWNhdGlvblR5cGUiOiJzY29wZWRLZXkiLCJzY29wZWRLZXlLZXkiOiJlNjAyNzE5NTNmNTI5MDA3NjFlNyIsInNjb3BlZEtleVNlY3JldCI6ImNhNTYzNTJjOTRhYzU5OGFlNjI0NmM5NDJiMTQwNzg3MTRmNDQxOTNhOGJlYTRiNGQxNDU2YmZjZjhlYzcwZTciLCJleHAiOjE3ODk3MDkxMzJ9.Nt5cU2Yij80L1E3op85_0jTPR2pn8DQDg31x5rrprT8"; // Your JWT token here
const PINATA_GATEWAY = "pink-glad-lobster-857.mypinata.cloud"; 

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