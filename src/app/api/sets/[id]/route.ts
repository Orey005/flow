import { NextRequest, NextResponse } from 'next/server';
import { getSet, deleteSet } from '@/lib/sets-store';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const set = await getSet(id);
  if (!set) {
    return NextResponse.json({ error: 'Set not found' }, { status: 404, headers: corsHeaders });
  }
  return NextResponse.json(set, { headers: corsHeaders });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const set = await getSet(id);
  if (!set) {
    return NextResponse.json({ error: 'Set not found' }, { status: 404, headers: corsHeaders });
  }
  await deleteSet(id);
  return NextResponse.json({ success: true }, { headers: corsHeaders });
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders });
}
