import { InfoWindow, Marker } from "@react-google-maps/api";
import { useCallback } from "react";

import {
  getGoogleMapsUrl,
  getRatingIconName,
  isOpen,
  type LocationObject,
  type Place,
} from "@durum/shared";

function getIconUrl(place: Place): string {
  const iconName = getRatingIconName(place.rating, place.user_ratings_total);
  return iconName ? `/app/${iconName}.png` : "/app/star.png";
}

type Props = {
  places: Place[] | null;
  focusedPlace: Place | null;
  currentLocation: LocationObject | null;
  onPlacePress: (place: Place) => void;
  onCloseInfoWindow: () => void;
};

const Places = ({
  places,
  focusedPlace,
  currentLocation,
  onPlacePress,
  onCloseInfoWindow,
}: Props) => {
  const markerIcon = useCallback(
    (place: Place) => ({
      url: getIconUrl(place),
      scaledSize: new window.google.maps.Size(54, 54),
      anchor: new window.google.maps.Point(27, 27),
    }),
    [],
  );

  return (
    <>
      {places?.map((place) => (
        <Marker
          key={place.place_id}
          position={{
            lat: place.geometry.location.lat,
            lng: place.geometry.location.lng,
          }}
          title={place.name}
          icon={markerIcon(place)}
          onClick={() => onPlacePress(place)}
        />
      ))}

      {currentLocation && (
        <Marker
          key="currentLocation"
          position={{
            lat: currentLocation.latitude,
            lng: currentLocation.longitude,
          }}
          title="This is your current search location durum lover"
        />
      )}

      {focusedPlace && (
        <InfoWindow
          position={{
            lat: focusedPlace.geometry.location.lat,
            lng: focusedPlace.geometry.location.lng,
          }}
          onCloseClick={onCloseInfoWindow}
        >
          <div style={{ padding: 4, maxWidth: 240, color: "#111" }}>
            <strong>{focusedPlace.name}</strong>
            <div style={{ fontSize: 13, marginTop: 4 }}>
              Rating: {focusedPlace.rating ?? "unknown"} ·{" "}
              {focusedPlace.user_ratings_total ?? 0} reviews
            </div>
            <div style={{ fontSize: 13 }}>
              Open: {isOpen(focusedPlace.opening_hours?.open_now)}
            </div>
            <a
              href={getGoogleMapsUrl(focusedPlace)}
              target="_blank"
              rel="noreferrer"
              style={{ fontSize: 13, display: "block", marginTop: 4 }}
            >
              Open in Google Maps 🗺
            </a>
          </div>
        </InfoWindow>
      )}
    </>
  );
};

export default Places;