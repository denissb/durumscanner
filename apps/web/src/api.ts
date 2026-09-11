import { createApiClient } from "@durum/api-client";

import { apiBaseUrl, apiKey } from "./const";

/**
 * Single configured API client for the web app.
 * Uses VITE_* env vars (exposed by Vite at build/dev time).
 */
export const apiRequest = createApiClient({
  baseUrl: apiBaseUrl ?? "",
  apiKey: apiKey ?? "",
});