import { useCallback, useEffect, useState } from "react";
import { ListFilter, Navigation, Star, TriangleAlert, X } from "lucide-react";
import {
  Button,
  Spinner,
  Text,
  XStack,
  YStack,
  useTheme,
} from "tamagui";

import {
  getDistanceTo,
  NO_DURUMS_MESSAGE,
  type LocationObject,
  type Place,
  type SortMode,
} from "@durum/shared";

import PlaceRow from "./PlaceRow";

export type { SortMode };

type Props = {
  /** Places already sorted by the parent according to `sortMode`. */
  places: Place[];
  /** Search origin used to show distance per row (null before a search). */
  location: LocationObject | null;
  focusedPlaceId: string | null;
  hoveredPlaceId: string | null;
  loading: boolean;
  hasLocation: boolean;
  error: Error | null;
  sortMode: SortMode;
  onSortModeChange: (mode: SortMode) => void;
  onPlacePress: (place: Place) => void;
  onPlaceHover: (placeId: string | null) => void;
};

const SKELETON_COUNT = 4;

export default function ResultsPanel({
  places,
  location,
  focusedPlaceId,
  hoveredPlaceId,
  loading,
  hasLocation,
  error,
  sortMode,
  onSortModeChange,
  onPlacePress,
  onPlaceHover,
}: Props) {
  const theme = useTheme();
  // color0 is accessed through the optional index signature — fall back to
  // near-black explicitly so the accent-on-blue contrast is always right.
  const onAccent = theme.color0?.val ?? "#000000";
  const [dismissedError, setDismissedError] = useState<Error | null>(null);

  // Reset the dismissal whenever a new error arrives (different object).
  useEffect(() => {
    if (error) {
      setDismissedError(null);
    }
  }, [error]);

  const showError = error && error !== dismissedError;

  const distanceOf = useCallback(
    (place: Place) =>
      location ? getDistanceTo(place, location) : null,
    [location],
  );

  return (
    <YStack flex={1} backgroundColor="$background">
      {/* Panel header: title + count, then sort toggle */}
      <YStack padding="$3" gap="$2">
        <XStack alignItems="center" gap="$2">
          <Text fontSize={18} fontWeight={700} color="$color" flex={1}>
            Results
          </Text>
          {hasLocation && !showError && (
            <Text
              fontSize={13.5}
              color="$color10"
              backgroundColor="$backgroundPress"
              paddingHorizontal="$1.5"
              paddingVertical="$0.5"
              borderRadius="$2"
              fontWeight={600}
            >
              {places.length}
            </Text>
          )}
          {loading && <Spinner size="small" color="$blue10" />}
        </XStack>

        {hasLocation && (
          <XStack
            borderRadius="$3"
            borderWidth={1}
            borderColor="$borderColor"
            padding="$0.5"
          >
            <Button
              flex={1}
              height={36}
              chromeless
              borderRadius="$2"
              onPress={() => onSortModeChange("nearest")}
              pressStyle={{ backgroundColor: "$backgroundPress" }}
              aria-pressed={sortMode === "nearest" ? "true" : "false"}
              backgroundColor={sortMode === "nearest" ? "$blue10" : undefined}
            >
              <XStack alignItems="center" gap="$1" justifyContent="center">
                <Navigation
                  size={14}
                  stroke={
                    sortMode === "nearest" ? onAccent : theme.color10.val
                  }
                />
                <Text
                  fontSize={13.5}
                  fontWeight={600}
                  color={sortMode === "nearest" ? "$color0" : "$color10"}
                >
                  Nearest
                </Text>
              </XStack>
            </Button>
            <Button
              flex={1}
              height={36}
              chromeless
              borderRadius="$2"
              onPress={() => onSortModeChange("best")}
              pressStyle={{ backgroundColor: "$backgroundPress" }}
              aria-pressed={sortMode === "best" ? "true" : "false"}
              backgroundColor={sortMode === "best" ? "$blue10" : undefined}
            >
              <XStack alignItems="center" gap="$1" justifyContent="center">
                <Star
                  size={14}
                  fill={sortMode === "best" ? onAccent : theme.color10.val}
                  stroke={sortMode === "best" ? onAccent : theme.color10.val}
                  strokeWidth={1.5}
                />
                <Text
                  fontSize={13.5}
                  fontWeight={600}
                  color={sortMode === "best" ? "$color0" : "$color10"}
                >
                  Top rated
                </Text>
              </XStack>
            </Button>
          </XStack>
        )}
      </YStack>

      {/* Error banner (dismissible) */}
      {showError && (
        <YStack
          margin="$2"
          padding="$2.5"
          borderRadius="$3"
          borderWidth={1}
          borderColor="$red10"
          backgroundColor="$backgroundPress"
          gap="$1.5"
        >
          <XStack alignItems="center" gap="$1.5">
            <TriangleAlert size={15} stroke={theme.red10.val} />
            <Text flex={1} fontSize={13} color="$color" fontWeight={600}>
              Couldn't load results
            </Text>
            <Button
              chromeless
              circular
              size="$2"
              onPress={() => setDismissedError(error)}
              aria-label="Dismiss error"
            >
              <X size={15} stroke={theme.color10.val} />
            </Button>
          </XStack>
          <Text fontSize={12.5} color="$color10" numberOfLines={3}>
            {error?.message}
          </Text>
        </YStack>
      )}

      {/* Body */}
      <YStack flex={1} marginHorizontal="$3" overflowY="auto" paddingBottom="$3">
        {loading && places.length === 0 ? (
          <YStack gap="$2" paddingTop="$2">
            {Array.from({ length: SKELETON_COUNT }, (_, i) => (
              <YStack
                key={i}
                padding="$3"
                borderRadius="$2"
                backgroundColor="$backgroundPress"
              >
                <XStack
                  height={15}
                  width={i % 2 === 0 ? "85%" : "70%"}
                  borderRadius="$1"
                  backgroundColor="$color8"
                />
                <XStack
                  marginTop="$1.5"
                  height={12}
                  width="45%"
                  borderRadius="$1"
                  backgroundColor="$color9"
                />
              </YStack>
            ))}
          </YStack>
        ) : !hasLocation && !error ? (
          <YStack
            flex={1}
            alignItems="center"
            justifyContent="center"
            padding="$4"
            gap="$2"
          >
            <ListFilter size={28} stroke={theme.color10.val} />
            <Text fontSize={14} color="$color" textAlign="center">
              Search for a place or use your location
            </Text>
            <Text fontSize={12.5} color="$color10" textAlign="center">
              We'll find the best durum spots nearby.
            </Text>
          </YStack>
        ) : places.length === 0 && error ? (
          // Search failed entirely — the error banner above explains why.
          <YStack flex={1} />
        ) : places.length === 0 ? (
          <YStack
            flex={1}
            alignItems="center"
            justifyContent="center"
            padding="$4"
            gap="$2"
          >
            <Text fontSize={16} color="$color">
              {NO_DURUMS_MESSAGE}
            </Text>
            <Text fontSize={12.5} color="$color10" textAlign="center">
              Try a different search or zoom out on the map.
            </Text>
          </YStack>
        ) : (
          <YStack gap="$0.5" paddingBottom="$4">
            {places.map((place) => (
              <PlaceRow
                key={place.place_id}
                place={place}
                distanceMeters={distanceOf(place)}
                isFocused={place.place_id === focusedPlaceId}
                isHovered={place.place_id === hoveredPlaceId}
                onPress={onPlacePress}
                onHover={onPlaceHover}
              />
            ))}
            {error && (
              <YStack padding="$2">
                <Text fontSize={12} color="$color10" textAlign="center">
                  Showing cached results — some data may be stale.
                </Text>
              </YStack>
            )}
          </YStack>
        )}
      </YStack>
    </YStack>
  );
}