export const DT = 1 / 120;
export type Tile = 'normal' | 'fast' | 'slow' | 'jump' | 'reverse' | 'throw' | 'warp' | 'hole' | 'start' | 'finish';
/** A deadline gate: reaching `row` adds `seconds` to the clock. */
export interface Checkpoint { row: number; seconds: number }
export interface TrackDef { name: string; seconds: number; rows: string[]; hints?: { row: number; text: string }[]; checkpoints?: Checkpoint[] }
export interface Track {
  name: string; seconds: number; length: number; // length in rows
  startZ: number; // z where the start zone ends
  finishZ: number; // z where the finish zone begins
  hints: { row: number; text: string }[];
  checkpoints: Checkpoint[];
  tileAt(x: number, z: number): Tile; // x outside 0..5 -> 'hole'; z < 0 -> 'start'; z >= length -> 'finish'
  isGap(row: number): boolean; // no floor in any of the five lanes; false outside the track
}
export interface Input { throttle: number; steer: number; jump: boolean } // -1..1, -1..1, held
export type Mode = 'arcade' | 'practice' | 'match' | 'race';
export interface Rules { limitedJumps: boolean; warp: boolean; countdown: boolean; limit: number }
/** What a mode counts, beside the Rules its balls follow. */
export interface Goal {
  score: 'rows' | 'points' | 'none'; // rows from the start; points for speed, with a time bonus at the finish; or nothing
  checkpoints: boolean; // checkpoints add time and jumps
}
export interface Ball {
  x: number; y: number; z: number; px: number; py: number; pz: number; // p* = previous tick, for interpolation
  speed: number; vy: number; grounded: boolean; jumpHeld: boolean;
  kx: number; // sideways speed from a hit by another ball; fades out
  jumpsLeft: number; warp: boolean; reversed: boolean;
  dead: number; // seconds until respawn; 0 = alive
  safeX: number; safeZ: number; // centre of the last solid tile it was grounded on
  chain: number; sinceLand: number;
  finishTime: number | null;
}
export type SimEventType = 'jump' | 'land' | 'fast' | 'slow' | 'bounce' | 'reverse' | 'throw' | 'warp' | 'warpEnd'
  | 'fall' | 'respawn' | 'contact' | 'tick' | 'finish' | 'timeout' | 'checkpoint'
  | 'nojump' // jump pressed with none left
  | 'stranded'; // the run ended: no jumps left at a gap across the whole track
export interface SimEvent { type: SimEventType; ball: number; impact?: number; chain?: number }
export interface Game {
  mode: Mode; rules: Rules; goal: Goal; track: Track; trackIndex: number; balls: Ball[];
  clock: number; score: number; maxRow: number;
  nextCheck: number; // index of the next checkpoint to reach
  elapsed: number; // seconds since the clock started
  ticks: number; // whole ticks since the clock started
  reachedAt: number; // score in rows: the value of `ticks` when `score` last rose
  phase: 'ready' | 'running' | 'finished' | 'over';
  stranded: boolean; // over because the ball had no jumps left at a gap it could only jump
  events: SimEvent[]; // events of the last tick only
}
