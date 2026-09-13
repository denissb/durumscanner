# Plan: Radius Toggle UI (3 ⇄ 5 km) + 3 km default

## Goal
Replace the two-button chip row with a **single toggle switch** that flips the search radius between **3 km and 5 km**, and make **3 km the default**.

## Current State (just implemented)
- `packages/shared/src/const/search.ts` — `SEARCH_RADIUS_KM = [3, 5]`, `DEFAULT_RADIUS_KM = 5` (default needs to flip to 3).
- Expo (`AppContainer/index.tsx`) and web (`App.tsx`) each render a 2-chip `Button` row ("3 km" / "5 km") in the header.
- Hooks already take `radiusKm`, send `radius: km*1000`, filter mocks by distance, and re-run on change — **no hook changes needed**.
- Backend validation, cache key — unchanged.

## Design
- **Toggle UX**: single Tamagui `Switch` flips the radius:
  `3 km [———] 5 km` — off/left = 3 km, on/right = 5 km.
- Tamagui exports `Switch` (+ `Switch.Thumb`) cross-platform, so the exact same control works in Expo native and web (both apps already import from `tamagui`; verified `checked` / `onCheckedChange` / `size` / `activeStyle` props exist in `@tamagui/switch`).
- **Single-source-of-truth**: add a tiny `toggleSearchRadius` helper next to the constant so the 3⇄5 mapping isn't forked per app.

### Decision (settled): mock results at 3 km
**No mock data changes.** The mock-distance filter stays, so dev mode at the 3 km default shows the empty "No durums" state; toggling to 5 km shows 4 places (Berliner Döner 4.8 km, Pita House 4.9 km, Kebab Stop 3.5 km, Original Durum 4.0 km). This exercises the empty-results UI and makes the toggle demo obvious without touching mock coordinates.

## Changes

### 1. Shared — `packages/shared/src/const/search.ts`
```ts
export const SEARCH_RADIUS_KM = [3, 5] as const;
export type SearchRadiusKm = (typeof SEARCH_RADIUS_KM)[number];

/** Default selection. */
export const DEFAULT_RADIUS_KM: SearchRadiusKm = 3;

/** The other radius in the pair (3 ⇄ 5). Keeps the toggle mapping in one place. */
export function toggleSearchRadius(radiusKm: SearchRadiusKm): SearchRadiusKm {
  return radiusKm === 3 ? 5 : 3;
}
```
(Also update the stale "closest to the legacy 7 km behavior" comment.)

### 2. Web — `apps/web/src/App.tsx`
- Import `Switch` from `tamagui`; import `toggleSearchRadius` from `@durum/shared`.
- Replace the chip `XStack` in the header with a labeled toggle row:
  ```tsx
  <XStack alignItems="center" gap="$2" paddingTop="$1">
    <Text fontSize={13} color="$color10">Search radius</Text>
    <Text fontSize={13} color="$color">{radiusKm === 3 ? 3 : 5} km</Text>
    <Switch
      size="$2"
      checked={radiusKm === 5}
      onCheckedChange={() => setRadiusKm((c) => toggleSearchRadius(c))}
      activeStyle={{ backgroundColor: "$blue10" }}
      aria-label="Search radius"
    >
      <Switch.Thumb transition="quicker" />
    </Switch>
  </XStack>
  ```
- State stays `useState<SearchRadiusKm>(DEFAULT_RADIUS_KM)` — now initializes to 3 automatically.

### 3. Expo — `apps/expo/src/components/AppContainer/index.tsx`
- Same pattern, centered under `LocationInput` (matches current chip-placement): `3 km` label, `Switch` (`checked={radiusKm === 5}`, `onCheckedChange` → `toggleSearchRadius`), `5 km` label.
- Add `Switch` to the `tamagui` import; add `Text` to the `tamagui` import (not currently imported in this file); import `toggleSearchRadius` from `@durum/shared`.

### 4. Docs — `README.md`
- Update the Features bullet: "default 3 km" instead of "default 5 km".

## Out of Scope
- Moving the toggle elsewhere (results panel, map controls).
- Adding a third radius option (the toggle design assumes exactly two).

## Manual Test Checklist
1. `yarn dev:api` + `yarn dev:web:real` — toggle 3 ⇄ 5; request shows `?radius=3000|5000`; results list grows/shrinks; re-toggling hits cache (`x-cache-status: HIT`).
2. `yarn dev:web` (mock mode) — 3 km shows the empty-results state, 5 km shows 4 places.
3. `yarn android` — toggle renders on Android, flips, re-runs search.
4. Fresh client state defaults to 3 km (active/left position).
5. `yarn turbo run ts:check` passes.

## Files touched
| File | Change |
|------|--------|
| `packages/shared/src/const/search.ts` | default → 3, add `toggleSearchRadius` |
| `apps/web/src/App.tsx` | chips → Switch toggle row |
| `apps/expo/src/components/AppContainer/index.tsx` | chips → Switch toggle row |
| `README.md` | default radius wording |

## Decisions (settled)
1. **No mock data nudge** — 3 km default shows the empty state in dev; no shared mock changes.
2. **Switch polarity**: 5 km = on/right.
3. **"Search radius" label on web only**; Expo shows just the 3 km / 5 km side labels.