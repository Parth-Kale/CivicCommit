import { NextResponse } from 'next/server';
import { PinataSDK } from 'pinata';

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
const ALLOWED_EXTENSIONS = new Set([
  '.pdf',
  '.txt',
  '.doc',
  '.docx',
  '.png',
  '.jpg',
  '.jpeg',
]);

function normalizeGateway(raw?: string): string {
  if (!raw) return 'gateway.pinata.cloud';
  return raw.trim().replace(/^https?:\/\//i, '').replace(/\/+$/, '') || 'gateway.pinata.cloud';
}

function getExtension(filename: string): string {
  const lastDot = filename.lastIndexOf('.');
  return lastDot >= 0 ? filename.slice(lastDot).toLowerCase() : '';
}

export async function POST(request: Request) {
  const pinataJwt = process.env.PINATA_JWT;
  const gateway = normalizeGateway(process.env.NEXT_PUBLIC_IPFS_GATEWAY);

  if (!pinataJwt) {
    return NextResponse.json(
      { error: 'IPFS upload is not configured on the server (missing PINATA_JWT).' },
      { status: 503 }
    );
  }

  try {
    const formData = await request.formData();
    const entry = formData.get('file');

    if (!entry || !(entry instanceof File)) {
      return NextResponse.json(
        { error: 'Missing file in upload request.' },
        { status: 400 }
      );
    }

    if (entry.size <= 0) {
      return NextResponse.json(
        { error: 'Uploaded file cannot be empty.' },
        { status: 400 }
      );
    }

    if (entry.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        { error: 'File size exceeds the 10 MB maximum limit.' },
        { status: 413 }
      );
    }

    const ext = getExtension(entry.name || '');
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      return NextResponse.json(
        {
          error: `Unsupported file extension "${ext || 'none'}". Allowed: ${Array.from(ALLOWED_EXTENSIONS).join(', ')}`,
        },
        { status: 400 }
      );
    }

    const pinata = new PinataSDK({
      pinataJwt,
      pinataGateway: gateway,
    });

    const upload = await pinata.upload.public.file(entry);

    return NextResponse.json({
      cid: upload.cid,
      url: `https://${gateway}/ipfs/${upload.cid}`,
    });
  } catch (error) {
    console.error('Server Pinata upload failed:', error);
    return NextResponse.json(
      {
        error: `Failed to upload to IPFS: ${error instanceof Error ? error.message : 'Unknown server error'}`,
      },
      { status: 500 }
    );
  }
}
