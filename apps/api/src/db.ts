import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';

const DB_PATH = process.env.DB_PATH || path.resolve(__dirname, '../data/cache.db');

// Ensure parent directory exists
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

export const db = new Database(DB_PATH);

db.exec(`
  CREATE TABLE IF NOT EXISTS nearby_cache (
    cache_key TEXT PRIMARY KEY,
    response_json TEXT NOT NULL,
    cached_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS place_details_cache (
    place_id TEXT PRIMARY KEY,
    response_json TEXT NOT NULL,
    cached_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_nearby_expires ON nearby_cache(expires_at);
  CREATE INDEX IF NOT EXISTS idx_place_details_expires ON place_details_cache(expires_at);
`);

export function purgeExpired(): void {
  const now = Date.now();
  db.prepare('DELETE FROM nearby_cache WHERE expires_at < ?').run(now);
  db.prepare('DELETE FROM place_details_cache WHERE expires_at < ?').run(now);
}

// Run eviction on startup
purgeExpired();
