import type { SimEvent } from '../sim/types';
import { feedbackFor, type Feedback } from './feedback';

const visible = (f: Feedback) => f.ring > 0 || f.sparks > 0 || f.pulse > 0 || f.tint !== null || f.flash > 0 || f.shatter || f.streak;
const TYPES = ['jump', 'land', 'fast', 'slow', 'bounce', 'reverse', 'throw', 'warp', 'fall', 'respawn', 'contact', 'finish', 'tick', 'timeout'] as const;
const ev = (type: SimEvent['type'], impact = 1): SimEvent => ({ type, ball: 0, impact });

test.each(TYPES)('%s has visible feedback', type => {
  expect(visible(feedbackFor(ev(type), false))).toBe(true);
});
test('landing scales with impact', () => {
  const hard = feedbackFor(ev('land', 1), false), soft = feedbackFor(ev('land', 0.2), false);
  expect(hard.ring).toBeGreaterThan(soft.ring);
  expect(hard.sparks).toBeGreaterThan(soft.sparks);
  expect(hard.shake).toBeGreaterThan(soft.shake);
});
test('a landing without an impact value is a soft landing, not NaN', () => {
  const f = feedbackFor({ type: 'land', ball: 0 }, false);
  expect([f.ring, f.sparks, f.shake].every(Number.isFinite)).toBe(true);
});
test.each([...TYPES, 'warpEnd'] as const)('reduced motion removes flash, shake and streaks from %s', type => {
  const f = feedbackFor(ev(type), true);
  expect([f.flash, f.shake, f.streak]).toEqual([0, 0, false]);
});
test('reduced motion keeps feedback that is not motion', () => {
  expect(feedbackFor(ev('fall'), true).shatter).toBe(true);
  expect(feedbackFor(ev('land'), true).ring).toBeGreaterThan(0);
  expect(feedbackFor(ev('slow'), true).tint).not.toBeNull();
});
test('every event still has visible feedback with reduced motion', () => {
  for (const type of TYPES) expect(visible(feedbackFor(ev(type), true))).toBe(true);
});
test('the table holds every exception: a softer green, a faint and single cyan flash, and what only the HUD shows', () => {
  const f = (type: SimEvent['type']) => feedbackFor(ev(type), false);
  expect([f('fast').pulse, f('slow').pulse, f('jump').pulse]).toEqual([0.75, 1, 0]);
  expect([f('reverse').tintStrength, f('reverse').tintOnce, f('slow').tintStrength, f('slow').tintOnce]).toEqual([0.165, true, 0.22, false]);
  expect(['tick', 'timeout', 'nojump', 'stranded'].map(t => f(t as SimEvent['type']).hudOnly)).toEqual([true, true, true, false]);
});
