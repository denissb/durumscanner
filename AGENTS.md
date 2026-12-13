# DurumScanner — Agent Guide

## Project Overview
DurumScanner finds nearby durum (kebab/shawarma/doner) places using the Google Places API. Users can search a location or use their current GPS position, view results on a map, and open a selected place in Google Maps.

The project is a **Yarn 3 workspaces monorepo (Turborepo)**:

```
apps/
  api/     Express backend proxy (TypeScript, ts-node) — secures the Google key
  expo/    React Native / Expo SDK 57 app (tested on Android)
  web/     Vite 6 + React 19 web client (Google Maps JS API)
packages/
  shared/       Pure TS: Place/Location types, rating & geo utils, dev mocks
  ui/           Tamagui config (dark theme) shared by both clients
  api-client/   Fetch-based API client factory (createApiClient({baseUrl, apiKey}|{embedded}))
  places-service/ Framework-agnostic Places logic (Google REST + OSM + merge + cache)
                 shared by the Express backend and the embedded native build
```

## Tech Stack
| Layer | Technology |
|-------|------------|
| Monorepo | Yarn 3.6.4 workspaces (`nodeLinker: node-modules`) + Turborepo |
| Mobile | Expo SDK 57 + React Native 0.86.3 (React 19.2), Tamagui 2.7.7 |
| Mobile Maps | `react-native-maps` 1.27 (config plugin in `apps/expo/app.config.js`) |
| Web | Vite 6 + React 19.2 + Tamagui, `@react-google-maps/api` |
| Location (native) | `expo-location` |
| Location (web) | Browser `navigator.geolocation` |
| Navigation Linking | `react-native-map-link` (expo) / `window.open` (web) |
| Build Tooling | `yarn turbo run <task>` across workspaces |

## Directory Structure (key files)
```
apps/api/src/
  server.ts                  # Express app: cors, rate limit, /health, /api/places router
  config.ts                  # dotenv from ROOT .env (../../../.env via ts-node)
  routes/places.ts           # nearby / autocomplete / details → Google Places REST
  middleware/apiKey.ts       # X-API-Key validation

apps/expo/
  index.ts                   # registerRootComponent entry (monorepo-safe main)
  app.config.js              # native config; reads Maps keys from apps/expo/.env
  src/App.tsx                # root component
  src/api.ts                 # createApiClient instance (env inlined by babel)
  src/const.ts               # process.env.API_BASE_URL / API_KEY
  src/hooks/
    useCurrentLocation.ts    # expo-location permission, watch, __DEV__ mock
    useFindDurumPlaces.ts    # nearby search + __DEV__ mock data
  src/components/
    AppContainer/            # map screen, controls, focusedPlaceId state
    LocationInput/           # autocomplete search bar (debounced)
    Map/                     # native MapView wrapper
    Map/Places/              # markers + star icons + callouts
    ResultsSheet/            # bottom results list (rows, stars, sort, empty state)
  assets/app/*.png           # star-rating icons (green var = <100 reviews)

apps/web/
  src/main.tsx               # createRoot + TamaguiProvider
  src/App.tsx                # map screen (GoogleMap), controls, overlays
  src/api.ts                 # createApiClient instance (VITE_* env)
  src/hooks/                 # geolocation + nearby search (import.meta.env.DEV)
  src/components/
    LocationInput/           # same autocomplete UX, no native APIs
    Map/Places/              # Marker + InfoWindow, icons from /app/*.png
  public/app/*.png           # star-rating icons (copied from expo assets)
  vite.config.ts             # react() + __DEV__ define
```

## Environment Variables
| Variable | Located In | Purpose |
|----------|-----------|---------|
| `GOOGLE_MAPS_API_KEY` | root `.env` | Places REST key for the backend proxy |
| `API_KEY` | root / `apps/expo/.env` / `apps/web/.env` | X-API-Key gate header |
| `PORT` | root `.env` | API port (3001) |
| `GOOGLE_MAPS_ANDROID/IOS_API_KEY` | root → `apps/expo/.env` | Native Maps keys at prebuild |
| `API_BASE_URL` | `apps/expo/.env` | `http://10.0.2.2:3001/api` on Android emulator |
| `VITE_API_BASE_URL` | `apps/web/.env` | `http://localhost:3001/api` |
| `VITE_GOOGLE_MAPS_API_KEY` | `apps/web/.env` | Web Maps JS key (referrer-restricted) |
| `VITE_USE_MOCKS` | `apps/web/.env.real` | Overrides mock default; repo `.env.real` sets `false` for `dev:web:real` |
| `EMBEDDED_API` | `apps/expo/.env` or CLI | Off by default. `true` runs the Places logic in-process (no HTTP backend) and babel inlines `GOOGLE_MAPS_API_KEY` into the bundle — on-device testing without deploying the backend. Babel config is cached per Metro process; toggling needs a fresh `expo start` / `expo run:android` |

Babel inlines only `API_BASE_URL`/`API_KEY`/`GOOGLE_WEB_MAPS_API_KEY` at bundle time
(`apps/expo/babel.config.js`). Vite exposes only `VITE_*` vars to the browser.

## Running the App
```bash
# 1. Backend API proxy (required for autocomplete + places search)
yarn dev:api            # http://localhost:3001, health at /health

# 2. Mobile (another terminal / or `yarn dev:expo`)
yarn android            # expo run:android (dev build)
yarn android:release

> Results render identically across clients: native shows a bottom results
> sheet (auto-opens after a search, Nearest/Top-rated sort, rows with rating /
> distance / open state), web shows the sidebar/sheet panel. Quick map actions
> (Closest 🚶 / Best ⭐ / Open 🗺) exist on both. Loading is always non-blocking
> (compact pill + skeleton — never a full-screen overlay that hides the map).

# 3. Web — two modes
yarn dev:web            # dev server, mocks ON → http://localhost:5173

yarn dev:api            # backend first (http://localhost:3001)
yarn dev:web:real       # dev server, REAL APIs (via .env.real) → http://localhost:5173

yarn start:web          # production mode: tsc + vite build + preview → http://localhost:4173

# 4. Android device testing WITHOUT a deployed backend (embedded mode)
yarn android:embedded       # EMBEDDED_API=true expo run:android (key baked into bundle)
yarn start:embedded         # EMBEDDED_API=true expo start (Metro on device)

# Type-check everything
yarn turbo run ts:check
```

## Important Patterns & Gotchas
1. **Dev mocking:** `__DEV__` (expo) / `useMocks` (web, from `src/const.ts`) skip real APIs and GPS. Mock data lives once in `packages/shared/src/mocks/default-location.ts`. `useMocks` defaults to `import.meta.env.DEV` (dev server → on, build → off) and can be overridden with `VITE_USE_MOCKS` (see `.env.real` → `yarn dev:web:real`). The expo hooks gate mocks with `__DEV__ && !embeddedApi` (see pattern 11) so `EMBEDDED_API=true` exercises the real in-process Places service even in dev builds.
2. **Shared code lives in packages:** types (`Place`, `LocationObject`), rating/geo utils (`calculateRating`, `getRatingIconName`, `findClosest`, `findBest`, `getGoogleMapsUrl`) and the API client. Keep platform code (expo-location, geolocation, maps libs) in the apps.
3. **Tamagui config is in `@durum/ui` (`packages/ui/src/tamagui.config.ts`).** The expo babel plugin and app code both import from there. Do not fork per-app configs.
4. **Workspace packages export raw TS** (`"main": "./src/index.ts"`); Metro and Vite compile them. There are no dist builds.
5. **Expo entry is `apps/expo/index.ts`** (registerRootComponent) — `node_modules/expo/AppEntry.js` cannot resolve from inside a workspace.
6. **New deps must be added per-workspace:** `yarn workspace @durum/<name> add <pkg>`. Root `package.json` holds only turbo.
7. **Null / undefined handling:** `places` starts as `null` then becomes `[]` or an array. Guard before mapping.
8. **Tamagui 2:** `Stack`/`bordered`/`hoverTheme` are v1-era APIs — use `YStack`/`XStack` and `pressStyle`. `TamaguiProvider` requires `defaultTheme="dark"`.
9. **Native dirs are gitignored:** after changing `app.config.js` or envs, run `yarn prebuild` (expo prebuild --clean) to regenerate `apps/expo/android` + `ios`.
10. **Web map icons:** `apps/web/public/app/*.png` are copies of `apps/expo/assets/app/*.png`. Keep them in sync if you change icons.
11. **Embedded backend (`@durum/places-service`):** the Express routes and the native in-process build share ONE implementation (`createPlacesService`). The sqlite cache lives in `apps/api` (`implements PlacesCache`); embedded builds use the package's `createMemoryCache()` (no native modules). `apps/expo/babel.config.js` inlines `GOOGLE_MAPS_API_KEY` ONLY when `EMBEDDED_API=true`; for embedded builds use an Android-restricted key (package + SHA-1), never the production IP-restricted server key. The expo app's `src/api.ts` chooses the transport via `embeddedApi` from `src/const.ts`; hooks gate dev mocks with `__DEV__ && !embeddedApi` so embedded mode uses real GPS + data even in dev builds.

## Fixed Issues (monorepo migration)
| Issue | Fix |
|-------|-----|
| `node_modules/expo/AppEntry.js` unresolvable from workspace | `main: "index.ts"` + `registerRootComponent` |
| API env path broke after move to `apps/api` | `config.ts` loads `../../../.env` (ts-node) |
| `lucide-react-native` undeclared (was transitive) | Explicit dep in `@durum/expo` + `react-native-svg` peer |
| lucide `stroke` prop type error | Icons use `stroke` (SvgProps), not `color` |
| TS 6 deprecates `baseUrl` | Removed; `paths` entries are tsconfig-relative |
| Root `.gitignore` `api/dist` no longer valid | Added `apps/api/dist`, `apps/*/dist`, `packages/*/dist` |
| `.env*` pattern swallowed `.env.example` templates | Un-ignored with `!.env.example` / `!**/.env.example` |

## Known Issues (still outstanding)
- API keys baked via `.env`/prebuild — move to EAS secrets for release builds.
- iOS untested (native dirs regenerate fine, but no device/emulator verification).
- Web bundle ~860 kB (mostly Tamagui) — code-split if it matters.
- `expo-doctor` non-CNG warning is expected (native dirs regenerated from `app.config.js`).