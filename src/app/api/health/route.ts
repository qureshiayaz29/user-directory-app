import { NextResponse } from 'next/server';
import { listFavoriteIds } from '@/server/db';

export const runtime = 'nodejs';

export async function GET() {
  try {
    // Touch DB by listing favorite IDs (cheap)
    const ids = listFavoriteIds();
    return NextResponse.json({ ok: true, uptime: process.uptime(), favoritesCount: ids.length });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'unknown error';
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}

