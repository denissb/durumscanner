# DurumScanner

A simple app for scanning a selected location for nearby tasty durum goodness.
_iOS implementation is not tested, web implementation is not finished_

<img src="screenshots/sample.jpg" width="360">

## Features

- Searches in a 7 km radius from the given search location
- Provides quick access to open found places in google maps (can be tweaked to support different map integrations)
- Finds the best and closest durum place in search location

## Architecture

The app now uses a backend API proxy (`api/`) to avoid storing the Google API key in the client bundle. The mobile app sends requests to your own API server, which forwards them to Google Places with a server-secured key.

```
┌─────────────┐      ┌──────────────┐      ┌─────────────────┐
│  Mobile App │─────▶│ DurumScanner │─────▶│ Google Places   │
│             │      │ API (Node.js)│      │ API             │
└─────────────┘      └──────────────┘      └─────────────────┘
```

### Environment Variables

**Root `.env` (client):**
| Variable | Purpose |
|----------|---------|
| `API_BASE_URL` | Your API server URL (e.g. `http://localhost:3001/api`) |
| `API_KEY` | Client API key for authenticating with your backend |
| `GOOGLE_MAPS_IOS_API_KEY` | Native iOS Maps SDK key (stays in native config) |
| `GOOGLE_MAPS_ANDROID_API_KEY` | Native Android Maps SDK key (stays in native config) |
| `GOOGLE_WEB_MAPS_API_KEY` | Web Google Maps JS key (loaded by browser, restrict by referrer) |

**`api/.env` (server):**
| Variable | Purpose |
|----------|---------|
| `PORT` | Server port |
| `API_KEY` | Same client API key the app sends in `X-API-Key` header |
| `GOOGLE_MAPS_API_KEY` | **Server-only** Google key (never exposed to clients) |

### API Endpoints

- `GET /health` — health check
- `GET /api/places/nearby?lat=&lng=&radius=` — nearby durum search
- `GET /api/places/autocomplete?input=` — location autocomplete
- `GET /api/places/details?placeId=` — place details for coordinates

All `/api/*` routes require the `X-API-Key` header.

## Setup

### 1. Client (Expo app)
```bash
npm i
```

Create a `.env` file in the project root with the variables listed above.

### 2. Backend API
```bash
cd api
npm install
# Create api/.env from api/.env.example
cp .env.example .env
npm run dev
```

### 3. Running the app
```bash
# Start the API server (in a separate terminal)
cd api && npm run dev

# Android
npm run android

# iOS (untested)
npm run ios

# Web (unfinished)
npm run web
```

### 4. Native config
Native Maps SDK keys **must** be baked into the app binary. We've replaced `app.json` with `app.config.js` so Expo can read these from `.env` at build time. After changing keys, regenerate native projects:

```bash
npm run clean
```

## Security Best Practices

### Google API Key Restrictions
Restrict every key in the [Google Cloud Console](https://console.cloud.google.com/apis/credentials):

| Key Type | Restriction |
|----------|-------------|
| **Server key** (backend `GOOGLE_MAPS_API_KEY`) | Restrict by IP address of your server |
| **iOS key** (`GOOGLE_MAPS_IOS_API_KEY`) | Restrict by iOS bundle ID (`com.durumscanner.pro`) |
| **Android key** (`GOOGLE_MAPS_ANDROID_API_KEY`) | Restrict by Android package + signing certificate (`com.durumscanner.pro`) |
| **Web key** (`GOOGLE_WEB_MAPS_API_KEY`) | Restrict by HTTP referrer (e.g. `https://yourdomain.com/*`) |

### App API Key
The `API_KEY` shared between client and backend is a lightweight gate to prevent casual abuse. For production, consider adding:
- Firebase App Check / reCAPTCHA Enterprise
- Device attestation (Play Integrity / App Attest)
- Certificate pinning

## TODO

- Add web support
- Fix and test iOS implementation
