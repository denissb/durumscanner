# DurumScanner

A simple app for scanning a selected location for nearby tasty durum goodness.
_iOS implementation is not tested_

<img src="screenshots/sample.jpg" width="360">

## Features

- Searches in a 7 km radius from the given search location
- Provides quick access to open found places in google maps (can be tweaked to support different map integrations)
- Finds the best and closest durum place in search location
- Two clients sharing the same logic: **Expo (Android/iOS)** and **Web**

## Monorepo Architecture

```
apps/
  api/     Express backend proxy → Google Places API (server-secured key)
  expo/    React Native / Expo mobile app (Tamagui + react-native-maps)
  web/     Vite + React web client (Tamagui + Google Maps JS API)
packages/
  shared/     Pure TS: Place/Location types, rating & geo utils, dev mocks
  ui/         Shared Tamagui config (dark theme)
  api-client/ Fetch-based API client factory for both frontends
```

```
┌─────────────┐      ┌──────────────┐      ┌─────────────────┐
│ Mobile/Web  │─────▶│ DurumScanner │─────▶│ Google Places   │
│ App         │      │ API (Node.js)│      │ API             │
└─────────────┘      └──────────────┘      └─────────────────┘
```

## Getting Started

```bash
yarn install          # installs all workspaces (Yarn 3)
```

Create env files from the examples (`cp` each one):

| File | Contents |
|------|----------|
| `.env` (root) | Backend vars: `PORT`, `API_KEY`, `GOOGLE_MAPS_API_KEY` |
| `apps/expo/.env` | Expo vars: `API_BASE_URL`, `API_KEY`, native Maps keys |
| `apps/web/.env` | Web vars: `VITE_API_BASE_URL`, `VITE_API_KEY`, `VITE_GOOGLE_MAPS_API_KEY` |

### Running everything

```bash
yarn dev:api     # Express API  → http://localhost:3001 (health: /health)
yarn dev:expo    # Metro bundler → press 'a' for Android emulator
yarn dev:web     # Vite dev server → http://localhost:5173
```

Run all three at once with `yarn dev` (Turborepo).

### Native Android build (Expo)

```bash
yarn android                      # dev build via expo run:android
yarn android:release              # release variant
yarn prebuild                     # regenerate android/ + ios/ after config changes
```

> Native dirs (`android/`, `ios/`) are gitignored and regenerated with
> `expo prebuild --clean` (root `yarn prebuild`). Native Maps SDK keys are read
> from `apps/expo/.env` at prebuild time via `app.config.js`.

### Type-checking & linting

```bash
yarn turbo run ts:check           # tsc across all 6 workspaces
yarn lint                         # eslint (where configured)
```

## Environment Variables

| Variable | Where | Purpose |
|----------|-------|---------|
| `PORT` | `.env` | API server port (default 3001) |
| `API_KEY` | `.env`, `apps/expo/.env`, `apps/web/.env` | Shared gate key sent as `X-API-Key` |
| `GOOGLE_MAPS_API_KEY` | `.env` | **Server-only** Google Places key |
| `GOOGLE_MAPS_ANDROID_API_KEY` | `.env` → `apps/expo/.env` | Native Android Maps key (prebuild) |
| `GOOGLE_MAPS_IOS_API_KEY` | `.env` → `apps/expo/.env` | Native iOS Maps key (prebuild) |
| `API_BASE_URL` | `apps/expo/.env` | Backend URL. Android emulator must use `http://10.0.2.2:3001/api` |
| `VITE_API_BASE_URL` | `apps/web/.env` | Backend URL from the browser (`http://localhost:3001/api`) |
| `VITE_GOOGLE_MAPS_API_KEY` | `apps/web/.env` | Google Maps JavaScript API key (web-restricted) |

## API Endpoints

- `GET /health` — health check
- `GET /api/places/nearby?lat=&lng=&radius=` — nearby durum search
- `GET /api/places/autocomplete?input=` — location autocomplete
- `GET /api/places/details?placeId=` — place details for coordinates

All `/api/*` routes require the `X-API-Key` header.

## Dev Mocking

In dev mode both clients skip real APIs:
- **Expo** (`__DEV__`): mock location (Mountain View) + mock places from `@durum/shared` mocks.
- **Web** (`import.meta.env.DEV`): same mock behavior.

## Security Best Practices

### Google API Key Restrictions
Restrict every key in the [Google Cloud Console](https://console.cloud.google.com/apis/credentials):

| Key Type | Restriction |
|----------|-------------|
| **Server key** (backend `GOOGLE_MAPS_API_KEY`) | Restrict by IP address of your server |
| **iOS key** (`GOOGLE_MAPS_IOS_API_KEY`) | Restrict by iOS bundle ID (`com.durumscanner.pro`) |
| **Android key** (`GOOGLE_MAPS_ANDROID_API_KEY`) | Restrict by Android package + signing certificate (`com.durumscanner.pro`) |
| **Web key** (`VITE_GOOGLE_MAPS_API_KEY`) | Restrict by HTTP referrers (your site) |

### App API Key
The `API_KEY` shared between client and backend is a lightweight gate to prevent casual abuse. For production, consider adding:
- Firebase App Check / reCAPTCHA Enterprise
- Device attestation (Play Integrity / App Attest)
- Certificate pinning

## TODO

- Fix and test iOS implementation
- Code-split the web bundle (currently ~860 kB, mostly Tamagui)

## Stack

- Expo SDK 57 (React Native 0.86, React 19)
- Tamagui 2 (shared config for native + web)
- Vite 6 + React 19 (web)
- Express (API proxy)
- Yarn 3 workspaces + Turborepo