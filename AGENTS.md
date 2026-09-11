# DurumScanner — Agent Guide

## Project Overview
DurumScanner is a React Native / Expo app that finds nearby durum (kebab/shawarma/doner) places using the Google Places API. Users can search a location or use their current GPS position, view results on a map, and open a selected place in Google Maps.

- **Primary platform:** Android (tested & working)
- **iOS:** Untested (see `README.md`)
- **Web:** Partially implemented but not finished

## Tech Stack
| Layer | Technology |
|-------|------------|
| Framework | Expo SDK 57 + React Native 0.86.3 (React 19.2) |
| UI | Tamagui 2.7.7 |
| Maps | `react-native-maps` 1.27 (config plugin in app.config.js) |
| Location | `expo-location` |
| Navigation Linking | `react-native-map-link` |
| Places Search | Own backend API proxy (`api/`) using Google Places REST API |
| Build Tooling | Yarn 3.6.4 |

## Directory Structure
```
src/
  components/
    AppContainer/          # Root screen (map + controls + search)
    LocationInput/         # Autocomplete search bar
    Map/
      index.tsx            # Native MapView wrapper
      Places/
        index.tsx          # Marker rendering for durum places + current location
        images.ts          # Star-rating icon assets
  hooks/
    useCurrentLocation.ts  # GPS permission, live watch, selected-location override
    useFindDurumPlaces.ts  # Google Nearby Search fetcher + mock data in __DEV__
  mocks/
    default-location.ts    # DEV mock results (durum/kebab places with realistic ratings)
  config/
    tamagui.config.ts      # Tamagui theme/font config
  plugins/
    android-manifest.plugin.js  # Custom expo-config plugin
  const.ts               # GOOGLE_MAPS_API_KEY from process.env
App.tsx                  # Entry point — renders AppContainer
```

## Key Files & Responsibilities

### `src/components/AppContainer/index.tsx`
- Root component. Holds map ref, `focusedPlaceId`, and action buttons.
- **Actions:** `findClosest` (geolib), `findBest` (sort by rating), `onOpenInMapsPress` (react-native-map-link).
- **State:** `focusedPlaceId` drives marker callout visibility.

### `src/hooks/useCurrentLocation.ts`
- Returns `{ location, setSelectedLocation, errorMsg }`.
- In `__DEV__`, hardcodes Mountain View coordinates (37.4087456, -122.0232455) and skips live GPS watch.
- Otherwise requests foreground permission, gets current position, and watches position every 8s / 100m.

### `src/hooks/useFindDurumPlaces.ts`
- Returns `{ places, error, loading }`.
- In `__DEV__`, loads `src/mocks/default-location.ts`.
- In production, calls Google Nearby Search with:
  - `radius=7000`
  - `keyword=(durum) or (kebab) or (shawarma) or (doner) or (pita)`
  - `type=restaurant|meal_takeaway|meal_delivery|store|cafe`
- Validates API response status (`OK` / `ZERO_RESULTS`) before setting results.

### `src/components/LocationInput/index.tsx`
- Autocomplete search UI backed by the local API proxy (`src/services/api.ts` -> `api/`).
- Debounce / min-length (3 chars) handled manually in `onChangeText`.
- Selecting a place fetches details for coordinates and calls `onLocationSelected` with `DEFAULT_DELTAS`.

### `src/components/Map/Places/index.tsx`
- Renders `<Marker>` for every place and for `currentLocation`.
- Custom star images based on `calculateRating()` and `calculateRatingMaturity()`.
- `markerRefs` is scoped per component instance via `useRef` with null cleanup on unmount.
- Green variant indicates <100 reviews ("new" / immature rating).

## Environment Variables
| Variable | Purpose | Where Used |
|----------|---------|------------|
| `GOOGLE_MAPS_ANDROID_API_KEY` / `GOOGLE_MAPS_IOS_API_KEY` | Native Maps SDK keys baked at prebuild | `app.config.js` via `react-native-maps` plugin |
| `GOOGLE_MAPS_API_KEY` | Google Places REST API key consumed by the backend proxy | `api/src/config.ts` |
| `API_BASE_URL` / `API_KEY` | Local API proxy config (inlined via babel `transform-inline-environment-variables`) | `src/const.ts` |

**Android emulator networking:** `API_BASE_URL` must use `http://10.0.2.2:3001/api` (the emulator's alias for the host loopback) instead of `localhost`.

**⚠️ Security note:** `app.config.js` reads Maps keys from `.env` at prebuild time. In `__DEV__` the places API is mocked.

## Running the App
```bash
# 1. Start the backend API proxy (required for autocomplete + places search)
npm run api

# 2. In another terminal, start the Android app
npm run android
# or release variant
npm run android:release

# iOS (untested)
npm run ios
```

## Important Patterns & Gotchas
1. **Dev mocking:** `__DEV__` checks skip real APIs and GPS. Mock data lives in `src/mocks/default-location.ts`.
2. **Tamagui 2:** `tamagui.config.ts` extends `@tamagui/config` defaults (dark theme). Provider requires `defaultTheme` prop. `Stack`/`bordered`/`hoverTheme` etc. are v1-era APIs — use `YStack`/`XStack`, explicit border props, `pressStyle`.
3. **Null / undefined handling:** Many state values typed as `Foo | null`. `places` starts as `null` then becomes `[]` or an array. Guard against `null` before mapping.
4. **Map ref:** `mapRef` on `MapView` is used for `animateToRegion` in `AppContainer`; typed `useRef<MapView>(null)`.
5. **Rating icons:** Eight star-rating images per rating level (1, 1.5, 2, 2.5, 3). A green variant is shown when `user_ratings_total < 100` ("young" rating). The `getIconImage` switch in `Places/index.tsx` maps icon names to correct asset exports.
6. **Web removed:** Web build and `@teovilla/react-native-web-maps` were dropped in the SDK 57 upgrade.

## Fixed Issues (ai-work branch)
| Issue | Fix |
|-------|-----|
| `process.env` Babel plugin inlined ALL env vars, breaking `EXPO_OS` | Restricted `transform-inline-environment-variables` to only `API_BASE_URL`, `API_KEY`, `GOOGLE_WEB_MAPS_API_KEY` |
| `localhost:3001` unreachable on Android emulator | `API_BASE_URL` switched to `10.0.2.2:3001`; documented in env table |
| `api/src/config.ts` loaded `.env` from wrong relative path (`../.env`) | Fixed to `../../.env` so backend reads root `.env` |
| `.env` missing `GOOGLE_MAPS_API_KEY` required by backend | Added alongside existing web/Android/iOS keys |
| Catch block logged `error` state instead of `err` | Now logs `err`; wraps non-Error values |
| `findBest` sort inverted for missing ratings | Uses `(a.rating ?? 0)` / `(b.rating ?? 0)` descending |
| `onOpenInMapsPress` could crash on missing place | Guarded with `if (!place) return;` |
| Mock data was hotels, not durum places | Replaced with 8 realistic durum/kebab restaurants |
| `markerRefs` module-level leak | Moved to per-instance `useRef` with null cleanup |
| No loading UI | Added `Spinner` overlay while fetching places |
| No error UI | Shown when location permission denied or API fails |
| `calculateRatingMatiruty` → `calculateRatingMaturity` | Typo fixed; threshold changed to 100 |
| `geeen` → `green` in images.ts & switch cases | All 5 re-exports and 5 switch cases corrected |
| `slectedLocation` → `selectedLocation` (LocationInput) | Fixed prop name |
| `useFindDurmPlaces` → `useFindDurumPlaces` | Renamed to match file name; all imports updated |

## Known Issues (still outstanding)
- API keys baked via `.env`/prebuild — move to EAS secrets for release builds.
- iOS untested (Xcode 26.2 toolchain now compatible with SDK 57).
- `api/` backend has its own `package.json` — express etc. can be upgraded independently.
- `expo-doctor` reports the "non-CNG" warning because native dirs (`android/`, `ios/`) are committed; config lives in `app.config.js` and must be re-applied via `expo prebuild` (or `npm run clean`).

## When Editing
- Keep Tamagui components for UI (`Stack`, `XStack`, `YStack`, `Button`, `H1`, `Input`, `ListItem`, etc.).
- Use `StyleSheet` only where necessary (map styles, absolute positioning tricks).
- Prefer `useCallback` for handlers passed to markers/buttons.
- Add `__DEV__` mocks when introducing new API calls.
- If touching map markers, test both open/closed/unknown `opening_hours` states.
