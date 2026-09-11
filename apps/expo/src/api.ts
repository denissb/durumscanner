import { createApiClient } from "@durum/api-client";

import { apiBaseUrl, apiKey } from "./const";

/**
 * Single configured API client for the Expo app.
 * API_BASE_URL / API_KEY are inlined at build time by babel
 * (see apps/expo/babel.config.js).
 */
export const apiRequest = createApiClient({
  baseUrl: apiBaseUrl ?? "",
  apiKey: apiKey ?? "",
});