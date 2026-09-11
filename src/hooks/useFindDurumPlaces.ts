import { useEffect, useState } from "react";

import type { LocationObject } from "./useCurrentLocation";
import { apiRequest } from "../services/api";

export type Place = {
  business_status?: string;
  geometry: {
    location: {
      lat: number;
      lng: number;
    };
    viewport: {
      northeast: {
        lat: number;
        lng: number;
      };
      southwest: {
        lat: number;
        lng: number;
      };
    };
  };
  icon: string;
  name: string;
  opening_hours?: {
    open_now: boolean;
  };
  place_id: string;
  price_level?: number;
  rating?: number;
  reference: string;
  scope: string;
  types: string[];
  user_ratings_total?: number;
  vicinity: string;
  photos: {
    height: number;
    width: number;
    photo_reference: string;
    html_attributions: string[];
  }[];
};

type NearbySearchResponse = {
  results: Place[];
  status: string;
  error_message?: string;
};

const useFindDurumPlaces = (currentLocation: Pick<LocationObject, "latitude" | "longitude"> | null) => {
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

        if (__DEV__) {
          const mockData = await import("../mocks/default-location");
          setPlaces(mockData.default.results);
          return;
        }

        const data = await apiRequest<NearbySearchResponse>("/places/nearby", {
          params: {
            lat: String(latitude),
            lng: String(longitude),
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
  }, [currentLocation?.latitude, currentLocation?.longitude]);

  return { places, error, loading };
};

export default useFindDurumPlaces;
