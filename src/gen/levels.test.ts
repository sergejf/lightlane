import { bandOf, levelAt } from './levels';
import { rng, type Rng } from './rng';

test('same seed, same sequence; different seed, different sequence', () => {
  const take = (r: Rng) => Array.from({ length: 5 }, () => r.next());
  expect(take(rng(7))).toEqual(take(rng(7)));
  expect(take(rng(7))).not.toEqual(take(rng(8)));
});
test('int is inclusive and stays in range', () => {
  const r = rng(1);
  expect([...new Set(Array.from({ length: 200 }, () => r.int(2, 4)))].sort()).toEqual([2, 3, 4]);
});
test('level values at the three anchor points match the design table', () => {
  expect(levelAt(0)).toMatchObject({ gapMin: 1, gapMax: 2, gapCount: 3, longGapMax: 0, warnRows: 21, restRows: 20, minWidth: 3, narrowMax: 0, greenMin: 30, greenMax: 60, cyanMax: 20, cyanCount: 2, blueGap: 4, islandChain: 1, doors: 3, forks: 2 });
  expect(levelAt(0.5)).toMatchObject({ gapMax: 3, gapCount: 4, longGapMin: 6, longGapMax: 8, warnRows: 14, restRows: 12, minWidth: 2, narrowMax: 8, greenMin: 20, greenMax: 40, cyanMax: 40, blueGap: 5, islandChain: 3, doors: 2, forks: 3 });
  expect(levelAt(1)).toMatchObject({ gapMin: 3, gapMax: 3, gapCount: 5, longGapMax: 10, warnRows: 8, restRows: 6, minWidth: 1, narrowMax: 10, greenMin: 10, greenMax: 25, blueGap: 5, islandChain: 5, doors: 1, forks: 4 });
});
test('spacing shrinks steadily between anchors', () => {
  expect(levelAt(0.25).warnRows).toBeGreaterThan(levelAt(0.5).warnRows);
  expect(levelAt(0.75).restRows).toBeLessThan(levelAt(0.5).restRows);
});
test('safety limits step with the band instead of sliding', () => {
  expect(levelAt(0.3)).toMatchObject({ minWidth: 3, narrowMax: 0, longGapMax: 0, islandChain: 1, doors: 3 });
  expect(levelAt(0.4)).toMatchObject({ minWidth: 2, narrowMax: 8, doors: 2 });
});
test('difficulty is clamped and NaN counts as 0', () => {
  expect(levelAt(-3)).toEqual(levelAt(0)); expect(levelAt(9)).toEqual(levelAt(1)); expect(levelAt(NaN)).toEqual(levelAt(0));
});
test('bands', () => { expect([0, 0.33, 0.34, 0.66, 0.67, 1].map(bandOf)).toEqual(['low', 'low', 'medium', 'medium', 'high', 'high']); });
test('the share of green falls as a track gets harder', () => {
  expect([0, 0.25, 0.5, 0.75, 1].map(d => levelAt(d).greenShare)).toEqual([0.3, 0.25, 0.2, 0.16, 0.12]);
});
