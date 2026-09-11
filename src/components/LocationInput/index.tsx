import { useCallback, useEffect, useRef, useState } from "react";
import { TextInput } from "react-native";
import { Button, Input, YGroup, ListItem, YStack } from "tamagui";

import { apiRequest } from "../../services/api";
import {
  DEFAULT_DELTAS,
  type LocationObject,
} from "../../hooks/useCurrentLocation";

type AutocompletePlace = {
  placeId: string;
  primaryText: string;
  secondaryText: string;
  description: string;
};

type AutocompleteResponse = {
  predictions: Array<{
    place_id: string;
    description: string;
    structured_formatting?: {
      main_text: string;
      secondary_text: string;
    };
  }>;
  status: string;
  error_message?: string;
};

type PlaceDetailsResponse = {
  result: {
    geometry: {
      location: {
        lat: number;
        lng: number;
      };
    };
    formatted_address: string;
  };
  status: string;
  error_message?: string;
};

type Props = {
  onLocationSelected: (selectedLocation: LocationObject | null) => void;
};

function ListItems({
  places,
  onPlaceSelected,
}: {
  places: AutocompletePlace[];
  onPlaceSelected: (placeId: string) => void;
}) {
  return (
    <YGroup
      alignSelf="center"
      size="$1"
      marginTop="$2"
      borderWidth={1}
      borderColor="$borderColor"
      style={{
        position: "absolute",
        elevation: 10,
        zIndex: 10,
        width: "100%",
        top: 45,
      }}
    >
      {places.map((place) => (
        <YGroup.Item key={place.placeId}>
          <ListItem
            pressStyle={{ backgroundColor: "$backgroundPress" }}
            size="$2"
            subTitle={place.secondaryText}
            onPress={() => onPlaceSelected(place.placeId)}
          >
            {place.primaryText}
          </ListItem>
        </YGroup.Item>
      ))}
    </YGroup>
  );
}

export default function LocationInput({ onLocationSelected }: Props) {
  const textInputRef = useRef<TextInput>(null);
  const [inputValue, setInputValue] = useState("");
  const [results, setResults] = useState<AutocompletePlace[]>([]);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, []);

  const onChangeText = useCallback(async (text: string) => {
    setInputValue(text);

    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    if (!text) {
      textInputRef.current?.clear();
      setResults([]);
      return;
    }

    if (text.length < 3) {
      return;
    }

    debounceRef.current = setTimeout(async () => {
      try {
        const data = await apiRequest<AutocompleteResponse>("/places/autocomplete", {
          params: { input: text },
        });

        if (data.status !== "OK" && data.status !== "ZERO_RESULTS") {
          throw new Error(`Autocomplete error: ${data.status} — ${data.error_message || ""}`);
        }

        const places = (data.predictions || []).map((p) => ({
          placeId: p.place_id,
          primaryText: p.structured_formatting?.main_text || p.description,
          secondaryText: p.structured_formatting?.secondary_text || "",
          description: p.description,
        }));

        setResults(places);
      } catch (e) {
        console.error(e);
        setResults([]);
      }
    }, 300);
  }, []);

  const clearInput = useCallback(() => {
    textInputRef.current?.clear();
    setResults([]);
    setInputValue("");
    onLocationSelected(null);
  }, [onLocationSelected]);

  const onPlaceSelected = useCallback(
    async (placeId: string) => {
      try {
        setResults([]);

        const data = await apiRequest<PlaceDetailsResponse>("/places/details", {
          params: { placeId },
        });

        if (data.status !== "OK") {
          throw new Error(`Place details error: ${data.status} — ${data.error_message || ""}`);
        }

        const { lat, lng } = data.result.geometry.location;

        textInputRef.current?.setNativeProps({
          text: data.result.formatted_address,
        });

        onLocationSelected({
          latitude: lat,
          longitude: lng,
          ...DEFAULT_DELTAS,
          altitude: null,
          accuracy: null,
          altitudeAccuracy: null,
          heading: null,
          speed: null,
        });
      } catch (e) {
        console.error(e);
      }
    },
    [onLocationSelected]
  );

  const onSubmitEditing = useCallback(() => {
    onPlaceSelected(results[0]?.placeId);
  }, [results, onPlaceSelected]);

  return (
    <YStack paddingTop={4}>
      <Input
        ref={textInputRef}
        onChangeText={onChangeText}
        onSubmitEditing={onSubmitEditing}
        borderWidth={2}
        placeholder="Enter location"
        autoComplete="off"
      />
      <Button
        size="$2"
        aria-label="Clear"
        style={{
          position: "absolute",
          right: 6,
          top: 12,
        }}
        onPress={clearInput}
      >
        ✕
      </Button>
      {results.length > 0 && (
        <ListItems places={results} onPlaceSelected={onPlaceSelected} />
      )}
    </YStack>
  );
}
