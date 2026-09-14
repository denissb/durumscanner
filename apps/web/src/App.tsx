import { GoogleMap, useJsApiLoader } from "@react-google-maps/api";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, ChevronUp, Navigation, TriangleAlert } from "lucide-react";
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
import { Slider } from "@tamagui/slider";

import {
  DEFAULT_RADIUS_KM,
  findBest,
  findClosest,
  getDistanceTo,
  getGoogleMapsUrl,
  type LocationObject,
  type Place,
  type SearchRadiusKm,
} from "@durum/shared";

import LocationInput from "./components/LocationInput";
import Places from "./components/Map/Places";
import PlaceTooltip from "./components/Map/PlaceTooltip";
import ResultsPanel, { type SortMode } from "./components/ResultsPanel";
import { googleWebMapsApiKey } from "./const";
import useCurrentLocation from "./hooks/useCurrentLocation";
import useFindDurumPlaces from "./hooks/useFindDurumPlaces";

const mapContainerStyle = { width: "100%", height: "100%" };
const SIDEBAR_WIDTH = 380;

type LatLng = { lat: number; lng: number };
type Size = { width: number; height: number };

/**
 * Projects a lat/lng into the map container's pixel space — used to anchor the
 * info card above a place's marker. Maps the visible `LatLngBounds` linearly
 * onto the measured container rect: longitude is linear in mercator, and over a
 * typical nearby-places viewport latitude is linear within a fraction of a
 * pixel, so this is accurate enough for a clamped tooltip and avoids depending
 * on version-specific projection methods (notably absent from maps-api-v3).
 */
function projectPlaceToContainer(
  map: google.maps.Map,
  latLng: LatLng,
  containerSize: Size,
): { x: number; y: number } | null {
  if (containerSize.width <= 0 || containerSize.height <= 0) {
    return null;
  }
  const bounds = map.getBounds();
  if (!bounds) {
    return null;
  }
  const sw = bounds.getSouthWest();
  const ne = bounds.getNorthEast();
  let lngSpan = ne.lng() - sw.lng();
  if (lngSpan < 0) {
    // Viewport crosses the antimeridian.
    lngSpan += 360;
  }
  const latSpan = Math.max(ne.lat() - sw.lat(), 1e-9);
  const x =
    (latLng.lng - sw.lng()) / Math.max(lngSpan, 1e-9) * containerSize.width;
  const y = (ne.lat() - latLng.lat) / latSpan * containerSize.height;
  return { x, y };
}

export default function App() {
  const theme = useTheme();
  const media = useMedia();
  const isWide = media.gtMd; // ≥ 1021px → split sidebar + map

  const mapRef = useRef<google.maps.Map | null>(null);
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const [focusedPlaceId, setFocusedPlaceId] = useState<string | null>(null);
  const [tooltip, setTooltip] = useState<{
    point: { x: number; y: number };
    container: { width: number; height: number };
  } | null>(null);
  const [animating, setAnimating] = useState(false);
  const [hoveredPlaceId, setHoveredPlaceId] = useState<string | null>(null);
  const [sortMode, setSortMode] = useState<SortMode>("nearest");
  const [radiusKm, setRadiusKm] = useState<SearchRadiusKm>(DEFAULT_RADIUS_KM);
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
  const { places, error: placesError, loading } = useFindDurumPlaces(
    location,
    radiusKm,
  );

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
    if (mapRef.current) {
      // Hide the info card while the camera flies to the target; it is
      // re-projected onto the marker once the map settles (onIdle/onDragEnd).
      setAnimating(true);
      setTooltip(null);
      mapRef.current.panTo(next);
    }
  }, []);

  /**
   * Measures the map container and projects the focused place onto it (the
   * same pixel space the map library uses for its own overlays), storing the
   * anchor for the info tooltip. No-op while the map is still settling.
   */
  const refreshTooltip = useCallback(() => {
    const map = mapRef.current;
    const el = mapContainerRef.current;
    if (!map || !focusedPlace || !el) {
      setTooltip(null);
      return;
    }
    const rect = el.getBoundingClientRect();
    const point = projectPlaceToContainer(
      map,
      {
        lat: focusedPlace.geometry.location.lat,
        lng: focusedPlace.geometry.location.lng,
      },
      { width: rect.width, height: rect.height },
    );
    setTooltip(
      point
        ? {
            point,
            container: { width: rect.width, height: rect.height },
          }
        : null,
    );
  }, [focusedPlace]);

  /** Map interactions (pan/zoom settle, resize) re-anchor the info card. */
  const onMapViewportChange = useCallback(() => {
    setAnimating(false);
    refreshTooltip();
  }, [refreshTooltip]);

  // Anchor the info card to the focused marker once the map is ready (or when
  // focus changes), and clear the anchor when the card is closed.
  useEffect(() => {
    if (!focusedPlace) {
      setTooltip(null);
      return;
    }
    if (isLoaded) {
      refreshTooltip();
    }
  }, [isLoaded, focusedPlace, refreshTooltip]);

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

  // Native quick actions: fly the map to the closest / best place (mirrors the
  // Expo app's Closest/Best/Open buttons). Same focus + pan behaviour as
  // tapping a marker.
  const onFindClosest = useCallback(() => {
    if (!location || !places?.length) {
      return;
    }
    const nearest = findClosest(places, location);
    if (nearest) {
      onPlacePress(nearest);
    }
  }, [places, location, onPlacePress]);

  const onFindBest = useCallback(() => {
    if (!places?.length) {
      return;
    }
    const best = findBest(places);
    if (best) {
      onPlacePress(best);
    }
  }, [places, onPlacePress]);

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
    (loading || searchError || places !== null);

  const showQuickActions =
    (places?.length ?? 0) > 0 && (isWide || !sheetOpen);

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
        style={{ zIndex: 30 }}
      >
        <XStack alignItems="center" gap="$4">
          <XStack alignItems="center" gap="$1.5" aria-label="DurumScanner">
            <Text fontSize={20} role="img" aria-label="durum wrap">
              🌯
            </Text>
            {!media.xs && (
              <Text fontSize={17} fontWeight={800} color="$color" letterSpacing={-0.2}>
                DurumScanner
              </Text>
            )}
          </XStack>
          <LocationInput
            onLocationSelected={onLocationSelected}
            onUseMyLocation={onUseMyLocation}
          />
        </XStack>

        {/* Search radius slider (1 / 2 / 3 km) */}
        <XStack alignItems="center" gap="$3" paddingTop="$2" paddingBottom="$2">
          <Text fontSize={16} color="$color10">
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
            {/* @tamagui/slider 2.7.7 resolves its internal $background tokens to
                the light palette on web (and ships no border-radius on the thumb),
                so the parts are styled explicitly for the dark theme. */}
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
          <Text fontSize={16} color="$color" fontWeight={600}>
            {radiusKm} km
          </Text>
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

        <div ref={mapContainerRef} style={{ flex: 1, position: "relative" }}>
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
              onDrag={refreshTooltip}
              onDragEnd={onMapViewportChange}
              onIdle={onMapViewportChange}
              onCenterChanged={onMapViewportChange}
              onZoomChanged={onMapViewportChange}
              onResize={onMapViewportChange}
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

          {/* Focused place detail card — tooltip anchored above the marker.
              Hidden while the results sheet covers the map on mobile. */}
          {focusedPlace && tooltip && !animating && !sheetOpen && (
            <PlaceTooltip
              place={focusedPlace}
              location={location}
              markerPoint={tooltip.point}
              containerSize={tooltip.container}
              onClose={onCloseDetails}
            />
          )}

          {/* Native-style quick actions: Closest / Best / Open. Hidden behind
              the mobile results sheet while it is open. */}
          {showQuickActions && (
            <YStack
              position="absolute"
              left={0}
              right={0}
              bottom={isWide ? 16 : 76}
              alignItems="center"
              pointerEvents="box-none"
              style={{ zIndex: 25 }}
            >
              <XStack gap="$2" alignItems="center" flexWrap="wrap" justifyContent="center">
                <Button
                  height={44}
                  paddingHorizontal="$4"
                  borderRadius={22}
                  backgroundColor="$background"
                  borderWidth={1}
                  borderColor="$borderColor"
                  elevation={6}
                  pressStyle={{ backgroundColor: "$backgroundPress" }}
                  onPress={onFindClosest}
                  aria-label="Find the closest durum spot"
                >
                  <Text fontSize={16} fontWeight={600} color="$color">
                    Closest 🚶
                  </Text>
                </Button>
                <Button
                  height={44}
                  paddingHorizontal="$4"
                  borderRadius={22}
                  backgroundColor="$background"
                  borderWidth={1}
                  borderColor="$borderColor"
                  elevation={6}
                  pressStyle={{ backgroundColor: "$backgroundPress" }}
                  onPress={onFindBest}
                  aria-label="Find the highest rated durum spot"
                >
                  <Text fontSize={16} fontWeight={600} color="$color">
                    Best ⭐
                  </Text>
                </Button>
                {focusedPlace && (
                  <Button
                    height={44}
                    paddingHorizontal="$4"
                    borderRadius={22}
                    backgroundColor="$background"
                    borderWidth={1}
                    borderColor="$borderColor"
                    elevation={6}
                    pressStyle={{ backgroundColor: "$backgroundPress" }}
                    onPress={onOpenInMapsPress}
                    aria-label={`Open ${focusedPlace.name} in Google Maps`}
                  >
                    <Text fontSize={16} fontWeight={600} color="$color">
                      Open 🗺
                    </Text>
                  </Button>
                )}
              </XStack>
            </YStack>
          )}

          {/* Mobile: results pill (opens the bottom sheet) */}
          {showResultsPill && (
            <Button
              position="absolute"
              bottom={16}
              zIndex={25}
              height={48}
              paddingHorizontal="$5"
              borderRadius={24}
              backgroundColor="$background"
              borderWidth={1}
              borderColor="$borderColor"
              elevation={8}
              onPress={() => setSheetOpen(!sheetOpen)}
              aria-label={sheetOpen ? "Hide results" : "Show results"}
              pressStyle={{ backgroundColor: "$backgroundPress" }}
              style={{ left: "50%", transform: "translateX(-50%)" }}
            >
              <XStack alignItems="center" gap="$2">
                {loading ? (
                  <Spinner size="small" color="$blue10" />
                ) : searchError ? (
                  <TriangleAlert size={20} stroke={theme.red10.val} />
                ) : (
                  <Navigation size={20} stroke={theme.blue10.val} />
                )}
                <Text fontSize={16} fontWeight={700} color="$color">
                  {loading
                    ? "Searching…"
                    : searchError
                      ? "Couldn't load results"
                      : `${places!.length} result${places!.length === 1 ? "" : "s"}`}
                </Text>
                {sheetOpen ? (
                  <ChevronDown size={20} stroke={theme.color10.val} />
                ) : (
                  <ChevronUp size={20} stroke={theme.color10.val} />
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
              borderTopLeftRadius={20}
              borderTopRightRadius={20}
              elevation={14}
              style={{ zIndex: 26 }}
            >
              <XStack
                justifyContent="center"
                paddingTop="$2"
                paddingBottom="$1"
              >
                <Button
                  onPress={() => setSheetOpen(false)}
                  aria-label="Close dropdown"
                  chromeless
                  circular
                  size="$2.5"
                  pressStyle={{ backgroundColor: "$backgroundPress" }}
                  hoverStyle={{ backgroundColor: "$backgroundPress" }}
                  icon={
                    <ChevronDown size={24} stroke="white" strokeWidth={2.5} />
                  }
                />
              </XStack>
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