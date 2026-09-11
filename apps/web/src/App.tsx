import { GoogleMap, useJsApiLoader } from "@react-google-maps/api";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, ChevronUp, MapPin, Navigation, TriangleAlert } from "lucide-react";
import {
  Button,
  H4,
  Spinner,
  Text,
  XStack,
  YStack,
  useMedia,
  useTheme,
} from "tamagui";

import {
  getDistanceTo,
  getGoogleMapsUrl,
  type LocationObject,
  type Place,
} from "@durum/shared";

import LocationInput from "./components/LocationInput";
import PlaceCard from "./components/PlaceCard";
import Places from "./components/Map/Places";
import ResultsPanel, { type SortMode } from "./components/ResultsPanel";
import { googleWebMapsApiKey } from "./const";
import useCurrentLocation from "./hooks/useCurrentLocation";
import useFindDurumPlaces from "./hooks/useFindDurumPlaces";

const mapContainerStyle = { width: "100%", height: "100%" };
const SIDEBAR_WIDTH = 380;

export default function App() {
  const theme = useTheme();
  const media = useMedia();
  const isWide = media.gtMd; // ≥ 1021px → split sidebar + map

  const mapRef = useRef<google.maps.Map | null>(null);
  const [focusedPlaceId, setFocusedPlaceId] = useState<string | null>(null);
  const [hoveredPlaceId, setHoveredPlaceId] = useState<string | null>(null);
  const [sortMode, setSortMode] = useState<SortMode>("nearest");
  const [center, setCenter] = useState<google.maps.LatLngLiteral | undefined>(
    undefined,
  );
  const [sheetOpen, setSheetOpen] = useState(false);

  const { isLoaded, loadError } = useJsApiLoader({
    id: "durumscanner-map",
    googleMapsApiKey: googleWebMapsApiKey ?? "",
  });

  const { location, setSelectedLocation, errorMsg, refresh } =
    useCurrentLocation();
  const { places, error: placesError, loading } = useFindDurumPlaces(location);

  const focusedPlace =
    places?.find((place) => place.place_id === focusedPlaceId) ?? null;
  const hasLocation = location !== null;

  // Stable geolocation error object (so the panel's dismissal can key off it).
  const locationError = useMemo(
    () => (errorMsg ? new Error(errorMsg) : null),
    [errorMsg],
  );
  const searchError = placesError ?? locationError;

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

  // On narrow screens keep the results sheet visible while a search is in flight.
  useEffect(() => {
    if (!isWide && loading) {
      setSheetOpen(true);
    }
  }, [isWide, loading]);

  const panTo = useCallback((lat: number, lng: number) => {
    const next = { lat, lng };
    setCenter(next);
    mapRef.current?.panTo(next);
  }, []);

  const onPlacePress = useCallback((place: Place) => {
    setFocusedPlaceId(place.place_id);
    setSheetOpen(false);
    panTo(place.geometry.location.lat, place.geometry.location.lng);
  }, [panTo]);

  const onPlaceHover = useCallback((placeId: string | null) => {
    setHoveredPlaceId(placeId);
  }, []);

  const onCloseDetails = useCallback(() => {
    setFocusedPlaceId(null);
    setHoveredPlaceId(null);
  }, []);

  const onMapPress = useCallback(() => {
    setFocusedPlaceId(null);
    setHoveredPlaceId(null);
    setSheetOpen(false);
  }, []);

  const onOpenInMapsPress = useCallback(() => {
    if (!focusedPlace) {
      return;
    }
    window.open(getGoogleMapsUrl(focusedPlace), "_blank", "noopener,noreferrer");
  }, [focusedPlace]);

  const sortedPlaces = useMemo<Place[]>(() => {
    if (!places || !location) {
      return [];
    }
    const sorted = [...places];
    if (sortMode === "nearest") {
      sorted.sort(
        (a, b) => getDistanceTo(a, location) - getDistanceTo(b, location),
      );
    } else {
      sorted.sort(
        (a, b) =>
          (b.rating ?? 0) - (a.rating ?? 0) ||
          (b.user_ratings_total ?? 0) - (a.user_ratings_total ?? 0) ||
          getDistanceTo(a, location) - getDistanceTo(b, location),
      );
    }
    return sorted;
  }, [places, location, sortMode]);

  const onLocationSelected = useCallback((loc: LocationObject | null) => {
    setSelectedLocation(loc);
    if (!loc) {
      setFocusedPlaceId(null);
    } else {
      panTo(loc.latitude, loc.longitude);
    }
  }, [setSelectedLocation, panTo]);

  const onUseMyLocation = useCallback(() => {
    setSelectedLocation(null);
    refresh();
  }, [setSelectedLocation, refresh]);

  const showResultsPill =
    !isWide &&
    !focusedPlace &&
    (loading || searchError || places !== null);

  const resultsPanel = (
    <ResultsPanel
      places={sortedPlaces}
      location={location}
      focusedPlaceId={focusedPlaceId}
      hoveredPlaceId={hoveredPlaceId}
      loading={loading}
      hasLocation={hasLocation}
      error={searchError}
      sortMode={sortMode}
      onSortModeChange={setSortMode}
      onPlacePress={onPlacePress}
      onPlaceHover={onPlaceHover}
    />
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100vh" }}>
      {/* ===== Header ===== */}
      <YStack
        paddingVertical={10}
        paddingHorizontal={12}
        backgroundColor="$background"
        elevation={10}
        style={{ zIndex: 10 }}
      >
        <XStack alignItems="center" gap="$2">
          <XStack alignItems="center" gap="$1.5" aria-label="DurumScanner">
            <MapPin size={20} stroke={theme.blue10.val} fill={theme.blue10.val} />
            {!media.xs && (
              <Text fontSize={17} fontWeight={800} color="$color" letterSpacing={-0.2}>
                DurumScanner
              </Text>
            )}
          </XStack>
          <XStack flex={1} />
          <LocationInput
            onLocationSelected={onLocationSelected}
            onUseMyLocation={onUseMyLocation}
          />
        </XStack>
      </YStack>

      {/* ===== Content split ===== */}
      <XStack flex={1} style={{ position: "relative" }}>
        {isWide && (
          <YStack
            width={SIDEBAR_WIDTH}
            backgroundColor="$background"
            borderRightWidth={1}
            borderRightColor="$borderColor"
            style={{ zIndex: 5 }}
          >
            {resultsPanel}
          </YStack>
        )}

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
                hoveredPlaceId={hoveredPlaceId}
                currentLocation={location}
                onPlacePress={onPlacePress}
                onPlaceHover={onPlaceHover}
              />
            </GoogleMap>
          ) : loadError ? (
            <YStack flex={1} alignItems="center" justifyContent="center" padding={20}>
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

          {/* Geolocation permission banner (thin, non-blocking) */}
          {errorMsg && !loading && (
            <YStack
              position="absolute"
              top={0}
              left={0}
              right={0}
              padding="$2"
              backgroundColor="$background"
              borderBottomWidth={1}
              borderBottomColor="$borderColor"
              style={{ zIndex: 15 }}
            >
              <XStack alignItems="center" gap="$1.5">
                <TriangleAlert size={15} stroke={theme.red10.val} />
                <Text flex={1} fontSize={13} color="$color">
                  {errorMsg}
                </Text>
              </XStack>
            </YStack>
          )}

          {/* Focused place detail card */}
          {focusedPlace && (
            <YStack
              position="absolute"
              zIndex={30}
              elevation={12}
              borderRadius="$3"
              borderWidth={1}
              borderColor="$borderColor"
              backgroundColor="$background"
              style={
                isWide
                  ? { right: 16, bottom: 16, width: 340 }
                  : { left: 12, right: 12, bottom: 12 }
              }
            >
              <PlaceCard
                place={focusedPlace}
                location={location}
                onClose={onCloseDetails}
              />
            </YStack>
          )}

          {/* Mobile: results pill (opens the bottom sheet) */}
          {showResultsPill && (
            <Button
              position="absolute"
              bottom={16}
              zIndex={25}
              height={40}
              paddingHorizontal="$3"
              borderRadius={20}
              backgroundColor="$background"
              borderWidth={1}
              borderColor="$borderColor"
              elevation={8}
              onPress={() => setSheetOpen(!sheetOpen)}
              aria-label={sheetOpen ? "Hide results" : "Show results"}
              pressStyle={{ backgroundColor: "$backgroundPress" }}
              style={{ left: "50%", transform: "translateX(-50%)" }}
            >
              <XStack alignItems="center" gap="$1.5">
                {loading ? (
                  <Spinner size="small" color="$blue10" />
                ) : searchError ? (
                  <TriangleAlert size={15} stroke={theme.red10.val} />
                ) : (
                  <Navigation size={15} stroke={theme.blue10.val} />
                )}
                <Text fontSize={13.5} fontWeight={600} color="$color">
                  {loading
                    ? "Searching…"
                    : searchError
                      ? "Couldn't load results"
                      : `${places!.length} result${places!.length === 1 ? "" : "s"}`}
                </Text>
                {sheetOpen ? (
                  <ChevronDown size={16} stroke={theme.color10.val} />
                ) : (
                  <ChevronUp size={16} stroke={theme.color10.val} />
                )}
              </XStack>
            </Button>
          )}

          {/* Mobile: bottom results sheet */}
          {!isWide && sheetOpen && (
            <YStack
              position="absolute"
              bottom={0}
              left={0}
              right={0}
              height="70%"
              backgroundColor="$background"
              borderTopWidth={1}
              borderTopColor="$borderColor"
              elevation={14}
              style={{ zIndex: 26 }}
            >
              <Button
                alignSelf="center"
                circular
                chromeless
                size="$2"
                onPress={() => setSheetOpen(false)}
                aria-label="Collapse results"
                style={{ marginTop: -16 }}
              >
                <ChevronDown size={18} stroke={theme.color10.val} />
              </Button>
              <YStack flex={1} marginTop="$0.5">
                {resultsPanel}
              </YStack>
            </YStack>
          )}
        </div>
      </XStack>
    </div>
  );
}