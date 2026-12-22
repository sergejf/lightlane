// The judge against known tracks. Run with `npm run test:tracks`.
import { roadOf } from '../sim/track';
import { BUILTINS } from './builtin';
import { pace } from './endurance';
import { judgeTrack } from './judge';

const body = (i: number) => roadOf(BUILTINS[i].def.rows);
test('the judge puts every built-in track in a band, and reports them', () => {
  const bands = BUILTINS.slice(0, 12).map((_, i) => { const v = judgeTrack(body(i)); return v.ok ? v.band : -1; });
  if (JSON.stringify(bands) !== JSON.stringify(BANDS)) throw new Error(JSON.stringify(bands));
});
// Measured, not wished for: with no clock the upload rule is kinder than the built-in split (tracks 5, 6 and 9 come out easy). Built-in tracks keep their own bands (design section 7).
const BANDS = [0, 0, 0, 0, 0, 0, 1, 1, 0, 2, 2, 2];
test('a 6000-row open road: 23 checkpoints and the long-track clock', () => {
  expect(judgeTrack(Array<string>(6000).fill('.....'))).toMatchObject({ ok: true, band: 0, checkpoints: 23, seconds: Math.round(250 / pace(0.17)) });
});
test('6000 rows of slow and swapped tiles are judged in under 20 s', () => {
  const t = Date.now();
  judgeTrack(Array<string>(6000).fill('RCRCR'));
  expect(Date.now() - t).toBeLessThan(20_000);
});
