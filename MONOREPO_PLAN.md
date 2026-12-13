# DurumScanner Monorepo Migration Plan

## Goals
1. Split the existing root-level Expo app and `api/` backend into three isolated workspace apps.
2. Extract shared code (types, utilities, UI primitives, API client, mocks) into reusable packages.
3. Add a new **web client** (`apps/web`) that shares logic with the Expo app.
4. Keep existing functionality intact — no regressions on Android.
5. Preserve environment variable strategy and native build workflow.

## Target Directory Structure

```
DurumScanner/
├── .yarn/                          # Yarn 3 PnP / offline cache (existing)
├── .yarnrc.yml                     # nodeLinker: node-modules (existing)
├── package.json                    # Root workspace manifest + Turborepo scripts
├── turbo.json                      # Task pipeline (build, dev, lint)
├── .env                            # Root env (loaded by API + documented for apps)
├── .env.example                    # Documented env template
├── .gitignore                      # Updated for monorepo paths
├── README.md                       # Updated monorepo instructions
├── apps/
│   ├── api/                        # Moved from api/ — Express backend
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   └── src/
│   ├── expo/                       # Moved from root — React Native / Expo
│   │   ├── package.json
│   │   ├── App.tsx
│   │   ├── app.config.js
│   │   ├── babel.config.js
│   │   ├── tsconfig.json
│   │   ├── react-native.config.js
│   │   ├── assets/
│   │   └── src/
│   └── web/                        # NEW — Vite + React + Tamagui web client
│       ├── package.json
│       ├── vite.config.ts
│       ├── tsconfig.json
│       ├── index.html
│       ├── src/
│       └── public/
├── packages/
│   ├── shared/                     # Types, constants, pure utilities, mocks
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   └── src/
│   │       ├── types/place.ts
│   │       ├── types/location.ts
│   │       ├── constants.ts
│   │       ├── utils/rating.ts
│   │       └── mocks/default-location.ts
│   ├── ui/                         # Tamagui config + cross-platform UI primitives
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   ├── tamagui.config.ts       # moved from expo/src/config/
│   │   └── src/
│   │       ├── components/         # YStack, XStack, Button wrappers, Spinner, etc.
│   │       └── themes/
│   └── api-client/                 # Shared fetch-based API client
│       ├── package.json
│       ├── tsconfig.json
│       └── src/
│           ├── index.ts
│           └── types.ts
```

---

## Phase 1: Root Workspace & Tooling

### 1.1 Root `package.json`
- Convert root from an Expo app manifest to a **Yarn workspace root**.
- Declare workspaces: `["apps/*", "packages/*"]`.
- Move all Expo dependencies out of root — root should only have dev tooling.
- Add `turbo` as a root dev dependency.
- Define top-level scripts that delegate to workspaces:
  ```json
  {
    "scripts": {
      "dev": "turbo run dev",
      "dev:api": "turbo run dev --filter=@durum/api",
      "dev:expo": "turbo run dev --filter=@durum/expo",
      "dev:web": "turbo run dev --filter=@durum/web",
      "build": "turbo run build",
      "lint": "turbo run lint",
      "test": "turbo run test",
      "clean": "turbo run clean && rm -rf node_modules",
      "android": "yarn workspace @durum/expo android",
      "android:release": "yarn workspace @durum/expo android:release",
      "ios": "yarn workspace @durum/expo ios",
      "prebuild": "yarn workspace @durum/expo prebuild --clean"
    }
  }
  ```

### 1.2 `turbo.json`
Configure the task pipeline:

```json
{
  "$schema": "https://turbo.build/schema.json",
  "globalDependencies": [".env"],
  "tasks": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": ["dist/**", ".expo/**", "build/**"]
    },
    "dev": {
      "cache": false,
      "persistent": true
    },
    "lint": {
      "cache": true
    },
    "test": {
      "cache": true
    },
    "clean": {
      "cache": false
    }
  }
}
```

### 1.3 `.gitignore` updates
Add monorepo-specific ignores:
```
# Turborepo
.turbo/

# App builds
apps/*/dist/
apps/*/.expo/
apps/*/web-build/
packages/*/dist/

# Native dirs (committed dirs must be removed — see Phase 4)
apps/expo/android/
apps/expo/ios/
```

---

## Phase 2: Shared Packages

Create three packages under `packages/`. Each needs:
- `package.json` with `"name": "@durum/<pkg>"` and `"main": "./src/index.ts"`
- `tsconfig.json` extending a base config
- Source in `src/`

### 2.1 `packages/shared`
**Purpose:** Pure TypeScript — no React, no native APIs, no DOM.

**Extract from current code:**
- **`src/types/place.ts`** — `Place` type (from `useFindDurumPlaces.ts`).
- **`src/types/location.ts`** — `LocationObject`, `DEFAULT_DELTAS`.
- **`src/constants.ts`** — Shared constants (e.g. `SPICY_KEYWORDS` currently duplicated implicitly).
- **`src/utils/rating.ts`** — `calculateRating()`, `calculateRatingMaturity()`, icon name logic currently in `Map/Places/index.tsx`.
- **`src/utils/geo.ts`** — `findClosest()`, `findBest()` logic (pure geolib + sort).
- **`src/mocks/default-location.ts`** — Mock data (moved as-is).

**Key design decision:** No `__DEV__` or environment variables here. The packages are pure and app-agnostic.

### 2.2 `packages/ui`
**Purpose:** Cross-platform Tamagui UI primitives used by both Expo and Web.

**Contents:**
- `tamagui.config.ts` — Moved from `src/config/tamagui.config.ts`.
- `src/index.ts` — Re-exports everything consumers need.
- `src/components/`:
  - `AppContainer.tsx` — NOT here (app-specific layout).
  - `Spinner.tsx`, `ErrorMessage.tsx`, `StarRating.tsx` — Shared presentational components.
  - `StackPrimitives.tsx` — Re-export wrappers around `YStack`, `XStack`, `Button`, `Text`, `Input`, `ListItem` if needed.

**Both consumers do:**
```tsx
import { TamaguiProvider, config } from '@durum/ui';
```

### 2.3 `packages/api-client`
**Purpose:** Shared fetch-based API client for frontend apps.

**Contents:**
- `src/index.ts` — `createApiClient({ baseUrl, apiKey })` factory. Returns `apiRequest<T>(path, options)`.
- `src/types.ts` — `NearbySearchResponse`, `AutocompleteResponse`, `PlaceDetailsResponse`.

**Why a factory instead of global import:**
- Web and Expo may need different `baseUrl` (e.g. `localhost:3001` vs `10.0.2.2:3001`).
- Enables passing in environment at app initialization rather than relying on build-time inlining.

---

## Phase 3: Move API to `apps/api`

1. **Move files:**
   ```bash
   mv api/ apps/api/
   ```

2. **Update `apps/api/package.json`:**
   - `"name": "@durum/api"`
   - Remove `package-lock.json` — switch to yarn workspace.
   - Keep same dependencies (`express`, `cors`, `dotenv`, `express-rate-limit`).
   - Dev script stays `ts-node src/server.ts`.

3. **Fix dotenv path** (already fixed in ai-work branch, but verify):
   `apps/api/src/config.ts` should load from `path.join(__dirname, '../../../.env')` (three levels up from `dist/src/config.js`, but in dev with ts-node it's `src/` → `../../.env` from project root).
   
   Actually since the file moves to `apps/api/src/config.ts`, relative to repo root:
   - ts-node execution CWD is `apps/api/`, so `../../.env` still works.
   - Best practice: use `path.resolve(__dirname, '../../../.env')` when compiled to `apps/api/dist/src/config.js`.

4. **Install dependencies** via yarn workspace:
   ```bash
   yarn install
   ```

---

## Phase 4: Move Expo App to `apps/expo`

### 4.1 File Migration
Move these from root → `apps/expo/`:
```
App.tsx
app.config.js
babel.config.js
tsconfig.json
react-native.config.js
assets/
src/
.eslintrc.js
```

### 4.2 Native Directories
**The committed `android/` and `ios/` directories must NOT be moved as-is.**

Because Expo app paths change, the Android/iOS Gradle/Xcode configs will break. Recommended approach:
1. Delete `android/` and `ios/` from root.
2. After moving files, run:
   ```bash
   cd apps/expo
   npx expo prebuild --clean
   ```
   This regenerates `android/` and `ios/` with correct paths.

### 4.3 Path Updates

**`apps/expo/package.json`:**
- `"name": "@durum/expo"`
- All current dependencies move here.
- Add workspace dependencies:
  ```json
  "dependencies": {
    "@durum/shared": "workspace:*",
    "@durum/ui": "workspace:*",
    "@durum/api-client": "workspace:*"
  }
  ```

**`babel.config.js`:**
- Update Tamagui config path:
  ```js
  config: "../../packages/ui/tamagui.config.ts"
  ```

**`tsconfig.json`:**
- Update include paths:
  ```json
  {
    "extends": "expo/tsconfig.base",
    "compilerOptions": {
      "module": "ES2020",
      "baseUrl": ".",
      "paths": {
        "@durum/shared": ["../../packages/shared/src"],
        "@durum/ui": ["../../packages/ui/src"],
        "@durum/api-client": ["../../packages/api-client/src"]
      }
    },
    "include": ["App.tsx", "src"]
  }
  ```
  (Metro doesn't need real path aliases for workspace packages if Yarn workspaces hoists them correctly, but explicit paths help TypeScript.)

**`app.config.js`:**
- Asset paths stay relative (`./assets/...`) since the file stays at app root.
- Plugin path: `"./src/plugins/android-manifest.plugin.js"` — still valid.

**Source file imports:**
- `src/const.ts` → API base URL / key now comes from `app.config.js` extra/config or from `@durum/api-client` initialization.
- `src/services/api.ts` → Replace with `@durum/api-client`.
- `src/hooks/useFindDurumPlaces.ts` → Import `Place`, mocks from `@durum/shared`.
- `src/components/Map/Places/index.tsx` → Import rating utils from `@durum/shared`.
- `src/config/tamagui.config.ts` → Import from `@durum/ui`.

### 4.4 Environment Variables
The `babel-plugin-transform-inline-environment-variables` stays in `apps/expo/babel.config.js` but now inlines from the app-level `.env` (or root `.env`).

Apps can read root `.env` by having `API_BASE_URL`, `API_KEY` in the root file. Babel runs in `apps/expo/` context, so `process.env` picks up the root `.env` if it's loaded.

Alternatively, create `apps/expo/.env` with app-specific overrides (e.g. `API_BASE_URL=http://10.0.2.2:3001/api`).

---

## Phase 5: Create Web Client (`apps/web`)

### 5.1 Scaffold
```bash
cd apps
npm create vite@latest web -- --template react-ts
```

Then customize:
- Add Tamagui dependencies matching Expo app versions (`tamagui@^2.7.7`, `@tamagui/core`, etc.).
- Add `@durum/shared`, `@durum/ui`, `@durum/api-client` as workspace deps.
- Add `geolib` for distance calculations.

### 5.2 Build Tooling
Use **Vite** with the `@tamagui/vite-plugin`.

`vite.config.ts`:
```ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { tamaguiPlugin } from '@tamagui/vite-plugin';

export default defineConfig({
  plugins: [
    react(),
    tamaguiPlugin({
      config: '../../packages/ui/tamagui.config.ts',
      components: ['tamagui'],
    }),
  ],
  define: {
    __DEV__: JSON.stringify(process.env.NODE_ENV === 'development'),
  },
});
```

### 5.3 Map Implementation
Web uses **Google Maps JavaScript API** instead of `react-native-maps`.

Options:
- `@react-google-maps/api` — React wrappers for Google Maps.
- `@vis.gl/react-google-maps` — Modern, lightweight alternative.

Recommended: `@react-google-maps/api` for stability and InfoWindow support.

Components to build:
- `Map/index.tsx` — GoogleMap with markers.
- `Map/Places/index.tsx` — Markers with InfoWindows, reusing `calculateRating()` from `@durum/shared`.
- `Map/Places/images.ts` — Same star images (works in web as `<img src={...}>`).

### 5.4 Location Hook
Web doesn't have `expo-location`. Create:
```ts
// apps/web/src/hooks/useCurrentLocation.ts
```
Using browser `navigator.geolocation`:
- `getCurrentPosition()` on mount.
- `watchPosition()` for live updates.
- Same `DEFAULT_DELTAS` and `LocationObject` type from `@durum/shared`.
- In `__DEV__` (defined via Vite), default to Mountain View.

### 5.5 Shared Hooks Adaptation
`useFindDurumPlaces` logic is 90% reusable. Create a web-specific hook that:
- Uses `@durum/api-client` (initialized with web-appropriate base URL).
- Imports `Place` and mocks from `@durum/shared`.
- The core fetch/sort/error state logic is identical.

Consider extracting the state machine to `packages/shared` as a framework-agnostic function, but a copied hook in each app is simpler for now.

### 5.6 UI Components
Reuse `@durum/ui` components for:
- App layout (YStack, XStack, Button)
- Spinner overlay
- Search input styling
- Star rating display

Web-specific components:
- `LocationInput/index.tsx` — Same autocomplete logic but styled for web (or shared if Tamagui handles it).
- `AppContainer/index.tsx` — Web layout (sidebar + map vs. mobile's full-screen map).

---

## Phase 6: Environment Configuration

### 6.1 Root `.env`
Keep all secrets at the root. Apps read what they need.

```bash
# Google Maps (backend + native prebuild)
GOOGLE_MAPS_API_KEY=...
GOOGLE_MAPS_ANDROID_API_KEY=...
GOOGLE_MAPS_IOS_API_KEY=...

# Web Maps (browser JS API)
GOOGLE_WEB_MAPS_API_KEY=...

# API proxy
API_BASE_URL=http://localhost:3001/api        # for web
API_KEY=...
PORT=3001
```

### 6.2 App-Level Overrides
- `apps/expo/.env`:
  ```
  API_BASE_URL=http://10.0.2.2:3001/api
  ```
  (Babel inlines this at build time.)

- `apps/web/.env`:
  ```
  VITE_API_BASE_URL=http://localhost:3001/api
  VITE_API_KEY=...
  VITE_GOOGLE_MAPS_API_KEY=...
  ```
  (Vite exposes only `VITE_` prefixed vars to client.)

### 6.3 API Service
`apps/api/src/config.ts` reads from root `.env` as before.

---

## Phase 7: Build, Verify & Clean Up

### 7.1 Dependency Installation
```bash
# At root
yarn install
```

Yarn 3 workspaces will:
- Hoist shared dependencies to root `node_modules/`.
- Link workspace packages via symlinks.

### 7.2 Verification Steps

| Check | Command / Action |
|-------|-----------------|
| API starts | `yarn dev:api` → `curl http://localhost:3001/health` |
| Expo bundle | `yarn dev:expo` → Metro bundling starts |
| Web dev server | `yarn dev:web` → `http://localhost:5173` |
| TypeScript | `yarn workspace @durum/shared ts:check` etc. |
| Expo prebuild | `yarn prebuild` → regenerates android/ios |
| Android build | `yarn android` |

### 7.3 Files to Delete from Root
After successful migration:
- `src/` (moved to `apps/expo/src/`)
- `App.tsx`
- `app.config.js`
- `babel.config.js`
- `tsconfig.json`
- `react-native.config.js`
- `assets/` (moved to `apps/expo/assets/`)
- `android/` (deleted, regenerated in `apps/expo/`)
- `ios/` (deleted, regenerated in `apps/expo/`)
- Root `node_modules/` (regenerated by yarn at root level)

Keep at root:
- `.gitignore`, `.env`, `README.md`, `AGENTS.md`
- `.yarn/`, `.yarnrc.yml`, `package.json`, `turbo.json`
- `screenshots/`

---

## Key Technical Decisions

| Decision | Rationale |
|----------|-----------|
| **Yarn 3 workspaces** | Already in use. Zero package-manager churn. |
| **Turborepo** | Orchestrates `dev` across API + Expo + Web. Caches builds. |
| **Vite for web** | Lightweight, fast HMR, excellent TypeScript support, Tamagui Vite plugin exists. |
| **Factory-pattern API client** | Different `baseUrl` per app (emulator loopback vs. localhost). |
| **Delete + regenerate android/ios** | Moving the app breaks hardcoded paths in Gradle/Xcode configs. Cleaner to `expo prebuild --clean`. |
| **Keep `__DEV__` in app hooks** | It's a platform-specific global. Don't pollute `packages/shared`. |
| **No Next.js for web** | A SPA with Google Maps is simpler. No SSR benefit for a map-centric app. |

## Risks & Mitigations

| Risk | Mitigation |
|------|-----------|
| Metro can't resolve workspace packages | Ensure `"@durum/shared": "workspace:*"` is used. Yarn 3 `node-modules` linker creates symlinks. If Metro fails, add `watchFolders` to `metro.config.js`. |
| Tamagui config path breakage after move | Update `babel.config.js` and `vite.config.ts` to point to `../../packages/ui/tamagui.config.ts`. |
| iOS/Android build breaks after prebuild | Commit the regenerated native dirs after first successful build, or document that `expo prebuild` is required after clone. |
| Web mock data diverges from mobile | Single source of truth in `packages/shared/src/mocks/`. |
| API key exposure in web client | Use the same backend proxy. Web calls `localhost:3001/api` just like mobile. No direct Google API calls from browser. |
| Environment variable name collisions | Prefix web vars with `VITE_`. Keep root `.env` as the single source of truth. |

## Implementation Order (Recommended)

1. **Branch:** `git checkout -b monorepo-migration`
2. **Phase 1:** Root workspace setup (`package.json`, `turbo.json`).
3. **Phase 2:** Create `packages/shared`, `packages/ui`, `packages/api-client`.
4. **Phase 3:** Move `api/` → `apps/api/`, fix paths, verify it starts.
5. **Phase 4:** Move Expo app → `apps/expo/`, update imports, delete native dirs, run `prebuild`, test Android.
6. **Phase 5:** Scaffold `apps/web/`, implement map + location + search.
7. **Phase 6:** Consolidate env, test all three apps.
8. **Phase 7:** Clean root, update README, commit.

---

*Estimated effort: 2-3 hours for the structural migration, plus 3-4 hours for the web client implementation.*
