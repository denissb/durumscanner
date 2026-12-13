/**
 * Overpass API client for querying OpenStreetMap data.
 *
 * Uses global `fetch` so the same code runs in the Express backend (Node 18+)
 * and inside the React Native app (Hermes). Overpass rejects requests without
 * a real User-Agent, so one is always sent.
 */

const OVERPASS_URL = "https://overpass-api.de/api/interpreter";
const OVERPASS_TIMEOUT_SEC = 8;

export type OsmElement = {
  type: "node" | "way";
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags: Record<string, string>;
};

export type OsmResponse = {
  elements: OsmElement[];
};

function buildOverpassQuery(lat: number, lng: number, radius: number): string {
  // Cap at 5 km for Overpass to avoid timeouts in dense cities.
  const r = Math.min(radius, 5000);
  const cuisines = ["kebab", "dürüm", "shawarma", "doner", "durum"];

  const cuisineNodes = cuisines
    .map((c) => `  node["cuisine"~"${c}"](around:${r},${lat},${lng});`)
    .join("\n");

  const cuisineWays = cuisines
    .map((c) => `  way["cuisine"~"${c}"](around:${r},${lat},${lng});`)
    .join("\n");

  return `[out:json][timeout:${OVERPASS_TIMEOUT_SEC}];
(
${cuisineNodes}
${cuisineWays}
);
out center;`;
}

/**
 * Search OSM for places with kebab-related cuisine tags within a radius.
 * Failures resolve to `[]` (never throw) so the caller can fall back to Google.
 */
export async function searchOsmNearby(
  lat: number,
  lng: number,
  radius: number
): Promise<OsmElement[]> {
  const query = buildOverpassQuery(lat, lng, radius);
  const body = `data=${encodeURIComponent(query)}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), OVERPASS_TIMEOUT_SEC * 1000);

  try {
    const response = await fetch(OVERPASS_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "User-Agent": "DurumScanner/1.0 (durum-scanner-app)",
        "Accept": "*/*",
      },
      body,
      signal: controller.signal,
    });

    if (!response.ok) {
      console.warn("[OSM] Overpass API returned", response.status, response.statusText);
      return [];
    }

    const parsed = (await response.json()) as OsmResponse;
    return parsed.elements ?? [];
  } catch (err) {
    console.warn("[OSM] Overpass request failed:", err instanceof Error ? err.message : String(err));
    return [];
  } finally {
    clearTimeout(timer);
  }
}