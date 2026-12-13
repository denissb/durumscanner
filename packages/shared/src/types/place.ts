/**
 * A single review, as returned by the Google Place Details API.
 * DurumScanner proxies it through the backend unchanged.
 */
export type Review = {
  /** Display name of the reviewer. */
  author_name: string;
  /** Link to the reviewer's Google profile. */
  author_url?: string;
  /** BCP-47 language tag of the review, e.g. "de". */
  language?: string;
  /** Language the review was originally written in. */
  original_language?: string;
  /** Reviewer avatar photo URL. */
  profile_photo_url?: string;
  /** Star rating the reviewer gave (1-5). */
  rating: number;
  /** Human-readable relative time, e.g. "a month ago". */
  relative_time_description?: string;
  /** Review body text. */
  text?: string;
  /** Unix timestamp (seconds) when the review was written. */
  time: number;
  /** True when the text is a machine translation. */
  translated?: boolean;
};

/**
 * A durum/kebab place as returned by the Google Places Nearby Search API
 * (proxied through the DurumScanner backend).
 */
export type Place = {
  business_status?: string;
  geometry: {
    location: {
      lat: number;
      lng: number;
    };
    viewport: {
      northeast: {
        lat: number;
        lng: number;
      };
      southwest: {
        lat: number;
        lng: number;
      };
    };
  };
  icon: string;
  name: string;
  opening_hours?: {
    open_now: boolean;
  };
  place_id: string;
  price_level?: number;
  rating?: number;
  reference: string;
  scope: string;
  types: string[];
  user_ratings_total?: number;
  /** Individual reviews (from Place Details); empty for nearby-only results. */
  reviews: Review[];
  vicinity: string;
  photos: {
    height: number;
    width: number;
    photo_reference: string;
    html_attributions: string[];
  }[];
};