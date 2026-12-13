import { createGame, stepGame } from '../sim/game';
import { decodeReplay, maxTicks, type Span } from '../sim/replay';
import { parseTrack } from '../sim/track';
import type { Tuning } from '../sim/tuning';
import type { Ball, TrackDef } from '../sim/types';

export interface Ghost {
  /** Brings the ghost to the given tick of the race clock (the player's `game.ticks`). After its recorded run ends it stays put. */
  follow(ticks: number): void;
  readonly ball: Ball;
}

/**
 * The record's run, replayed beside the player. It starts already at the moment its clock started, so both leave the line
 * together however long the record holder waited in the start zone. Null if the bytes are not a replay for this track and
 * this version of the simulation: the race then simply has no ghost.
 */
export function createGhost(def: TrackDef, replay: Uint8Array, T: Tuning): Ghost | null {
  let spans: Span[];
  try { spans = decodeReplay(replay, maxTicks(def)); } catch { return null; }
  const g = createGame('race', parseTrack(def), 0, 1);
  let at = 0, used = 0; // the span being played and how much of it is spent
  const step = (): boolean => {
    while (at < spans.length && used >= spans[at].count) { at++; used = 0; }
    if (at >= spans.length || (g.phase !== 'ready' && g.phase !== 'running')) return false;
    const s = spans[at];
    used++;
    stepGame(g, [{ throttle: s.throttle / 8, steer: s.steer / 8, jump: s.jump }], T);
    return true;
  };
  while (g.phase === 'ready' && step()) { /* through the start zone */ }
  return {
    ball: g.balls[0],
    follow(ticks) { while (g.ticks < ticks && step()) { /* catch up */ } },
  };
}
