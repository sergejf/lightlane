import { parseParams } from './params';

test('defaults', () => {
  expect(parseParams('', 12)).toEqual({ mode: null, track: 0, autopilot: false, fps: false, tune: false, study: 0, seed: 1 });
});
test('each parameter', () => {
  expect(parseParams('?mode=practice&track=3&autopilot=1&fps=1&tune=1', 12)).toEqual({ mode: 'practice', track: 2, autopilot: true, fps: true, tune: true, study: 0, seed: 1 });
  expect(parseParams('?mode=arcade', 12).mode).toBe('arcade');
  expect(parseParams('?mode=match', 12).mode).toBe('match');
});
test('track is 1-based and clamped to the tracks that exist', () => {
  const track = (v: string) => parseParams(`?track=${v}`, 12).track;
  expect([track('1'), track('12'), track('13'), track('0'), track('-4'), track('abc'), track('2.7')]).toEqual([0, 11, 11, 0, 0, 0, 1]);
});
test('an unknown mode is ignored', () => {
  expect(parseParams('?mode=turbo', 12).mode).toBeNull();
});
test('flags are off unless set to 1', () => {
  expect(parseParams('?autopilot=0&fps=no', 12)).toMatchObject({ autopilot: false, fps: false });
});
test('endurance can be started from the URL', () => { expect(parseParams('?mode=endurance', 12).mode).toBe('endurance'); });
test('study: a stretch factor from 1 to 8 and a seed; anything else is off', () => {
  expect(parseParams('?study=4&seed=7', 12)).toMatchObject({ study: 4, seed: 7 });
  expect(parseParams('?study=1', 12)).toMatchObject({ study: 1, seed: 1 });
  expect([parseParams('?study=0', 12).study, parseParams('?study=x', 12).study, parseParams('?study=99', 12).study, parseParams('?study=1&seed=-2', 12).seed]).toEqual([0, 0, 8, 1]);
});
