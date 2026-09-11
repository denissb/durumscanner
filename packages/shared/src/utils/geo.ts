import { getDistance } from "geolib";

import type { Place } from "../types/place";
import type { Coordinates } from "../types/location";

/**
 * Pure helper: the place closest (haversine distance via geolib) to a
 * location, or null when there are no places.
 */
export function findClosest(
  places: Place[],
  location: Coordinates,
): Place | null {
  if (!places.length) {
    return null;
  }

  let nearestPlace: Place | null = null;
  let minDistance = Infinity;

  for (const place of places) {
    const distance = getDistance(location, {
      latitude: place.geometry.location.lat,
      longitude: place.geometry.location.lng,
    });

    if (distance < minDistance) {
      minDistance = distance;
      nearestPlace = place;
    }
  }

  return nearestPlace;
}

/**
 * Deep link to open a place in the Google Maps app / website.
 */
export function getGoogleMapsUrl(place: Pick<Place, "geometry">): string {
  return `https://www.google.com/maps/search/?api=1&query=${place.geometry.location.lat},${place.geometry.location.lng}`;
}

/**
 * Pure helper: the highest rated place (missing ratings treated as 0),
 * or null when there are no places.
 */
export function findBest(places: Place[]): Place | null {
  if (!places.length) {
    return null;
  }

  const sorted = [...places].sort((a, b) => {
    const ratingA = a.rating ?? 0;
    const ratingB = b.rating ?? 0;
    return ratingB - ratingA;
  });

  return sorted[0] ?? null;
}