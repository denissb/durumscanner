import { getDistanceTo } from "@durum/shared";

import { createMemoryCache, type PlacesCache } from "./cache";
import {
  googleAutocomplete,
  googleNearbySearch,
  googlePlaceDetails,
} from "./googleClient";
import { searchOsmNearby } from "./osmClient";
import {
  mapOsmElementToPlace,
  type NearbyPlace,
  type NearbyPayload,
} from "./placeMapper";
import { mergePlaces } from "./placeMerger";
import type {
  AutocompleteInput,
  DetailsInput,
  DetailsResult,
  NearbyInput,
  NearbyResult,
  PlacesService,
} from "./types";

export type { PlacesCache };

/** Cache key keyword shared by the sqlite (server) and memory (embedded) caches. */
export const SPICY_KEYWORDS = "(durum) or (kebab) or (shawarma) or (doner) or (pita)";

type CachedDetailsResult = {
  rating?: number;
  user_ratings_total?: number;
  reviews?: NearbyPlace["reviews"];
};

function isDetailsPayload(value: unknown): value is { result?: CachedDetailsResult } {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as Record<string, unknown>).result === "object"
  );
}

export type PlacesServiceConfig = {
  /** Google Places API key (the same GOOGLE_MAPS_API_KEY the backend proxies). */
  googleMapsApiKey: string;
  /**
   * Response cache. Defaults to a session in-memory cache; the standalone
   * backend injects its better-sqlite3 cache instead.
   */
  cache?: PlacesCache;
  /** Overridable upstream clients (used in tests / alternative providers). */
  fetchGoogle?: {
    nearby(params: { location: string; keyword: string; radius: string; type: string }): Promise<unknown>;
    autocomplete(params: { input: string }): Promise<unknown>;
    details(params: { place_id: string }): Promise<unknown>;
  };
};

/**
 * Builds the framework-agnostic Places service used by:
 *   - the Express backend (`apps/api`) through HTTP, and
 *   - the native app (`@durum/expo` with EMBEDDED_API=true) in-process.
 *
 * Throws at construction if the Google key is missing, matching the backend's
 * fail-fast behavior (`apps/api/src/config.ts`).
 */
export function createPlacesService(config: PlacesServiceConfig): PlacesService {
  if (!config.googleMapsApiKey) {
    throw new Error(
      "createPlacesService: GOOGLE_MAPS_API_KEY is required (EMBEDDED_API build missing the key)"
    );
  }

  const cache = config.cache ?? createMemoryCache();
  const google = config.fetchGoogle ?? {
    nearby: (params) =>
      googleNearbySearch(params, { googleMapsApiKey: config.googleMapsApiKey }),
    autocomplete: (params) =>
      googleAutocomplete(params, { googleMapsApiKey: config.googleMapsApiKey }),
    details: (params) =>
      googlePlaceDetails(params, { googleMapsApiKey: config.googleMapsApiKey }),
  };

  /**
   * Overlay rating + reviews already known from a cached /details response.
   * The nearby search payload never includes individual reviews, and OSM records
   * have no ratings at all — both live in Place Details. This never issues new
   * upstream requests, so the endpoint stays fast (cache-only enrichment).
   */
  function enrichFromDetailsCache(place: NearbyPlace): NearbyPlace {
    const cached = cache.getDetails(place.place_id);
    if (!isDetailsPayload(cached)) {
      return place;
    }

    const details = cached.result ?? {};
    return {
      ...place,
      rating: details.rating ?? place.rating,
      user_ratings_total: details.user_ratings_total ?? place.user_ratings_total,
      reviews: details.reviews ?? place.reviews,
    };
  }

  async function nearby({ lat, lng, radius }: NearbyInput): Promise<NearbyResult> {
    // 1. Try cache
    const cached = cache.getNearby(lat, lng, radius, SPICY_KEYWORDS);
    if (cached) {
      return { payload: cached as NearbyPayload, cacheStatus: "HIT" };
    }

    // 2. Query OSM first
    const osmElements = await searchOsmNearby(lat, lng, radius);
    const osmPlaces = osmElements
      .map(mapOsmElementToPlace)
      .filter((p): p is NonNullable<typeof p> => p !== null);

    let results = osmPlaces;
    let googleApiCalled = false;

    // 3. If OSM coverage is thin, fall back to Google Places
    if (osmPlaces.length < 5) {
      const data = (await google.nearby({
        location: `${lat},${lng}`,
        keyword: SPICY_KEYWORDS,
        radius: String(radius),
        type: "restaurant",
      })) as {
        results?: unknown[];
        status: string;
        html_attributions?: string[];
        next_page_token?: string;
      };

      googleApiCalled = true;

      const googlePlaces = (data.results ?? []) as NearbyPlace[];

      results = mergePlaces(osmPlaces, googlePlaces);
    }

    // Individual reviews (and OSM ratings) only exist in Place Details, not in
    // the nearby search response. Enrich from the warm details cache so the
    // results still carry rating / user_ratings_total / reviews when known.
    results = results.map(enrichFromDetailsCache);

    // Google's Nearby Search treats `radius` as a soft hint and can return
    // places well beyond it (OSM honours it exactly). Hard-filter the merged
    // set so the slider's "N km" really means "within N km", and the
    // pre-warmed smaller-radius caches stay exact subsets.
    results = results.filter(
      (place) =>
        getDistanceTo(place, { latitude: lat, longitude: lng }) <= radius
    );

    const payload: NearbyPayload = {
      status: "OK",
      results,
      html_attributions: googleApiCalled
        ? ['<a href="https://maps.google.com">Google Maps</a>']
        : ["OpenStreetMap contributors"],
    };

    // 4. Cache the merged result (same key shape as the sqlite cache)
    cache.setNearby(lat, lng, radius, SPICY_KEYWORDS, payload);

    // The radius slider only stops at 1/2/3 km, and a smaller circle is always
    // a subset of this response. Pre-warm those cache entries so sliding the
    // slider afterwards is an instant cache hit instead of a fresh slow
    // Overpass/Google round-trip.
    for (const km of [3, 2, 1] as const) {
      const meters = km * 1000;
      if (meters >= radius) {
        continue;
      }
      const subset: NearbyPayload = {
        ...payload,
        results: payload.results.filter(
          (place) =>
            getDistanceTo(place, { latitude: lat, longitude: lng }) <= meters
        ),
      };
      cache.setNearby(lat, lng, meters, SPICY_KEYWORDS, subset);
    }

    return {
      payload,
      cacheStatus: "MISS",
      source: googleApiCalled ? "hybrid" : "osm",
    };
  }

  async function autocomplete({ input }: AutocompleteInput): Promise<unknown> {
    return google.autocomplete({ input });
  }

  async function details({ placeId }: DetailsInput): Promise<DetailsResult> {
    // OSM places have no Google details; short-circuit (never cached)
    if (placeId.startsWith("osm:")) {
      return {
        payload: {
          status: "OK",
          result: {
            place_id: placeId,
            name: "OpenStreetMap place",
            // Minimal fields so the client doesn't crash
            geometry: { location: { lat: 0, lng: 0 } },
            reviews: [],
          },
          html_attributions: ["OpenStreetMap contributors"],
        },
      };
    }

    // 1. Try cache
    const cached = cache.getDetails(placeId);
    if (cached) {
      return { payload: cached, cacheStatus: "HIT" };
    }

    // 2. Fetch from Google
    const data = await google.details({ place_id: placeId });

    // 3. Store in cache
    cache.setDetails(placeId, data);

    return { payload: data, cacheStatus: "MISS" };
  }

  return { nearby, autocomplete, details };
}
