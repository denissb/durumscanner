import { Star, StarHalf, StarOff } from "lucide-react-native";
import { View } from "react-native";
import { Text, XStack, useTheme } from "tamagui";

/**
 * Compact star-rating visualization used by the native results sheet —
 * visual twin of the web RatingStars (same icons, half-star support, options).
 */
type Props = {
  rating: number | undefined;
  reviewCount?: number;
  size?: number;
  showValue?: boolean;
};

export default function RatingStars({
  rating,
  reviewCount,
  size = 16,
  showValue = false,
}: Props) {
  const theme = useTheme();
  const value = rating ?? 0;

  const filled = theme.yellow10?.val ?? "#ffce3a";
  const empty = theme.color10?.val ?? "#7a7a7a";

  return (
    <XStack alignItems="center" gap={4}>
      {[1, 2, 3, 4, 5].map((i) => {
        const isFilled = value >= i - 0.25;
        const isHalf = !isFilled && value >= i - 0.75;
        return (
          <View
            key={i}
            style={{ width: size, height: size, flexShrink: 0 }}
          >
            {isFilled ? (
              <Star size={size} fill={filled} stroke={filled} strokeWidth={1.5} />
            ) : isHalf ? (
              <StarHalf size={size} fill={filled} stroke={filled} strokeWidth={1.5} />
            ) : (
              <StarOff size={size} stroke={empty} strokeWidth={1.5} />
            )}
          </View>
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