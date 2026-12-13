// Test support: runs computer players over a track and reports how they fared. Not used by the game.
import { createBot, EXPERT, type Skill } from '../sim/driver';
import { createGame, raceResult, stepGame } from '../sim/game';
import { parseTrack } from '../sim/track';
import { TUNING } from '../sim/tuning';
import type { Mode, TrackDef } from '../sim/types';

export interface Run { finished: boolean; time: number; falls: number; jumps: number; distance: number }

/** One or two bots on one track until it ends. In arcade the track's own allowance is the limit. */
export function runBots(def: TrackDef, mode: Mode, skills: Skill[]): Run[] {
  const g = createGame(mode, parseTrack(def), 0, skills.length);
  const bots = skills.map(createBot);
  const runs = skills.map(() => ({ finished: false, time: 0, falls: 0, jumps: 0, distance: 0 }));
  for (let n = 0; n < 120 * 400 && (g.phase === 'ready' || g.phase === 'running'); n++) {
    stepGame(g, bots.map((bot, i) => bot(g, i, TUNING)), TUNING);
    for (const e of g.events) {
      if (e.type === 'fall') runs[e.ball].falls++;
      if (e.type === 'jump') runs[e.ball].jumps++;
    }
  }
  g.balls.forEach((b, i) => Object.assign(runs[i], { finished: b.finishTime !== null && g.phase === 'finished', time: b.finishTime ?? g.elapsed, distance: Math.floor(b.z) }));
  return runs;
}

/** Allowance as a multiple of the expert's time: 2.0 at low, 1.6 at medium, 1.3 at high. */
export const allowanceFactor = (d: number): number => (d <= 0.5 ? 2 - 0.8 * d : 1.6 - 0.6 * (d - 0.5));

/** Short stable fingerprint of a track's rows, to notice when a rule change alters a shipped track. */
export function hashRows(rows: string[]): string {
  let h = 5381;
  for (const ch of rows.join('\n')) h = (Math.imul(h, 33) ^ ch.charCodeAt(0)) >>> 0;
  return h.toString(16);
}

/** The expert driver's race on a track: the result a flawless computer player gets. */
export function expertRace(def: TrackDef): { rows: number; ticks: number; finished: boolean } {
  const g = createGame('race', parseTrack(def), 0, 1), bot = createBot(EXPERT);
  while (g.phase === 'ready' || g.phase === 'running') stepGame(g, [bot(g, 0, TUNING)], TUNING);
  return raceResult(g);
}
