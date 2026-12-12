import type { Mode } from './sim/types';

/** URL switches for reviewers and tuning; see README. */
export interface Params {
  mode: Mode | null; // start straight in this mode, skipping the title
  track: number; // index of the track to start on
  autopilot: boolean; // the computer steers the player's ball
  fps: boolean; // show frame times
  tune: boolean; // show the live tuning panel
  study: number; // 1..8: track 1 becomes the study track (tracks/study.ts), each row repeated this many times; 0 = off
  seed: number; // which study track
}

const MODES: Mode[] = ['arcade', 'practice', 'match', 'endurance'];

export function parseParams(search: string, trackCount: number): Params {
  const q = new URLSearchParams(search);
  const mode = MODES.find(m => m === q.get('mode')) ?? null;
  const n = Math.floor(Number(q.get('track')));
  const track = Number.isFinite(n) ? Math.max(1, Math.min(trackCount, n)) - 1 : 0;
  const on = (key: string) => q.get(key) === '1';
  const whole = (key: string, max: number) => { const v = Math.floor(Number(q.get(key))); return Number.isFinite(v) && v >= 1 ? Math.min(max, v) : 0; };
  return { mode, track, autopilot: on('autopilot'), fps: on('fps'), tune: on('tune'), study: whole('study', 8), seed: whole('seed', 9999) || 1 };
}
