import { useCallback, useEffect, useRef } from "react";
import { Image, Text, View } from "react-native";
import { CalloutPressEvent, MapMarker, Marker } from "react-native-maps";

import { getRatingIconName, isOpen } from "@durum/shared";
import type { LocationObject, Place } from "@durum/shared";

import {
  star,
  star1,
  star1_5,
  star1_5_green,
  star1_green,
  star_2,
  star_2_5,
  star_2_5_green,
  star_2_green,
  star_3,
  star_3_green,
} from "./images";

function getIconImage(place: Place) {
  const iconName = getRatingIconName(place.rating, place.user_ratings_total);

  switch (iconName) {
    case "1-star":
      return star1;
    case "1-star-green":
      return star1_green;
    case "1.5-star":
      return star1_5;
    case "1.5-star-green":
      return star1_5_green;
    case "2-star":
      return star_2;
    case "2-star-green":
      return star_2_green;
    case "2.5-star":
      return star_2_5;
    case "2.5-star-green":
      return star_2_5_green;
    case "3-star":
      return star_3;
    case "3-star-green":
      return star_3_green;
    default:
      return star;
  }
}

type Props = {
  places: Place[] | null;
  focusedPlaceId: string | null;
  currentLocation: LocationObject | null;
  onPlacePress: (place: Place) => void;
  onCalloutPress: (event: CalloutPressEvent) => void;
};

const Places = ({
  places,
  focusedPlaceId,
  currentLocation,
  onPlacePress,
  onCalloutPress,
}: Props) => {
  const markerRefs = useRef<Map<string, MapMarker | null>>(new Map()).current;

  const onMarkerRef = useCallback((placeId: string) => (ref: MapMarker | null) => {
    if (ref === null) {
      markerRefs.delete(placeId);
    } else {
      markerRefs.set(placeId, ref);
    }
  }, []);

  useEffect(() => {
    if (focusedPlaceId) {
      const marker = markerRefs.get(focusedPlaceId);
      marker?.showCallout();
    }
  }, [focusedPlaceId, markerRefs]);

  return (
    <>
      {places?.map((place) => (
        <Marker
          coordinate={{
            latitude: place.geometry.location.lat,
            longitude: place.geometry.location.lng,
          }}
          key={place.place_id}
          identifier={place.place_id}
          title={place.name}
          ref={onMarkerRef(place.place_id)}
          onPress={() => onPlacePress(place)}
          description={`Rating: ${place.rating || "unknown"} Open: ${isOpen(place?.opening_hours?.open_now)}`}
          onCalloutPress={onCalloutPress}
          tracksViewChanges={false}
        >
            <Image
              source={getIconImage(place)}
              style={{ width: 54, height: 54  }}
              resizeMode="contain"
              onLoad={() => markerRefs.get(place.place_id)?.redraw()}
            />
            {place?.opening_hours?.open_now === false && (
              <Text
                style={{ fontSize: 22, position: 'absolute', top: 2, left: 6 }}
              >
                🚫
              </Text>
            )}
            {place?.opening_hours?.open_now === undefined && (
              <Text
                style={{
                  position: "absolute",
                  top: 2,
                  left: 16,
                  fontSize: 24,
                  fontWeight: "bold",
                  color: "$background",
                }}
              >
                ?
              </Text>
            )}
        </Marker>
      ))}
      {currentLocation && (
        <Marker
          coordinate={{
            latitude: currentLocation.latitude,
            longitude: currentLocation.longitude,
          }}
          identifier="currentLocation"
          key="currentLocation"
          title="This is your current search location durum lover"
          ref={onMarkerRef("currentLocation")}
        />
      )}
    </>
  );
};
export default Places;
