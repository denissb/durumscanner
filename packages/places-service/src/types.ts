import type { NearbyPayload } from "./placeMapper";

/** Input for a nearby durum search, mirroring the Express route's query params. */
export type NearbyInput = {
  lat: number;
  lng: number;
  /** Search radius in meters. */
  radius: number;
};

/**
 * Result of `nearby`. `payload` is byte-for-byte the JSON shape the Express
 * backend returns to HTTP clients; the metadata fields are consumed by the
 * server to set cache/source headers (and ignored by the embedded client).
 */
export type NearbyResult = {
  payload: NearbyPayload;
  cacheStatus: "HIT" | "MISS";
  /** Present on MISS only: which upstream produced the results. */
  source?: "osm" | "hybrid";
};

export type AutocompleteInput = {
  input: string;
};

export type DetailsInput = {
  placeId: string;
};

/**
 * Result of `details`. `payload` is exactly the JSON the Express backend
 * returns for `GET /api/places/details`; `cacheStatus` is used by the server
 * to set the `x-cache-status` header (absent for the OSM short-circuit, which
 * is never cached and never set the header).
 */
export type DetailsResult = {
  payload: unknown;
  cacheStatus?: "HIT" | "MISS";
};

/**
 * Framework-agnostic Google Places logic. Implemented twice as transports:
 *   - `apps/api` — the Express backend proxies HTTP requests to this service.
 *   - `@durum/expo` (EMBEDDED_API=true) — the native app calls it in-process,
 *     so a real Android device can be tested without deploying the backend.
 */
export type PlacesService = {
  /** Nearby durum search: cache → OSM → Google fallback → merged results. */
  nearby(input: NearbyInput): Promise<NearbyResult>;
  /** Google Places Autocomplete passthrough (raw Google JSON). */
  autocomplete(input: AutocompleteInput): Promise<unknown>;
  /** Google Places Details passthrough (raw Google JSON, OSM short-circuit). */
  details(input: DetailsInput): Promise<DetailsResult>;
};