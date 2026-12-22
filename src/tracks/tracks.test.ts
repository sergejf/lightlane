import { parseTrack } from '../sim/track';
import { checkTrack, reachable } from '../gen/check';
import { shaped } from '../gen/generate';
import { bandOf } from '../gen/levels';
import { difficultyOf, SPECS } from './generated';
import { ENDURANCE, enduranceDifficulty } from './endurance';
import { difficultyNow, TRACKS } from './index';
import { createGame } from '../sim/game';
import { hashRows } from './proof';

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
test('allowances are 40 to 120 seconds', () => {
  for (const t of TRACKS) { expect(t.seconds).toBeGreaterThanOrEqual(40); expect(t.seconds).toBeLessThanOrEqual(120); }
});
test('4 low, 4 medium, 4 high, each longer than the one before', () => {
  expect(SPECS.map((_, i) => bandOf(difficultyOf(i)))).toEqual([...Array(4).fill('low'), ...Array(4).fill('medium'), ...Array(4).fill('high')]);
  TRACKS.forEach((t, i) => { if (i) expect(t.rows.length).toBeGreaterThan(TRACKS[i - 1].rows.length); });
});
test.each(TRACKS.map((t, i) => [t.name, t, i] as const))('%s obeys the rules, can be finished from anywhere, and is the track that was proven', (_, def, i) => {
  expect(checkTrack(def.rows, shaped(difficultyOf(i)))).toEqual([]);
  expect(reachable(def.rows)).toEqual({ finish: true, deadEnds: [], traps: [] });
  expect(hashRows(def.rows)).toBe(SPECS[i].hash);
});
test('tile types are introduced in order', () => {
  [...'BRCPW'].forEach((ch, k) => {
    for (let i = 0; i <= k; i++) expect([ch, i, uses(i, ch)]).toEqual([ch, i, false]);
    expect([ch, uses(k + 1, ch)]).toEqual([ch, true]);
  });
});
test('track 1 teaches the controls', () => { expect(TRACKS[0].hints!.length).toBeGreaterThanOrEqual(4); });
test('First Light keeps its five hints where they are, and no other track has any', () => {
  expect(TRACKS[0].hints).toEqual([
    { row: 3, text: 'Hold ↑ to speed up' }, { row: 12, text: '← → to steer' }, { row: 29, text: 'Stay on green to keep accelerating' },
    { row: 168, text: 'This green ends in a hole: steer off it, or jump with Space' }, { row: 409, text: 'Space to jump the gap' }]);
  expect([...TRACKS.slice(1), ENDURANCE].flatMap(t => t.hints)).toEqual([]);
});
test.each(each)('track %i has a green lane of at least 10 rows', (_, def) => {
  const run = [0, 1, 2, 3, 4].some(lane => def.rows.map(r => (r[lane] === 'G' ? 'G' : ' ')).join('').includes('G'.repeat(10)));
  expect(run).toBe(true);
});

test('the endurance track is the proven one, obeys the rules along its rising difficulty, and has a deadline every 250 rows', () => {
  expect(hashRows(ENDURANCE.rows)).toBe('3be7172e');
  expect(ENDURANCE.rows).toHaveLength(6000);
  expect(checkTrack(ENDURANCE.rows, enduranceDifficulty)).toEqual([]);
  expect(reachable(ENDURANCE.rows)).toEqual({ finish: true, deadEnds: [], traps: [] });
  const cps = parseTrack(ENDURANCE).checkpoints;
  expect(cps).toHaveLength(23);
  expect(cps.map(c => c.row)).toEqual(cps.map((_, k) => 3 + 250 * (k + 1)));
  expect([cps[0].seconds, cps[22].seconds]).toEqual([27, 21]); // the pace asked for rises
});

describe('difficulty of the moment (drives the music)', () => {
  test('a track has one level throughout', () => {
    expect(difficultyNow(createGame('practice', parseTrack(TRACKS[0]), 0, 1))).toBe(0);
    expect(difficultyNow(createGame('arcade', parseTrack(TRACKS[11]), 11, 1))).toBe(1);
  });
});
