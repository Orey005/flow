import { NextRequest, NextResponse } from 'next/server';
import { processBatch } from '@/lib/image-processing';
import type { OptimizationConfig } from '@/lib/types';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const config: OptimizationConfig = body.config;

    if (!config?.naming?.productName?.trim()) {
      return NextResponse.json({ error: 'Product name is required' }, { status: 400 });
    }
    if (!config.formats?.length) {
      return NextResponse.json({ error: 'At least one format is required' }, { status: 400 });
    }
    if (!config.variants?.length) {
      return NextResponse.json({ error: 'No images to process' }, { status: 400 });
    }
    if (!config.dimensions?.targetSizes?.length) {
      return NextResponse.json({ error: 'At least one target size is required' }, { status: 400 });
    }

    const imageSet = await processBatch(config);

    return NextResponse.json({
      setId: imageSet.id,
      images: imageSet.images,
      manifest: imageSet.manifest,
      totalFiles: imageSet.images.length,
    });
  } catch (err: unknown) {
    console.error('Optimize error:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Processing failed' },
      { status: 500 },
    );
  }
}
