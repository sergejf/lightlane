import { driverInput } from '../sim/driver';
import { createGame, stepGame } from '../sim/game';
import { parseTrack } from '../sim/track';
import { TUNING } from '../sim/tuning';
import { TRACKS } from './index';

const BANNED = ['easy going', 'wolly jumper', 'woolly jumper', 'get in lane', 'meet the cyan zone', 'jumps galore', 'change lane now',
  'return of the cyan zone', 'meet the nasty zone', 'bouncy bouncy', 'look where youre going', 'revenge of the cyan zone', 'keep on moving',
  'patchwork quilt', 'keep on hopping', 'return of the nasty zone', 'combination one', 'totally random', 'multicolour mania',
  'follow the signs', 'cyan strikes again', 'the last course', 'trailblazer'];
const uses = (i: number, ch: string) => TRACKS[i].rows.some(r => r.includes(ch));
const each = TRACKS.map((t, i) => [i + 1, t] as const);

test('there are 12 tracks and all parse', () => { expect(TRACKS).toHaveLength(12); TRACKS.forEach(parseTrack); });
test('names are unique and original', () => {
  const names = TRACKS.map(t => t.name.toLowerCase().replace(/[^a-z ]/g, ''));
  expect(new Set(names).size).toBe(12);
  for (const n of names) expect(BANNED).not.toContain(n);
});
test('allowances are 25 to 50 seconds', () => {
  for (const t of TRACKS) { expect(t.seconds).toBeGreaterThanOrEqual(25); expect(t.seconds).toBeLessThanOrEqual(50); }
});
test('tile types are introduced in order', () => {
  [...'BRCPW'].forEach((ch, k) => {
    for (let i = 0; i <= k; i++) expect([ch, i, uses(i, ch)]).toEqual([ch, i, false]);
    expect([ch, uses(k + 1, ch)]).toEqual([ch, true]);
  });
});
test('track 1 teaches the controls', () => { expect(TRACKS[0].hints!.length).toBeGreaterThanOrEqual(4); });
test.each(each)('track %i: the driver finishes within its own allowance in arcade rules', (_, def) => {
  const g = createGame('arcade', parseTrack(def), 0, 1);
  for (let n = 0; n < 120 * 60 && g.phase !== 'finished' && g.phase !== 'over'; n++) stepGame(g, [driverInput(g, 0, TUNING)], TUNING);
  expect(g.phase).toBe('finished');
});
test.each(each)('track %i has a green lane of at least 10 rows', (_, def) => {
  const run = [0, 1, 2, 3, 4].some(lane => def.rows.map(r => (r[lane] === 'G' ? 'G' : ' ')).join('').includes('G'.repeat(10)));
  expect(run).toBe(true);
});
