import { RATING_WEIGHTS } from "../config/constants.js";

export function calculateFinalRating(kraRating, behavioralRating, overallRating) {
  if (!kraRating || !behavioralRating || !overallRating) return null;
  const rating =
    RATING_WEIGHTS.kra * kraRating +
    RATING_WEIGHTS.behavioral * behavioralRating +
    RATING_WEIGHTS.overall * overallRating;

  return Math.round(rating * 10) / 10;
}
