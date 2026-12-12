import { generateTrack, shaped } from '../gen/generate';
import type { TrackDef } from '../sim/types';

// The twelve tracks, each made from a seed by the rules in src/gen (4 low, 4 medium, 4 high).
// The seed is the first whose track passed the bot runs in generated.slow.ts; `seconds` is the expert
// bot's time times the level's allowance factor; `hash` pins the rows so a rule change shows up in tests.
// Tracks 1-6 add one tile at a time: green, blue, red, cyan, purple, white.
export const SPECS = [
  { name: 'First Light', seed: 1, seconds: 51, hash: '78f01774' },
  { name: 'Springboard', seed: 1, seconds: 54, hash: '12df32fc' },
  { name: 'Red Tape', seed: 1, seconds: 58, hash: '503c3a9e' },
  { name: 'Mirror Mile', seed: 1, seconds: 63, hash: '8c1d03ba' },
  { name: 'Kickback', seed: 1, seconds: 65, hash: '1a3c8f31' },
  { name: 'Overdrive', seed: 1, seconds: 62, hash: 'efe0b5ed' },
  { name: 'Stepping Stones', seed: 1, seconds: 60, hash: 'b26b16d9' },
  { name: 'Narrow Margin', seed: 1, seconds: 67, hash: '19623d56' },
  { name: 'Slingshot Alley', seed: 5, seconds: 73, hash: 'b7ddd334' },
  { name: 'Hall of Mirrors', seed: 2, seconds: 63, hash: 'a4f722be' },
  { name: 'Thread the Needle', seed: 5, seconds: 74, hash: '5d6041e0' },
  { name: 'Event Horizon', seed: 3, seconds: 74, hash: 'e885918' },
];
const TILES = ['G', 'GB', 'GBR', 'GBRC', 'GBRCP'];

/** Difficulty of track i (0-based): 0 for the first, 1 for the last. */
export const difficultyOf = (i: number): number => i / (SPECS.length - 1);

export const generated: TrackDef[] = SPECS.map((s, i) => {
  const d = difficultyOf(i), tiles = TILES[i] ?? 'GBRCPW';
  return generateTrack({ name: s.name, seed: s.seed, seconds: s.seconds, rows: Math.round(500 + 500 * d), difficulty: shaped(d), tiles, must: tiles.slice(-1), hints: i === 0 });
});
