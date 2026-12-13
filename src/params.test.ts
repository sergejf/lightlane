import { parseParams, postable } from './params';

test('defaults', () => {
  expect(parseParams('', 12)).toEqual({ mode: null, track: 0, t: 0, autopilot: false, fps: false, tune: false, study: 0, seed: 1 });
});
test('each parameter', () => {
  expect(parseParams('?mode=race&track=3&autopilot=1&fps=1&tune=1', 12)).toEqual({ mode: 'race', track: 2, t: 0, autopilot: true, fps: true, tune: true, study: 0, seed: 1 });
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
test('practice and endurance are gone', () => { expect([parseParams('?mode=practice', 12).mode, parseParams('?mode=endurance', 12).mode]).toEqual([null, null]); });
test('t is the id of an online track: a whole number from 1, anything else is none', () => {
  const t = (v: string) => parseParams(`?t=${v}`, 12).t;
  expect([t('13'), t('1'), t('0'), t('-3'), t('abc'), t('2.9'), t('1e99')]).toEqual([13, 1, 0, 0, 0, 2, 0]);
});
test('study: a stretch factor from 1 to 8 and a seed; anything else is off', () => {
  expect(parseParams('?study=4&seed=7', 12)).toMatchObject({ study: 4, seed: 7 });
  expect(parseParams('?study=1', 12)).toMatchObject({ study: 1, seed: 1 });
  expect([parseParams('?study=0', 12).study, parseParams('?study=x', 12).study, parseParams('?study=99', 12).study, parseParams('?study=1&seed=-2', 12).seed]).toEqual([0, 0, 8, 1]);
});
test('a run is posted only if a person drove it with the real physics: never with tune or study, and autopilot only on the laptop', () => {
  const p = (q: string) => parseParams(q, 12);
  expect([postable(p(''), false), postable(p('?tune=1'), true), postable(p('?study=2'), true), postable(p('?autopilot=1'), false), postable(p('?autopilot=1'), true)])
    .toEqual([true, false, false, false, true]);
});
