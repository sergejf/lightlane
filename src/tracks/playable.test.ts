import { reachable } from '../gen/check';
import { playable } from './playable';

const F = '.....', pad = (n: number) => Array<string>(n).fill(F);
const body = (rows: string[]) => playable(rows).rows.slice(14, -14); // without the run-in and run-out

test('the padding is replaced by a fixed run-in and run-out, and each drawn row becomes six', () => {
  const p = playable([...pad(9), '..G..', '.R...', ...pad(20)]);
  expect(p.rows).toEqual([...pad(14), ...Array(6).fill('..G..'), ...Array(6).fill('.R...'), ...pad(14)]);
  expect([p.bridges, p.filled]).toEqual([0, 0]);
});
test('a cut across the road is one row to jump, however long it was drawn', () => {
  expect(body(['..G..', '     ', '     ', '..G..'])).toEqual([...Array(6).fill('..G..'), '     ', ...Array(6).fill('..G..')]);
});
test('a bounce tile acts once, at the end of its block, and the hole behind it is short enough to fly over', () => {
  expect(body(['B....', ' ....', '.R...'])).toEqual([...Array(5).fill(F), 'B....', ...Array(4).fill(' ....'), ...Array(6).fill('.R...')]);
});
test('drawn rows that do not touch are joined by a crossing, two rows for every lane', () => {
  const p = playable(['    .', '.    ', 'G....']);
  expect(p.bridges).toBe(1);
  expect(p.rows.slice(14, 14 + 6 + 8 + 6)).toEqual([...Array(6).fill('    .'), ...pad(8), ...Array(6).fill('.    ')]);
});
test('nowhere can a fallen ball be put back on floor it cannot leave: a stub is joined to the road beside it', () => {
  const p = playable(['... .', '..   ', '.R...']); // lane 4 of the first row leads nowhere
  const way = reachable(['SSSSS', ...p.rows, 'FFFFF']);
  expect([way.finish, way.traps]).toEqual([true, []]);
  expect(p.filled).toBeGreaterThan(0);
  expect(p.filled).toBeLessThan(5); // a join, not a rebuilt road
});
