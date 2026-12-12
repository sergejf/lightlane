import { readInput, releaseAll } from './input';

const pad = (x: number, y: number, a = false) => ({ axes: [x, y], buttons: [{ pressed: a }] });

test('keyboard', () => {
  expect(readInput(new Set(['KeyW', 'ArrowLeft', 'Space']), null)).toEqual({ throttle: 1, steer: -1, jump: true });
  expect(readInput(new Set(['ArrowDown', 'KeyD']), null)).toEqual({ throttle: -1, steer: 1, jump: false });
});
test('opposite keys cancel', () => {
  expect(readInput(new Set(['ArrowLeft', 'ArrowRight']), null).steer).toBe(0);
});
test('gamepad with a dead zone', () => {
  expect(readInput(new Set(), pad(0.1, -0.1))).toEqual({ throttle: 0, steer: 0, jump: false });
  expect(readInput(new Set(), pad(-1, -1, true))).toEqual({ throttle: 1, steer: -1, jump: true });
});
test('keyboard plus pad is clamped', () => {
  expect(readInput(new Set(['KeyD']), { axes: [1, 0], buttons: [] }).steer).toBe(1);
});
test('no gamepad is fine', () => {
  expect(readInput(new Set(), null)).toEqual({ throttle: 0, steer: 0, jump: false });
});
test('a pad with missing axes and buttons is fine', () => {
  expect(readInput(new Set(), { axes: [], buttons: [] })).toEqual({ throttle: 0, steer: 0, jump: false });
});
test('losing focus releases every held key', () => {
  const keys = new Set(['KeyW', 'ArrowLeft', 'Space']);
  releaseAll(keys);
  expect(readInput(keys, null)).toEqual({ throttle: 0, steer: 0, jump: false });
});
