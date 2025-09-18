import { NextRequest, NextResponse } from 'next/server';
import {
  addFavoriteId,
  removeFavoriteId,
  hydrateFavorites,
  fetchAndCacheUser,
  favoriteExists,
  listFavoriteIds,
} from '@/server/db';

export const runtime = 'nodejs';

// GET /api/favorites -> hydrated user objects (possibly partially stale) + metadata
export async function GET() {
  const { users, staleIds, fetchedIds } = await hydrateFavorites();
  return NextResponse.json({ favorites: users, meta: { count: users.length, staleIds, fetchedIds, ids: listFavoriteIds() } });
}

// POST /api/favorites { id } -> add favorite by ID, returns hydrated user
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const { id } = body || {};
    if (typeof id !== 'number' || id <= 0) {
      return NextResponse.json({ error: 'Invalid id' }, { status: 400 });
    }
    if (favoriteExists(id)) {
      const user = (await fetchAndCacheUser(id)) || null; // refresh to latest
      if (!user) {
        return NextResponse.json({ error: 'Upstream user not found' }, { status: 404 });
      }
      return NextResponse.json({ favorite: user, existed: true }, { status: 200 });
    }
    addFavoriteId(id);
    const user = await fetchAndCacheUser(id);
    if (!user) {
      removeFavoriteId(id);
      return NextResponse.json({ error: 'Upstream user not found' }, { status: 404 });
    }
    return NextResponse.json({ favorite: user, existed: false }, { status: 201 });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'Server error';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

// DELETE /api/favorites?id=ID -> remove favorite
export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const idParam = searchParams.get('id');
    if (!idParam) return NextResponse.json({ error: 'Missing id' }, { status: 400 });
    const id = Number(idParam);
    if (Number.isNaN(id)) return NextResponse.json({ error: 'Invalid id' }, { status: 400 });
    if (!favoriteExists(id)) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    removeFavoriteId(id);
    return NextResponse.json({ ok: true });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'Server error';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
