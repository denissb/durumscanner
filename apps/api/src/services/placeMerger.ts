import type { NearbyPlace } from './placeMapper';

/** Two places within this distance (meters) are candidates for deduplication. */
const DEDUP_DISTANCE_METERS = 50;

/** Minimum OSM results to skip Google entirely. */
export const MIN_OSM_RESULTS = 5;

/**
 * Simple haversine distance in meters.
 */
function haversineMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371000;
  const toRad = (n: number) => (n * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function normalizeName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\u00C0-\u024F]/g, '') // keep latin-1 and extended latin letters
    .trim();
}

function namesMatch(a: string, b: string): boolean {
  const na = normalizeName(a);
  const nb = normalizeName(b);
  if (!na || !nb) return false;
  return na.includes(nb) || nb.includes(na) || na === nb;
}

/**
 * Merge OSM and Google results.
 *
 * Strategy:
 *  1. If OSM results are plentiful (>= MIN_OSM_RESULTS), skip Google entirely.
 *  2. Otherwise query Google and merge:
 *     - For each Google place, find a matching OSM place within 50 m with a similar name.
 *     - If match → enrich the OSM record with Google's rating, photos, opening_hours, etc.
 *       (keep the Google place_id so /details still works).
 *     - If no match → keep the Google place as-is.
 */
export function mergePlaces(
  osmPlaces: NearbyPlace[],
  googlePlaces: NearbyPlace[]
): NearbyPlace[] {
  if (osmPlaces.length >= MIN_OSM_RESULTS) {
    return osmPlaces;
  }

  const merged: NearbyPlace[] = [...osmPlaces];

  for (const gp of googlePlaces) {
    const gLat = gp.geometry.location.lat;
    const gLng = gp.geometry.location.lng;

    let matchedIndex = -1;
    let minDistance = Infinity;

    for (let i = 0; i < merged.length; i++) {
      const candidate = merged[i];
      // Only try to match against OSM-origin records (scope is a reliable marker)
      if (candidate.scope !== 'OPEN_STREET_MAP') continue;

      const distance = haversineMeters(
        gLat,
        gLng,
        candidate.geometry.location.lat,
        candidate.geometry.location.lng
      );

      if (distance > DEDUP_DISTANCE_METERS) continue;
      if (!namesMatch(gp.name, candidate.name)) continue;

      if (distance < minDistance) {
        minDistance = distance;
        matchedIndex = i;
      }
    }

    if (matchedIndex >= 0) {
      // Enrich the OSM record with Google data, but keep the Google place_id
      // so that /details and Google Maps deep-linking still work.
      merged[matchedIndex] = enrichWithGoogle(merged[matchedIndex], gp);
    } else {
      merged.push({ ...gp, reviews: gp.reviews ?? [] });
    }
  }

  return merged;
}

function enrichWithGoogle(osm: NearbyPlace, google: NearbyPlace): NearbyPlace {
  return {
    ...osm,
    place_id: google.place_id,
    rating: google.rating,
    user_ratings_total: google.user_ratings_total,
    reviews: google.reviews ?? [],
    photos: google.photos,
    price_level: google.price_level,
    opening_hours: google.opening_hours,
    business_status: google.business_status ?? osm.business_status,
    icon: google.icon,
    reference: google.reference,
    scope: google.scope,
    types: google.types?.length ? google.types : osm.types,
  };
}
