/**
 * Format a haversine distance (meters) as a compact, human-readable string.
 */
export function formatDistance(meters: number): string {
  if (meters < 1000) {
    return `${Math.round(meters)} m`;
  }
  return `${(meters / 1000).toFixed(1)} km`;
}

/**
 * Price level (1-4 from the Places API) → "$$" style glyphs.
 * Level 0 / undefined means "no price info".
 */
export function formatPriceLevel(priceLevel: number | undefined): string {
  if (!priceLevel || priceLevel < 1 || priceLevel > 4) {
    return "";
  }
  return "$".repeat(priceLevel);
}