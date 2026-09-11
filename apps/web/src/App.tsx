import { GoogleMap, useJsApiLoader } from "@react-google-maps/api";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button, H1, H4, Spinner, Text, XStack, YStack } from "tamagui";

import {
  DEFAULT_DELTAS,
  findBest as getBestPlace,
  findClosest as getNearestPlace,
  getGoogleMapsUrl,
  type LocationObject,
  type Place,
} from "@durum/shared";

import LocationInput from "./components/LocationInput";
import Places from "./components/Map/Places";
import { googleWebMapsApiKey } from "./const";
import useCurrentLocation from "./hooks/useCurrentLocation";
import useFindDurumPlaces from "./hooks/useFindDurumPlaces";

const mapContainerStyle = { width: "100%", height: "100%" };

export default function App() {
  const mapRef = useRef<google.maps.Map | null>(null);
  const [focusedPlaceId, setFocusedPlaceId] = useState<string | null>(null);
  const [center, setCenter] = useState<google.maps.LatLngLiteral | undefined>(
    undefined,
  );

  const { isLoaded, loadError } = useJsApiLoader({
    id: "durumscanner-map",
    googleMapsApiKey: googleWebMapsApiKey ?? "",
  });

  const { location, setSelectedLocation, errorMsg } = useCurrentLocation();
  const { places, error: placesError, loading } = useFindDurumPlaces(location);

  const focusedPlace =
    places?.find((place) => place.place_id === focusedPlaceId) ?? null;

  useEffect(() => {
    if (location) {
      const next = {
        lat: location.latitude,
        lng: location.longitude,
      };
      setCenter(next);
      mapRef.current?.panTo(next);
    }
  }, [location?.latitude, location?.longitude]);

  const panTo = useCallback((lat: number, lng: number) => {
    const next = { lat, lng };
    setCenter(next);
    mapRef.current?.panTo(next);
  }, []);

  const onPlacePress = useCallback((place: Place) => {
    setFocusedPlaceId(place.place_id);
  }, []);

  const onCloseInfoWindow = useCallback(() => {
    setFocusedPlaceId(null);
  }, []);

  const onOpenInMapsPress = useCallback(() => {
    if (!focusedPlace) {
      return;
    }
    window.open(getGoogleMapsUrl(focusedPlace), "_blank", "noopener,noreferrer");
  }, [focusedPlace]);

  const onMapPress = useCallback(() => {
    setFocusedPlaceId(null);
  }, []);

  const findClosest = useCallback(() => {
    if (!location || !places?.length) {
      return;
    }

    const nearestPlace = getNearestPlace(places, location);

    if (!nearestPlace) {
      return;
    }

    setFocusedPlaceId(nearestPlace.place_id);
    panTo(nearestPlace.geometry.location.lat, nearestPlace.geometry.location.lng);
  }, [places, location, panTo]);

  const findBest = useCallback(() => {
    if (!places?.length) {
      return;
    }

    const best = getBestPlace(places);

    if (!best) {
      return;
    }

    setFocusedPlaceId(best.place_id);
    panTo(best.geometry.location.lat, best.geometry.location.lng);
  }, [places, panTo]);

  const onLocationSelected = useCallback((loc: LocationObject | null) => {
    setSelectedLocation(loc);
    if (!loc) {
      setFocusedPlaceId(null);
    } else {
      panTo(loc.latitude, loc.longitude);
    }
  }, [setSelectedLocation, panTo]);

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100vh" }}>
      <YStack
        padding={14}
        backgroundColor="$background"
        style={{ elevation: 10, zIndex: 10 }}
      >
        <H1 alignSelf="center">DurumScanner</H1>
        <LocationInput onLocationSelected={onLocationSelected} />
      </YStack>

      <div style={{ flex: 1, position: "relative" }}>
        {isLoaded ? (
          <GoogleMap
            mapContainerStyle={mapContainerStyle}
            center={center}
            zoom={14}
            onLoad={(map) => {
              mapRef.current = map;
            }}
            onUnmount={() => {
              mapRef.current = null;
            }}
            onClick={onMapPress}
          >
            <Places
              places={places}
              focusedPlace={focusedPlace}
              currentLocation={location}
              onPlacePress={onPlacePress}
              onCloseInfoWindow={onCloseInfoWindow}
            />
          </GoogleMap>
        ) : loadError ? (
          <YStack
            flex={1}
            alignItems="center"
            justifyContent="center"
            padding={20}
          >
            <H4 color="red" textAlign="center">
              Failed to load Google Maps: {loadError.message}
            </H4>
          </YStack>
        ) : (
          <YStack flex={1} alignItems="center" justifyContent="center">
            <Spinner size="large" color="$blue10" />
            <H4 style={{ marginTop: 8 }}>Loading map...</H4>
          </YStack>
        )}

        {/* Loading overlay */}
        {loading && (
          <YStack
            style={styles.overlay}
            alignItems="center"
            justifyContent="center"
          >
            <Spinner size="large" color="$blue10" />
            <H4 style={{ marginTop: 8 }}>Searching for durum... 🥙</H4>
          </YStack>
        )}

        {/* Location permission error */}
        {errorMsg && !loading && (
          <YStack
            style={styles.overlay}
            alignItems="center"
            justifyContent="center"
            padding={20}
          >
            <H4 color="red" textAlign="center">
              {errorMsg}
            </H4>
          </YStack>
        )}

        {/* Places API error */}
        {placesError && !loading && !errorMsg && (
          <YStack
            style={styles.overlay}
            alignItems="center"
            justifyContent="center"
            padding={20}
          >
            <H4 color="red" textAlign="center">
              {placesError.message}
            </H4>
          </YStack>
        )}

        {places && places.length > 0 && (
          <XStack style={styles.controls} flexWrap="wrap">
            <Button onPress={findClosest}>Closest 🚶</Button>
            <Button onPress={findBest}>Best ⭐</Button>
            {focusedPlace && (
              <Button onPress={onOpenInMapsPress}>Open 🗺</Button>
            )}
          </XStack>
        )}

        {places && !places.length && (
          <YStack style={styles.message} padding={14} backgroundColor="$background">
            <H4 alignSelf="center" textAlign="center">
              No durums in your area 🙁
            </H4>
          </YStack>
        )}
      </div>
    </div>
  );
}

const styles = {
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(255,255,255,0.85)",
    zIndex: 20,
  },
  controls: {
    position: "absolute",
    bottom: 16,
    left: 0,
    right: 0,
    padding: 8,
    justifyContent: "center",
    zIndex: 10,
  },
  message: {
    position: "absolute",
    bottom: 16,
    left: 0,
    right: 0,
    alignSelf: "center",
    zIndex: 10,
  },
} as const;