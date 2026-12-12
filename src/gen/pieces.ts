import type { Band, Level } from './levels';
import type { Rng } from './rng';

export interface Ctx { L: Level; r: Rng; band: Band; t: number; has(tile: string): boolean }
/** The rows of one piece, without the clean rows around it; null when the level or the allowed tiles rule it out. */
export type Piece = (c: Ctx) => string[] | null;
export type PieceName = 'green' | 'gap' | 'blueHop' | 'islands' | 'wall' | 'slalom' | 'bridge' | 'mirror' | 'fork';

export const CLEAN = '.....';
export const rep = (row: string, n: number): string[] => Array<string>(n).fill(row);
const HOLES = '     ';
/** A wall of `tile` with 3, 2 or 1 free lanes. Every row here reads the same from both sides, so both start lanes are equal. */
const wallRow = (tile: string, doors: number) => (doors >= 3 ? `.${tile}.${tile}.` : doors === 2 ? `${tile}.${tile}.${tile}` : `${tile}${tile}.${tile}${tile}`);
const greenLen = ({ L, r }: Ctx) => r.int(L.greenMin, L.greenMax);

export const PIECES: Record<PieceName, Piece> = {
  green(c) {
    const rows = c.band === 'low' ? ['.G.G.'] : c.band === 'medium' ? ['.G.G.', '..G..']
      : ['..G..', ' .G. ', ...(c.has('R') ? ['.RGR.'] : []), ...(c.has('P') ? ['.PGP.'] : [])];
    return rep(c.r.pick(rows), greenLen(c));
  },
  gap: ({ L, r }) => rep(HOLES, r.int(L.gapMin, L.gapMax)),
  blueHop(c) {
    if (!c.has('B')) return null;
    const gap = c.r.int(3, c.L.blueGap);
    if (c.band === 'high' && c.r.next() < 0.4) return ['B.B.B', ...rep(' . . ', gap)]; // hop, or take the lanes between
    return ['BBBBB', ...rep(HOLES, gap), ...rep(CLEAN, 14)]; // a boosted ball flies far: keep the landing long
  },
  islands(c) {
    if (!c.has('B') || c.L.islandChain < 2) return null;
    const out: string[] = [];
    for (let k = c.r.int(2, c.L.islandChain); k > 0; k--) out.push('BBBBB', ...rep(HOLES, c.r.int(4, c.L.blueGap)), ...rep(CLEAN, 10));
    return out;
  },
  wall(c) {
    const tiles = ['P', 'R'].filter(c.has);
    if (!tiles.length) return null;
    const tile = c.r.pick(tiles), door = wallRow(tile, c.L.doors);
    if (tile === 'P') return [door];
    if (c.band === 'low') return rep(door, c.r.int(2, 3));
    if (c.band === 'medium') return c.r.next() < 0.5 ? rep(door, c.r.int(2, 4)) : rep('RRRRR', c.r.int(1, 3));
    return c.r.next() < 0.5 ? rep(door, c.r.int(3, 6)) : rep('RRRRR', c.r.int(4, c.L.redBandMax));
  },
  slalom(c) {
    if (!c.has('P') || c.band === 'low') return null;
    const [a, b] = c.band === 'medium' ? ['P.P.P', '.P.P.'] : ['PP.PP', 'P.P.P'];
    const out: string[] = [];
    for (let k = 0, n = c.band === 'medium' ? c.r.int(2, 3) : c.r.int(3, 4); k < n; k++) out.push(...(k ? rep(CLEAN, c.L.warnRows) : []), k % 2 ? b : a);
    return out;
  },
  bridge(c) {
    const single = c.t >= 0.15; // not while the two balls are still side by side
    if (c.band === 'low') return rep(' ... ', c.r.int(10, 20));
    if (c.band === 'medium') return single && c.r.next() < 0.5 ? rep('  .  ', c.r.int(4, c.L.narrowMax)) : rep(' . . ', c.r.int(8, 16));
    if (single && c.r.next() < 0.5) return rep('  .  ', c.r.int(6, c.L.narrowMax));
    // twin lanes that swap sides; the five shared rows are where you change lane
    return [...rep('.   .', 8), ...rep('.. ..', 5), ...rep(' . . ', 8), ...rep('.. ..', 5), ...rep('.   .', 8)];
  },
  /** A reverse zone. The harder the level, the more of its floor is missing. */
  mirror(c) {
    if (!c.has('C')) return null;
    const n = c.r.int(10, c.L.cyanMax);
    // per band: hole shapes, rows per shape, calm rows between shapes
    const [shapes, min, max, calm] = c.band === 'low' ? [['CC CC'], 3, 4, 8] as const
      : c.band === 'medium' ? [['CC CC', ' CCC ', 'C C C'], 4, 6, 6] as const
      : [[' CCC ', 'C C C', ' C C ', 'C   C', ...(c.has('P') ? ['CPCPC', 'PCCCP'] : [])], 5, 8, 4] as const;
    const out = rep('CCCCC', 6);
    for (;;) {
      const shape = c.r.pick([...shapes]), len = c.r.int(min, max);
      const lead = shape.includes('P') ? 3 : 0; // a ball thrown back by purple must stop short of the shape behind it
      if (out.length + lead + len + calm > n) break;
      out.push(...rep('CCCCC', lead), ...rep(shape, len), ...rep('CCCCC', calm));
    }
    return out;
  },
  /** A fast line and a safe one. */
  fork(c) {
    const n = greenLen(c);
    const kinds = ['sting', ...(c.has('R') && c.band !== 'low' ? ['red'] : []), ...(c.has('P') && c.band === 'high' ? ['purple'] : [])];
    const kind = c.r.pick(kinds);
    if (kind === 'red') return rep('.RGR.', n);
    if (kind === 'purple') return rep('.PGP.', n);
    // the green lane ends in a hole: leave it in time, or fly the hole on the speed it gave you
    if (c.band === 'low') return [...rep('.G.G.', n), ...rep('. . .', 2)]; // one lane each: nothing to fight over yet
    return [...rep('..G..', n), ...rep('.. ..', c.L.longGapMax ? c.r.int(c.L.longGapMin, c.L.longGapMax) : 2)];
  },
};

/** The closing piece from medium up: a white row, room to gather speed, then obstacles met at warp speed. */
export function warpRun(c: Ctx): string[] {
  const out = ['WWWWW', ...rep(CLEAN, c.L.warpClear)];
  if (c.band === 'low') return out;
  const shapes = c.band === 'medium' ? [' ... ', '.. ..'] : [' ... ', '.. ..', '. . .'];
  for (let k = c.band === 'medium' ? 2 : 3; k > 0; k--) out.push(...rep(c.r.pick(shapes), 8), ...rep(CLEAN, c.band === 'medium' ? 25 : 20));
  return out;
}
