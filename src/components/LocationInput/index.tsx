import { Keyboard, ScrollView, TextInput } from "react-native";
import { useCallback, useEffect, useRef, useState } from "react";
import { Search, X } from "lucide-react-native";
import {
  Button,
  Input,
  ListItem,
  Spinner,
  Text,
  XStack,
  YGroup,
  YStack,
  useTheme,
} from "tamagui";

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

export default function LocationInput({ onLocationSelected }: Props) {
  const textInputRef = useRef<TextInput>(null);
  const theme = useTheme();
  const [inputValue, setInputValue] = useState("");
  const [results, setResults] = useState<AutocompletePlace[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, []);

  const onChangeText = useCallback((text: string) => {
    setInputValue(text);
    setHasSearched(false);

    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    if (!text) {
      textInputRef.current?.clear();
      setResults([]);
      setLoading(false);
      return;
    }

    if (text.length < 3) {
      setResults([]);
      setLoading(false);
      return;
    }

    debounceRef.current = setTimeout(async () => {
      setLoading(true);
      try {
        const data = await apiRequest<AutocompleteResponse>(
          "/places/autocomplete",
          {
            params: { input: text },
          }
        );

        if (data.status !== "OK" && data.status !== "ZERO_RESULTS") {
          throw new Error(
            `Autocomplete error: ${data.status} — ${data.error_message || ""}`
          );
        }

        const places = (data.predictions || []).map((p) => ({
          placeId: p.place_id,
          primaryText:
            p.structured_formatting?.main_text || p.description,
          secondaryText: p.structured_formatting?.secondary_text || "",
          description: p.description,
        }));

        setResults(places);
      } catch (e) {
        console.error(e);
        setResults([]);
      } finally {
        setLoading(false);
        setHasSearched(true);
      }
    }, 300);
  }, []);

  const clearInput = useCallback(() => {
    Keyboard.dismiss();
    textInputRef.current?.clear();
    setResults([]);
    setLoading(false);
    setHasSearched(false);
    setInputValue("");
    onLocationSelected(null);
  }, [onLocationSelected]);

  const onPlaceSelected = useCallback(
    async (placeId: string) => {
      Keyboard.dismiss();
      setResults([]);
      setLoading(false);
      setHasSearched(false);
      try {
        const data = await apiRequest<PlaceDetailsResponse>("/places/details", {
          params: { placeId },
        });

        if (data.status !== "OK") {
          throw new Error(
            `Place details error: ${data.status} — ${data.error_message || ""}`
          );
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
    Keyboard.dismiss();
    onPlaceSelected(results[0]?.placeId);
  }, [results, onPlaceSelected]);

  const showDropdown =
    inputValue.length >= 3 &&
    (loading || results.length > 0 || hasSearched);

  return (
    <YStack position="relative" paddingTop={4}>
      {/* Search input row */}
      <XStack alignItems="center" position="relative">
        <XStack position="absolute" left={12} zIndex={1} pointerEvents="none">
          <Search size={18} stroke={theme.color10.val} />
        </XStack>

        <Input
          ref={textInputRef}
          flex={1}
          height={44}
          paddingLeft={40}
          paddingRight={inputValue.length > 0 || loading ? 40 : 16}
          borderWidth={2}
          borderRadius="$4"
          placeholder="Search location..."
          placeholderTextColor="$color10"
          autoComplete="off"
          returnKeyType="search"
          onChangeText={onChangeText}
          onSubmitEditing={onSubmitEditing}
        />

        {inputValue.length > 0 && !loading && (
          <Button
            position="absolute"
            right={4}
            size="$2"
            circular
            chromeless
            onPress={clearInput}
          >
            <X size={16} stroke={theme.color10.val} />
          </Button>
        )}

        {loading && (
          <YStack position="absolute" right={12}>
            <Spinner size="small" color="$color10" />
          </YStack>
        )}
      </XStack>

      {/* Autocomplete dropdown */}
      {showDropdown && (
        <YStack
          position="absolute"
          top="100%"
          left={0}
          right={0}
          marginTop="$1"
          maxHeight={280}
          backgroundColor="$background"
          borderRadius="$4"
          borderWidth={1}
          borderColor="$borderColor"
          overflow="hidden"
          elevation={10}
          zIndex={10}
        >
          <ScrollView
            keyboardShouldPersistTaps="handled"
            nestedScrollEnabled
            style={{ flex: 1 }}
          >
            {results.length > 0 ? (
              <YGroup size="$1" borderRadius={0}>
                {results.map((place) => (
                  <YGroup.Item key={place.placeId}>
                    <ListItem
                      pressStyle={{ backgroundColor: "$backgroundPress" }}
                      onPress={() => onPlaceSelected(place.placeId)}
                      size="$2"
                      paddingVertical="$3"
                      paddingHorizontal="$3"
                    >
                      <YStack>
                        <Text fontSize={18} color="$color">
                          {place.primaryText}
                        </Text>
                        <Text fontSize={14} color="$color10" marginTop="$1">
                          {place.secondaryText}
                        </Text>
                      </YStack>
                    </ListItem>
                  </YGroup.Item>
                ))}
              </YGroup>
            ) : loading ? (
              <YStack
                alignItems="center"
                justifyContent="center"
                padding="$4"
              >
                <Spinner size="small" color="$color10" />
                <Text marginTop="$2" fontSize={14} color="$color10">
                  Searching...
                </Text>
              </YStack>
            ) : (
              <YStack
                alignItems="center"
                justifyContent="center"
                padding="$4"
              >
                <Text fontSize={14} color="$color10">
                  No places found
                </Text>
              </YStack>
            )}
          </ScrollView>
        </YStack>
      )}
    </YStack>
  );
}
