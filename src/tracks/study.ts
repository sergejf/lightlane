// A study track for Serge: sampled at random from aggregate measurements (how wide rows are, how long
// holes and colour runs last, how often each colour appears) of the 21 tracks on a 1986 construction-set
// disk he supplied. Only those numbers are used; no row or stretch of those tracks is copied.
// Open with ?study=1 (or ?study=4 to stretch every row fourfold). Not part of the game's track list.
import { rng, type Rng } from '../gen/rng';
import type { TrackDef } from '../sim/types';

/** Picks a key of `table` with probability proportional to its weight. */
function weighted(r: Rng, table: Record<number, number>): number {
  let n = r.next() * Object.values(table).reduce((a, b) => a + b, 0);
  for (const [k, w] of Object.entries(table)) if ((n -= w) < 0) return Number(k);
  return Number(Object.keys(table)[0]);
}

// measured: how many runs of each length (in rows)
const FLOOR = { 1: 49, 2: 34, 3: 23, 4: 15, 5: 15, 6: 22, 7: 8 };
const HOLE = { 1: 552, 2: 154, 3: 26, 4: 7 };
const WIDTH = { 1: 39, 2: 71, 3: 138, 4: 265 };
const GAP = { 1: 11, 2: 3, 3: 1 };
const GREEN = { 1: 66, 2: 9, 3: 5, 4: 3, 9: 2, 13: 2 };
const RED = { 1: 28, 2: 29, 3: 5, 4: 7, 6: 3, 10: 2, 14: 4 };
const CYAN = { 7: 5, 8: 2, 10: 2, 13: 2, 19: 1, 46: 1, 65: 1 };
// how often each kind of stretch starts, set so the shares of rows come out as measured
const KIND = { 0: 18, 1: 60, 2: 4, 3: 19, 4: 32, 5: 23, 6: 5.5, 7: 18 };

/** A row with `count` tiles of `tile` in random lanes, the rest `rest`. */
function scatter(r: Rng, tile: string, count: number, rest: string): string {
  const row = Array<string>(5).fill(rest);
  for (let left = count; left > 0;) { const lane = r.int(0, 4); if (row[lane] === rest) { row[lane] = tile; left--; } }
  return row.join('');
}

export function studyTrack(stretch = 1, seed = 1): TrackDef {
  const r = rng(seed), body: string[] = Array<string>(3).fill('.....');
  const add = (row: string, n: number) => { for (let k = 0; k < n; k++) body.push(row); };
  while (body.length < 74) {
    switch (weighted(r, KIND)) {
      case 0: add('.....', weighted(r, FLOOR)); break;
      case 1: add(scatter(r, ' ', 5 - weighted(r, WIDTH), '.'), weighted(r, HOLE)); break;
      case 2: add('     ', weighted(r, GAP)); break;
      case 3: add(scatter(r, 'G', r.int(1, 2), '.'), weighted(r, GREEN)); break;
      case 4: add(scatter(r, 'B', r.int(1, 2), '.'), 1); break;
      case 5: add(scatter(r, 'R', r.int(1, 4), '.'), weighted(r, RED)); break;
      case 6: { // a reverse zone, a third of its rows with a hole
        for (let n = weighted(r, CYAN); n > 0; n--) add(r.next() < 0.33 ? scatter(r, ' ', 1, 'C') : 'CCCCC', 1);
        break;
      }
      case 7: add(scatter(r, 'P', 1, '.'), 1); break;
    }
  }
  const rows = body.slice(0, 74).flatMap(row => Array<string>(Math.max(1, Math.floor(stretch))).fill(row));
  return { name: `Study ×${stretch}`, seconds: 99, rows: [...Array<string>(3).fill('SSSSS'), ...rows, ...Array<string>(3).fill('FFFFF')] };
}
