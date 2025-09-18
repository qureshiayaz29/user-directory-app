import Database, { Database as DatabaseType } from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

// Declare global reference for hot-reload singleton
declare global { var _favorite_db: DatabaseType | undefined; }

const TTL_MS = 15 * 60 * 1000; // 15 minutes

// Root data directory can be overridden for production (e.g., Fly.io mounted volume)
const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), 'data');

export interface RemoteUser {
  id: number;
  firstName?: string;
  lastName?: string;
  email?: string;
  age?: number;
  image?: string;
  address?: { city?: string; state?: string };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [k: string]: any;
}

function initDb(): DatabaseType {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  const dbFile = path.join(DATA_DIR, 'app.db');
  const db = new Database(dbFile);
  db.pragma('journal_mode = WAL');

  const legacyCols = db.prepare(`PRAGMA table_info(favorites);`).all() as { name: string }[];
  const hasLegacy = legacyCols.some(c => c.name === 'firstName');
  if (legacyCols.length === 0) {
    db.exec(`CREATE TABLE favorites (userId INTEGER PRIMARY KEY, createdAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);`);
  } else if (hasLegacy) {
    db.transaction(() => {
      db.exec(`CREATE TABLE IF NOT EXISTS favorites_new (userId INTEGER PRIMARY KEY, createdAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);`);
      const createdAtCol = legacyCols.some(c => c.name === 'createdAt');
      if (createdAtCol) {
        db.exec(`INSERT OR IGNORE INTO favorites_new(userId, createdAt) SELECT id as userId, createdAt FROM favorites;`);
      } else {
        db.exec(`INSERT OR IGNORE INTO favorites_new(userId) SELECT id as userId FROM favorites;`);
      }
      db.exec(`ALTER TABLE favorites RENAME TO favorites_old;`);
      db.exec(`ALTER TABLE favorites_new RENAME TO favorites;`);
      db.exec(`DROP TABLE favorites_old;`);
    })();
  }

  db.exec(`CREATE TABLE IF NOT EXISTS users_cache (
    userId INTEGER PRIMARY KEY,
    data TEXT NOT NULL,
    fetchedAt INTEGER NOT NULL
  );`);
  return db;
}

export const db: DatabaseType = global._favorite_db || initDb();
if (!global._favorite_db) global._favorite_db = db;
// Reference global property to satisfy linter usage tracking
void global._favorite_db;

interface IdRow { userId: number }
export function listFavoriteIds(): number[] {
  const rows = db.prepare(`SELECT userId FROM favorites`).all() as IdRow[];
  return rows.map(r => r.userId);
}

export function addFavoriteId(userId: number) {
  db.prepare(`INSERT OR IGNORE INTO favorites(userId) VALUES (?)`).run(userId);
}

export function removeFavoriteId(userId: number) {
  db.prepare(`DELETE FROM favorites WHERE userId = ?`).run(userId);
}

interface CacheRow { userId: number; data: string; fetchedAt: number; }

export function getCacheRows(ids: number[]): CacheRow[] {
  if (ids.length === 0) return [];
  const placeholders = ids.map(() => '?').join(',');
  const stmt = db.prepare(`SELECT userId, data, fetchedAt FROM users_cache WHERE userId IN (${placeholders})`);
  return stmt.all(...ids) as CacheRow[];
}

export function upsertUserCache(userId: number, payload: RemoteUser) {
  const stmt = db.prepare(`INSERT INTO users_cache(userId, data, fetchedAt) VALUES (@userId,@data,@fetchedAt)
    ON CONFLICT(userId) DO UPDATE SET data = excluded.data, fetchedAt = excluded.fetchedAt`);
  stmt.run({ userId, data: JSON.stringify(payload), fetchedAt: Date.now() });
}

export function isStale(row: CacheRow): boolean { return (Date.now() - row.fetchedAt) > TTL_MS; }

export async function fetchAndCacheUser(userId: number): Promise<RemoteUser | null> {
  try {
    const res = await fetch(`https://dummyjson.com/users/${userId}`, { cache: 'no-store' });
    if (!res.ok) return null;
    const data = await res.json() as RemoteUser;
    upsertUserCache(userId, data);
    return data;
  } catch {
    return null;
  }
}

export async function hydrateFavorites(): Promise<{ users: RemoteUser[]; staleIds: number[]; fetchedIds: number[]; }> {
  const ids = listFavoriteIds();
  if (ids.length === 0) return { users: [], staleIds: [], fetchedIds: [] };
  const cache = getCacheRows(ids);
  const cacheMap = new Map(cache.map(r => [r.userId, r]));
  const users: RemoteUser[] = [];
  const missing: number[] = [];
  const stale: number[] = [];
  for (const id of ids) {
    const row = cacheMap.get(id);
    if (!row) missing.push(id); else {
      try {
        const parsed = JSON.parse(row.data) as RemoteUser;
        if (parsed && typeof parsed.id === 'number') users.push(parsed);
      } catch { /* ignore parse errors */ }
      if (row && isStale(row)) stale.push(id);
    }
  }
  const fetchedIds: number[] = [];
  if (missing.length) {
    const fetched = await Promise.all(missing.map(id => fetchAndCacheUser(id)));
    fetched.forEach((u, idx) => { if (u) { users.push(u); fetchedIds.push(missing[idx]); } });
  }
  if (stale.length) {
    (async () => { await Promise.all(stale.map(id => fetchAndCacheUser(id))); })();
  }
  users.sort((a, b) => (a.firstName || '').localeCompare(b.firstName || ''));
  return { users, staleIds: stale, fetchedIds };
}

export function favoriteExists(userId: number): boolean {
  const row = db.prepare(`SELECT 1 FROM favorites WHERE userId = ?`).get(userId) as unknown;
  return !!row;
}
