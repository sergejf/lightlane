import type { Mode } from './sim/types';

/** URL switches for reviewers and tuning; see README. */
export interface Params {
  mode: Mode | null; // start straight in this mode, skipping the title
  track: number; // index of the track to start on
  autopilot: boolean; // the computer steers the player's ball
  fps: boolean; // show frame times
  tune: boolean; // show the live tuning panel
}

const MODES: Mode[] = ['arcade', 'practice', 'match', 'endurance'];

export function parseParams(search: string, trackCount: number): Params {
  const q = new URLSearchParams(search);
  const mode = MODES.find(m => m === q.get('mode')) ?? null;
  const n = Math.floor(Number(q.get('track')));
  const track = Number.isFinite(n) ? Math.max(1, Math.min(trackCount, n)) - 1 : 0;
  const on = (key: string) => q.get(key) === '1';
  return { mode, track, autopilot: on('autopilot'), fps: on('fps'), tune: on('tune') };
}
