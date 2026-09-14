import { createApiClient } from "@durum/api-client";
import { createPlacesService } from "@durum/places-service";

import { apiBaseUrl, apiKey, embeddedApi, googleMapsApiKey } from "./const";

/**
 * Single configured API client for the Expo app.
 *
 * Two transports, chosen at build time:
 *   - default: HTTP to the deployed backend (API_BASE_URL / API_KEY inlined
 *     by babel — see apps/expo/babel.config.js).
 *   - EMBEDDED_API=true: the Places logic runs in-process (createPlacesService
 *     + the backend's GOOGLE_MAPS_API_KEY baked into the bundle). Lets a real
 *     Android device be tested without deploying the backend.
 */
function createEmbeddedClient() {
  if (!googleMapsApiKey) {
    throw new Error(
      "EMBEDDED_API is enabled but GOOGLE_MAPS_API_KEY is missing. " +
        "Add it to apps/expo/.env (babel only inlines it when EMBEDDED_API=true).",
    );
  }

  const service = createPlacesService({ googleMapsApiKey });
  return createApiClient({ embedded: service, apiKey: apiKey ?? "" });
}

export const apiRequest = embeddedApi
  ? createEmbeddedClient()
  : createApiClient({
      baseUrl: apiBaseUrl ?? "",
      apiKey: apiKey ?? "",
    });
