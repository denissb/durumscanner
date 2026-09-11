/**
 * Overpass API client for querying OpenStreetMap data.
 * Uses Node's built-in `https` module to avoid fetch/undici header quirks
 * with the Overpass public endpoints.
 */

import https from 'https';

const OVERPASS_URL = 'https://overpass-api.de/api/interpreter';
const OVERPASS_TIMEOUT_SEC = 25;

export type OsmElement = {
  type: 'node' | 'way';
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags: Record<string, string>;
};

export type OsmResponse = {
  elements: OsmElement[];
};

/**
 * Search OSM for places with kebab-related cuisine tags within a radius.
 */
export async function searchOsmNearby(
  lat: number,
  lng: number,
  radius: number
): Promise<OsmElement[]> {
  const query = buildOverpassQuery(lat, lng, radius);
  const postData = `data=${encodeURIComponent(query)}`;

  return new Promise((resolve) => {
    const req = https.request(
      OVERPASS_URL,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Content-Length': Buffer.byteLength(postData),
          'User-Agent': 'DurumScanner/1.0 (durum-scanner-app)',
          'Accept': '*/*',
        },
        timeout: OVERPASS_TIMEOUT_SEC * 1000,
      },
      (res) => {
        if (res.statusCode && res.statusCode >= 400) {
          console.warn(
            '[OSM] Overpass API returned',
            res.statusCode,
            res.statusMessage
          );
          resolve([]);
          return;
        }

        let body = '';
        res.on('data', (chunk) => {
          body += chunk;
        });
        res.on('end', () => {
          try {
            const parsed = JSON.parse(body) as OsmResponse;
            resolve(parsed.elements ?? []);
          } catch {
            console.warn('[OSM] Failed to parse Overpass response');
            resolve([]);
          }
        });
      }
    );

    req.on('error', (err) => {
      console.warn('[OSM] Overpass request failed:', err.message);
      resolve([]);
    });

    req.on('timeout', () => {
      console.warn('[OSM] Overpass request timed out');
      req.destroy();
      resolve([]);
    });

    req.write(postData);
    req.end();
  });
}

function buildOverpassQuery(lat: number, lng: number, radius: number): string {
  // Cap at 5 km for Overpass to avoid timeouts in dense cities.
  const r = Math.min(radius, 5000);
  const cuisines = ['kebab', 'dürüm', 'shawarma', 'doner', 'durum'];

  const cuisineNodes = cuisines
    .map((c) => `  node["cuisine"~"${c}"](around:${r},${lat},${lng});`)
    .join('\n');

  const cuisineWays = cuisines
    .map((c) => `  way["cuisine"~"${c}"](around:${r},${lat},${lng});`)
    .join('\n');

  return `[out:json][timeout:${OVERPASS_TIMEOUT_SEC}];
(
${cuisineNodes}
${cuisineWays}
);
out center;`;
}
