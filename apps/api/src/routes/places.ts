import { Router } from 'express';
import { config } from '../config';

const router = Router();
const GOOGLE_PLACES_BASE = 'https://maps.googleapis.com/maps/api/place';

const SPICY_KEYWORDS = '(durum) or (kebab) or (shawarma) or (doner) or (pita)';

router.get('/nearby', async (req, res, next) => {
  try {
    const { lat, lng, radius = '7000' } = req.query;

    if (!lat || !lng) {
      res.status(400).json({ error: 'lat and lng query parameters are required' });
      return;
    }

    const params = new URLSearchParams({
      location: `${lat},${lng}`,
      key: config.googleMapsApiKey,
      keyword: SPICY_KEYWORDS,
      radius: String(radius),
      type: 'restaurant',
    });

    const response = await fetch(`${GOOGLE_PLACES_BASE}/nearbysearch/json?${params}`);
    const data = await response.json();

    res.json(data);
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

    const params = new URLSearchParams({
      place_id: placeId,
      key: config.googleMapsApiKey,
    });

    const response = await fetch(`${GOOGLE_PLACES_BASE}/details/json?${params}`);
    const data = await response.json();

    res.json(data);
  } catch (err) {
    next(err);
  }
});

export default router;
