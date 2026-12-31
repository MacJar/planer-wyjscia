/** Upper bounds (exclusive) of Beaufort scale in knots: index = Beaufort number. */
const UPPER_KNOTS = [1, 4, 7, 11, 17, 22, 28, 34, 41, 48, 56, 64];

/** Converts wind speed in knots to Beaufort number (0–12). */
export function knotsToBeaufort(knots: number): number {
  const idx = UPPER_KNOTS.findIndex((upper) => knots < upper);
  return idx === -1 ? 12 : idx;
}

/** Lowest wind in knots that is already stronger than `bft`; null above 11, where the scale has no upper end. */
export function knotsAbove(bft: number): number | null {
  return bft < UPPER_KNOTS.length ? UPPER_KNOTS[bft] : null;
}

export const KMH_PER_KNOT = 1.852;

export function kmhToKnots(kmh: number): number {
  return kmh / KMH_PER_KNOT;
}
