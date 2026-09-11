/** Minimal geo coordinate shape accepted by geolib and map components. */
export type Coordinates = {
  latitude: number;
  longitude: number;
};

/**
 * A location with map viewport deltas included.
 * Platform-agnostic superset of expo-location's LocationObjectCoords and
 * the browser GeolocationCoordinates.
 */
export type LocationObject = Coordinates & {
  altitude: number | null;
  accuracy: number | null;
  altitudeAccuracy: number | null;
  heading: number | null;
  speed: number | null;
  latitudeDelta: number;
  longitudeDelta: number;
};

export const DEFAULT_DELTAS = {
  latitudeDelta: 0.04,
  longitudeDelta: 0.05,
} as const;