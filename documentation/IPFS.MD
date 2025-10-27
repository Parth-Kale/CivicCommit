# IPFS Integration Documentation

## Overview

CivicCommit uses **Pinata** as the IPFS (InterPlanetary File System) gateway provider for decentralized file storage. This allows users to upload verification documents, proof files, and supporting materials that are too large to store directly on the blockchain.

**Location:** `lib/ipfs.ts`

---

## Table of Contents

1. [Technology Stack](#technology-stack)
2. [Configuration](#configuration)
3. [Architecture](#architecture)
4. [Core Functions](#core-functions)
5. [Usage Examples](#usage-examples)
6. [Security Considerations](#security-considerations)
7. [Planned Features](#planned-features)

---

## Technology Stack

### Dependencies

| Library | Version | Purpose |
|---------|---------|---------|
| `pinata` | Latest | Pinata SDK for IPFS operations |

### Installation

```bash
npm install pinata
```

### IPFS Concepts

- **CID (Content Identifier):** Unique hash identifying content on IPFS
- **Gateway:** HTTP endpoint to access IPFS content
- **Pinning:** Keeping content permanently available on IPFS
- **Pinata:** Third-party pinning service with enhanced reliability

---

## Configuration

### Current Setup (Hardcoded)



```typescript
const PINATA_JWT = "eyJhbGci..."; // JWT authentication token
const PINATA_GATEWAY = "pink-glad-lobster-857.mypinata.cloud"; // Custom gateway
```

### Recommended Setup (Environment Variables)

**`.env.local`:**
```env
NEXT_PUBLIC_PINATA_JWT=your_jwt_token_here
NEXT_PUBLIC_PINATA_GATEWAY=your-gateway.mypinata.cloud
```

**Updated `ipfs.ts`:**
```typescript
const PINATA_JWT = process.env.NEXT_PUBLIC_PINATA_JWT;
const PINATA_GATEWAY = process.env.NEXT_PUBLIC_PINATA_GATEWAY;
```

### SDK Initialization

```typescript
import { PinataSDK } from "pinata";

const pinata = new PinataSDK({
  pinataJwt: PINATA_JWT,
  pinataGateway: PINATA_GATEWAY,
});
```

**Configuration Properties:**

| Property | Type | Description |
|----------|------|-------------|
| `pinataJwt` | `string` | Authentication token from Pinata dashboard |
| `pinataGateway` | `string` | Custom gateway domain (optional) |

---

## Architecture

### Upload Flow

```
User selects file
    ↓
[File Object]
    ↓
Convert Blob → File (if needed)
    ↓
uploadFileToIPFS(file)
    ↓
Pinata SDK upload
    ↓
[CID returned]
    ↓
Store CID in blockchain annotation
    ↓
Display IPFS URL to user
```

### Data Storage Strategy

| Data Type | Storage Location | Reason |
|-----------|------------------|--------|
| Statement text | Blockchain (Golem Base) | Small, searchable, permanent |
| Proof documents | IPFS (Pinata) | Large files, cost-effective |
| CID reference | Blockchain annotation | Links on-chain to off-chain data |

---

## Core Functions

### 1. `uploadFileToIPFS(file)`

Uploads a file to IPFS via Pinata and returns the CID.

**Signature:**
```typescript
async function uploadFileToIPFS(file: File | Blob): Promise<string>
```

**Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| `file` | `File \| Blob` | File or Blob object to upload |

**Returns:** `Promise<string>` - Content Identifier (CID)

**Throws:**
- `Error` if `PINATA_JWT` is not configured
- `Error` if `PINATA_GATEWAY` is not configured
- `Error` if upload fails

**Implementation Details:**

```typescript
export async function uploadFileToIPFS(file: File | Blob): Promise<string> {
  // 1. Validate configuration
  if (!PINATA_JWT) throw new Error('PINATA_JWT not configured');
  if (!PINATA_GATEWAY) throw new Error('PINATA_GATEWAY not configured');

  // 2. Convert Blob to File if needed
  let uploadFile: File;
  if (file instanceof File) {
    uploadFile = file;
  } else {
    uploadFile = new File([file], 'uploaded-file', { 
      type: file.type || 'application/octet-stream' 
    });
  }
  
  // 3. Upload using Pinata SDK
  const upload = await pinata.upload.public.file(uploadFile);
  
  // 4. Return CID
  return upload.cid;
}
```

**Console Output:**
- `Uploading file to Pinata: [filename] ([size] bytes)`
- `File uploaded successfully to Pinata!`
- `CID: [cid]`
- `IPFS URL: https://[gateway]/ipfs/[cid]`

---

### 2. `getIPFSUrl(cid, filename?)`

Generates a public gateway URL for accessing IPFS content.

**Signature:**
```typescript
function getIPFSUrl(cid: string, filename?: string): string
```

**Parameters:**

| Parameter | Type | Optional | Description |
|-----------|------|----------|-------------|
| `cid` | `string` | No | Content Identifier from IPFS |
| `filename` | `string` | Yes | Optional filename for download |

**Returns:** `string` - Full gateway URL

**Throws:**
- `Error` if `PINATA_GATEWAY` is not configured

**Examples:**

```typescript
// Basic URL
const url = getIPFSUrl('QmXyz123abc...');
// https://pink-glad-lobster-857.mypinata.cloud/ipfs/QmXyz123abc...

// URL with filename
const url = getIPFSUrl('QmXyz123abc...', 'proof-document.pdf');
// https://pink-glad-lobster-857.mypinata.cloud/ipfs/QmXyz123abc...?filename=proof-document.pdf
```

---

### 3. `getAlternativeIPFSUrls(cid)`

Returns multiple gateway URLs for redundancy and fallback options.

**Signature:**
```typescript
function getAlternativeIPFSUrls(cid: string): string[]
```

**Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| `cid` | `string` | Content Identifier |

**Returns:** `string[]` - Array of gateway URLs

**Example:**
```typescript
const urls = getAlternativeIPFSUrls('QmXyz123abc...');
// [
//   'https://pink-glad-lobster-857.mypinata.cloud/ipfs/QmXyz123abc...',
//   'https://ipfs.io/ipfs/QmXyz123abc...',
//   'https://gateway.pinata.cloud/ipfs/QmXyz123abc...',
//   'https://dweb.link/ipfs/QmXyz123abc...'
// ]
```

**Use Case:** Provides fallback options if the primary gateway fails or times out.

---

### 4. `getFileFromIPFS(cid)`

Retrieves file data directly from IPFS using Pinata gateway.

**Signature:**
```typescript
async function getFileFromIPFS(cid: string): Promise<any>
```

**Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| `cid` | `string` | Content Identifier |

**Returns:** `Promise<any>` - File data/content

**Throws:**
- `Error` if retrieval fails

---

### 5. `convertCIDToUrl(cid)`

Converts a CID to a gateway URL using Pinata SDK's conversion method.

**Signature:**
```typescript
async function convertCIDToUrl(cid: string): Promise<string>
```

**Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| `cid` | `string` | Content Identifier |

**Returns:** `Promise<string>` - Gateway URL

**Throws:**
- `Error` if conversion fails

---

### 6. `isPinataConfigured()`

Checks if Pinata credentials are properly configured.

**Signature:**
```typescript
function isPinataConfigured(): boolean
```

**Returns:** `boolean` - `true` if both JWT and gateway are set

**Example:**
```typescript
if (!isPinataConfigured()) {
  console.error('Pinata is not configured. Please set PINATA_JWT and PINATA_GATEWAY.');
  return;
}

// Proceed with IPFS operations
```

---

### 7. `uploadFileWithMetadata(file, metadata)`

Uploads a file with additional metadata attached.

**Signature:**
```typescript
async function uploadFileWithMetadata(
  file: File | Blob,
  metadata: { name?: string; description?: string; [key: string]: any }
): Promise<{ cid: string; uploadData: any }>
```

**Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| `file` | `File \| Blob` | File to upload |
| `metadata` | `object` | Metadata object |
| `metadata.name` | `string` (optional) | Custom filename |
| `metadata.description` | `string` (optional) | File description |

**Returns:** `Promise<{ cid: string; uploadData: any }>` - CID and upload details

**Throws:**
- `Error` if upload fails

**Example:**
```typescript
const result = await uploadFileWithMetadata(file, {
  name: 'government-id.pdf',
  description: 'Government identification for politician verification',
  role: 'politician',
  uploadedBy: walletAddress
});

console.log('CID:', result.cid);
```

---

## Usage Examples

### Example 1: Basic File Upload in LoginPage

**Location:** `app/login/page.tsx`

```typescript
import { uploadFileToIPFS, getIPFSUrl } from '@/lib/ipfs';

const handleFileUpload = async (file: File) => {
  try {
    console.log('Uploading proof file to IPFS...');
    const cid = await uploadFileToIPFS(file);
    console.log('File uploaded successfully! CID:', cid);
    
    // Store CID in verification entity
    await submitVerificationQuery(
      golemClient,
      address,
      selectedRole,
      durationDays,
      `File uploaded: ${file.name}`,
      cid // Pass CID as ipfs_hash
    );
    
  } catch (error) {
    console.error('Upload failed:', error);
    alert('Failed to upload file to IPFS');
  }
};
```

### Example 2: Display Uploaded File

```typescript
const ProofDisplay = ({ ipfsHash }: { ipfsHash: string }) => {
  if (!ipfsHash) return <p>No proof file attached</p>;
  
  const url = getIPFSUrl(ipfsHash);

  return (
    <div>
      <h3>Proof Document</h3>
      <a href={url} target="_blank" rel="noopener noreferrer">
        View on IPFS
      </a>
    </div>
  );
};
```

### Example 3: File Upload with Metadata

```typescript
const uploadProofFile = async (file: File, role: string, address: string) => {
  const result = await uploadFileWithMetadata(file, {
    name: `${role}-verification-${Date.now()}.pdf`,
    description: `Verification proof for ${role}`,
    submitter: address,
    timestamp: Date.now()
  });
  
  return result.cid;
};
```

---

## Security Considerations

### 1. File Type Validation

Always validate file types and sizes before uploading:

```typescript
const ALLOWED_FILE_TYPES = [
  'application/pdf',
  'image/png',
  'image/jpeg',
  'text/plain',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
];

const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100MB

const validateFile = (file: File): boolean => {
  if (!ALLOWED_FILE_TYPES.includes(file.type)) {
    throw new Error('Invalid file type');
  }
  if (file.size > MAX_FILE_SIZE) {
    throw new Error('File too large');
  }
  return true;
};
```

### 3. Access Control

Only allow authenticated users to upload files:

```typescript
const handleUpload = async (file: File) => {
  if (!isConnected || !address) {
    throw new Error('Wallet must be connected to upload files');
  }
  
  return await uploadFileToIPFS(file);
};
```

---

## Planned Features

The following features are planned for future implementation to enhance security, performance, and user experience:

### 1. Rate Limiting

**Purpose:** Prevent spam uploads and abuse of IPFS service

**Implementation Plan:**
```typescript
// Planned: Rate limit per wallet address
const UPLOAD_COOLDOWN = 5000; // 5 seconds between uploads
const uploads = new Map<string, number>(); // address -> last upload timestamp

const uploadWithRateLimit = async (file: File, address: string) => {
  const lastUpload = uploads.get(address) || 0;
  const now = Date.now();
  
  if (now - lastUpload < UPLOAD_COOLDOWN) {
    throw new Error('Please wait before uploading again');
  }
  
  const cid = await uploadFileToIPFS(file);
  uploads.set(address, now);
  return cid;
};
```

**Features:**
- Per-wallet rate limiting
- Configurable cooldown periods based on role
- Daily upload limits per user
- Warning messages before limit is reached

---

### 2. Malware Scanning

**Purpose:** Ensure uploaded files are safe and don't contain malicious content

**Implementation Plan:**
```typescript
// Planned: Integrate with malware scanning service
const uploadSafely = async (file: File) => {
  // 1. Scan file before upload
  const scanResult = await malwareScanService.scan(file);
  
  if (!scanResult.safe) {
    throw new Error('File failed security scan');
  }
  
  // 2. Upload to IPFS only if safe
  return await uploadFileToIPFS(file);
};
```

**Potential Services:**
- VirusTotal API integration
- ClamAV scanning
- Custom content validation
- File signature verification

---

### 3. File Compression

**Purpose:** Reduce upload times and storage costs for large files

**Plan:**
- Automatic compression for large files (>10MB)
- Support for common formats: gzip, brotli
- Transparent decompression on retrieval

---
### 4. IPFS Pin Management

**Purpose:** Better control over pinned content lifecycle

**Plan:**
- Automatic unpinning of expired entities
- Pin status monitoring
- Backup pinning services
- Cost optimization for storage

---

### 5. Enhanced Metadata

**Purpose:** Better file organization and searchability

**Plan:**
- Automatic metadata extraction (file size, dimensions, duration)
- Thumbnail generation for images/videos
- Content categorization
- Search functionality by metadata

---

## Resources

### Official Documentation

- **Pinata Docs:** https://docs.pinata.cloud/
- **IPFS Docs:** https://docs.ipfs.tech/
- **Pinata SDK:** https://github.com/PinataCloud/pinata-sdk

### Pinata Configuration

- **Gateway:** `pink-glad-lobster-857.mypinata.cloud`
- **Dashboard:** https://app.pinata.cloud/
- **Account Type:** Personal account used for project development and testing
- **Pin Management:** All uploads are automatically pinned to the account's storage

**Note**:All files uploaded through the CivicCommit application are pinned using this personal Pinata account. For further production use, consider upgrading to a team or enterprise plan.

### Support

For IPFS/Pinata issues:
- Review Pinata documentation
- Check Pinata status page
- Contact Pinata support
- Verify IPFS gateway health