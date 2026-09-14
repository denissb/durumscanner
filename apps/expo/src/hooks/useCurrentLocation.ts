import * as Location from "expo-location";
import type { LocationSubscription } from "expo-location";
import { useState, useEffect } from "react";

import { DEFAULT_DELTAS, type LocationObject } from "@durum/shared";

import { embeddedApi } from "../const";

const useCurrentLocation = () => {
  const [location, setLocation] = useState<LocationObject | null>(null);
  const [selectedLocation, setSelectedLocation] =
    useState<LocationObject | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (selectedLocation) {
      setLocation(selectedLocation);
      return;
    }

    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setErrorMsg("Permission to access location was denied");
        return;
      }

      // Dev mocks apply only in plain dev builds. With EMBEDDED_API=true the
      // app should use the real GPS even in a dev build on a physical device.
      if (__DEV__ && !embeddedApi) {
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

      const { coords } = await Location.getCurrentPositionAsync({});
      setLocation({
        ...coords,
        ...DEFAULT_DELTAS,
      });
    })();
  }, [selectedLocation]);

  useEffect(() => {
    let subscription: LocationSubscription;
    async function watchPosition() {
      subscription = await Location.watchPositionAsync(
        {
          timeInterval: 8000,
          distanceInterval: 100,
        },
        ({ coords }) => {
          if (selectedLocation) {
            return;
          }

          setLocation({
            ...coords,
            ...DEFAULT_DELTAS,
          });
        },
      );
    }

    // Plain dev builds use the static mock location; embedded/real builds
    // also keep the position watch running.
    if (!__DEV__ || embeddedApi) {
      watchPosition();
    }

    return () => {
      subscription?.remove();
    };
  }, [selectedLocation]);

  return { location, setSelectedLocation, errorMsg };
};

export default useCurrentLocation;
