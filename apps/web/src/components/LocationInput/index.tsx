import { useCallback, useEffect, useRef, useState } from "react";
import { LocateFixed, Search, X } from "lucide-react";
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

import type {
  AutocompleteResponse,
  PlaceDetailsResponse,
} from "@durum/api-client";
import { DEFAULT_DELTAS, type LocationObject } from "@durum/shared";

import { apiRequest } from "../../api";

type AutocompletePlace = {
  placeId: string;
  primaryText: string;
  secondaryText: string;
  description: string;
};

type Props = {
  onLocationSelected: (selectedLocation: LocationObject | null) => void;
  /** "Use my location" — not exposed when browser geolocation is unavailable. */
  onUseMyLocation?: () => void;
  /** When set, the input is cleared whenever this value changes. */
  resetKey?: string | number;
};

export default function LocationInput({
  onLocationSelected,
  onUseMyLocation,
}: Props) {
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

    if (!text || text.length < 3) {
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
          },
        );

        if (data.status !== "OK" && data.status !== "ZERO_RESULTS") {
          throw new Error(
            `Autocomplete error: ${data.status} — ${data.error_message || ""}`,
          );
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
      } finally {
        setLoading(false);
        setHasSearched(true);
      }
    }, 300);
  }, []);

  const clearInput = useCallback(() => {
    setResults([]);
    setLoading(false);
    setHasSearched(false);
    setInputValue("");
    onLocationSelected(null);
  }, [onLocationSelected]);

  const onInputKeyDown = useCallback(
    (e: { nativeEvent: { key?: string } }) => {
      if (e.nativeEvent.key === "Escape" && inputValue.length > 0) {
        clearInput();
      }
    },
    [clearInput, inputValue],
  );

  const onPlaceSelected = useCallback(
    async (placeId: string) => {
      setResults([]);
      setLoading(false);
      setHasSearched(false);
      try {
        const data = await apiRequest<PlaceDetailsResponse>("/places/details", {
          params: { placeId },
        });

        if (data.status !== "OK") {
          throw new Error(
            `Place details error: ${data.status} — ${data.error_message || ""}`,
          );
        }

        const { lat, lng } = data.result.geometry.location;

        setInputValue(data.result.formatted_address);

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
    [onLocationSelected],
  );

  const onSubmitEditing = useCallback(() => {
    // Enter selects the first suggestion — matches native search-bar UX.
    if (results.length > 0) {
      onPlaceSelected(results[0].placeId);
    }
  }, [results, onPlaceSelected]);

  const isEmpty = inputValue.length === 0;
  const showLocateButton = isEmpty && onUseMyLocation !== undefined;
  const showDropdown =
    inputValue.length >= 3 && (loading || results.length > 0 || hasSearched);

  return (
    <YStack flex={1} maxWidth={560} position="relative" paddingTop={4} zIndex={10}>
      {/* Search input row */}
      <XStack alignItems="center" position="relative">
        <XStack position="absolute" left={12} zIndex={1} pointerEvents="none">
          <Search size={18} stroke={theme.color10.val} />
        </XStack>

        <Input
          flex={1}
          height={44}
          paddingLeft={40}
          paddingRight={40}
          borderWidth={2}
          borderRadius="$4"
          fontSize={16}
          placeholder="Search location..."
          placeholderTextColor="$color10"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="none"
          returnKeyType="search"
          aria-label="Search for a location"
          value={inputValue}
          onChangeText={onChangeText}
          onKeyDown={onInputKeyDown}
          onSubmitEditing={onSubmitEditing}
          focusStyle={{ borderColor: "$blue10" }}
        />

        {loading ? (
          <Button
            position="absolute"
            right={6}
            size="$2"
            circular
            chromeless
            onPress={() => {}}
            pointerEvents="none"
            aria-label="Searching"
          >
            <Spinner size="small" color="$blue10" />
          </Button>
        ) : !isEmpty ? (
          <Button
            position="absolute"
            right={6}
            size="$2"
            circular
            chromeless
            onPress={clearInput}
            aria-label="Clear search"
          >
            <X size={16} stroke={theme.color10.val} />
          </Button>
        ) : showLocateButton ? (
          <Button
            position="absolute"
            right={6}
            size="$2"
            circular
            chromeless
            onPress={onUseMyLocation}
            aria-label="Use my current location"
            pressStyle={{ backgroundColor: "$backgroundPress" }}
          >
            <LocateFixed size={18} stroke={theme.color10.val} />
          </Button>
        ) : null}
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
          overflowY="auto"
          elevation={10}
          zIndex={20}
        >
          {results.length > 0 ? (
            <YGroup size="$1" borderRadius={0}>
              {results.map((place) => (
                <YGroup.Item key={place.placeId}>
                  <ListItem
                    pressStyle={{ backgroundColor: "$backgroundPress" }}
                    hoverStyle={{ backgroundColor: "$backgroundPress" }}
                    focusStyle={{ backgroundColor: "$backgroundPress" }}
                    onPress={() => onPlaceSelected(place.placeId)}
                    size="$2"
                    paddingVertical="$3"
                    paddingHorizontal="$3"
                  >
                    <YStack>
                      <Text fontSize={15} color="$color">
                        {place.primaryText}
                      </Text>
                      <Text fontSize={12} color="$color10" marginTop="$1">
                        {place.secondaryText}
                      </Text>
                    </YStack>
                  </ListItem>
                </YGroup.Item>
              ))}
            </YGroup>
          ) : loading ? (
            <YStack alignItems="center" justifyContent="center" padding="$4">
              <Spinner size="small" color="$color10" />
            </YStack>
          ) : (
            <YStack alignItems="center" padding="$3">
              <Text fontSize={14} color="$color10" textAlign="center">
                No places found for “{inputValue}”
              </Text>
            </YStack>
          )}
        </YStack>
      )}
    </YStack>
  );
}