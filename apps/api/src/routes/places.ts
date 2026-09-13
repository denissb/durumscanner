import { Router } from 'express';
import { getDistanceTo } from '@durum/shared';
import { config } from '../config';
import {
  getCachedNearby,
  setCachedNearby,
  getCachedPlaceDetails,
  setCachedPlaceDetails,
} from '../services/placesCache';
import { searchOsmNearby } from '../services/osmClient';
import { mapOsmElementToPlace, type NearbyPlace } from '../services/placeMapper';
import { mergePlaces } from '../services/placeMerger';

const router = Router();
const GOOGLE_PLACES_BASE = 'https://maps.googleapis.com/maps/api/place';

const SPICY_KEYWORDS = '(durum) or (kebab) or (shawarma) or (doner) or (pita)';

type CachedDetailsResult = {
  rating?: number;
  user_ratings_total?: number;
  reviews?: NearbyPlace['reviews'];
};

function isDetailsPayload(value: unknown): value is { result?: CachedDetailsResult } {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as Record<string, unknown>).result === 'object'
  );
}

/**
 * Overlay rating + reviews already known from a cached /details response.
 * The nearby search payload never includes individual reviews, and OSM records
 * have no ratings at all — both live in Place Details. This never issues new
 * upstream requests, so the endpoint stays fast (cache-only enrichment).
 */
function enrichFromDetailsCache(place: NearbyPlace): NearbyPlace {
  const cached = getCachedPlaceDetails(place.place_id);
  if (!isDetailsPayload(cached)) {
    return place;
  }

  const details = cached.result ?? {};
  return {
    ...place,
    rating: details.rating ?? place.rating,
    user_ratings_total: details.user_ratings_total ?? place.user_ratings_total,
    reviews: details.reviews ?? place.reviews,
  };
}

router.get('/nearby', async (req, res, next) => {
  try {
    const { lat, lng, radius = '7000' } = req.query;

    if (!lat || !lng) {
      res.status(400).json({ error: 'lat and lng query parameters are required' });
      return;
    }

    const latNum = parseFloat(String(lat));
    const lngNum = parseFloat(String(lng));
    const radiusNum = parseInt(String(radius), 10);

    if (Number.isNaN(latNum) || Number.isNaN(lngNum)) {
      res.status(400).json({ error: 'lat and lng must be valid numbers' });
      return;
    }

    if (Number.isNaN(radiusNum) || radiusNum <= 0) {
      res.status(400).json({ error: 'radius must be a positive number of meters' });
      return;
    }

    // 1. Try cache
    const cached = getCachedNearby(latNum, lngNum, radiusNum, SPICY_KEYWORDS);
    if (cached) {
      res.setHeader('x-cache-status', 'HIT');
      res.json(cached);
      return;
    }

    // 2. Query OSM first
    const osmElements = await searchOsmNearby(latNum, lngNum, radiusNum);
    const osmPlaces = osmElements
      .map(mapOsmElementToPlace)
      .filter((p): p is NonNullable<typeof p> => p !== null);

    let results = osmPlaces;
    let googleApiCalled = false;

    // 3. If OSM coverage is thin, fall back to Google Places
    if (osmPlaces.length < 5) {
      const params = new URLSearchParams({
        location: `${latNum},${lngNum}`,
        key: config.googleMapsApiKey,
        keyword: SPICY_KEYWORDS,
        radius: String(radiusNum),
        type: 'restaurant',
      });

      const response = await fetch(`${GOOGLE_PLACES_BASE}/nearbysearch/json?${params}`);
      const data = (await response.json()) as {
        results?: unknown[];
        status: string;
        html_attributions?: string[];
        next_page_token?: string;
      };

      googleApiCalled = true;

      const googlePlaces = (data.results ?? []) as NearbyPlace[];

      results = mergePlaces(osmPlaces, googlePlaces);
    }

    // Individual reviews (and OSM ratings) only exist in Place Details, not in
    // the nearby search response. Enrich from the warm details cache so the
    // results still carry rating / user_ratings_total / reviews when known.
    results = results.map(enrichFromDetailsCache);

    // Google's Nearby Search treats `radius` as a soft hint and can return
    // places well beyond it (OSM honours it exactly). Hard-filter the merged
    // set so the slider's "N km" really means "within N km", and the
    // pre-warmed smaller-radius caches stay exact subsets.
    results = results.filter(
      (place) =>
        getDistanceTo(place, { latitude: latNum, longitude: lngNum }) <=
        radiusNum,
    );

    const payload = {
      status: 'OK',
      results,
      html_attributions: googleApiCalled
        ? ['<a href="https://maps.google.com">Google Maps</a>']
        : ['OpenStreetMap contributors'],
    };

    // 4. Cache the merged result (same key shape as before)
    setCachedNearby(latNum, lngNum, radiusNum, SPICY_KEYWORDS, payload);

    // The radius slider only stops at 1/2/3 km, and a smaller circle is always
    // a subset of this response. Pre-warm those cache entries so sliding the
    // slider afterwards is an instant cache hit instead of a fresh slow
    // Overpass/Google round-trip.
    for (const km of [3, 2, 1] as const) {
      const meters = km * 1000;
      if (meters >= radiusNum) {
        continue;
      }
      const subset: typeof payload = {
        ...payload,
        results: payload.results.filter((place) =>
          getDistanceTo(place, { latitude: latNum, longitude: lngNum }) <=
          meters,
        ),
      };
      setCachedNearby(latNum, lngNum, meters, SPICY_KEYWORDS, subset);
    }

    res.setHeader('x-cache-status', 'MISS');
    res.setHeader('x-source', googleApiCalled ? 'hybrid' : 'osm');
    res.json(payload);
  } catch (err) {
    next(err);
  }
});

router.get('/autocomplete', async (req, res, next) => {
  try {
    const { input } = req.query;

    if (!input || typeof input !== 'string') {
      res.status(400).json({ error: 'input query parameter is required' });
      return;
    }

    const params = new URLSearchParams({
      input,
      key: config.googleMapsApiKey,
    });

    const response = await fetch(`${GOOGLE_PLACES_BASE}/autocomplete/json?${params}`);
    const data = await response.json();

    res.json(data);
  } catch (err) {
    next(err);
  }
});

router.get('/details', async (req, res, next) => {
  try {
    const { placeId } = req.query;

    if (!placeId || typeof placeId !== 'string') {
      res.status(400).json({ error: 'placeId query parameter is required' });
      return;
    }

    // OSM places have no Google details; short-circuit
    if (placeId.startsWith('osm:')) {
      res.json({
        status: 'OK',
        result: {
          place_id: placeId,
          name: 'OpenStreetMap place',
          // Minimal fields so the client doesn't crash
          geometry: { location: { lat: 0, lng: 0 } },
          reviews: [],
        },
        html_attributions: ['OpenStreetMap contributors'],
      });
      return;
    }

    // 1. Try cache
    const cached = getCachedPlaceDetails(placeId);
    if (cached) {
      res.setHeader('x-cache-status', 'HIT');
      res.json(cached);
      return;
    }

    // 2. Fetch from Google
    const params = new URLSearchParams({
      place_id: placeId,
      key: config.googleMapsApiKey,
    });

    const response = await fetch(`${GOOGLE_PLACES_BASE}/details/json?${params}`);
    const data = await response.json();

    // 3. Store in cache
    setCachedPlaceDetails(placeId, data);

    res.setHeader('x-cache-status', 'MISS');
    res.json(data);
  } catch (err) {
    next(err);
  }
});

export default router;
