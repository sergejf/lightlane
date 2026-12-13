// Judging an uploaded track with the game's own code: is there a way through, can the expert driver finish,
// how hard is it, and what clock does it get (design section 7). Deterministic; run on the server in the killable worker.
import { reachable } from '../gen/check';
import { BEGINNER, createBot, EXPERT, INTERMEDIATE, type Skill } from '../sim/driver';
import { createGame, raceResult, stepGame } from '../sim/game';
import { parseTrack } from '../sim/track';
import { TUNING } from '../sim/tuning';
import type { TrackDef } from '../sim/types';
import { CHECK_EVERY, pace } from './endurance';
import { allowanceFactor } from './proof';

export type Verdict =
  | { ok: true; band: 0 | 1 | 2; seconds: number; checkpoints: number; expertTicks: number; predicted: number }
  | { ok: false; stage: 2 | 3; reasons: string[] };

/** The difficulty number of each band, where the game's rules need one: the middle of the band. */
export const D = [0.17, 0.5, 0.83];
const ZONE = 3, LONG = 1000, TICK_CAP = 72_000;

/** A player track as the game plays it: zones added, and past 1000 rows a checkpoint every 250. */
export function uploadDef(name: string, rows: string[], band: 0 | 1 | 2, seconds: number): TrackDef {
  const checkpoints = [];
  if (rows.length > LONG) for (let row = ZONE + CHECK_EVERY; row < rows.length + ZONE; row += CHECK_EVERY) checkpoints.push({ row, seconds: Math.round(CHECK_EVERY / pace(D[band])) });
  return { name, seconds, rows: [...Array<string>(ZONE).fill('SSSSS'), ...rows, ...Array<string>(ZONE).fill('FFFFF')], checkpoints };
}

/** How many checkpoints a track of this many rows gets. */
export const checkpointCount = (rows: number): number => (rows > LONG ? Math.floor((rows - 1) / CHECK_EVERY) : 0);

/** One test driver under the race rules for jumps, with no clock: the clock is what its result decides. */
function drive(rows: string[], skill: Skill, clock?: { band: 0 | 1 | 2; seconds: number }): { finished: boolean; ticks: number; rows: number; falls: number } {
  const def = clock ? uploadDef('', rows, clock.band, clock.seconds) : uploadDef('', rows, 0, 30);
  const g = createGame('race', parseTrack(clock ? def : { ...def, checkpoints: def.checkpoints!.map(c => ({ row: c.row, seconds: 1 })) }), 0, 1), bot = createBot(skill);
  let falls = 0;
  for (let n = 0; n < TICK_CAP && (g.phase === 'ready' || g.phase === 'running'); n++) {
    if (!clock) g.clock = 30; // held still: the sim is not changed, the clock simply never runs down (checkpoints must add time to be valid, and it is wiped here)
    stepGame(g, [bot(g, 0, TUNING)], TUNING);
    for (const e of g.events) if (e.type === 'fall') falls++;
  }
  return { ...raceResult(g), falls };
}

/**
 * `force`: the maker overrules the test drivers (never the map: a road with no way through stays refused). The track is then taken as hard,
 * with no expert's time (expertTicks 0 marks it) and a roomy test clock from its length; its maker must finish it before it can be published,
 * and that finish then stands in for the expert's (see provenSeconds).
 */
export function judgeTrack(rows: string[], force = false): Verdict {
  const v = judged(rows);
  if (v.ok || v.stage !== 3 || !force) return v;
  return { ok: true, band: 2, expertTicks: 0, predicted: 0, seconds: rows.length > LONG ? Math.round(CHECK_EVERY / pace(D[2])) : Math.ceil(rows.length / FORCED_PACE), checkpoints: checkpointCount(rows.length) };
}
/** Rows a second the test clock of an overruled track allows: under a third of what the drivers manage, so its maker has time to learn it. */
const FORCED_PACE = 3;
/**
 * The clock of an overruled track once its maker has finished it: the formula every hard track has, with the maker's first finish
 * where the expert driver's time would be. (Tracks over 1000 rows keep their checkpoint clock.)
 */
export const provenSeconds = (ticks: number): number => Math.ceil(ticks / 120 * allowanceFactor(D[2]));

function judged(rows: string[]): Verdict {
  if (!reachable(uploadDef('', rows, 0, 30).rows).finish) return { ok: false, stage: 2, reasons: ['There is no way from the start to the finish: a gap is too long to jump.'] };
  const x = drive(rows, EXPERT);
  if (!x.finished) return { ok: false, stage: 3, reasons: [`Our expert test driver could not finish: it got no further than row ${Math.max(1, Math.min(rows.length, x.rows))}.`] };
  const easy = drive(rows, BEGINNER);
  let band: 0 | 1 | 2 = 0;
  if (!(easy.finished && easy.falls <= 2)) {
    const mid = drive(rows, INTERMEDIATE);
    band = mid.finished && mid.falls <= 3 ? 1 : 2;
  }
  const secs = x.ticks / 120, long = rows.length > LONG;
  const seconds = long ? Math.round(CHECK_EVERY / pace(D[band])) : Math.ceil(secs * allowanceFactor(D[band]));
  // a long track's clock comes from its checkpoints, not from the expert's time: the expert must be able to make them, or nobody can finish
  const timed = long ? drive(rows, EXPERT, { band, seconds }) : x;
  if (!timed.finished) return { ok: false, stage: 3, reasons: [`Our expert test driver ran out of time at row ${Math.max(1, Math.min(rows.length, timed.rows))}: the track is too slow for its checkpoints.`] };
  return {
    ok: true, band, expertTicks: x.ticks, predicted: Math.round(secs * 1.2),
    seconds,
    checkpoints: checkpointCount(rows.length),
  };
}
