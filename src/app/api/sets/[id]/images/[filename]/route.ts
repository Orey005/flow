import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs/promises';
import { getImagePath } from '@/lib/sets-store';
import { FORMAT_MIME_TYPES } from '@/lib/constants';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string; filename: string }> },
) {
  const { id, filename } = await params;
  const filePath = getImagePath(id, filename);

  try {
    await fs.access(filePath);
    const buffer = await fs.readFile(filePath);

    const ext = filename.split('.').pop()?.toLowerCase() || '';
    const contentType = FORMAT_MIME_TYPES[ext] || 'application/octet-stream';

    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=31536000, immutable',
        ...corsHeaders,
      },
    });
  } catch {
    return NextResponse.json({ error: 'Image not found' }, { status: 404, headers: corsHeaders });
  }
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders });
}
