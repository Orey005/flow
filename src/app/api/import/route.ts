import { NextRequest, NextResponse } from 'next/server';
import { scanExportFolder } from '@/lib/file-scanner';

export async function POST(request: NextRequest) {
  try {
    const { folderPath } = await request.json();

    if (!folderPath || typeof folderPath !== 'string') {
      return NextResponse.json({ error: 'folderPath is required' }, { status: 400 });
    }

    const { images, exportPath } = await scanExportFolder(folderPath);

    return NextResponse.json({ images, exportPath, count: images.length });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to scan folder';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
