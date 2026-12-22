import { mk } from './testkit';
import { parseTrack, roadOf, roadSpan, withZones } from './track';

const def = { name: 't', seconds: 30, rows: ['SSSSS', 'SSSSS', '..G..', '. B R', 'CPW..', 'FFFFF', 'FFFFF'] };

test('parses tiles by position', () => {
  const t = parseTrack(def);
  expect([t.length, t.startZ, t.finishZ]).toEqual([7, 2, 5]);
  expect(t.tileAt(2.5, 2.2)).toBe('fast');
  expect(t.tileAt(1.5, 3)).toBe('hole');
  expect([t.tileAt(0.5, 4), t.tileAt(1.5, 4), t.tileAt(2.5, 4)]).toEqual(['reverse', 'throw', 'warp']);
});
test('outside the grid', () => {
  const t = parseTrack(def);
  expect([t.tileAt(-0.1, 3), t.tileAt(5, 3), t.tileAt(2, -1), t.tileAt(2, 99)]).toEqual(['hole', 'hole', 'start', 'finish']);
});
test('rejects bad tracks with the row number', () => {
  expect(() => parseTrack({ ...def, rows: ['SSSSS', '....', 'FFFFF'] })).toThrow(/row 1/);
  expect(() => parseTrack({ ...def, rows: ['SSSSS', '..X..', 'FFFFF'] })).toThrow(/row 1/);
  expect(() => parseTrack({ ...def, rows: ['.....', 'FFFFF'] })).toThrow(/start/);
  expect(() => parseTrack({ ...def, rows: ['SSSSS', '.....'] })).toThrow(/finish/);
  expect(() => parseTrack({ ...def, seconds: 0 })).toThrow(/seconds/);
});
test('start and finish tiles only in their zones', () => {
  expect(() => parseTrack({ ...def, rows: ['SSSSS', '..S..', 'FFFFF'] })).toThrow(/row 1/);
  expect(() => parseTrack({ ...def, rows: ['SSSSS', 'FFFFF', '.....', 'FFFFF'] })).toThrow(/row 1/);
});
test('zones go on and come off again, however many rows they have', () => {
  const road = ['.....', '     ', '..G..'];
  expect(withZones(road)).toEqual(['SSSSS', 'SSSSS', 'SSSSS', ...road, 'FFFFF', 'FFFFF', 'FFFFF']);
  expect(roadOf(withZones(road))).toEqual(road);
  expect(roadSpan(['SSSSS', ...road, 'FFFFF', 'FFFFF'])).toEqual([1, 4]);
});
test('a gap is a row with no floor in any lane', () => {
  const t = mk(['.....', '     ', '    .']);
  expect([1, 2, 3, 4, 99].map(r => t.isGap(r))).toEqual([false, false, true, false, false]);
});
