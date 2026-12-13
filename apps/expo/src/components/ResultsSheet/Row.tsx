import { ListItem, Text, XStack, YStack } from "tamagui";

import {
  formatDistance,
  formatPriceLevel,
  isOpen,
  type Place,
} from "@durum/shared";

import RatingStars from "./RatingStars";

type Props = {
  place: Place;
  distanceMeters: number | null;
  isFocused: boolean;
  onPress: (place: Place) => void;
};

/**
 * One result row in the native results sheet — visual twin of the web
 * PlaceRow (same fields: name, price, rating+stars, review count, distance,
 * open status, vicinity).
 */
export default function Row({ place, distanceMeters, isFocused, onPress }: Props) {
  const open = isOpen(place.opening_hours?.open_now);
  const openLabel =
    open === "true" ? "Open" : open === "false" ? "Closed" : "Hours unknown";
  const price = formatPriceLevel(place.price_level);

  return (
    <ListItem
      paddingVertical="$3"
      paddingHorizontal="$3"
      onPress={() => onPress(place)}
      pressStyle={{ backgroundColor: "$backgroundPress" }}
      borderLeftWidth={isFocused ? 3 : 0}
      borderLeftColor="$blue10"
      aria-label={`${place.name}, ${openLabel}`}
    >
      <YStack flex={1} gap="$2">
        <XStack alignItems="center" gap="$1.5">
          <Text flex={1} fontSize={16} color="$color" fontWeight={600} numberOfLines={1}>
            {place.name}
          </Text>
          {price && (
            <Text fontSize={13.5} color="$color10">
              {price}
            </Text>
          )}
        </XStack>

        <XStack alignItems="center" gap="$1.5" flexWrap="wrap">
          <RatingStars rating={place.rating} />
          {place.rating ? (
            <Text fontSize={13.5} color="$color10" fontWeight={500}>
              {place.rating.toFixed(1)}
            </Text>
          ) : (
            <Text fontSize={13.5} color="$color10">
              No rating
            </Text>
          )}
          {place.user_ratings_total ? (
            <Text fontSize={13.5} color="$color10">
              ({place.user_ratings_total})
            </Text>
          ) : null}
          {distanceMeters !== null && (
            <>
              <Text fontSize={13.5} color="$color10">
                ·
              </Text>
              <Text fontSize={13.5} color="$color10" fontWeight={500}>
                {formatDistance(distanceMeters)}
              </Text>
            </>
          )}
        </XStack>

        <XStack alignItems="center" gap="$1">
          {open !== "unknown" && (
            <YStack
              width={9}
              height={9}
              borderRadius={4.5}
              backgroundColor={open === "true" ? "$green11" : "$red10"}
              borderWidth={1}
              borderColor="$borderColor"
            />
          )}
          <Text fontSize={13.5} color="$color10">
            {openLabel}
          </Text>
          {place.vicinity && (
            <Text
              fontSize={13}
              color="$color10"
              numberOfLines={2}
              flex={1}
              marginLeft="$2"
            >
              {place.vicinity}
            </Text>
          )}
        </XStack>
      </YStack>
    </ListItem>
  );
}