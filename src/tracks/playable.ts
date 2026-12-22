// Turns a track drawn on a small grid into one that can be driven: the same picture, stretched to the ball's speed, with the fewest
// repairs that make it possible. The rules are the numbered comments in `playable`.
import { reachable } from '../gen/check';
import { FINISH_ROW, START_ROW } from '../sim/track';

export interface PlayableOptions { stretch: number; gap: number; flight: number; runIn: number; runOut: number }
/** stretch: rows per drawn row. gap: longest hole that must be jumped. flight: longest hole behind a bounce tile. */
export const PLAYABLE: PlayableOptions = { stretch: 6, gap: 1, flight: 4, runIn: 14, runOut: 14 };

const FLOOR = '.....';
const solid = (ch: string | undefined) => ch !== undefined && ch !== ' ' && ch !== 'P';

export function playable(rows: string[], o: PlayableOptions = PLAYABLE): { rows: string[]; filled: number; bridges: number } {
  // 1. The flat road before the first feature and after the last is padding: it is replaced by a fixed run-in and run-out.
  let a = 0, b = rows.length;
  while (a < b && rows[a] === FLOOR) a++;
  while (b > a && rows[b - 1] === FLOOR) b--;
  const core = rows.slice(a, b), out: string[] = Array<string>(o.runIn).fill(FLOOR);
  let bridges = 0;
  const lanes = (row: string) => [0, 1, 2, 3, 4].filter(l => solid(row[l]));
  let last = FLOOR, jumped = false; // the last drawn row with floor, and whether a jump lies between it and the next one
  for (let i = 0; i < core.length; i++) {
    const row = core[i];
    if (!lanes(row).length) {
      // 2. A drawn row with nothing to roll on is a jump, however long it was drawn: it becomes `gap` rows, once.
      if (!jumped) for (let k = 0; k < o.gap; k++) out.push(row);
      jumped = true;
      continue;
    }
    // 3. Two drawn rows that follow each other must touch: a lane next to a lane, or the same lane across a jump. Where they do not,
    //    a crossing is laid at the end of the first: its floor reaches over to the nearest lane of the second, two rows for every lane crossed.
    let best = [0, 0, 9];
    for (const a of lanes(last)) for (const b of lanes(row)) if (Math.abs(a - b) < best[2]) best = [a, b, Math.abs(a - b)];
    const [from, to, apart] = best;
    if (apart > (jumped ? 0 : 1)) {
      const cross = [...last].map((ch, l) => (l >= Math.min(from, to) && l <= Math.max(from, to) && !solid(ch) ? '.' : ch === 'B' || ch === 'W' ? '.' : ch)).join('');
      out.splice(out.length - (jumped ? o.gap : 0), 0, ...Array<string>(2 * apart).fill(cross));
      bridges++;
    }
    // 4. Every other drawn row becomes `stretch` rows: time to see it and to steer.
    //    A row that follows a bounce tile with a hole in the same lane becomes `flight` rows instead, so the bounce carries over it.
    const prev = core[i - 1] ?? '', flown = [...row].some((ch, l) => ch === ' ' && prev[l] === 'B');
    const n = flown ? Math.min(o.flight, o.stretch) : o.stretch;
    // 5. A bounce or warp tile acts once: it stays on the last row of its block, with plain floor leading up to it.
    const lead = row.replace(/[BW]/g, '.');
    for (let k = 0; k < n; k++) out.push(k === n - 1 ? row : lead);
    last = row; jumped = false;
  }
  out.push(...Array<string>(o.runOut).fill(FLOOR));
  // 6. No traps: if there is no way through, or a spot where a fallen ball is put back from which it could never go on,
  //    the fewest holes (or purple tiles) that open a way on from there are filled with floor.
  let filled = 0;
  for (let pass = 0; pass < 60; pass++) {
    const way = reachable([START_ROW, ...out, FINISH_ROW]); // the search needs the game's start and finish rows around the road
    const traps = way.traps.map(t => t - 5).filter(t => t >= 0 && t < out.length * 5);
    if (way.finish && !traps.length) break;
    const added = open(out, way.finish ? traps[0] : -1);
    if (!added) break; // nothing a few tiles can mend
    filled += added;
  }
  return { rows: out, filled, bridges };
}

/**
 * Fills the fewest tiles that give a careful ball a way to the last row, from one tile or (start -1) from the first row.
 * It rolls on and changes one lane over two rows; it jumps only where the road was cut right across, so what is added is floor to roll on.
 */
function open(rows: string[], start: number): number {
  const n = rows.length, at = (r: number, l: number) => r * 5 + l;
  const cost = new Float64Array(n * 5).fill(Infinity), from = new Int32Array(n * 5).fill(-1), via = new Int32Array(n * 5).fill(-1);
  const fill = (r: number, l: number) => (solid(rows[r][l]) ? 0 : 1);
  const cut = (r: number) => ![...rows[r]].some(solid);
  if (start < 0) for (let l = 0; l < 5; l++) cost[at(0, l)] = fill(0, l); else cost[start] = 0;
  for (let r = Math.max(0, Math.floor(start / 5)); r < n - 1; r++) for (let l = 0; l < 5; l++) { // every move goes forward, so one pass in row order is enough
    const c = cost[at(r, l)];
    if (c === Infinity) continue;
    const go = (rr: number, ll: number, extra: number, mid: number) => {
      if (rr >= n || ll < 0 || ll > 4) return;
      const t = c + extra + fill(rr, ll);
      if (t < cost[at(rr, ll)]) { cost[at(rr, ll)] = t; from[at(rr, ll)] = at(r, l); via[at(rr, ll)] = mid; }
    };
    if (!cut(r + 1)) go(r + 1, l, 0, -1);
    if (r + 2 < n && !cut(r + 1) && !cut(r + 2)) for (const side of [l - 1, l + 1]) {
      const free = solid(rows[r + 1][l]) || solid(rows[r + 1]?.[side]);
      go(r + 2, side, free ? 0 : 1, free ? -1 : at(r + 1, l));
    }
    for (let j = 2; j <= 4 && r + j < n && cut(r + j - 1); j++) if (!cut(r + j)) go(r + j, l, 0, -1); // over a cut of up to three rows
  }
  let end = at(n - 1, 0);
  for (let l = 1; l < 5; l++) if (cost[at(n - 1, l)] < cost[end]) end = at(n - 1, l);
  if (cost[end] === Infinity) return 0;
  let filled = 0;
  const put = (cell: number) => {
    const r = Math.floor(cell / 5), l = cell % 5;
    if (solid(rows[r][l])) return;
    rows[r] = rows[r].slice(0, l) + '.' + rows[r].slice(l + 1);
    filled++;
  };
  for (let cell = end; cell >= 0; cell = from[cell]) { put(cell); if (via[cell] >= 0) put(via[cell]); }
  return filled;
}
