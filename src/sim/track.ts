import type { Tile, Track, TrackDef } from './types';

const TILES: Record<string, Tile> = {
  '.': 'normal', G: 'fast', R: 'slow', B: 'jump', C: 'reverse', P: 'throw', W: 'warp', ' ': 'hole', S: 'start', F: 'finish',
};

/** The rows of a start or finish zone, and how many of them the game puts at each end of a road. */
export const START_ROW = 'SSSSS', FINISH_ROW = 'FFFFF', ZONE = 3;
/** A road as the game plays it, with its zones. */
export const withZones = (road: string[]): string[] => [...Array<string>(ZONE).fill(START_ROW), ...road, ...Array<string>(ZONE).fill(FINISH_ROW)];
/** Where the road lies between the zones, however many rows those have: rows[from] up to, not including, rows[to]. */
export function roadSpan(rows: string[]): [from: number, to: number] {
  let from = 0, to = rows.length;
  while (rows[from] === START_ROW) from++;
  while (rows[to - 1] === FINISH_ROW) to--;
  return [from, to];
}
/** The road without its zones. */
export const roadOf = (rows: string[]): string[] => rows.slice(...roadSpan(rows));

export function parseTrack(def: TrackDef): Track {
  if (!(def.seconds > 0)) throw new Error(`track "${def.name}": seconds must be positive`);
  const rows = def.rows.map((row, r) => {
    if (row.length !== 5) throw new Error(`track "${def.name}" row ${r}: must be 5 tiles wide`);
    return [...row].map(ch => {
      const tile = TILES[ch];
      if (!tile) throw new Error(`track "${def.name}" row ${r}: unknown tile "${ch}"`);
      return tile;
    });
  });
  const all = (r: number, t: Tile) => rows[r]?.every(x => x === t) ?? false;
  let startZ = 0;
  while (all(startZ, 'start')) startZ++;
  if (startZ === 0) throw new Error(`track "${def.name}": needs start rows (SSSSS) first`);
  let finishZ = rows.length;
  while (all(finishZ - 1, 'finish')) finishZ--;
  if (finishZ === rows.length) throw new Error(`track "${def.name}": needs finish rows (FFFFF) last`);
  for (let r = startZ; r < finishZ; r++) {
    if (rows[r].some(t => t === 'start' || t === 'finish')) {
      throw new Error(`track "${def.name}" row ${r}: start and finish tiles belong only in their zones`);
    }
  }
  const checkpoints = def.checkpoints ?? [];
  checkpoints.forEach((c, k) => {
    const after = k ? checkpoints[k - 1].row : startZ;
    if (!(c.row > after && c.row < finishZ && c.seconds > 0)) throw new Error(`track "${def.name}" checkpoint ${k}: must lie on the track, after the one before, and add time`);
  });
  return {
    name: def.name, seconds: def.seconds, length: rows.length, startZ, finishZ, hints: def.hints ?? [], checkpoints,
    tileAt(x, z) {
      if (x < 0 || x >= 5) return 'hole';
      if (z < 0) return 'start';
      if (z >= rows.length) return 'finish';
      return rows[Math.floor(z)][Math.floor(x)];
    },
    isGap: row => all(row, 'hole'),
  };
}
