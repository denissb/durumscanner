/**
 * App-specific rating tiers. A place's Google rating (1-5) is mapped onto a
 * coarse star tier (1, 1.5, 2, 2.5, 3) which drives which marker icon is shown.
 */
export enum Rating {
  none = "",
  minimum = "1",
  low = "1.5",
  ok = "2",
  good = "2.5",
  premium = "3",
}

/**
 * "Maturity" of a rating. Places with fewer than 100 reviews display a green
 * icon variant ("young" / immature rating).
 */
export enum Maturity {
  normal = "",
  green = "green",
}

/**
 * @param rating rating from google reviews from 1-5
 * @returns app specific durum rating
 */
export function calculateRating(rating: number): Rating {
  switch (true) {
    case rating < 1.5:
      return Rating.minimum;
    case rating < 2.5:
      return Rating.low;
    case rating < 3.9:
      return Rating.ok;
    case rating < 4.5:
      return Rating.good;
    case rating <= 5:
      return Rating.premium;
    default:
      return Rating.none;
  }
}

export function calculateRatingMaturity(userRatingTotal: number): Maturity {
  return userRatingTotal < 100 ? Maturity.green : Maturity.normal;
}

/**
 * Builds a stable icon key, e.g. "1-star", "2.5-star-green".
 * Each client maps this key to its own image assets.
 */
export function getRatingIconName(
  rating: number | undefined,
  userRatingsTotal: number | undefined,
): string {
  const ratingMaturity = calculateRatingMaturity(userRatingsTotal ?? 0);
  return `${calculateRating(rating ?? 0)}-star${ratingMaturity ? `-${ratingMaturity}` : ratingMaturity}`;
}

/** Normalizes the "is this place open now" state to a displayable token. */
export function isOpen(isOpen?: boolean): "true" | "false" | "unknown" {
  if (isOpen) {
    return "true";
  }
  if (isOpen === false) {
    return "false";
  }
  return "unknown";
}