import { parseTrack } from '../sim/track';
import { studyTrack } from './study';

const body = (rows: string[]) => rows.filter(r => r !== 'SSSSS' && r !== 'FFFFF');
// many seeds together, so the shares are those of the sampler and not of one draw
const sample = Array.from({ length: 60 }, (_, k) => body(studyTrack(1, k + 1).rows)).flat();
const share = (pred: (row: string) => boolean) => sample.filter(pred).length / sample.length;

test('it is a valid track of the measured length, the same for the same seed', () => {
  const t = studyTrack(1, 3);
  expect(() => parseTrack(t)).not.toThrow();
  expect(body(t.rows)).toHaveLength(74);
  expect(studyTrack(1, 3).rows).toEqual(t.rows);
  expect(studyTrack(1, 4).rows).not.toEqual(t.rows);
});
test('its make-up is close to the measured one', () => {
  const holes = sample.join('').split(' ').length - 1;
  expect(holes / (sample.length * 5)).toBeGreaterThan(0.08); // measured 0.12
  expect(holes / (sample.length * 5)).toBeLessThan(0.16);
  expect(share(r => !r.includes(' '))).toBeGreaterThan(0.55); // measured 0.66 full-width rows
  expect(share(r => !r.includes(' '))).toBeLessThan(0.77);
  expect(share(r => r === '     ')).toBeLessThan(0.03); // measured 0.013
  for (const [tile, measured] of [['G', 0.11], ['B', 0.12], ['R', 0.18], ['C', 0.21], ['P', 0.06]] as const) {
    expect(share(r => r.includes(tile))).toBeGreaterThan(measured * 0.6);
    expect(share(r => r.includes(tile))).toBeLessThan(measured * 1.5);
  }
});
test('stretch repeats every row that many times', () => {
  const one = body(studyTrack(1, 2).rows), four = body(studyTrack(4, 2).rows);
  expect(four).toHaveLength(one.length * 4);
  expect(four.filter((_, i) => i % 4 === 0)).toEqual(one);
});
