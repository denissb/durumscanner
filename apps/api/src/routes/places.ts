import { Router } from 'express';
import { createPlacesService } from '@durum/places-service';
import { config } from '../config';
import { cache } from '../services/placesCache';

const router = Router();

/**
 * All Places logic lives in `@durum/places-service` so the identical code runs
 * inside the native app (EMBEDDED_API=true). This router only handles the
 * HTTP concerns: param validation, API-key gate (middleware), response headers.
 */
const places = createPlacesService({
  googleMapsApiKey: config.googleMapsApiKey,
  cache,
});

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

    const result = await places.nearby({ lat: latNum, lng: lngNum, radius: radiusNum });

    res.setHeader('x-cache-status', result.cacheStatus);
    if (result.cacheStatus === 'MISS') {
      res.setHeader('x-source', result.source ?? 'osm');
    }

    res.json(result.payload);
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

    res.json(await places.autocomplete({ input }));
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

    const result = await places.details({ placeId });
    if (result.cacheStatus) {
      res.setHeader('x-cache-status', result.cacheStatus);
    }

    res.json(result.payload);
  } catch (err) {
    next(err);
  }
});

export default router;
