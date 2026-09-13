import { useEffect, useState } from "react";

import type { NearbySearchResponse } from "@durum/api-client";
import {
  defaultLocationMock,
  getDistanceTo,
  type LocationObject,
  type Place,
  type SearchRadiusKm,
} from "@durum/shared";

import { apiRequest } from "../api";
import { useMocks } from "../const";

/**
 * Web equivalent of the Expo useFindDurumPlaces hook (same behavior,
 * uses Vite's dev flag instead of __DEV__).
 */
const useFindDurumPlaces = (
  currentLocation: Pick<LocationObject, "latitude" | "longitude"> | null,
  radiusKm: SearchRadiusKm,
) => {
  const [places, setPlaces] = useState<Place[] | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchPlaces = async () => {
      if (!currentLocation) {
        return;
      }

      const { latitude, longitude } = currentLocation;

      try {
        setLoading(true);
        setError(null);

        if (useMocks) {
          setPlaces(
            defaultLocationMock.results.filter(
              (place) =>
                getDistanceTo(place, currentLocation) <= radiusKm * 1000,
            ),
          );
          return;
        }

        const data = await apiRequest<NearbySearchResponse>("/places/nearby", {
          params: {
            lat: String(latitude),
            lng: String(longitude),
            radius: String(radiusKm * 1000),
          },
        });

        if (data.status !== "OK" && data.status !== "ZERO_RESULTS") {
          throw new Error(`Places API error: ${data.status} — ${data.error_message || ""}`);
        }

        setPlaces(data.results || []);
      } catch (err) {
        console.error(err);
        setError(err instanceof Error ? err : new Error(String(err)));
        setPlaces(null);
      } finally {
        setLoading(false);
      }
    };

    if (currentLocation) {
      fetchPlaces();
    } else {
      setPlaces(null);
      setError(null);
      setLoading(false);
    }
  }, [currentLocation?.latitude, currentLocation?.longitude, radiusKm]);

  return { places, error, loading };
};

export default useFindDurumPlaces;