/** URL switches for reviewers and tuning; see README. */
export interface Params {
  mode: 'arcade' | 'match' | 'race' | null; // start straight in this mode, skipping the title
  track: number; // index of the built-in track to start on (tutorial and match)
  t: number; // id of an online track: selected on the tracks screen, or raced straight away with mode=race; 0 = none
  by: number; // with t: the player number of whoever sent the link as a challenge; 0 = none
  autopilot: boolean; // the computer steers the player's ball
  fps: boolean; // show frame times
  tune: boolean; // show the live tuning panel
}

const MODES = ['arcade', 'match', 'race'] as const;

export function parseParams(search: string, trackCount: number): Params {
  const q = new URLSearchParams(search);
  const mode = MODES.find(m => m === q.get('mode')) ?? null;
  const n = Math.floor(Number(q.get('track')));
  const track = Number.isFinite(n) ? Math.max(1, Math.min(trackCount, n)) - 1 : 0;
  const on = (key: string) => q.get(key) === '1';
  const id = (key: string) => { const v = Math.floor(Number(q.get(key))); return Number.isSafeInteger(v) && v >= 1 && v < 1e9 ? v : 0; };
  const t = id('t');
  return { mode, track, t, by: id('by'), autopilot: on('autopilot'), fps: on('fps'), tune: on('tune') };
}

/** Whether a race run with these switches may go on the public boards: never with changed physics, and the computer's driving only on the laptop (`dev`). */
export const postable = (p: Params, dev: boolean): boolean => !p.tune && (!p.autopilot || dev);
