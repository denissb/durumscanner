import type { Place } from "@durum/shared";

/** Google Places Nearby Search response shape (proxied by the backend). */
export type NearbySearchResponse = {
  results: Place[];
  status: string;
  error_message?: string;
};

/** Google Places Autocomplete response shape (proxied by the backend). */
export type AutocompleteResponse = {
  predictions: {
    place_id: string;
    description: string;
  }[];
  status: string;
};

/** Google Places Details response shape (proxied by the backend). */
export type PlaceDetailsResponse = {
  result: {
    geometry: {
      location: {
        lat: number;
        lng: number;
      };
    };
  };
  status: string;
};