import crypto from 'crypto';
import type { PlacesCache } from '@durum/places-service';
import { db, purgeExpired } from '../db';

/* ------------------------------------------------------------------ */
/*  TTL Constants (Google-compliant)                                    */
/* ------------------------------------------------------------------ */

/** Nearby search results: 7 days */
const NEARBY_TTL_MS = 7 * 24 * 60 * 60 * 1000;

/** Place details (ratings, address, photos): 30 days */
const DETAILS_TTL_MS = 30 * 24 * 60 * 60 * 1000;

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

function hashKey(parts: string[]): string {
  return crypto.createHash('sha256').update(parts.join(':')).digest('hex');
}

/** Round coordinates to ~100 m (~3 decimal places) so repeated
 *  searches in the same neighbourhood share a cache entry. */
function roundCoord(n: number): string {
  return n.toFixed(3);
}

/* ------------------------------------------------------------------ */
/*  Nearby Search Cache                                                */
/* ------------------------------------------------------------------ */

export const cache: PlacesCache = {
  getNearby: getCachedNearby,
  setNearby: setCachedNearby,
  getDetails: getCachedPlaceDetails,
  setDetails: setCachedPlaceDetails,
};

export function getCachedNearby(
  lat: number,
  lng: number,
  radius: number,
  keyword: string
): unknown | null {
  const key = hashKey([
    roundCoord(lat),
    roundCoord(lng),
    String(radius),
    keyword,
  ]);

  const row = db
    .prepare('SELECT response_json FROM nearby_cache WHERE cache_key = ? AND expires_at > ?')
    .get(key, Date.now()) as { response_json: string } | undefined;

  if (!row) return null;
  return JSON.parse(row.response_json);
}

export function setCachedNearby(
  lat: number,
  lng: number,
  radius: number,
  keyword: string,
  data: unknown
): void {
  const key = hashKey([
    roundCoord(lat),
    roundCoord(lng),
    String(radius),
    keyword,
  ]);

  const now = Date.now();
  db.prepare(
    'INSERT OR REPLACE INTO nearby_cache (cache_key, response_json, cached_at, expires_at) VALUES (?, ?, ?, ?)'
  ).run(key, JSON.stringify(data), now, now + NEARBY_TTL_MS);
}

/* ------------------------------------------------------------------ */
/*  Place Details Cache                                                */
/* ------------------------------------------------------------------ */

export function getCachedPlaceDetails(placeId: string): unknown | null {
  const row = db
    .prepare('SELECT response_json FROM place_details_cache WHERE place_id = ? AND expires_at > ?')
    .get(placeId, Date.now()) as { response_json: string } | undefined;

  if (!row) return null;
  return JSON.parse(row.response_json);
}

export function setCachedPlaceDetails(placeId: string, data: unknown): void {
  const now = Date.now();
  db.prepare(
    'INSERT OR REPLACE INTO place_details_cache (place_id, response_json, cached_at, expires_at) VALUES (?, ?, ?, ?)'
  ).run(placeId, JSON.stringify(data), now, now + DETAILS_TTL_MS);
}

/* ------------------------------------------------------------------ */
/*  House-keeping                                                      */
/* ------------------------------------------------------------------ */

export { purgeExpired };
