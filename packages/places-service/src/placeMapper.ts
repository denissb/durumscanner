import type { Review } from "@durum/shared";

import type { OsmElement } from "./osmClient";

/**
 * Place-like shape that the frontend expects (subset of the full Google Places
 * response fields actually consumed by DurumScanner clients).
 */
export type NearbyPlace = {
  place_id: string;
  name: string;
  geometry: {
    location: { lat: number; lng: number };
    viewport: {
      northeast: { lat: number; lng: number };
      southwest: { lat: number; lng: number };
    };
  };
  icon: string;
  reference: string;
  scope: string;
  types: string[];
  vicinity?: string;
  rating?: number;
  user_ratings_total?: number;
  reviews: Review[];
  price_level?: number;
  opening_hours?: { open_now: boolean };
  business_status?: string;
  photos: {
    height: number;
    width: number;
    photo_reference: string;
    html_attributions: string[];
  }[];
};

/** The JSON payload served by `GET /api/places/nearby` (and returned by
 *  the embedded `nearby()` in-process call). */
export type NearbyPayload = {
  status: string;
  results: NearbyPlace[];
  html_attributions: string[];
};

/**
 * Convert an OSM element into a NearbyPlace that the frontend can render.
 */
export function mapOsmElementToPlace(element: OsmElement): NearbyPlace | null {
  const lat =
    element.type === "node"
      ? element.lat
      : element.center?.lat;
  const lng =
    element.type === "node"
      ? element.lon
      : element.center?.lon;

  if (lat == null || lng == null) {
    return null;
  }

  const tags = element.tags;
  const name = tags.name?.trim();
  if (!name) {
    return null; // nameless POIs are not useful in this app
  }

  const placeId = `osm:${element.type}:${element.id}`;
  const vicinity = buildVicinity(tags);

  // Derive types from amenity + cuisine tags
  const types = deriveTypes(tags);

  return {
    place_id: placeId,
    name,
    geometry: {
      location: { lat, lng },
      viewport: buildViewport(lat, lng),
    },
    icon: "https://maps.gstatic.com/mapfiles/place_api/icons/v1/png_71/restaurant-71.png",
    reference: placeId,
    scope: "OPEN_STREET_MAP",
    types,
    vicinity,
    photos: [],
    reviews: [],
    business_status: "OPERATIONAL",
  };
}

function buildVicinity(tags: Record<string, string>): string | undefined {
  const parts: string[] = [];
  if (tags["addr:housenumber"]) parts.push(tags["addr:housenumber"]);
  if (tags["addr:street"]) parts.push(tags["addr:street"]);
  if (tags["addr:city"]) parts.push(tags["addr:city"]);
  if (tags["addr:suburb"]) parts.push(tags["addr:suburb"]);

  if (parts.length > 0) {
    return parts.join(", ");
  }

  // Fallbacks
  return tags["addr:place"] || tags["addr:hamlet"] || undefined;
}

function deriveTypes(tags: Record<string, string>): string[] {
  const base = ["restaurant", "food", "point_of_interest", "establishment"];
  if (tags.amenity && !base.includes(tags.amenity)) {
    base.unshift(tags.amenity); // e.g. "fast_food"
  }
  return base;
}

function buildViewport(lat: number, lng: number): NearbyPlace["geometry"]["viewport"] {
  const d = 0.002;
  return {
    northeast: { lat: lat + d, lng: lng + d },
    southwest: { lat: lat - d, lng: lng - d },
  };
}