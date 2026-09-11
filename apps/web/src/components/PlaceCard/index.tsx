import { ExternalLink, X } from "lucide-react";
import { Button, Text, XStack, YStack, useTheme } from "tamagui";

import {
  getDistanceTo,
  getGoogleMapsUrl,
  isOpen,
  type LocationObject,
  type Place,
} from "@durum/shared";

import RatingStars from "../RatingStars";
import { formatDistance, formatPriceLevel } from "../../utils/format";

type Props = {
  place: Place;
  location: LocationObject | null;
  onClose: () => void;
};

/**
 * Floating detail card shown on top of the map for the selected place.
 * Pure Tamagui — replaces the previous unstyled Google InfoWindow.
 */
export default function PlaceCard({ place, location, onClose }: Props) {
  const theme = useTheme();
  const onAccent = theme.color0?.val ?? "#000000";

  const open = isOpen(place.opening_hours?.open_now);
  const openLabel =
    open === "true" ? "Open now" : open === "false" ? "Closed" : "Hours unknown";
  const price = formatPriceLevel(place.price_level);
  const distance = location ? getDistanceTo(place, location) : null;

  const onOpenInMaps = () => {
    window.open(getGoogleMapsUrl(place), "_blank", "noopener,noreferrer");
  };

  return (
    <YStack padding="$3" gap="$2">
      <XStack alignItems="center" gap="$2">
        <Text
          flex={1}
          numberOfLines={2}
          fontSize={17.5}
          fontWeight={700}
          color="$color"
        >
          {place.name}
        </Text>
        <Button
          chromeless
          circular
          size="$2"
          onPress={onClose}
          aria-label="Close details"
          pressStyle={{ backgroundColor: "$backgroundPress" }}
        >
          <X size={16} stroke={theme.color10.val} />
        </Button>
      </XStack>

      <RatingStars
        rating={place.rating}
        reviewCount={place.user_ratings_total}
        showValue
        size={14}
      />

      {/* Meta chips */}
      <XStack gap="$1.5" flexWrap="wrap" alignItems="center">
        {distance !== null && (
          <YStack
            paddingHorizontal="$1.5"
            paddingVertical="$0.5"
            borderRadius="$2"
            borderWidth={1}
            borderColor="$borderColor"
            backgroundColor="$backgroundPress"
          >
            <Text fontSize={13} color="$color10" fontWeight={500}>
              {formatDistance(distance)} away
            </Text>
          </YStack>
        )}
        {price && (
          <YStack
            paddingHorizontal="$1.5"
            paddingVertical="$0.5"
            borderRadius="$2"
            borderWidth={1}
            borderColor="$borderColor"
            backgroundColor="$backgroundPress"
          >
            <Text fontSize={13} color="$color10">
              {price}
            </Text>
          </YStack>
        )}
        {open !== "unknown" && (
          <YStack
            paddingHorizontal="$1.5"
            paddingVertical="$0.5"
            borderRadius="$2"
            borderWidth={1}
            borderColor="$borderColor"
            backgroundColor="$backgroundPress"
          >
            <XStack alignItems="center" gap="$1">
              <YStack
                width={8}
                height={8}
                borderRadius={4}
                backgroundColor={
                  open === "true" ? "$green11" : "$red10"
                }
              />
              <Text fontSize={13} color="$color10">
                {openLabel}
              </Text>
            </XStack>
          </YStack>
        )}
      </XStack>

      {place.vicinity && (
        <Text fontSize={13.5} color="$color10" numberOfLines={2}>
          {place.vicinity}
        </Text>
      )}

      <Button
        onPress={onOpenInMaps}
        height={38}
        borderRadius="$2"
        backgroundColor="$blue10"
        pressStyle={{ backgroundColor: "$blue11" }}
        aria-label={`Open ${place.name} in Google Maps`}
      >
        <XStack alignItems="center" gap="$1.5" justifyContent="center">
          <ExternalLink size={15} stroke={onAccent} />
          <Text fontSize={13.5} fontWeight={600} color="$color0">
            Open in Google Maps
          </Text>
        </XStack>
      </Button>
    </YStack>
  );
}