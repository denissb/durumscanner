import type { Place, Review } from "@durum/shared";

/** Google Places Nearby Search response shape (proxied by the backend). */
export type NearbySearchResponse = {
  results: Place[];
  status: string;
  error_message?: string;
};

/** Google Places Autocomplete response shape (proxied by the backend). */
export type AutocompleteResponse = {
  predictions: Array<{
    place_id: string;
    description: string;
    structured_formatting?: {
      main_text: string;
      secondary_text: string;
    };
  }>;
  status: string;
  error_message?: string;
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
    formatted_address: string;
    name?: string;
    vicinity?: string;
    rating?: number;
    user_ratings_total?: number;
    /** Up to 5 reviews, when Google provides them for this place. */
    reviews?: Review[];
  };
  status: string;
  error_message?: string;
};