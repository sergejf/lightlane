import { tooSmall } from './smallScreen';

test.each([[390, 844, true], [844, 390, true], [899, 800, true], [1400, 499, true], [900, 500, false], [1024, 768, false], [2576, 1429, false]])(
  'a window of %i by %i: too small is %s', (w, h, want) => expect(tooSmall(w, h)).toBe(want));
