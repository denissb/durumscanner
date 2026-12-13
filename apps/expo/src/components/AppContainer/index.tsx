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
import { config } from "@durum/ui";
import { Slider } from "@tamagui/slider";
import { useFonts } from "expo-font";
import { StatusBar } from "expo-status-bar";
import { ChevronUp, Navigation, TriangleAlert } from "lucide-react-native";
import React, {
  useEffect,
  useCallback,
  useMemo,
  useRef,
  useState,
} from "react";
import { StyleSheet, View } from "react-native";
// this provides some helpful reset styles to ensure a more consistent look
// only import this from your web app, not native
// import '@tamagui/core/reset.css'
import { showLocation } from "react-native-map-link";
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
  useTheme,
} from "tamagui";

import LocationInput from "../../components/LocationInput";
import Map from "../../components/Map";
import Places from "../../components/Map/Places";
import ResultsSheet from "../../components/ResultsSheet";
import useCurrentLocation from "../../hooks/useCurrentLocation";
import useFindDurumPlaces from "../../hooks/useFindDurumPlaces";

type BottomControlsProps = {
  count: number;
  loading: boolean;
  hasError: boolean;
  showOpen: boolean;
  bottom: number;
  onFindClosest: () => void;
  onFindBest: () => void;
  onOpenInMaps: () => void;
  onToggleResults: () => void;
};

/**
 * Bottom quick actions (Closest/Best/Open) + the web-style results pill.
 * Must run inside the TamaguiProvider (AppContainer creates it in-tree), so
 * it safely uses useTheme() for the lucide icon colors.
 */
function BottomControls({
  count,
  loading,
  hasError,
  showOpen,
  bottom,
  onFindClosest,
  onFindBest,
  onOpenInMaps,
  onToggleResults,
}: BottomControlsProps) {
  const theme = useTheme();

  return (
    <YStack style={[styles.controls, { bottom }]} alignItems="center" gap="$2">
      <XStack flexWrap="wrap" alignItems="center" justifyContent="center">
        <Button style={styles.button} onPress={onFindClosest}>
          Closest 🚶
        </Button>
        <Button style={styles.button} onPress={onFindBest}>
          Best ⭐
        </Button>
        {showOpen && (
          <Button style={styles.button} onPress={onOpenInMaps}>
            Open 🗺
          </Button>
        )}
      </XStack>
      {/* Wide results pill below the action row, toggles the sheet. */}
      <Button
        alignSelf="center"
        minWidth={220}
        height={48}
        paddingHorizontal="$5"
        borderRadius={24}
        backgroundColor="$background"
        borderWidth={1}
        borderColor="$borderColor"
        elevation={8}
        onPress={onToggleResults}
        pressStyle={{ backgroundColor: "$backgroundPress" }}
        aria-label="Show results"
      >
        <XStack alignItems="center" gap="$1.5" justifyContent="center">
          {loading ? (
            <Spinner size="small" color="$blue10" />
          ) : hasError ? (
            <TriangleAlert size={16} stroke={theme.red10.val} />
          ) : (
            <Navigation size={16} stroke={theme.blue10.val} />
          )}
          <Text fontSize={15} fontWeight={700} color="$color">
            Results: {count}
          </Text>
          <ChevronUp size={16} stroke={theme.color10.val} />
        </XStack>
      </Button>
    </YStack>
  );
}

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
  const {
    places,
    error: placesError,
    loading,
  } = useFindDurumPlaces(location, radiusKm);

  // Results list (bottom sheet) — mirrors the web results panel. Starts
  // collapsed; the web-style results button next to the bottom controls opens
  // it. The sheet covers only the bottom 70% and only while it is open.
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sortMode, setSortMode] = useState<SortMode>("nearest");
  // Guard against MapView onPress firing right after a marker press on Android,
  // which would immediately clear the selection and hide the Open button.
  const markerJustPressed = useRef(false);

  const sortedPlaces = useMemo<Place[]>(() => {
    if (!places || !location) {
      return [];
    }
    return sortPlaces(places, location, sortMode);
  }, [places, location, sortMode]);

  const focusedPlace = useMemo(
    () => places?.find((p) => p.place_id === focusedPlaceId) ?? null,
    [places, focusedPlaceId],
  );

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
    markerJustPressed.current = true;
    setFocusedPlaceId(place.place_id);
    // Clear the guard after the current event tick so map presses work again.
    setTimeout(() => {
      markerJustPressed.current = false;
    }, 100);
  }, []);

  // Sheet row tap: same focus behaviour as a marker tap, then close the sheet
  // and pan the map to the place so its callout is visible.
  const onSheetPlacePress = useCallback(
    (place: Place) => {
      onPlacePress(place);
      setSheetOpen(false);
      mapRef.current?.animateToRegion({
        latitude: place.geometry.location.lat,
        longitude: place.geometry.location.lng,
        ...DEFAULT_DELTAS,
      });
    },
    [onPlacePress, mapRef],
  );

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
    if (markerJustPressed.current) {
      return;
    }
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
              onValueChange={([v]) => setRadiusKm(v as SearchRadiusKm)}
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
          <BottomControls
            count={sortedPlaces.length}
            loading={loading}
            hasError={placesError !== null}
            showOpen={focusedPlace !== null}
            bottom={Math.max(insets.bottom, 8) + 10}
            onFindClosest={findClosest}
            onFindBest={findBest}
            onOpenInMaps={onOpenInMapsPress}
            onToggleResults={() => setSheetOpen((open) => !open)}
          />
        )}
        {/* Results sheet — always mounted so the Tamagui Sheet can animate the
            close (including drag-dismiss) instead of being cut off by an
            immediate unmount; hidden and non-interactive while closed. */}
        <ResultsSheet
          places={sortedPlaces}
          location={location}
          focusedPlaceId={focusedPlaceId}
          loading={loading}
          hasLocation={location !== null}
          sortMode={sortMode}
          open={sheetOpen}
          onOpenChange={setSheetOpen}
          onSortModeChange={setSortMode}
          onPlacePress={onSheetPlacePress}
        />
        {places && !places.length && (
          <YStack
            style={[
              styles.message,
              { bottom: Math.max(insets.bottom, 8) + 14 },
            ]}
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
