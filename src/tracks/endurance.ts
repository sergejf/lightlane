import { generateTrack } from '../gen/generate';
import { ZONE } from '../sim/track';
import type { TrackDef } from '../sim/types';

// Endurance: one long fixed track that goes from low to high difficulty. Each checkpoint
// is a deadline, so nobody can crawl to the end.
export const ENDURANCE_ROWS = 6000;
export const CHECK_EVERY = 250;
/** Low for the first quarter, rising to the top level at three quarters of the way, then staying there. */
export const enduranceDifficulty = (t: number): number => Math.min(1, t / 0.75);
/** Rows per second a player must average to make the deadlines: an easy pace early, close to cruise speed late. */
export const pace = (d: number) => 9 + 3 * d;

export function makeEndurance(seed: number): TrackDef {
  const def = generateTrack({ name: 'Endurance', seed, rows: ENDURANCE_ROWS, difficulty: enduranceDifficulty, seconds: Math.round(CHECK_EVERY / pace(0)) });
  const checkpoints = [];
  for (let row = ZONE + CHECK_EVERY; row < ENDURANCE_ROWS - ZONE; row += CHECK_EVERY) {
    checkpoints.push({ row, seconds: Math.round(CHECK_EVERY / pace(enduranceDifficulty(row / ENDURANCE_ROWS))) });
  }
  return { ...def, checkpoints };
}

/** The one fixed track: seed 7 is the first that the expert bot finishes and that stops the two weaker bots where it should (see generated.slow.ts). */
export const ENDURANCE: TrackDef = makeEndurance(7);
