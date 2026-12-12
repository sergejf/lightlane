import { advance } from './loop';
import { DT } from './sim/types';

test('steps at 120 Hz', () => {
  const r = advance(0, 1 / 60 + 1e-9);
  expect(r.steps).toBe(2);
  expect(r.acc).toBeCloseTo(0, 6);
});
test('keeps the remainder', () => {
  const r = advance(0, 0.01);
  expect(r.steps).toBe(1);
  expect(r.acc).toBeCloseTo(0.01 - DT, 6);
});
test('carries the remainder into the next frame', () => {
  expect(advance(DT * 0.75, DT * 0.5).steps).toBe(1);
});
test('clamps a long frame to 0.1 s', () => {
  expect(advance(0, 5).steps).toBe(12);
});
test('ignores a negative or NaN frame time', () => {
  expect(advance(0, -1)).toEqual({ steps: 0, acc: 0 });
  expect(advance(0, NaN)).toEqual({ steps: 0, acc: 0 });
});
