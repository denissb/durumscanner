import { ChevronDown, ListFilter, Navigation, Star } from "lucide-react-native";
import { ScrollView } from "react-native";
import { Button, Spinner, Text, XStack, YStack, useTheme } from "tamagui";

import {
  getDistanceTo,
  NO_DURUMS_MESSAGE,
  type LocationObject,
  type Place,
  type SortMode,
} from "@durum/shared";

import Row from "./Row";

type Props = {
  /** Places already sorted by the parent according to `sortMode`. */
  places: Place[];
  /** Search origin used to show distance per row (null before a search). */
  location: LocationObject | null;
  focusedPlaceId: string | null;
  loading: boolean;
  hasLocation: boolean;
  sortMode: SortMode;
  onSortModeChange: (mode: SortMode) => void;
  /** Focus a place: the sheet closes and the map pans to the marker. */
  onPlacePress: (place: Place) => void;
  onClose: () => void;
};

const SKELETON_COUNT = 4;

/**
 * Bottom results sheet for the native app — the on-screen twin of the web
 * results panel (rows, sort toggle, empty state, non-blocking loading skeleton).
 * Overlays the map only while open and never blocks the map with an opaque
 * full-screen layer.
 */
export default function ResultsSheet({
  places,
  location,
  focusedPlaceId,
  loading,
  hasLocation,
  sortMode,
  onSortModeChange,
  onPlacePress,
  onClose,
}: Props) {
  const theme = useTheme();
  // color0 is accessed through the optional index signature — fall back to
  // near-black explicitly so the accent-on-blue contrast is always right.
  const onAccent = theme.color0?.val ?? "#000000";

  return (
    <YStack
      position="absolute"
      bottom={0}
      left={0}
      right={0}
      height="70%"
      backgroundColor="$background"
      borderTopLeftRadius={20}
      borderTopRightRadius={20}
      elevation={14}
      zIndex={26}
    >
      {/* Grip + close */}
      <XStack
        alignItems="center"
        justifyContent="center"
        paddingTop="$2"
        paddingBottom="$1"
      >
        <Button
          chromeless
          circular
          size="$2.5"
          onPress={onClose}
          aria-label="Hide results"
          pressStyle={{ backgroundColor: "$backgroundPress" }}
          icon={<ChevronDown size={24} stroke={theme.color10.val} />}
        />
      </XStack>

      {/* Header: title + count, then sort toggle */}
      <YStack paddingHorizontal="$3" gap="$2" paddingBottom="$2">
        <XStack alignItems="center" gap="$2">
          <Text fontSize={18} fontWeight={700} color="$color" flex={1}>
            Results
          </Text>
          {hasLocation && (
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
              backgroundColor={sortMode === "nearest" ? "$blue10" : undefined}
              aria-pressed={sortMode === "nearest"}
            >
              <XStack alignItems="center" gap="$1" justifyContent="center">
                <Navigation
                  size={16}
                  stroke={sortMode === "nearest" ? onAccent : theme.color10.val}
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
              backgroundColor={sortMode === "best" ? "$blue10" : undefined}
              aria-pressed={sortMode === "best"}
            >
              <XStack alignItems="center" gap="$1" justifyContent="center">
                <Star
                  size={16}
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

      {/* Body */}
      <YStack flex={1} paddingBottom="$3">
        {loading && places.length === 0 ? (
          <YStack gap="$2" paddingHorizontal="$3">
            {Array.from({ length: SKELETON_COUNT }, (_, i) => (
              <YStack
                key={i}
                padding="$3"
                borderRadius="$2"
                backgroundColor="$backgroundPress"
              >
                <YStack height={15} width={i % 2 === 0 ? "85%" : "70%"} borderRadius="$1" backgroundColor="$color9" />
                <YStack marginTop="$1.5" height={12} width="45%" borderRadius="$1" backgroundColor="$color8" />
              </YStack>
            ))}
          </YStack>
        ) : places.length === 0 ? (
          <YStack
            flex={1}
            alignItems="center"
            justifyContent="center"
            padding="$4"
            gap="$2"
          >
            <ListFilter size={28} stroke={theme.color10.val} />
            <Text fontSize={16} color="$color">
              {NO_DURUMS_MESSAGE}
            </Text>
            <Text fontSize={12.5} color="$color10" textAlign="center">
              Try a different search or zoom out on the map.
            </Text>
          </YStack>
        ) : (
          <ScrollView
            nestedScrollEnabled
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingBottom: 16 }}
          >
            {places.map((place) => (
              <Row
                key={place.place_id}
                place={place}
                distanceMeters={
                  location ? getDistanceTo(place, location) : null
                }
                isFocused={place.place_id === focusedPlaceId}
                onPress={onPlacePress}
              />
            ))}
          </ScrollView>
        )}
      </YStack>
    </YStack>
  );
}