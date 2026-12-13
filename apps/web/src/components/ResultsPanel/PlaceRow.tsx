import { ListItem, Text, XStack, YStack } from "tamagui";

import { isOpen, type Place } from "@durum/shared";

import RatingStars from "../RatingStars";
import { formatDistance, formatPriceLevel } from "../../utils/format";

type Props = {
  place: Place;
  distanceMeters: number | null;
  isFocused: boolean;
  isHovered?: boolean;
  onPress: (place: Place) => void;
  onHover: (placeId: string | null) => void;
};

export default function PlaceRow({
  place,
  distanceMeters,
  isFocused,
  isHovered = false,
  onPress,
  onHover,
}: Props) {
  const open = isOpen(place.opening_hours?.open_now);
  const openLabel =
    open === "true" ? "Open" : open === "false" ? "Closed" : "Hours unknown";
  const price = formatPriceLevel(place.price_level);
  const rating = place.rating;
  const reviewCount = place.user_ratings_total;

  return (
    <ListItem
      paddingVertical="$3"
      paddingHorizontal="$3"
      onPress={() => onPress(place)}
      onMouseOver={() => onHover(place.place_id)}
      onMouseOut={() => onHover(null)}
      onFocus={() => onHover(place.place_id)}
      onBlur={() => onHover(null)}
      aria-label={`${place.name}, ${rating ? `rated ${rating} out of 5` : "unrated"}, ${openLabel}`}
      hoverStyle={{ backgroundColor: "$backgroundPress" }}
      pressStyle={{ backgroundColor: "$backgroundPress" }}
      focusStyle={{ backgroundColor: "$backgroundPress" }}
      borderLeftWidth={isFocused || isHovered ? 3 : 0}
      borderLeftColor={isFocused ? "$blue10" : "$blue11"}
    >
      {/* ListItem lays children out in a row — keep ONE column child so the
          name / rating / status blocks stack vertically instead of squeezing. */}
      <YStack flex={1} gap="$2">
        <XStack alignItems="center" gap="$1.5">
          <Text flex={1} fontSize={16} color="$color" fontWeight={600}>
            {place.name}
          </Text>
          {price && (
            <Text fontSize={13.5} color="$color10">
              {price}
            </Text>
          )}
        </XStack>

        <XStack alignItems="center" gap="$1.5" flexWrap="wrap">
          <RatingStars rating={rating} size={14} showValue={false} />
          {rating ? (
            <Text fontSize={13.5} color="$color10" fontWeight={500}>
              {rating.toFixed(1)}
            </Text>
          ) : (
            <Text fontSize={13.5} color="$color10">
              No rating
            </Text>
          )}
          {reviewCount ? (
            <Text fontSize={13.5} color="$color10">
              ({reviewCount})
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