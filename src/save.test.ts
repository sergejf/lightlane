import { nextOpponent, DEFAULTS, loadSave, storeSave, type Save } from './save';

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
  const stored = { v: 1, reached: 'x', bestScore: 500, volume: 9, bestTimes: null, music: 'yes', reducedMotion: 3 };
  expect(loadSave(mem(JSON.stringify(stored)))).toEqual({ ...DEFAULTS, bestScore: 500 });
});
test('reached must be a track index', () => {
  const reached = (v: unknown) => loadSave(mem(JSON.stringify({ reached: v }))).reached;
  expect([reached(5), reached(11), reached(12), reached(-1), reached(2.5)]).toEqual([5, 11, 0, 0, 0]);
});
test('best times keep only sane entries', () => {
  const stored = { v: 2, bestTimes: { 0: 21.5, 3: 'fast', 99: 10, 4: -2, 5: 30 } };
  expect(loadSave(mem(JSON.stringify(stored))).bestTimes).toEqual({ 0: 21.5, 5: 30 });
});
test('round trip', () => {
  const box = new Map<string, string>();
  const storage = { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => { box.set(k, v); } };
  const save: Save = { v: 2, reached: 4, bestTimes: { 0: 20.25, 3: 31 }, bestScore: 12345, bestDistance: 2750, opponent: 4, volume: 0.4, music: false, muted: true, reducedMotion: true };
  storeSave(storage, save);
  expect(loadSave(storage)).toEqual(save);
});
test('storeSave does not throw when storage does or is missing', () => {
  expect(() => storeSave({ setItem: () => { throw new Error('full'); } }, DEFAULTS)).not.toThrow();
  expect(() => storeSave(null, DEFAULTS)).not.toThrow();
});
test('loadSave returns a fresh object each time', () => {
  const a = loadSave(null);
  a.bestTimes[0] = 1;
  expect(loadSave(null).bestTimes).toEqual({});
});
test('best endurance distance is kept, and nonsense is dropped', () => {
  const best = (v: unknown) => loadSave(mem(JSON.stringify({ bestDistance: v }))).bestDistance;
  expect([best(1234), best(-5), best('far'), best(undefined)]).toEqual([1234, 0, 0, 0]);
});
test('best times saved before the tracks were replaced are dropped; the rest of an old save is kept', () => {
  const old = { v: 1, reached: 4, bestTimes: { 0: 21.5 }, bestScore: 900, volume: 0.4 };
  expect(loadSave(mem(JSON.stringify(old)))).toMatchObject({ v: 2, reached: 4, bestTimes: {}, bestScore: 900, volume: 0.4 });
  expect(loadSave(mem(JSON.stringify({ ...old, v: 2 }))).bestTimes).toEqual({ 0: 21.5 });
});
test('opponent level: 1 to 5, starts in the middle, bad values fall back', () => {
  expect(loadSave(mem('{}')).opponent).toBe(3);
  expect(loadSave(mem(JSON.stringify({ opponent: 5 }))).opponent).toBe(5);
  for (const bad of [0, 6, 2.5, '4', null]) expect(loadSave(mem(JSON.stringify({ opponent: bad }))).opponent).toBe(3);
});
test('the opponent gets one level harder after a win, one easier after a loss, and stays within 1 to 5', () => {
  expect(nextOpponent(3, 0)).toBe(4);
  expect(nextOpponent(3, 1)).toBe(2);
  expect(nextOpponent(3, -1)).toBe(3);
  expect(nextOpponent(5, 0)).toBe(5);
  expect(nextOpponent(1, 1)).toBe(1);
});
