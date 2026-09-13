/**
 * Nearby-search radius options shared by both clients (Expo + web).
 *
 * Values are in kilometers; the backend accepts meters (radius = km * 1000).
 * Single source of truth so the two UIs can never fork their option lists.
 */
export const SEARCH_RADIUS_KM = [3, 5] as const;

export type SearchRadiusKm = (typeof SEARCH_RADIUS_KM)[number];

/** Default selection. */
export const DEFAULT_RADIUS_KM: SearchRadiusKm = 3;

/**
 * The other radius in the pair (3 ⇄ 5). Keeps the single toggle mapping in
 * one place so the two UIs can't drift.
 */
export function toggleSearchRadius(radiusKm: SearchRadiusKm): SearchRadiusKm {
  return radiusKm === 3 ? 5 : 3;
}