import { checkTrack, reachable, width } from './check';
import { build, generateTrack, shaped, type GenOptions } from './generate';
import { bandOf, levelAt } from './levels';
import { PIECES } from './pieces';
import { controlHints } from '../tracks/hints';
import { rng } from './rng';

const opts = (d: number, seed = 1): GenOptions => ({ name: 't', seed, rows: Math.round(500 + 500 * d), difficulty: shaped(d) });
const clean = (n: number) => Array<string>(n).fill('.....');
const grid = (...body: string[][]) => [...Array<string>(3).fill('SSSSS'), ...clean(25), ...body.flat(), ...clean(25), ...Array<string>(40).fill('.G.G.'), ...Array<string>(3).fill('FFFFF')];
const low = () => 0, high = () => 1;

test('same options give identical rows; another seed gives different rows', () => {
  expect(build(opts(0.5), 0)).toEqual(build(opts(0.5), 0));
  expect(build(opts(0.5, 2), 0).rows).not.toEqual(build(opts(0.5), 0).rows);
});
test.each([0, 0.5, 1])('d=%d: rows are valid, symmetric and exactly the asked length', d => {
  const { rows } = build(opts(d), 0);
  for (const row of rows) { expect(row).toMatch(/^[.GRBCPW SF]{5}$/); expect([...row].reverse().join('')).toBe(row); }
  expect(rows.slice(0, 3)).toEqual(Array(3).fill('SSSSS')); expect(rows.slice(-3)).toEqual(Array(3).fill('FFFFF'));
  expect(rows).toHaveLength(opts(d).rows);
});
test('the first 20 rows after the start are clean and the last 40 are twin green', () => {
  const { rows } = build(opts(1), 0);
  expect(rows.slice(3, 23)).toEqual(clean(20)); expect(rows.slice(-43, -3)).toEqual(Array(40).fill('.G.G.'));
});
test('only the allowed tiles are used', () => {
  expect(build({ ...opts(1), tiles: 'G' }, 0).rows.join('')).not.toMatch(/[RBCPW]/);
  expect(build({ ...opts(1), tiles: 'GBR' }, 0).rows.join('')).not.toMatch(/[CPW]/);
});
test('high difficulty uses every tile; low has no single lanes', () => {
  const highRows = build(opts(1), 0).rows.join('\n');
  for (const ch of 'GRBCPW') expect(highRows).toContain(ch);
  expect(build(opts(0), 0).rows.join('\n')).not.toMatch(/  \.  /);
});
test('has at least the forks the level asks for', () => {
  for (const d of [0, 0.5, 1]) {
    // a fork is a green lane that ends in a hole, or one flanked by red or purple
    const text = generateTrack(opts(d)).rows.join('/').replace(/(\.\.G\.\.\/)+\.\. \.\./g, 'FORK').replace(/(\.G\.G\.\/)+\. \. \./g, 'FORK').replace(/(\.[RP]G[RP]\.\/)+/g, 'FORK');
    expect(text.split('FORK').length - 1).toBeGreaterThanOrEqual(Math.min(levelAt(d).forks, 3));
  }
});
test('difficulty that rises along the track puts the holes at the end', () => {
  const { rows } = build({ ...opts(1), rows: 3000, difficulty: t => t }, 0);
  const holes = (part: string[]) => part.join('').split(' ').length - 1;
  expect(holes(rows.slice(2000))).toBeGreaterThan(holes(rows.slice(0, 1000)) * 2);
});
test('hints mark the first green run and the first gap', () => {
  const t = generateTrack({ ...opts(0), tiles: 'G', hints: controlHints });
  expect(t.hints!.map(h => h.text)).toEqual(['Hold ↑ to speed up', '← → to steer', 'Stay on green to keep accelerating', 'This green ends in a hole: steer off it, or jump with Space', 'Space to jump the gap'].sort((a, b) => t.hints!.findIndex(h => h.text === a) - t.hints!.findIndex(h => h.text === b)));
  expect(t.hints).toHaveLength(5);
  const sting = t.hints!.find(h => h.text.startsWith('This green ends'))!.row;
  expect(t.rows.slice(sting, sting + 40)).toContain('. . .');
  const gap = t.hints!.find(h => h.text.startsWith('Space'))!.row;
  expect(t.rows.slice(gap, gap + 40)).toContain('     ');
});

test('a clean grid has no violations', () => { expect(checkTrack(grid(clean(100)), low)).toEqual([]); });
test.each([
  ['gap longer than allowed', grid(Array(4).fill('     ')), high, /gap/],
  ['hazards too close together', grid(['     '], clean(3), ['     ']), high, /spacing/],
  ['path too narrow for the level', grid(Array(6).fill('  .  ')), low, /width/],
  ['single lane too long', grid(Array(12).fill('  .  ')), high, /single lane/],
  ['single lane without a full-width run-in', grid(Array(5).fill(' ... '), Array(5).fill('  .  ')), high, /run-in/],
  ['asymmetric row', grid(['G....']), low, /symmetr/],
  ['purple wall without a blue row before it', grid(['PPPPP']), high, /purple wall/],
  ['blue landing narrower than 3 lanes', grid(['BBBBB'], Array(4).fill('     '), Array(10).fill('  .  ')), high, /landing/],
  ['no full-width stretch for 150 rows', grid(Array(170).fill('.. ..')), high, /passing/],
  ['too many gaps that must be jumped', grid(...Array<string[]>(6).fill([...clean(30), '     '])), low, /too many/],
  ['reverse zone too long', grid(Array(30).fill('CCCCC')), low, /reverse/],
  ['an obstacle too soon after a white row', grid(['WWWWW'], clean(9), Array(8).fill('.. ..')), high, /warp/],
  ['anything but lane holes after a white row', grid(['WWWWW'], clean(60), ['PP.PP']), high, /warp/],
  ['a blue row within 45 rows of green', grid(Array(12).fill('..G..'), clean(10), ['BBBBB'], Array(4).fill('     ')), high, /boost/],
  ['a red band longer than the level allows', grid(Array(20).fill('RRRRR')), high, /red band/],
  ['a hole too long behind a partial blue row', grid(['B.B.B'], Array(9).fill(' . . ')), high, /blue/],
  ['a hazard right after the start', ['SSSSS', '.....', '     ', ...clean(60), ...Array<string>(40).fill('.G.G.'), 'FFFFF'], low, /first hazard/],
  ['no twin green sprint at the end', [...Array<string>(3).fill('SSSSS'), ...clean(80), ...Array<string>(3).fill('FFFFF')], low, /sprint/],
])('%s', (_, rows, d, message) => { expect(checkTrack(rows, d).join('\n')).toMatch(message); });
test('island runs between blue rows are not a spacing violation', () => {
  const chain = [['BBBBB'], Array(5).fill('     '), clean(10), ['BBBBB'], Array(5).fill('     ')].flat();
  expect(checkTrack(grid(chain), () => 0.5)).toEqual([]);
});
test('reachable: 4 hole rows across every lane cut the track; 3 do not; blue makes 5 passable', () => {
  expect(reachable(grid(Array(4).fill('     '))).finish).toBe(false);
  expect(reachable(grid(Array(3).fill('     '))).finish).toBe(true);
  expect(reachable(grid(['BBBBB'], Array(5).fill('     '))).finish).toBe(true);
  expect(reachable(grid(['BBBBB'], Array(7).fill('     '))).finish).toBe(false);
});
test('reachable: a lane that ends in holes is not a dead end while a neighbour lane leads on', () => {
  expect(reachable(grid(Array(8).fill('..G..'), Array(8).fill('.. ..')))).toEqual({ finish: true, deadEnds: [], traps: [] });
});
test('reachable: a pocket closed on every side is reported', () => {
  expect(reachable(grid(Array(6).fill('..G..'), Array(3).fill(' PGP '), Array(6).fill('.   .'))).deadEnds.length).toBeGreaterThan(0);
});
test.each([0, 0.25, 0.5, 0.75, 1])('d=%d: seeds 1 to 15 all yield a track with no violations and a reachable finish', d => {
  for (let seed = 1; seed <= 15; seed++) {
    const def = generateTrack(opts(d, seed));
    expect(checkTrack(def.rows, shaped(d))).toEqual([]);
    expect(reachable(def.rows)).toEqual({ finish: true, deadEnds: [], traps: [] });
  }
});
test('rejects a length that is not a whole number', () => {
  expect(() => generateTrack({ ...opts(1), rows: 200.5 })).toThrow(/whole number/);
  expect(() => generateTrack({ ...opts(1), rows: NaN })).toThrow(/whole number/);
});
test('throws a clear error when no attempt passes', () => {
  expect(() => generateTrack({ ...opts(1), rows: 60 })).toThrow(/no valid track for seed 1/);
});

test('reverse zones get more holes as difficulty rises', () => {
  // share of the tiles inside reverse zones that are holes or purple, over many zones
  const holeShare = (d: number) => {
    let holes = 0, tiles = 0;
    for (let k = 1; k <= 60; k++) {
      const zone = PIECES.mirror({ L: levelAt(d), r: rng(k), band: bandOf(d), t: 0.5, has: () => true })!;
      holes += zone.join('').replace(/[^ P]/g, '').length; tiles += zone.length * 5;
    }
    return holes / tiles;
  };
  const [low, medium, high] = [0, 0.5, 1].map(holeShare);
  expect(low).toBeGreaterThan(0.01); // even the easy ones are not a free ride
  expect(medium).toBeGreaterThan(low * 2);
  expect(high).toBeGreaterThan(medium * 1.3);
});
test('a reverse zone never opens with a hole and keeps the level width', () => {
  for (const d of [0, 0.5, 1]) for (let k = 1; k <= 30; k++) {
    const zone = PIECES.mirror({ L: levelAt(d), r: rng(k), band: bandOf(d), t: 0.5, has: () => true })!;
    expect(zone.slice(0, 5)).toEqual(Array(5).fill('CCCCC'));
    for (const row of zone) expect(width(row)).toBeGreaterThanOrEqual(levelAt(d).minWidth === 3 ? 3 : 2);
  }
});

test('a maximum-size road of bounce tiles is searched quickly (the come-back search must not rescan the whole road for every tile)', () => {
  const t = Date.now();
  reachable(Array<string>(6000).fill('BBBBB'));
  expect(Date.now() - t).toBeLessThan(1500);
});
