import { generateTrack, shaped } from '../gen/generate';
import type { TrackDef } from '../sim/types';
import { controlHints } from './hints';

// The twelve tracks, each made from a seed by the rules in src/gen (4 low, 4 medium, 4 high).
// The seed is the first whose track passed the bot runs in generated.slow.ts; `seconds` is the expert
// bot's time times the level's allowance factor; `hash` pins the rows so a rule change shows up in tests.
// Tracks 1-6 add one tile at a time: green, blue, red, cyan, purple, white.
export const SPECS = [
  { name: 'First Light', seed: 1, seconds: 51, hash: '78f01774' },
  { name: 'Springboard', seed: 1, seconds: 54, hash: '12df32fc' },
  { name: 'Red Tape', seed: 1, seconds: 58, hash: '503c3a9e' },
  { name: 'Mirror Mile', seed: 1, seconds: 59, hash: '849793a' },
  { name: 'Kickback', seed: 1, seconds: 64, hash: '5e262f2f' },
  { name: 'Overdrive', seed: 1, seconds: 59, hash: '2e47c7e9' },
  { name: 'Stepping Stones', seed: 1, seconds: 59, hash: '1e907c3e' },
  { name: 'Narrow Margin', seed: 1, seconds: 59, hash: 'cab7d138' },
  { name: 'Slingshot Alley', seed: 2, seconds: 66, hash: 'b67c38b3' },
  { name: 'Hall of Mirrors', seed: 11, seconds: 68, hash: '398f2bb5' },
  { name: 'Thread the Needle', seed: 3, seconds: 73, hash: '34a55f19' },
  { name: 'Event Horizon', seed: 5, seconds: 78, hash: '5b510a51' },
];
const TILES = ['G', 'GB', 'GBR', 'GBRC', 'GBRCP'];

/** Difficulty of track i (0-based): 0 for the first, 1 for the last. */
export const difficultyOf = (i: number): number => i / (SPECS.length - 1);

export const generated: TrackDef[] = SPECS.map((s, i) => {
  const d = difficultyOf(i), tiles = TILES[i] ?? 'GBRCPW';
  return generateTrack({ name: s.name, seed: s.seed, seconds: s.seconds, rows: Math.round(500 + 500 * d), difficulty: shaped(d), tiles, must: tiles.slice(-1), hints: i === 0 ? controlHints : undefined });
});
