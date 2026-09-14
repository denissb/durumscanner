import { Marker } from "@react-google-maps/api";
import { useCallback } from "react";

import {
  getRatingIconName,
  type LocationObject,
  type Place,
} from "@durum/shared";

function getIconUrl(place: Place): string {
  const iconName = getRatingIconName(place.rating, place.user_ratings_total);
  return iconName ? `/app/${iconName}.png` : "/app/star.png";
}

/**
 * Mirrors the native marker overlays: 🚫 on the icon when the place is
 * reported closed, “?” when its open status is unknown. Rendered as a Google
 * marker label so the same info appears on the web badges.
 */
function getOpenLabel(place: Place): google.maps.MarkerLabel | undefined {
  const open = place.opening_hours?.open_now;
  if (open === false) {
    return { text: "🚫", fontSize: "13px" };
  }
  if (open === undefined) {
    return { text: "?", color: "#ffffff", fontSize: "15px", fontWeight: "900" };
  }
  return undefined;
}

type Props = {
  places: Place[] | null;
  focusedPlace: Place | null;
  /** Place currently hovered in the results list (or on the map). */
  hoveredPlaceId: string | null;
  currentLocation: LocationObject | null;
  onPlacePress: (place: Place) => void;
  onPlaceHover: (placeId: string | null) => void;
};

const DEFAULT_SCALE = 54;
const EMPHASIZED_SCALE = 66;

const Places = ({
  places,
  focusedPlace,
  hoveredPlaceId,
  currentLocation,
  onPlacePress,
  onPlaceHover,
}: Props) => {
  const markerIcon = useCallback(
    (place: Place, emphasized: boolean) => {
      const scale = emphasized ? EMPHASIZED_SCALE : DEFAULT_SCALE;
      return {
        url: getIconUrl(place),
        scaledSize: new window.google.maps.Size(scale, scale),
        anchor: new window.google.maps.Point(scale / 2, scale / 2),
      };
    },
    [],
  );

  return (
    <>
      {places?.map((place) => {
        const isFocused = focusedPlace?.place_id === place.place_id;
        const isHovered = hoveredPlaceId === place.place_id;
        const emphasized = isFocused || isHovered;

        return (
          <Marker
            key={place.place_id}
            position={{
              lat: place.geometry.location.lat,
              lng: place.geometry.location.lng,
            }}
            title={place.name}
            icon={markerIcon(place, emphasized)}
            label={getOpenLabel(place)}
            zIndex={emphasized ? 30 : 10}
            onClick={() => onPlacePress(place)}
            onMouseOver={() => onPlaceHover(place.place_id)}
            onMouseOut={() => onPlaceHover(null)}
          />
        );
      })}

      {currentLocation && (
        <Marker
          key="currentLocation"
          position={{
            lat: currentLocation.latitude,
            lng: currentLocation.longitude,
          }}
          title="This is your current search location durum lover"
          zIndex={5}
        />
      )}
    </>
  );
};

export default Places;