/**
 * Nearby-search radius options shared by both clients (Expo + web).
 *
 * Values are in kilometers; the backend accepts meters (radius = km * 1000).
 * Single source of truth so the two UIs can never fork their option lists.
 */
export const SEARCH_RADIUS_KM = [1, 2, 3] as const;

export type SearchRadiusKm = (typeof SEARCH_RADIUS_KM)[number];

/** Default selection. */
export const DEFAULT_RADIUS_KM: SearchRadiusKm = 3;

/**
 * Cycle to the next radius in the sequence (1 → 2 → 3 → 1).
 * Still exported in case any UI wants a quick-toggle button alongside the slider.
 */
export function toggleSearchRadius(radiusKm: SearchRadiusKm): SearchRadiusKm {
  const idx = SEARCH_RADIUS_KM.indexOf(radiusKm);
  return SEARCH_RADIUS_KM[(idx + 1) % SEARCH_RADIUS_KM.length];
}