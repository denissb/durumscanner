import { useEffect, useRef, useState } from "react";

import type { NearbySearchResponse } from "@durum/api-client";
import {
  defaultLocationMock,
  getDistanceTo,
  type LocationObject,
  type Place,
  type SearchRadiusKm,
} from "@durum/shared";

import { apiRequest } from "../api";
import { embeddedApi } from "../const";

const useFindDurumPlaces = (
  currentLocation: Pick<LocationObject, "latitude" | "longitude"> | null,
  radiusKm: SearchRadiusKm,
) => {
  const [places, setPlaces] = useState<Place[] | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [loading, setLoading] = useState(false);

  // Monotonic token: the newest radius/location wins. A slow response from a
  // previous slider position is dropped, so firing a new search (e.g. via the
  // slider) can never be overwritten by an older one.
  const requestTokenRef = useRef(0);
  // Short debounce: each radius is its own backend cache key and cold misses
  // are slow, so a quick swipe across the slider only searches the last value.
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const token = ++requestTokenRef.current;

    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }

    if (!currentLocation) {
      setPlaces(null);
      setError(null);
      setLoading(false);
      return;
    }

    const { latitude, longitude } = currentLocation;
    setLoading(true);
    setError(null);

    const runSearch = async () => {
      try {
        let nextPlaces: Place[];

        // Dev mocks apply only in plain dev builds. With EMBEDDED_API=true the
        // app should exercise the real (in-process) Places service even in a
        // dev build on a physical device.
        if (__DEV__ && !embeddedApi) {
          nextPlaces = defaultLocationMock.results.filter(
            (place) =>
              getDistanceTo(place, currentLocation) <= radiusKm * 1000,
          );
        } else {
          const data = await apiRequest<NearbySearchResponse>(
            "/places/nearby",
            {
              params: {
                lat: String(latitude),
                lng: String(longitude),
                radius: String(radiusKm * 1000),
              },
            },
          );

          if (data.status !== "OK" && data.status !== "ZERO_RESULTS") {
            throw new Error(
              `Places API error: ${data.status} — ${data.error_message || ""}`,
            );
          }

          nextPlaces = data.results || [];
        }

        if (token !== requestTokenRef.current) {
          return; // stale — a newer search superseded this one
        }
        setPlaces(nextPlaces);
      } catch (err) {
        if (token !== requestTokenRef.current) {
          return; // stale — a newer search superseded this one
        }
        console.error(err);
        setError(err instanceof Error ? err : new Error(String(err)));
        setPlaces(null);
      } finally {
        if (token === requestTokenRef.current) {
          setLoading(false);
        }
      }
    };

    debounceRef.current = setTimeout(runSearch, 250);

    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
        debounceRef.current = null;
      }
    };
  }, [currentLocation?.latitude, currentLocation?.longitude, radiusKm]);

  return { places, error, loading };
};

export default useFindDurumPlaces;
