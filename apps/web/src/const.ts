export const apiBaseUrl = import.meta.env.VITE_API_BASE_URL;
export const apiKey = import.meta.env.VITE_API_KEY;
export const googleWebMapsApiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

/**
 * Mock mode flag shared by the web hooks.
 *
 * Defaults to Vite's dev behaviour (`import.meta.env.DEV`):
 *   - `vite` dev server             → mocks ON
 *   - `vite build` / `vite preview` → mocks OFF (real APIs)
 *
 * Override explicitly with `VITE_USE_MOCKS=true|false`. The repo ships
 * `apps/web/.env.real` (VITE_USE_MOCKS=false), so `vite --mode real`
 * runs a dev server against the real backend.
 */
export const useMocks = import.meta.env.VITE_USE_MOCKS === undefined
  ? import.meta.env.DEV
  : import.meta.env.VITE_USE_MOCKS === "true";