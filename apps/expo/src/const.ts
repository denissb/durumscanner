/**
 * Build-time flags inlined by babel (see apps/expo/babel.config.js).
 *
 * EMBEDDED_API=true runs the Google Places proxy logic in-process (the
 * backend's `GOOGLE_MAPS_API_KEY` is baked into the bundle) so the app can be
 * tested on a real Android device without deploying the backend. In that mode
 * API_BASE_URL is ignored.
 */
export const embeddedApi = process.env.EMBEDDED_API === "true";

export const apiBaseUrl = process.env.API_BASE_URL;
export const apiKey = process.env.API_KEY;
export const googleWebMapsApiKey = process.env.GOOGLE_WEB_MAPS_API_KEY;

/**
 * Only inlined when EMBEDDED_API=true (babel guard) — never present in
 * regular builds, keeping the server key server-side.
 */
export const googleMapsApiKey = process.env.GOOGLE_MAPS_API_KEY;
