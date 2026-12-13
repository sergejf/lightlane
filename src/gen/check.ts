import { levelAt, unitRows } from './levels';

/** Lanes a ball can roll on. */
export const width = (row: string): number => [...row].filter(ch => ch !== ' ' && ch !== 'P').length;
const isGap = (row: string) => row === '     ';
const hazard = (row: string) => /[^.G]/.test(row);
const launches = (row: string | undefined) => row === 'BBBBB' || row === 'WWWWW';

/** Start and end of the rows between the start and finish zones. */
function body(rows: string[]): [number, number] {
  let a = 0, b = rows.length;
  while (rows[a] === 'SSSSS') a++;
  while (rows[b - 1] === 'FFFFF') b--;
  return [a, b];
}

/** Rows since a full-width stretch of 25 rows was last completed. */
export function sincePass(rows: string[]): number {
  let run = 0;
  for (let i = rows.length - 1; i >= 0; i--) {
    run = width(rows[i]) === 5 ? run + 1 : 0;
    if (run >= 25) return rows.length - i - 25;
  }
  return rows.length;
}

/** Every way the grid breaks the rules of the design (sections 7 and 8); empty when it obeys them. */
export function checkTrack(rows: string[], difficulty: (t: number) => number): string[] {
  const out: string[] = [];
  const [start, end] = body(rows), n = rows.length;
  const L = (i: number) => levelAt(difficulty(i / n));
  const bad = (rule: string, i: number) => out.push(`${rule} at row ${i}`);
  /** Calls back for each run of consecutive rows that match. */
  const runs = (match: (row: string) => boolean, each: (from: number, len: number) => void) => {
    for (let i = start; i < end; i++) {
      if (!match(rows[i])) continue;
      let j = i;
      while (j < end && match(rows[j])) j++;
      each(i, j - i);
      i = j;
    }
  };

  let gapBudget = 0, cyanBudget = 0;
  for (let i = start; i < end; i++) {
    const row = rows[i], lv = L(i), w = width(row), d = difficulty(i / n);
    gapBudget += lv.gapCount / unitRows(d); cyanBudget += lv.cyanCount / unitRows(d);
    if ([...row].reverse().join('') !== row) bad('not symmetric', i);
    if (row === 'PPPPP') { if (rows[i - 1] !== 'BBBBB') bad('purple wall without a blue row before it', i); }
    else if (!isGap(row) && w < lv.minWidth && !(w === 1 && lv.narrowMax > 0)) bad('width below the level minimum', i);
  }

  runs(row => width(row) === 1, (from, len) => {
    if (len > L(from).narrowMax) bad('single lane too long', from);
    if (len < 3) return; // a door in a wall is not a bottleneck
    if (from / n < 0.15) bad('single lane too early', from);
    if (rows.slice(from - 20, from).some(row => width(row) !== 5)) bad('single lane without a full-width run-in', from);
  });

  let mustJump = 0;
  runs(isGap, (from, len) => {
    if (launches(rows[from - 1])) {
      if (len > L(from).blueGap) bad('gap too long for a blue row', from);
      if (rows.slice(from + len, from + len + 6).some(row => width(row) < 3)) bad('landing narrower than 3 lanes', from + len);
    } else {
      mustJump++;
      if (len > L(from).gapMax) bad('gap too long to jump', from);
    }
  });
  if (mustJump > Math.ceil(gapBudget)) bad(`too many gaps that must be jumped (${mustJump})`, start);

  let zones = 0;
  runs(row => row.includes('C'), (from, len) => { zones++; if (len > L(from).cyanMax) bad('reverse zone too long', from); });
  if (zones > Math.ceil(cyanBudget)) bad(`too many reverse zones (${zones})`, start);

  // spacing: time to see the next hazard, except on the islands of a blue chain
  let last = -1;
  for (let i = start; i < end; i++) {
    if (!hazard(rows[i])) continue;
    const clear = i - last - 1;
    if (last >= 0 && clear > 0 && clear < L(i).warnRows) {
      let g = last;
      while (isGap(rows[g])) g--;
      const island = rows[i] === 'BBBBB' && isGap(rows[last]) && rows[g] === 'BBBBB';
      if (!island) bad('spacing: hazards too close together', i);
    }
    last = i;
  }

  // rules the pieces follow by construction, measured here so a changed piece cannot break them unseen
  const first = rows.findIndex((row, i) => i >= start && i < end && hazard(row));
  if (first >= 0 && first - start < L(start).warnRows) bad('first hazard too early', first);
  if (rows.slice(end - 40, end).some(row => row !== '.G.G.')) bad('no twin green sprint over the last 40 rows', end - 40);
  runs(row => row === 'RRRRR', (from, len) => { if (len > L(from).redBandMax) bad('red band too long', from); });
  for (let i = start; i < end; i++) {
    const row = rows[i];
    if (row.includes('B')) {
      if (rows.slice(Math.max(start, i - 45), i).some(r => r.includes('G'))) bad('blue row within 45 rows of green: a boosted ball overshoots the landing', i);
      for (let l = 0; l < 5 && row !== 'BBBBB'; l++) {
        let hole = 0;
        while (row[l] === 'B' && rows[i + 1 + hole]?.[l] === ' ') hole++;
        if (hole > L(i).blueGap) bad('hole too long behind a blue tile', i);
      }
    }
    if (row.includes('W')) {
      // nothing but a fall or purple ends warp, so a white row opens the last piece: clear rows, then lane holes only
      if (rows.slice(i + 1, i + 1 + L(i).warpClear).some(r => r !== '.....')) bad('warp: rows after a white row are not clear', i);
      if (rows.slice(i + 1, end).some(r => /[BRCPW]/.test(r) || isGap(r))) bad('warp must be the last piece', i);
    }
  }

  let since = 0, run = 0;
  for (let i = start; i < end; i++) {
    run = width(rows[i]) === 5 ? run + 1 : 0;
    since = run >= 25 ? 0 : since + 1;
    if (since === 151) bad('no passing stretch (25 full-width rows) for 150 rows', i);
  }
  return out;
}

/**
 * Can a careful player get from the start to the finish, and is there a place where a fall leaves no way on?
 * Moves: roll on; change one lane over two rows; jump up to 3 rows; from blue, fly up to 5 rows
 * (what a ball manages after a respawn). A dead end is a tile whose respawn spot cannot reach the finish.
 */
export function reachable(rows: string[]): { finish: boolean; deadEnds: number[]; traps: number[] } {
  const [, end] = body(rows), n = rows.length;
  const ok = (r: number, l: number) => l >= 0 && l < 5 && r < n && rows[r][l] !== ' ' && rows[r][l] !== 'P';
  const moves = (r: number, l: number): [number, number][] => {
    const out: [number, number][] = [], tile = rows[r][l];
    const go = (rr: number, ll: number) => { if (ok(rr, ll)) out.push([rr, ll]); };
    if (tile === 'B' || tile === 'W') for (let j = 2; j <= 6; j++) go(r + j, l);
    if (tile !== 'B') {
      go(r + 1, l);
      for (const side of [l - 1, l + 1]) if (ok(r + 1, l) || ok(r + 1, side)) go(r + 2, side);
      for (let j = 2; j <= 4; j++) go(r + j, l);
    }
    return out;
  };
  // every move goes forward, so "can finish from here" fills in from the end
  const can = new Uint8Array(n * 5);
  for (let r = n - 1; r >= 0; r--) {
    for (let l = 0; l < 5; l++) can[r * 5 + l] = +(ok(r, l) && (r >= end || moves(r, l).some(([rr, ll]) => can[rr * 5 + ll])));
  }
  /** Where a ball that last stood on (r, l) comes back: 6 rows behind, nearest lane, never on blue or white. */
  const lands = (r: number, l: number) => ok(r, l) && rows[r][l] !== 'B' && rows[r][l] !== 'W';
  // the nearest row at or behind each row with somewhere to land, worked out once: an uploaded road can be 6000 rows of bounce tiles
  const back = new Int32Array(n);
  for (let r = 0; r < n; r++) back[r] = [0, 1, 2, 3, 4].some(l => lands(r, l)) ? r : r ? back[r - 1] : -1;
  const respawn = (r: number, l: number): number => {
    const rr = back[Math.max(0, r - 6)];
    if (rr < 0) return r * 5 + l;
    return rr * 5 + [0, 1, 2, 3, 4].sort((p, q) => Math.abs(p - l) - Math.abs(q - l)).find(ll => lands(rr, ll))!;
  };
  const seen = new Uint8Array(n * 5), deadEnds = new Set<number>(), traps = new Set<number>(); // traps: the come-back spots themselves, as row * 5 + lane
  const todo = [0, 1, 2, 3, 4].filter(l => ok(0, l));
  let finish = false;
  while (todo.length) {
    const at = todo.pop()!;
    if (seen[at]) continue;
    seen[at] = 1;
    const r = Math.floor(at / 5), l = at % 5;
    if (r >= end) { finish = true; continue; }
    if (!can[respawn(r, l)]) { deadEnds.add(r); traps.add(respawn(r, l)); }
    for (const [rr, ll] of moves(r, l)) todo.push(rr * 5 + ll);
  }
  return { finish, deadEnds: [...deadEnds].sort((a, b) => a - b), traps: [...traps].sort((a, b) => a - b) };
}
