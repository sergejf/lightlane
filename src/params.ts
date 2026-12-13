/** URL switches for reviewers and tuning; see README. */
export interface Params {
  mode: 'arcade' | 'match' | 'race' | null; // start straight in this mode, skipping the title
  track: number; // index of the built-in track to start on (tutorial and match)
  t: number; // id of an online track: selected on the tracks screen, or raced straight away with mode=race; 0 = none
  autopilot: boolean; // the computer steers the player's ball
  fps: boolean; // show frame times
  tune: boolean; // show the live tuning panel
  study: number; // 1..8: track 1 becomes the study track (tracks/study.ts), each row repeated this many times; 0 = off
  seed: number; // which study track
}

const MODES = ['arcade', 'match', 'race'] as const;

export function parseParams(search: string, trackCount: number): Params {
  const q = new URLSearchParams(search);
  const mode = MODES.find(m => m === q.get('mode')) ?? null;
  const n = Math.floor(Number(q.get('track')));
  const track = Number.isFinite(n) ? Math.max(1, Math.min(trackCount, n)) - 1 : 0;
  const on = (key: string) => q.get(key) === '1';
  const whole = (key: string, max: number) => { const v = Math.floor(Number(q.get(key))); return Number.isFinite(v) && v >= 1 ? Math.min(max, v) : 0; };
  const t = Math.floor(Number(q.get('t')));
  return { mode, track, t: Number.isSafeInteger(t) && t >= 1 && t < 1e9 ? t : 0, autopilot: on('autopilot'), fps: on('fps'), tune: on('tune'), study: whole('study', 8), seed: whole('seed', 9999) || 1 };
}

/** Whether a race run with these switches may go on the public boards: never with changed physics, and the computer's driving only on the laptop (`dev`). */
export const postable = (p: Params, dev: boolean): boolean => !p.tune && !p.study && (!p.autopilot || dev);
