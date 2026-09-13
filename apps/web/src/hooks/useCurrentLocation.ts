import { useState, useEffect, useCallback } from "react";

import { DEFAULT_DELTAS, type LocationObject } from "@durum/shared";

import { useMocks } from "../const";

/**
 * Web equivalent of the Expo useCurrentLocation hook.
 * Uses the browser Geolocation API. In dev, uses a hardcoded mock location
 * (Mountain View) for parity with the mobile app.
 */
const useCurrentLocation = () => {
  const [location, setLocation] = useState<LocationObject | null>(null);
  const [selectedLocation, setSelectedLocation] =
    useState<LocationObject | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  // Incrementing nonce: lets the UI re-trigger a geolocation attempt
  // (e.g. the "Use my location" button after a permission denial).
  const [attempt, setAttempt] = useState(0);

  const refresh = useCallback(() => {
    setAttempt((current) => current + 1);
  }, []);

  const applyCoords = useCallback((coords: GeolocationCoordinates) => {
    setLocation({
      latitude: coords.latitude,
      longitude: coords.longitude,
      altitude: coords.altitude ?? null,
      accuracy: coords.accuracy ?? null,
      altitudeAccuracy: coords.altitudeAccuracy ?? null,
      heading: coords.heading ?? null,
      speed: coords.speed ?? null,
      ...DEFAULT_DELTAS,
    });
    setErrorMsg(null);
  }, []);

  useEffect(() => {
    if (selectedLocation) {
      setLocation(selectedLocation);
      // A picked search location supersedes any geolocation error (e.g. "User
      // denied Geolocation") — otherwise the banner lingers and even overlaps
      // the autocomplete dropdown while searching.
      setErrorMsg(null);
      return;
    }

    if (useMocks) {
      setLocation({
        latitude: 37.4087456,
        longitude: -122.0232455,
        altitude: null,
        accuracy: null,
        altitudeAccuracy: null,
        heading: null,
        speed: null,
        ...DEFAULT_DELTAS,
      });
      return;
    }

    if (!("geolocation" in navigator)) {
      setErrorMsg("Geolocation is not supported by this browser");
      return;
    }

    const onSuccess = (pos: GeolocationPosition) => {
      applyCoords(pos.coords);
    };

    const onError = (err: GeolocationPositionError) => {
      console.error(err);
      setErrorMsg(err.message);
    };

    navigator.geolocation.getCurrentPosition(onSuccess, onError);
    const watchId = navigator.geolocation.watchPosition(onSuccess, onError, {
      enableHighAccuracy: false,
      timeout: 10000,
      maximumAge: 5000,
    });

    return () => {
      navigator.geolocation.clearWatch(watchId);
    };
  }, [selectedLocation, applyCoords, attempt]);

  return { location, setSelectedLocation, errorMsg, refresh };
};

export default useCurrentLocation;