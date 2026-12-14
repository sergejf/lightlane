import { DEFAULTS, loadSave, storeSave, type Save, soundHint } from './save';

const mem = (v: string | null) => ({ getItem: () => v });

test('defaults when nothing is stored', () => { expect(loadSave(mem(null))).toEqual(DEFAULTS); });
test('defaults when storage is unavailable', () => { expect(loadSave(null)).toEqual(DEFAULTS); });
test('defaults when storage throws', () => {
  expect(loadSave({ getItem: () => { throw new Error('denied'); } })).toEqual(DEFAULTS);
});
test('defaults for corrupt JSON', () => { expect(loadSave(mem('{oops'))).toEqual(DEFAULTS); });
test('defaults for JSON that is not an object', () => {
  expect(loadSave(mem('null'))).toEqual(DEFAULTS);
  expect(loadSave(mem('[1,2]'))).toEqual(DEFAULTS);
  expect(loadSave(mem('"hi"'))).toEqual(DEFAULTS);
});
test('wrong shapes fall back field by field', () => {
  const stored = { v: 1, reached: 'x', bestScore: 500, volume: 9, bestTimes: { 0: 21.5 }, bestDistance: 40, music: 'yes', reducedMotion: 3 };
  expect(loadSave(mem(JSON.stringify(stored)))).toEqual({ ...DEFAULTS, bestScore: 500 });
});
test('reached must be a track index', () => {
  const reached = (v: unknown) => loadSave(mem(JSON.stringify({ reached: v }))).reached;
  expect([reached(5), reached(11), reached(12), reached(-1), reached(2.5)]).toEqual([5, 11, 0, 0, 0]);
});
test('round trip', () => {
  const box = new Map<string, string>();
  const storage = { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => { box.set(k, v); } };
  const save: Save = { v: 2, reached: 4, bestScore: 12345, opponent: 4, vs: [[1, 0], [0, 0], [3, 2], [0, 7], [0, 0]], volume: 0.4, music: false, sounds: false, muted: true, soundAsked: true, reducedMotion: true };
  storeSave(storage, save);
  expect(loadSave(storage)).toEqual(save);
});
test('storeSave does not throw when storage does or is missing', () => {
  expect(() => storeSave({ setItem: () => { throw new Error('full'); } }, DEFAULTS)).not.toThrow();
  expect(() => storeSave(null, DEFAULTS)).not.toThrow();
});
test('opponent level: 1 to 5, starts in the middle, bad values fall back', () => {
  expect(loadSave(mem('{}')).opponent).toBe(3);
  expect(loadSave(mem(JSON.stringify({ opponent: 5 }))).opponent).toBe(5);
  for (const bad of [0, 6, 2.5, '4', null]) expect(loadSave(mem(JSON.stringify({ opponent: bad }))).opponent).toBe(3);
});
test('the record against each rival: five pairs of wins and losses, all zero to start, anything odd is forgotten', () => {
  const none = [[0, 0], [0, 0], [0, 0], [0, 0], [0, 0]];
  expect(loadSave(mem('{}')).vs).toEqual(none);
  const kept = [[1, 0], [0, 0], [3, 2], [0, 7], [0, 0]];
  expect(loadSave(mem(JSON.stringify({ vs: kept }))).vs).toEqual(kept);
  for (const bad of [null, 'x', [[1, 0]], [[1, 0], [0, 0], [3, 2], [0, -7], [0, 0]], [[1, 0], [0, 0], [3, 2], [0, 1.5], [0, 0]], [1, 2, 3, 4, 5]]) expect(loadSave(mem(JSON.stringify({ vs: bad }))).vs).toEqual(none);
  expect(loadSave(mem('{}')).vs).not.toBe(DEFAULTS.vs); // a fresh copy: playing must not write into the defaults
});
test('music is off until the player turns it on', () => { expect(loadSave(null).music).toBe(false); });
test('sound effects are off until the player turns them on, and the choice is kept', () => {
  expect(loadSave(null).sounds).toBe(false);
  expect(loadSave(mem(JSON.stringify({ sounds: true }))).sounds).toBe(true);
  expect(loadSave(mem(JSON.stringify({ sounds: 'yes' }))).sounds).toBe(false);
});
test('the sound hint is for a silent game whose player has not yet said what they want', () => {
  expect(soundHint(loadSave(null))).toBe(true);
  expect(soundHint({ ...DEFAULTS, music: true })).toBe(false);
  expect(soundHint({ ...DEFAULTS, sounds: true })).toBe(false);
  expect(soundHint(loadSave(mem(JSON.stringify({ soundAsked: true }))))).toBe(false);
  expect(loadSave(mem(JSON.stringify({ soundAsked: 1 }))).soundAsked).toBe(false);
});
