import {
  getDistanceTo,
  NO_DURUMS_MESSAGE,
  type LocationObject,
  type Place,
  type SortMode,
} from "@durum/shared";
import { ChevronDown, ListFilter, Navigation, Star } from "lucide-react-native";
import {
  Button,
  Sheet,
  Spinner,
  Text,
  XStack,
  YStack,
  useTheme,
} from "tamagui";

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
  /** Whether the sheet is expanded. Controlled by the parent so the sheet can
   *  stay mounted and animate out when it closes (drag-dismiss included). */
  open: boolean;
  /** Called whenever the sheet's open state changes, including drag-dismiss. */
  onOpenChange: (open: boolean) => void;
  onSortModeChange: (mode: SortMode) => void;
  /** Focus a place: the sheet closes and the map pans to the marker. */
  onPlacePress: (place: Place) => void;
};

const SKELETON_COUNT = 4;

// Expanded height of the sheet as a percent of the screen. Was 70% — ~15%
// shorter now (70% × 0.85 ≈ 59.5%, rounded to 60%).
const SHEET_SNAP_PERCENT = 60;

/**
 * Bottom results sheet for the native app — the on-screen twin of the web
 * results panel (rows, sort toggle, empty state, non-blocking loading skeleton).
 * Built on the Tamagui Sheet component: it owns the slide-down drag gesture
 * (drag past the resting point or flick to dismiss, snap back otherwise) and
 * the open/close spring animation, and it stays mounted while closing so the
 * panel never bounces back up or gets cut off mid-animation.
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
  open,
  onOpenChange,
  onSortModeChange,
  onPlacePress,
}: Props) {
  const theme = useTheme();
  // color0 is accessed through the optional index signature — fall back to
  // near-black explicitly so the accent-on-blue contrast is always right.
  const onAccent = theme.color0?.val ?? "#000000";

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      snapPoints={[SHEET_SNAP_PERCENT]}
      snapPointsMode="percent"
      // Dragging the sheet down past its snap point (or flicking it down)
      // dismisses it — the native slide-down-to-close gesture.
      dismissOnSnapToBottom
      zIndex={26}
      transition="medium"
    >
      <Sheet.Frame
        borderTopWidth={1}
        borderTopColor="$borderColor"
        elevation={14}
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
            onPress={() => onOpenChange(false)}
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
                  <YStack
                    height={15}
                    width={i % 2 === 0 ? "85%" : "70%"}
                    borderRadius="$1"
                    backgroundColor="$color9"
                  />
                  <YStack
                    marginTop="$1.5"
                    height={12}
                    width="45%"
                    borderRadius="$1"
                    backgroundColor="$color8"
                  />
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
            <Sheet.ScrollView
              nestedScrollEnabled
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ minHeight: "100%", paddingBottom: 16 }}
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
            </Sheet.ScrollView>
          )}
        </YStack>
      </Sheet.Frame>
    </Sheet>
  );
}
