import { useCallback, useState } from "react";
import { View, YStack } from "tamagui";
import { type LocationObject, type Place } from "@durum/shared";

import PlaceCard from "../PlaceCard";

type Point = { x: number; y: number };
type Size = { width: number; height: number };

type Props = {
  place: Place;
  location: LocationObject | null;
  /** Projected marker anchor position, in map-container pixels. */
  markerPoint: Point;
  /** Current map container dimensions (used for clamping). */
  containerSize: Size;
  onClose: () => void;
};

/** Focused markers render at EMPHASIZED_SCALE (66px) with a center anchor. */
const MARKER_HALF = 33;
const GAP = 10;
const EDGE_PAD = 8;
const CARD_WIDTH = 340;
const MARGIN = 12;
const ARROW_SIZE = 12;
const DEFAULT_CARD_HEIGHT = 220;

function clamp(value: number, min: number, max: number): number {
  if (max < min) {
    return min;
  }
  return Math.min(Math.max(value, min), max);
}

/**
 * Floating detail card anchored above the focused place's map marker, with a
 * pointer arrow. Clamped to the map container; flips below the marker when
 * there is no room above it.
 */
export default function PlaceTooltip({
  place,
  location,
  markerPoint,
  containerSize,
  onClose,
}: Props) {
  // Card height is content-driven, so measure it after layout to know exactly
  // when to flip below (starts at an estimate to avoid a first-frame flash).
  const [cardHeight, setCardHeight] = useState(DEFAULT_CARD_HEIGHT);
  const measureCard = useCallback((el: HTMLDivElement | null) => {
    if (el) {
      const height = el.getBoundingClientRect().height;
      if (height > 0 && Math.abs(height - cardHeight) > 0.5) {
        setCardHeight(height);
      }
    }
  }, [cardHeight]);

  const cardWidth = Math.min(
    CARD_WIDTH,
    Math.max(containerSize.width - 2 * MARGIN, MARGIN),
  );
  const left = clamp(
    markerPoint.x - cardWidth / 2,
    MARGIN,
    containerSize.width - cardWidth - MARGIN,
  );
  const flipped = markerPoint.y - MARKER_HALF - GAP - cardHeight < EDGE_PAD;
  const rawTop = flipped
    ? markerPoint.y + MARKER_HALF + GAP
    : markerPoint.y - MARKER_HALF - GAP - cardHeight;
  const top = clamp(
    rawTop,
    EDGE_PAD,
    Math.max(containerSize.height - cardHeight - EDGE_PAD, EDGE_PAD),
  );

  // Arrow: centered on the marker, on the edge of the card facing it (bottom
  // edge when the card sits above the marker, top edge when flipped).
  const arrowLeft = clamp(
    markerPoint.x - left - ARROW_SIZE / 2,
    2,
    cardWidth - ARROW_SIZE - 2,
  );
  const arrowTop = flipped ? -ARROW_SIZE / 2 : cardHeight - ARROW_SIZE / 2;

  return (
    <div
      ref={measureCard}
      style={{ position: "absolute", left, top, width: cardWidth, zIndex: 30 }}
    >
      <View
        position="absolute"
        zIndex={-1}
        left={arrowLeft}
        top={arrowTop}
        width={ARROW_SIZE}
        height={ARROW_SIZE}
        backgroundColor="$background"
        borderWidth={1}
        borderColor="$borderColor"
        style={{ transform: "rotate(45deg)" }}
      />
      <YStack
        width={cardWidth}
        elevation={12}
        borderRadius="$3"
        borderWidth={1}
        borderColor="$borderColor"
        backgroundColor="$background"
      >
        <PlaceCard place={place} location={location} onClose={onClose} />
      </YStack>
    </div>
  );
}