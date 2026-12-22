import { FINISH_ROW, START_ROW, ZONE } from '../sim/track';
import type { TrackDef } from '../sim/types';
import { checkTrack, reachable, sincePass, width } from './check';
import { bandOf, levelAt, unitRows } from './levels';
import { CLEAN, PIECES, rep, warpRun, type Ctx, type PieceName } from './pieces';
import { rng } from './rng';

export interface GenOptions {
  name: string;
  seed: number;
  rows: number; // total length, start and finish zones included
  /** Difficulty 0..1 at position t (0 = start, 1 = finish). Must not fall along the track. */
  difficulty: (t: number) => number;
  seconds?: number; // time allowance; default is the track at 80% of cruise speed
  tiles?: string; // special tiles that may appear; default all: 'GBRCPW'
  hints?: boolean; // add the control hints of a first track
  must?: string; // tiles that have to appear
}

/** A single-level track: eases in at 60% of its difficulty and is at full strength from 70% of the way. */
export const shaped = (d: number) => (t: number): number => d * Math.min(1, 0.6 + (0.4 * t) / 0.7);

const hazardous = (rows: string[]) => rows.some(row => /[^.G]/.test(row));
/** One or two separate lanes: needs a long, calm run-in, also for a ball still fast from a green run. */
const narrow = (rows: string[]) => rows.some(row => row !== '     ' && width(row) <= 2 && !row.includes('P'));

/** One attempt at a track; not yet checked against the rules. */
export function build(o: GenOptions, attempt: number): { rows: string[]; pieces: { name: PieceName; row: number }[]; hints: { row: number; text: string }[]; forksWanted: number } {
  const r = rng(o.seed * 1009 + attempt), total = o.rows;
  const has = (tile: string) => (o.tiles ?? 'GBRCPW').includes(tile);
  const ctx = (row: number): Ctx => {
    const d = o.difficulty(row / total);
    return { L: levelAt(d), r, band: bandOf(d), t: row / total, has };
  };

  // what the whole track may hold, summed along its difficulty
  let gapBudget = 0, cyanBudget = 0, forkBudget = 0;
  for (let i = 0; i < total; i++) {
    const d = o.difficulty(i / total), L = levelAt(d);
    gapBudget += L.gapCount / unitRows(d); cyanBudget += L.cyanCount / unitRows(d); forkBudget += L.forks / unitRows(d);
  }
  const forksWanted = Math.round(forkBudget);

  const out = [...rep(START_ROW, ZONE), ...rep(CLEAN, 20)];
  const tail = [...(has('W') ? warpRun(ctx(total)) : []), ...rep('.G.G.', 40), ...rep(FINISH_ROW, ZONE)];
  const limit = total - tail.length;
  const pieces: { name: PieceName; row: number }[] = [];
  const hints = [{ row: 3, text: 'Hold ↑ to speed up' }, { row: 12, text: '← → to steer' }];
  let last = '', greenEnd = -999, green = 0, gaps = 0, zones = 0, forks = 0;

  for (let guard = 0; guard < 5000; guard++) {
    const c = ctx(out.length), { L } = c;
    if (out.length + 25 > limit) break;
    if (sincePass(out) > 60 && L.warnRows + L.restRows < 25) { out.push(...rep(CLEAN, 25)); continue; }

    const forkDue = forks < forksWanted && c.t >= ((forks + 0.5) / forksWanted) * 0.7;
    const names: PieceName[] = forkDue ? ['fork']
      : ['gap', 'blueHop', 'islands', 'wall', 'slalom', 'bridge', 'mirror', 'green', ...(green < L.greenShare * out.length ? ['green', 'green', 'green'] as const : [])];
    const allowed = names.filter(name => name !== last
      && (name !== 'gap' || gaps < Math.floor(gapBudget))
      && (name !== 'mirror' || zones < Math.floor(cyanBudget))
      && ((name !== 'blueHop' && name !== 'islands') || out.length - greenEnd > 45)); // a boosted ball overshoots the landing

    let placed = false;
    while (allowed.length && !placed) {
      const name = allowed.splice(r.int(0, allowed.length - 1), 1)[0];
      const core = PIECES[name](c);
      if (!core) continue;
      const lead = !hazardous(core) ? 6 : narrow(core) ? Math.max(20, L.warnRows) : L.warnRows;
      const rows = [...rep(CLEAN, lead), ...core, ...rep(CLEAN, hazardous(core) ? L.restRows : 6)];
      if (out.length + rows.length > limit) continue;
      if (o.hints && (name === 'green' || name === 'fork') && hints.length === 2) hints.push({ row: out.length + lead, text: 'Stay on green to keep accelerating' });
      if (o.hints && name === 'fork' && !hints.some(h => h.text.startsWith('This green'))) {
        hints.push({ row: out.length + lead + Math.max(0, core.filter(row => row.includes('G')).length - 25), text: 'This green ends in a hole: steer off it, or jump with Space' });
      }
      if (o.hints && name === 'gap' && !hints.some(h => h.text.startsWith('Space'))) hints.push({ row: out.length, text: 'Space to jump the gap' });
      pieces.push({ name, row: out.length });
      out.push(...rows);
      const greens = core.filter(row => row.includes('G')).length;
      if (greens) { green += greens; greenEnd = out.length; }
      if (name === 'gap') gaps++;
      if (name === 'mirror') zones++;
      if (name === 'fork') forks++;
      last = name; placed = true;
    }
    if (!placed) break; // nothing fits any more
  }
  out.push(...rep(CLEAN, Math.max(0, limit - out.length)), ...tail);
  return { rows: out, pieces, hints: o.hints ? hints.sort((a, b) => a.row - b.row) : [], forksWanted };
}

/** The first attempt for this seed that obeys every rule. The same options always give the same track. */
export function generateTrack(o: GenOptions): TrackDef {
  if (!Number.isInteger(o.rows)) throw new Error(`track "${o.name}": rows must be a whole number`);
  for (let attempt = 0; attempt < 50; attempt++) {
    const b = build(o, attempt);
    if (b.rows.length !== o.rows) continue; // too short to hold even its ending
    if (b.pieces.filter(p => p.name === 'fork').length < b.forksWanted) continue;
    if (o.hints && b.hints.length < 5) continue;
    if ([...(o.must ?? '')].some(tile => !b.rows.some(row => row.includes(tile)))) continue;
    if (checkTrack(b.rows, o.difficulty).length) continue;
    const path = reachable(b.rows);
    if (!path.finish || path.deadEnds.length) continue;
    return { name: o.name, seconds: o.seconds ?? Math.round(o.rows / 11.2), rows: b.rows, hints: b.hints };
  }
  throw new Error(`no valid track for seed ${o.seed} at difficulty ${o.difficulty(0).toFixed(2)}..${o.difficulty(1).toFixed(2)}`);
}
