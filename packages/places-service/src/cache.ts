/**
 * Pluggable response cache used by the PlacesService.
 *
 * Two implementations exist:
 *   - `apps/api/src/services/placesCache.ts` — better-sqlite3 on disk
 *     (the standalone backend keeps results across restarts).
 *   - `createMemoryCache()` below — in-memory Maps for the embedded native
 *     build, which cannot load native Node modules like better-sqlite3.
 */
export type PlacesCache = {
  getNearby(
    lat: number,
    lng: number,
    radius: number,
    keyword: string
  ): unknown | null;
  setNearby(
    lat: number,
    lng: number,
    radius: number,
    keyword: string,
    data: unknown
  ): void;
  getDetails(placeId: string): unknown | null;
  setDetails(placeId: string, data: unknown): void;
};

/* ------------------------------------------------------------------ */
/*  In-memory implementation (embedded / native app)                   */
/* ------------------------------------------------------------------ */

/** Round coordinates to ~100 m (~3 decimal places), same as the sqlite cache. */
function roundCoord(n: number): string {
  return n.toFixed(3);
}

type CacheEntry = {
  value: unknown;
  expiresAt: number;
};

const NEARBY_TTL_MS = 7 * 24 * 60 * 60 * 1000; // Google-compliant: 7 days
const DETAILS_TTL_MS = 30 * 24 * 60 * 60 * 1000; // Google-compliant: 30 days

/**
 * Session-scoped in-memory cache. No native modules, no filesystem — safe for
 * React Native. Same key scheme and TTLs as the sqlite cache, so a device
 * testing session re-uses results within that session.
 */
export function createMemoryCache(): PlacesCache {
  const nearby = new Map<string, CacheEntry>();
  const details = new Map<string, CacheEntry>();

  function get(map: Map<string, CacheEntry>, key: string): unknown | null {
    const entry = map.get(key);
    if (!entry) return null;
    if (entry.expiresAt <= Date.now()) {
      map.delete(key);
      return null;
    }
    return entry.value;
  }

  function set(map: Map<string, CacheEntry>, key: string, value: unknown, ttlMs: number): void {
    map.set(key, { value, expiresAt: Date.now() + ttlMs });
  }

  return {
    getNearby(lat, lng, radius, keyword) {
      return get(nearby, `${roundCoord(lat)}:${roundCoord(lng)}:${radius}:${keyword}`);
    },
    setNearby(lat, lng, radius, keyword, data) {
      set(nearby, `${roundCoord(lat)}:${roundCoord(lng)}:${radius}:${keyword}`, data, NEARBY_TTL_MS);
    },
    getDetails(placeId) {
      return get(details, placeId);
    },
    setDetails(placeId, data) {
      set(details, placeId, data, DETAILS_TTL_MS);
    },
  };
}