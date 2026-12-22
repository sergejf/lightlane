// The rule values of the design (docs/superpowers/specs/2026-12-12-track-generator-design.md, sections 7 and 8)
// as [low, medium, high], reached at difficulty 0, 0.5 and 1.

export type Band = 'low' | 'medium' | 'high';

const SLIDING = {
  gapMin: [1, 2, 3], gapMax: [2, 3, 3], // rows of a gap that must be jumped
  gapCount: [3, 4, 5], // such gaps per track of standard length; arcade gives 7 jumps, so some are spare
  warnRows: [21, 14, 8], // clean rows before a hazard
  restRows: [20, 12, 6], // clean rows after one
  greenMin: [30, 20, 10], greenMax: [60, 40, 25],
  cyanMax: [20, 40, 60], cyanCount: [2, 3, 4], // reverse zones: longest, and how many per standard track
  blueGap: [4, 5, 5], // widest gap behind a blue row
  warpClear: [60, 40, 25], // clean rows after a white row
  forks: [2, 3, 4], // per standard track
} as const;

// Parts of the track, 0 to 1: they slide too, but are not rounded to whole rows or counts.
const SHARES = {
  greenShare: [0.3, 0.2, 0.12], // in green runs
} as const;

// Limits that protect the weaker player change only where a band begins.
const STEPPED = {
  longGapMin: [0, 6, 8], longGapMax: [0, 8, 10], // optional gap at the end of a green lane
  minWidth: [3, 2, 1], // lanes that can be driven
  narrowMax: [0, 8, 10], // longest single lane both balls must share
  islandChain: [1, 3, 5], // blue hops in a row
  doors: [3, 2, 1], // free lanes in a wall
  redBandMax: [3, 3, 8],
} as const;

export type Level = { [K in keyof typeof SLIDING | keyof typeof SHARES | keyof typeof STEPPED]: number };

const clamp = (d: number) => (d > 0 ? Math.min(1, d) : 0); // NaN and negatives become 0
export const bandOf = (d: number): Band => (clamp(d) < 1 / 3 ? 'low' : clamp(d) < 2 / 3 ? 'medium' : 'high');
/** Rows of a standard track at this difficulty; per-track counts are scaled by it. */
export const unitRows = (d: number): number => 500 + 500 * clamp(d);

export function levelAt(difficulty: number): Level {
  const d = clamp(difficulty), band = ['low', 'medium', 'high'].indexOf(bandOf(d));
  const slide = ([lo, mid, hi]: readonly number[]) => (d <= 0.5 ? lo + (mid - lo) * d * 2 : mid + (hi - mid) * (d - 0.5) * 2);
  const out = {} as Level;
  for (const [k, v] of Object.entries(SLIDING)) out[k as keyof Level] = Math.round(slide(v));
  for (const [k, v] of Object.entries(SHARES)) out[k as keyof Level] = slide(v);
  for (const [k, v] of Object.entries(STEPPED)) out[k as keyof Level] = v[band];
  return out;
}
