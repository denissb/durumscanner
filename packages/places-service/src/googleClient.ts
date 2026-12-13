/**
 * Minimal Google Places REST client shared by every transport (Express backend
 * and the embedded native build). Uses global `fetch` — available in Node 18+,
 * React Native (Hermes), and browsers — with a timeout.
 */

const GOOGLE_PLACES_BASE = "https://maps.googleapis.com/maps/api/place";
const GOOGLE_TIMEOUT_MS = 10_000;

export type GooglePlacesCredentials = {
  googleMapsApiKey: string;
};

async function googlePlacesRequest(
  endpoint: string,
  params: Record<string, string>,
  { googleMapsApiKey }: GooglePlacesCredentials
): Promise<unknown> {
  const query = new URLSearchParams({ key: googleMapsApiKey, ...params }).toString();

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), GOOGLE_TIMEOUT_MS);

  try {
    const response = await fetch(`${GOOGLE_PLACES_BASE}/${endpoint}/json?${query}`, {
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`Google Places API error ${response.status} for ${endpoint}`);
    }

    return response.json();
  } finally {
    clearTimeout(timer);
  }
}

/** Places Nearby Search (returns all fields the app renders). */
export function googleNearbySearch(
  params: { location: string; keyword: string; radius: string; type: string },
  credentials: GooglePlacesCredentials
): Promise<unknown> {
  return googlePlacesRequest("nearbysearch", params, credentials);
}

/** Places Autocomplete. */
export function googleAutocomplete(
  params: { input: string },
  credentials: GooglePlacesCredentials
): Promise<unknown> {
  return googlePlacesRequest("autocomplete", params, credentials);
}

/** Place Details. */
export function googlePlaceDetails(
  params: { place_id: string },
  credentials: GooglePlacesCredentials
): Promise<unknown> {
  return googlePlacesRequest("details", params, credentials);
}