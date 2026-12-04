/**
 * Local persistence for community rating overrides.
 * When a user votes, we recalculate the weighted average for the spot
 * and store it in localStorage so it survives modal close/reopen.
 */

const STORAGE_KEY = 'ezetu_spot_ratings_overrides';

export interface UserVote {
  overall: number;
  photogenic: number;
  tranquility: number;
  accessibility: number;
}

export interface SpotRatingOverride {
  rating: number;
  reviewsCount: number;
  photogenic: number;
  tranquility: number;
  accessibility: number;
  userVote: UserVote;
}

export type OverrideMap = Record<string, SpotRatingOverride>;

function readAll(): OverrideMap {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as OverrideMap;
  } catch {
    return {};
  }
}

function writeAll(map: OverrideMap): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {
    /* storage full or unavailable */
  }
}

export function getOverride(spotId: string): SpotRatingOverride | null {
  return readAll()[spotId] ?? null;
}

/**
 * Weighted average when the user votes for the first time.
 *   newCount = N + 1
 *   newAvg = (prevAvg * N + userVal) / newCount
 */
function calcNew(prevAvg: number, baseCount: number, userVal: number): number {
  const newCount = baseCount + 1;
  return Number((((prevAvg * baseCount) + userVal) / newCount).toFixed(2));
}

/**
 * Weighted average when the user edits a previous vote.
 *   newAvg = (prevAvg * count - oldVal + newVal) / count
 */
function calcEdit(prevAvg: number, count: number, oldVal: number, newVal: number): number {
  return Number((((prevAvg * count) - oldVal + newVal) / count).toFixed(2));
}

export function computeWeightedVote(
  overall: number,
  c1: number,
  c2: number,
  c3: number,
): number {
  return Number((overall * 0.4 + c1 * 0.2 + c2 * 0.2 + c3 * 0.2).toFixed(2));
}

export interface SaveRatingInput {
  spotId: string;
  baseRating: number;
  baseCount: number;
  basePhotogenic: number;
  baseTranquility: number;
  baseAccessibility: number;
  overall: number;
  photogenic: number;
  tranquility: number;
  accessibility: number;
  isFirstVote: boolean;
  previousVote?: UserVote | null;
}

export function saveRatingOverride(input: SaveRatingInput): SpotRatingOverride {
  const map = readAll();
  const existing = map[input.spotId];
  const newComposite = computeWeightedVote(
    input.overall,
    input.photogenic,
    input.tranquility,
    input.accessibility,
  );

  if (input.isFirstVote) {
    const N = input.baseCount;
    const override: SpotRatingOverride = {
      rating: calcNew(input.baseRating, N, newComposite),
      reviewsCount: N + 1,
      photogenic: calcNew(input.basePhotogenic, N, input.photogenic),
      tranquility: calcNew(input.baseTranquility, N, input.tranquility),
      accessibility: calcNew(input.baseAccessibility, N, input.accessibility),
      userVote: {
        overall: input.overall,
        photogenic: input.photogenic,
        tranquility: input.tranquility,
        accessibility: input.accessibility,
      },
    };
    map[input.spotId] = override;
    writeAll(map);
    return override;
  }

  const count = existing?.reviewsCount ?? Math.max(1, input.baseCount);

  // Si solo hay 1 voto (el tuyo), la media exacta es directamente tu nuevo voto ponderado
  if (count <= 1) {
    const override: SpotRatingOverride = {
      rating: newComposite,
      reviewsCount: 1,
      photogenic: input.photogenic,
      tranquility: input.tranquility,
      accessibility: input.accessibility,
      userVote: {
        overall: input.overall,
        photogenic: input.photogenic,
        tranquility: input.tranquility,
        accessibility: input.accessibility,
      },
    };
    map[input.spotId] = override;
    writeAll(map);
    return override;
  }

  const prevRating = existing?.rating ?? input.baseRating;
  const prevPhotogenic = existing?.photogenic ?? input.basePhotogenic;
  const prevTranquility = existing?.tranquility ?? input.baseTranquility;
  const prevAccessibility = existing?.accessibility ?? input.baseAccessibility;
  const oldVote = existing?.userVote ?? input.previousVote;

  const oldComposite = oldVote
    ? computeWeightedVote(oldVote.overall, oldVote.photogenic, oldVote.tranquility, oldVote.accessibility)
    : newComposite;

  const override: SpotRatingOverride = {
    rating: oldVote ? calcEdit(prevRating, count, oldComposite, newComposite) : prevRating,
    reviewsCount: count,
    photogenic: oldVote ? calcEdit(prevPhotogenic, count, oldVote.photogenic, input.photogenic) : prevPhotogenic,
    tranquility: oldVote ? calcEdit(prevTranquility, count, oldVote.tranquility, input.tranquility) : prevTranquility,
    accessibility: oldVote ? calcEdit(prevAccessibility, count, oldVote.accessibility, input.accessibility) : prevAccessibility,
    userVote: {
      overall: input.overall,
      photogenic: input.photogenic,
      tranquility: input.tranquility,
      accessibility: input.accessibility,
    },
  };
  map[input.spotId] = override;
  writeAll(map);
  return override;
}
