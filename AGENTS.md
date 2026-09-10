# DurumScanner — Agent Guide

## Project Overview
DurumScanner is a React Native / Expo app that finds nearby durum (kebab/shawarma/doner) places using the Google Places API. Users can search a location or use their current GPS position, view results on a map, and open a selected place in Google Maps.

- **Primary platform:** Android (tested & working)
- **iOS:** Untested (see `README.md`)
- **Web:** Partially implemented but not finished

## Tech Stack
| Layer | Technology |
|-------|------------|
| Framework | Expo SDK 51 + React Native 0.74.5 |
| UI | Tamagui 1.110.3 |
| Maps | `react-native-maps` (native), `@teovilla/react-native-web-maps` (web) |
| Location | `expo-location` |
| Navigation Linking | `react-native-map-link` |
| Places Search | `expo-google-places-autocomplete` + direct Google Nearby Search REST API |
| Build Tooling | Yarn 3.6.4, `@expo/webpack-config` for web |

## Directory Structure
```
src/
  components/
    AppContainer/          # Root screen (map + controls + search)
    LocationInput/         # Autocomplete search bar
    Map/
      index.tsx            # Native MapView wrapper
      index.web.tsx        # Web MapView wrapper (passes googleMapsApiKey)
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
- Wraps `expo-google-places-autocomplete`.
- Calls `PlacesAutocomplete.initPlaces(googleMapsApiKey)` on mount.
- Debounce / min-length (3 chars) handled manually in `onChangeText`.
- Selecting a place calls `onLocationSelected` with coordinates + `DEFAULT_DELTAS`.

### `src/components/Map/Places/index.tsx`
- Renders `<Marker>` for every place and for `currentLocation`.
- Custom star images based on `calculateRating()` and `calculateRatingMaturity()`.
- `markerRefs` is scoped per component instance via `useRef` with null cleanup on unmount.
- Green variant indicates <100 reviews ("new" / immature rating).

## Environment Variables
| Variable | Purpose | Where Used |
|----------|---------|------------|
| `GOOGLE_MAPS_API_KEY` | Places & Maps (web) | `.env`, `.env.test`, `const.ts` |

**⚠️ Security note:** `app.json` contains hardcoded iOS (`googleMapsApiKey`) and Android (`config.googleMaps.apiKey`) keys. The `.env` key is used for JS-side fetch calls. In `__DEV__` all APIs are mocked.

## Running the App
```bash
# Android (primary)
npm run android
# or release variant
npm run android:release

# iOS (untested)
npm run ios

# Web (unfinished)
npm run web
```

## Important Patterns & Gotchas
1. **Dev mocking:** `__DEV__` checks skip real APIs and GPS. Mock data lives in `src/mocks/default-location.ts`.
2. **Platform split files:** `index.tsx` vs `index.web.tsx` for Map component. No other `.web.` splits exist.
3. **Null / undefined handling:** Many state values typed as `Foo | null`. `places` starts as `null` then becomes `[]` or an array. Guard against `null` before mapping.
4. **Map ref:** `mapRef` on `MapView` is used for `animateToRegion` in `AppContainer`.
5. **Rating icons:** Eight star-rating images per rating level (1, 1.5, 2, 2.5, 3). A green variant is shown when `user_ratings_total < 100` ("young" rating). The `getIconImage` switch in `Places/index.tsx` maps icon names to correct asset exports.

## Fixed Issues (ai-work branch)
| Issue | Fix |
|-------|-----|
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
- API keys hardcoded in `app.json` — should be moved to `.env`/EAS secrets.
- Web map support unfinished (`index.web.tsx` still imports `react-native-maps`).
- iOS untested.
- TypeScript errors in `Map/index.tsx` and `Map/index.web.tsx` (pre-existing `forwardRef` typing issue).
- `useCurrentLocation.ts` has `errorMsg` typed as implicit `any`.

## When Editing
- Keep Tamagui components for UI (`Stack`, `XStack`, `YStack`, `Button`, `H1`, `Input`, `ListItem`, etc.).
- Use `StyleSheet` only where necessary (map styles, absolute positioning tricks).
- Prefer `useCallback` for handlers passed to markers/buttons.
- Add `__DEV__` mocks when introducing new API calls.
- If touching map markers, test both open/closed/unknown `opening_hours` states.
