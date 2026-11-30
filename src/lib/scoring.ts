import type { Spot } from './types';
import { getOverride } from './rating-overrides';

// Calibrado para comunidad en crecimiento: exige al menos ~5 votos para acercarse al 100
export const BAYESIAN_MIN_VOTES = 5;
export const BAYESIAN_BASE_MEAN = 3.8; // Equivale a 76/100

export interface EzetuScore {
  /** Nota redondeada 1–100 para mostrar en tarjetas/ficha (null si tiene 0 votos) */
  displayScore: number | null;
  /** Nota exacta con decimales + micro-desempate para ordenar rankings */
  sortScore: number;
  /** Equivalente bayesiano en escala 1–5 (para pintar las estrellas) */
  bayesianStars: number;
  /** Total de valoraciones */
  reviewsCount: number;
}

export function calculateEzetuScore(
  avgStars: number | null | undefined,
  votesCount: number | null | undefined,
  likesCount = 0,
): EzetuScore {
  const v = Math.max(0, votesCount ?? 0);
  const r = avgStars ?? 0;

  if (v === 0 || r <= 0) {
    return {
      displayScore: null,
      sortScore: -1,
      bayesianStars: 0,
      reviewsCount: 0,
    };
  }

  const bayesianStars =
    (v * r + BAYESIAN_MIN_VOTES * BAYESIAN_BASE_MEAN) / (v + BAYESIAN_MIN_VOTES);

  const exact100 = Math.min(100, Math.max(1, bayesianStars * 20));
  const tieBreaker = Math.min(Math.max(0, likesCount), 99999) * 0.000001;

  return {
    displayScore: Math.round(exact100),
    sortScore: exact100 + tieBreaker,
    bayesianStars,
    reviewsCount: v,
  };
}

export function getSpotScore(
  spot: Spot & { cover_photo?: { likes?: number } },
): EzetuScore {
  const ov = getOverride(spot.id);
  const avg = ov?.rating ?? spot.bayesian_rating;
  const count = ov?.reviewsCount ?? spot.ratings_count;
  const likes = spot.cover_photo?.likes ?? 0;
  return calculateEzetuScore(avg, count, likes);
}