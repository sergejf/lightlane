import { jumpWarning } from './hud';

test('the player is warned at two jumps, at the last one and at none; a checkpoint ahead is good news worth telling', () => {
  expect([9, 3, 2, 1, 0].map(n => jumpWarning(n, false))).toEqual([null, null, '2 jumps left', 'Last jump!', 'No jumps left']);
  expect(jumpWarning(0, true)).toBe('No jumps left: 2 more at the next checkpoint');
});
