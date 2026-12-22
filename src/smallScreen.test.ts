import { playsSmall, tooSmall } from './smallScreen';

test.each([[390, 844, true], [844, 390, true], [899, 800, true], [1400, 499, true], [900, 500, false], [1024, 768, false], [2576, 1429, false]])(
  'a window of %i by %i: too small is %s', (w, h, want) => expect(tooSmall(w, h)).toBe(want));
test('whether the visitor chose to play on a small screen; blocked storage counts as no', () => {
  const win = (getItem: () => string | null) => ({ sessionStorage: { getItem } }) as unknown as Window;
  const blocked = { get sessionStorage(): Storage { throw new Error('SecurityError'); } } as Window;
  expect([playsSmall(win(() => '1')), playsSmall(win(() => null)), playsSmall(blocked)]).toEqual([true, false, false]);
});
