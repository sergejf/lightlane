import { checkTrack, reachable } from './check';
import { build, generateTrack, shaped, type GenOptions } from './generate';
import { levelAt } from './levels';

const opts = (d: number, seed = 1): GenOptions => ({ name: 't', seed, rows: Math.round(500 + 500 * d), difficulty: shaped(d) });
const clean = (n: number) => Array<string>(n).fill('.....');
const grid = (...body: string[][]) => [...Array<string>(3).fill('SSSSS'), ...clean(25), ...body.flat(), ...clean(25), ...Array<string>(3).fill('FFFFF')];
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
  const t = generateTrack({ ...opts(0), tiles: 'G', hints: true });
  expect(t.hints!.map(h => h.text)).toEqual(['Hold ↑ to speed up', '← → to steer', 'Stay on green to keep accelerating', 'Space to jump the gap'].sort((a, b) => t.hints!.findIndex(h => h.text === a) - t.hints!.findIndex(h => h.text === b)));
  expect(t.hints).toHaveLength(4);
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
  expect(reachable(grid(Array(8).fill('..G..'), Array(8).fill('.. ..')))).toEqual({ finish: true, deadEnds: [] });
});
test('reachable: a pocket closed on every side is reported', () => {
  expect(reachable(grid(Array(6).fill('..G..'), Array(3).fill(' PGP '), Array(6).fill('.   .'))).deadEnds.length).toBeGreaterThan(0);
});
test.each([0, 0.25, 0.5, 0.75, 1])('d=%d: seeds 1 to 15 all yield a track with no violations and a reachable finish', d => {
  for (let seed = 1; seed <= 15; seed++) {
    const def = generateTrack(opts(d, seed));
    expect(checkTrack(def.rows, shaped(d))).toEqual([]);
    expect(reachable(def.rows)).toEqual({ finish: true, deadEnds: [] });
  }
});
test('throws a clear error when no attempt passes', () => {
  expect(() => generateTrack({ ...opts(1), rows: 60 })).toThrow(/no valid track for seed 1/);
});
