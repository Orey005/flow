import { NextRequest, NextResponse } from 'next/server';
import sharp from 'sharp';
import fs from 'fs/promises';

export async function GET(request: NextRequest) {
  const filePath = request.nextUrl.searchParams.get('path');

  if (!filePath) {
    return NextResponse.json({ error: 'path parameter required' }, { status: 400 });
  }

  try {
    await fs.access(filePath);

    const buffer = await sharp(filePath)
      .resize(300, 300, { fit: 'contain', background: { r: 20, g: 20, b: 20, alpha: 1 } })
      .jpeg({ quality: 70 })
      .toBuffer();

    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        'Content-Type': 'image/jpeg',
        'Cache-Control': 'private, max-age=3600',
      },
    });
  } catch {
    return NextResponse.json({ error: 'Failed to generate thumbnail' }, { status: 500 });
  }
}
