import { useFonts } from "expo-font";
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useCallback, useMemo, useRef, useState } from "react";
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
  Text,
} from "tamagui";
import { Slider } from "@tamagui/slider";

import { config } from "@durum/ui";
import {
  DEFAULT_DELTAS,
  DEFAULT_RADIUS_KM,
  NO_DURUMS_MESSAGE,
  SEARCHING_MESSAGE,
  findBest as getBestPlace,
  findClosest as getNearestPlace,
  sortPlaces,
  type LocationObject,
  type Place,
  type SearchRadiusKm,
  type SortMode,
} from "@durum/shared";

import LocationInput from "../../components/LocationInput";
import Map from "../../components/Map";
import Places from "../../components/Map/Places";
import ResultsSheet from "../../components/ResultsSheet";
import useCurrentLocation from "../../hooks/useCurrentLocation";
import useFindDurumPlaces from "../../hooks/useFindDurumPlaces";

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
  const [radiusKm, setRadiusKm] = useState<SearchRadiusKm>(DEFAULT_RADIUS_KM);
  const { places, error: placesError, loading } = useFindDurumPlaces(
    location,
    radiusKm,
  );

  // Results list (bottom sheet) — mirrors the web results panel. It opens
  // automatically once a search lands and never blocks the map (the sheet
  // only covers the bottom 70% and only while it is open).
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sortMode, setSortMode] = useState<SortMode>("nearest");

  const sortedPlaces = useMemo<Place[]>(() => {
    if (!places || !location) {
      return [];
    }
    return sortPlaces(places, location, sortMode);
  }, [places, location, sortMode]);

  // After a search completes with results, surface the list automatically.
  const prevLoadingRef = useRef(loading);
  useEffect(() => {
    if (prevLoadingRef.current && !loading && places && places.length > 0) {
      setSheetOpen(true);
    }
    prevLoadingRef.current = loading;
  }, [loading, places]);

  useEffect(() => {
    if (location && mapRef.current !== null) {
      mapRef.current.animateToRegion(location);
    }
  }, [location]);

  const onMapReady = useCallback(() => {
    // The map engine loads asynchronously; animateToRegion called before it is
    // ready silently no-ops and the camera stays at the SDK default location.
    if (location) {
      mapRef.current?.animateToRegion(location);
    }
  }, [location]);

  const onPlacePress = useCallback((place: Place) => {
    setFocusedPlaceId(place.place_id);
  }, []);

  // Sheet row tap: same focus behaviour as a marker tap, then close the sheet
  // and pan the map to the place so its callout is visible.
  const onSheetPlacePress = useCallback((place: Place) => {
    onPlacePress(place);
    setSheetOpen(false);
    mapRef.current?.animateToRegion({
      latitude: place.geometry.location.lat,
      longitude: place.geometry.location.lng,
      ...DEFAULT_DELTAS,
    });
  }, [onPlacePress, mapRef]);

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

    const nearestPlace = getNearestPlace(places, location);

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

    const best = getBestPlace(places);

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

          {/* Search radius slider (1 / 2 / 3 km) */}
          <XStack
            alignItems="center"
            justifyContent="center"
            gap="$3"
            marginTop="$2"
            marginBottom="$2"
          >
            <Text fontSize={13} color="$color10">
              Search radius
            </Text>
            <Slider
              size="$2"
              min={1}
              max={3}
              step={1}
              value={[radiusKm]}
              onValueChange={([v]) =>
                setRadiusKm(v as SearchRadiusKm)
              }
              width={100}
            >
              {/* @tamagui/slider 2.7.7 renders its thumb as an unrounded square
                  with light-theme tokens on web; style the parts explicitly so
                  both platforms get a dark-theme slider. */}
              <Slider.Track backgroundColor="#3a3a3a">
                <Slider.TrackActive backgroundColor="#ffffff" />
              </Slider.Track>
              <Slider.Thumb
                size="$1.5"
                borderRadius={999}
                borderWidth={0}
                backgroundColor="#ffffff"
              />
            </Slider>
            <Text fontSize={14} color="$color" fontWeight={600}>
              {radiusKm} km
            </Text>
          </XStack>
        </YStack>
        <Map
          ref={mapRef}
          initialRegion={location ?? undefined}
          onMapReady={onMapReady}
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

        {/* Loading indicator — compact, non-blocking pill. Keeps the map and
            all controls interactive while results load (no translucent
            full-screen overlay). */}
        {loading && (
          <YStack
            position="absolute"
            left={0}
            right={0}
            top="40%"
            alignItems="center"
            zIndex={20}
            pointerEvents="none"
          >
            <YStack
              alignItems="center"
              gap={8}
              paddingHorizontal={16}
              paddingVertical={10}
              borderRadius={12}
              backgroundColor="rgba(250,250,250,0.92)"
              elevation={6}
            >
              <H4 fontSize={15} fontWeight={600} color="#111">
                {SEARCHING_MESSAGE}
              </H4>
              <Spinner size="small" color="$blue10" />
            </YStack>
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
        {/* Results-list open pill — floating above the quick controls, opens
            the bottom sheet. Non-blocking: the map stays fully interactive. */}
        {places && places.length > 0 && !sheetOpen && (
          <YStack
            position="absolute"
            left={0}
            right={0}
            bottom={Math.max(insets.bottom, 8) + 72}
            alignItems="center"
            pointerEvents="box-none"
            zIndex={25}
          >
            <Button
              height={40}
              paddingHorizontal="$4"
              borderRadius={20}
              backgroundColor="$background"
              borderWidth={1}
              borderColor="$borderColor"
              elevation={8}
              onPress={() => setSheetOpen(true)}
              aria-label="Show results"
              pressStyle={{ backgroundColor: "$backgroundPress" }}
            >
              <Text fontSize={15} fontWeight={700} color="$color">
                {sortedPlaces.length} result{sortedPlaces.length === 1 ? "" : "s"}
              </Text>
            </Button>
          </YStack>
        )}
        {sheetOpen && (
          <ResultsSheet
            places={sortedPlaces}
            location={location}
            focusedPlaceId={focusedPlaceId}
            loading={loading}
            hasLocation={location !== null}
            sortMode={sortMode}
            onSortModeChange={setSortMode}
            onPlacePress={onSheetPlacePress}
            onClose={() => setSheetOpen(false)}
          />
        )}
        {places && !places.length && (
          <YStack
            style={[styles.message, { bottom: Math.max(insets.bottom, 8) + 14 }]}
            padding={14}
            backgroundColor="$background"
          >
            <H4 alignSelf="center">{NO_DURUMS_MESSAGE}</H4>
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
