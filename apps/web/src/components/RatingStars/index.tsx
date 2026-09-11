import { Star, StarHalf, StarOff } from "lucide-react";
import { Text, XStack, useTheme } from "tamagui";

/**
 * Compact star-rating visualization used by both the results list and the
 * detail card. Renders 5 stars with half-star support plus an optional
 * value/review-count label.
 */
type Props = {
  rating: number | undefined;
  reviewCount?: number;
  size?: number;
  showValue?: boolean;
  showEmpty?: boolean;
};

export default function RatingStars({
  rating,
  reviewCount,
  size = 16,
  showValue = false,
  showEmpty = true,
}: Props) {
  const theme = useTheme();
  const value = rating ?? 0;

  const filledColor = theme.yellow10?.val ?? "#ffce3a";
  const emptyColor = theme.color8?.val ?? "#7a7a7a";

  return (
    <XStack alignItems="center" gap="$1">
      {[1, 2, 3, 4, 5].map((i) => {
        const isFilled = value >= i - 0.25;
        const isHalf = !isFilled && value >= i - 0.75;

        // Each icon sits in its own non-shrinking wrapper so stars can never
        // be compressed behind (or wrapped under) the rating text.
        return (
          <XStack key={i} flex={0} flexShrink={0} flexBasis={size}>
            {isFilled ? (
              <Star
                size={size}
                fill={filledColor}
                stroke={filledColor}
                strokeWidth={1.5}
              />
            ) : isHalf ? (
              <StarHalf
                size={size}
                fill={filledColor}
                stroke={filledColor}
                strokeWidth={1.5}
              />
            ) : showEmpty ? (
              <StarOff size={size} stroke={emptyColor} strokeWidth={1.5} />
            ) : null}
          </XStack>
        );
      })}
      {showValue && (
        <Text fontSize={14} color="$color" fontWeight={600}>
          {rating ? rating.toFixed(1) : "—"}
        </Text>
      )}
      {showValue && reviewCount !== undefined && reviewCount > 0 && (
        <Text fontSize={13} color="$color10">
          ({reviewCount})
        </Text>
      )}
    </XStack>
  );
}