import { useFonts } from "expo-font";
import { StatusBar } from "expo-status-bar";
import { getDistance } from "geolib";
import React, { useEffect, useCallback, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
// this provides some helpful reset styles to ensure a more consistent look
// only import this from your web app, not native
// import '@tamagui/core/reset.css'
import { showLocation } from "react-native-map-link" ;
import type MapView from "react-native-maps";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  TamaguiProvider,
  H1,
  H4,
  XStack,
  YStack,
  Button,
  Spinner,
} from "tamagui";

import LocationInput from "../../components/LocationInput";
import Map from "../../components/Map";
import Places from "../../components/Map/Places";
import config from "../../config/tamagui.config";
import useCurrentLocation, {
  DEFAULT_DELTAS,
  LocationObject,
} from "../../hooks/useCurrentLocation";
import useFindDurumPlaces, { Place } from "../../hooks/useFindDurumPlaces";

export default function App() {
  const [loaded] = useFonts({
    Inter: require("@tamagui/font-inter/otf/Inter-Medium.otf"),
    InterBold: require("@tamagui/font-inter/otf/Inter-Bold.otf"),
  });

  const mapRef = useRef<MapView>(null);
  const [focusedPlaceId, setFocusedPlaceId] = useState<string | null>(null);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (loaded) {
      // can hide splash screen here
    }
  }, [loaded]);

  const { location, setSelectedLocation, errorMsg } = useCurrentLocation();
  const { places, error: placesError, loading } = useFindDurumPlaces(location);

  useEffect(() => {
    if (location && mapRef.current !== null) {
      mapRef.current.animateToRegion(location);
    }
  }, [location]);

  const onPlacePress = useCallback((place: Place) => {
    setFocusedPlaceId(place.place_id);
  }, []);

  const onOpenInMapsPress = useCallback(() => {
    const place = places?.find((place) => place.place_id === focusedPlaceId);

    if (!place) {
      return;
    }

    showLocation({
      latitude: place.geometry.location.lat,
      longitude: place.geometry.location.lng,
      title: place.name,
      app: "google-maps",
    });
  }, [focusedPlaceId, places]);

  const onMapPress = useCallback(() => {
    setFocusedPlaceId(null);
  }, []);

  const findClosest = useCallback(() => {
    if (!location || !places?.length) {
      return;
    }

    let nearestPlace: Place | null = null;
    let minDistance = Infinity;

    for (const place of places) {
      const distance = getDistance(location, {
        latitude: place.geometry.location.lat,
        longitude: place.geometry.location.lng,
      });

      if (distance < minDistance) {
        minDistance = distance;
        nearestPlace = place;
      }
    }

    if (!nearestPlace) {
      return;
    }

    setFocusedPlaceId(nearestPlace.place_id);

    mapRef.current?.animateToRegion({
      latitude: nearestPlace.geometry.location.lat,
      longitude: nearestPlace.geometry.location.lng,
      ...DEFAULT_DELTAS,
    });
  }, [places, location, mapRef]);

  const findBest = useCallback(() => {
    if (!places?.length) {
      return;
    }

    const sorted = [...places].sort((a, b) => {
      const ratingA = a.rating ?? 0;
      const ratingB = b.rating ?? 0;
      return ratingB - ratingA;
    });

    const best = sorted[0];

    if (!best) {
      return;
    }

    mapRef.current?.animateToRegion({
      latitude: best.geometry.location.lat,
      longitude: best.geometry.location.lng,
      ...DEFAULT_DELTAS,
    });

    setFocusedPlaceId(best.place_id);
  }, [places, location, mapRef]);

  const onLocationSelected = useCallback((loc: LocationObject | null) => {
    setSelectedLocation(loc);
    if (!loc) {
      setFocusedPlaceId(null);
    }
  }, []);

  if (!loaded) {
    return null;
  }

  return (
    <TamaguiProvider config={config} defaultTheme="dark">
      <View style={styles.container}>
        <StatusBar style="auto" />
        <YStack
          padding={14}
          paddingTop={Math.max(insets.top, 14)}
          backgroundColor="$background"
          overflow="visible"
          style={{
            elevation: 10,
            zIndex: 10,
          }}
        >
          <H1 alignSelf="center">DurumScanner</H1>
          <LocationInput onLocationSelected={onLocationSelected} />
        </YStack>
        <Map
          ref={mapRef}
          initialRegion={location ?? undefined}
          showsUserLocation
          showsMyLocationButton
          showsCompass
          scrollEnabled
          zoomEnabled
          pitchEnabled
          rotateEnabled
          toolbarEnabled={false}
          onPress={onMapPress}
        >
          <>
            {places && (
              <Places
                places={places}
                focusedPlaceId={focusedPlaceId}
                currentLocation={location}
                onPlacePress={onPlacePress}
                onCalloutPress={onOpenInMapsPress}
              />
            )}
          </>
        </Map>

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
            <H4 style={{ color: "red", textAlign: "center" }}>{errorMsg}</H4>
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
            <H4 style={{ color: "red", textAlign: "center" }}>
              {placesError.message}
            </H4>
          </YStack>
        )}
        {places && places.length > 0 && (
          <XStack style={[styles.controls, { bottom: Math.max(insets.bottom, 8) + 10 }]} flexWrap="wrap">
            <Button style={styles.button} onPress={findClosest}>
              Closest 🚶
            </Button>
            <Button style={styles.button} onPress={findBest}>
              Best ⭐
            </Button>
            {focusedPlaceId && (
              <Button style={styles.button} onPress={onOpenInMapsPress}>
                Open 🗺
              </Button>
            )}
          </XStack>
        )}
        {places && !places.length && (
          <YStack
            style={[styles.message, { bottom: Math.max(insets.bottom, 8) + 14 }]}
            padding={14}
            backgroundColor="$background"
          >
            <H4 alignSelf="center">No durums in your area 🙁</H4>
          </YStack>
        )}
    </View>
    </TamaguiProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  controls: {
    position: "absolute",
    bottom: 10,
    padding: 8,
    paddingHorizontal: 4,
    width: "100%",
  },
  message: {
    position: "absolute",
    alignSelf: "center",
    bottom: 14,
    padding: 14,
  },
  button: {
    margin: 8,
  },
  overlay: {
    position: "absolute",
    alignSelf: "center",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(255,255,255,0.85)",
    elevation: 20,
    zIndex: 20,
  },
});
