// The slow proof that the shipped tracks are playable: computer players of three skills drive each one.
// Run with `npm run test:tracks`. Thresholds: design, section 9.
import { bandOf } from '../gen/levels';
import { BEGINNER, EXPERT, INTERMEDIATE, LEVELS } from '../sim/driver';
import { createGame, stepGame } from '../sim/game';
import { parseTrack } from '../sim/track';
import { TUNING } from '../sim/tuning';
import { BUILTINS } from './builtin';
import { ENDURANCE } from './endurance';
import { difficultyOf } from './generated';
import { TRACKS } from './index';
import { allowanceFactor, runBots, expertRace } from './proof';

const all = TRACKS.map((def, i) => ({ name: def.name, def, d: difficultyOf(i), band: bandOf(difficultyOf(i)) }));
const of = (band: string) => all.filter(t => t.band === band);

test.each(all)('$name: the expert finishes in arcade with at most 7 jumps, and the allowance is its time times the level factor', ({ def, d, band }) => {
  const [run] = runBots(def, 'arcade', [EXPERT]);
  expect(run).toMatchObject({ finished: true });
  expect(run.jumps).toBeLessThanOrEqual(7);
  expect(run.falls).toBeLessThanOrEqual(band === 'high' ? 1 : 0);
  expect(Math.abs(def.seconds - run.time * allowanceFactor(d))).toBeLessThanOrEqual(1);
});
test.each(of('low'))('$name (low): the beginner bot finishes in time with at most 2 falls', ({ def }) => {
  const [run] = runBots(def, 'arcade', [BEGINNER]);
  expect(run.finished).toBe(true);
  expect(run.falls).toBeLessThanOrEqual(2);
});
test.each(of('medium'))('$name (medium): the intermediate bot finishes in time with at most 3 falls', ({ def }) => {
  const [run] = runBots(def, 'arcade', [INTERMEDIATE]);
  expect(run.finished).toBe(true);
  expect(run.falls).toBeLessThanOrEqual(3);
});
test.each(of('high'))('$name (high): hard enough that the intermediate bot falls at least 3 times', ({ def }) => {
  expect(runBots(def, 'arcade', [INTERMEDIATE])[0].falls).toBeGreaterThanOrEqual(3);
});
test.each(all)('$name: two experts racing both finish, with at most one fall between them', ({ def }) => {
  const [a, b] = runBots(def, 'match', [EXPERT, EXPERT]);
  expect([a.finished, b.finished]).toEqual([true, true]);
  expect(a.falls + b.falls).toBeLessThanOrEqual(1);
});

test('endurance: the expert reaches the end under the race rules', () => {
  expect(runBots(ENDURANCE, 'race', [EXPERT])[0]).toMatchObject({ finished: true, falls: 0 });
});
test('endurance: a player who never speeds up misses the first deadline', () => {
  const g = createGame('race', parseTrack(ENDURANCE), 0, 1);
  for (let n = 0; n < 120 * 60 && g.phase !== 'over'; n++) stepGame(g, [{ throttle: 0, steer: 0, jump: false }], TUNING);
  expect([g.phase, g.score < 250]).toEqual(['over', true]);
});

test('match opponents: every level finishes every track, and each level is slower overall than the one above', () => {
  const totals = LEVELS.map(level => TRACKS.reduce((sum, def) => {
    const [run] = runBots(def, 'match', [level]);
    expect(run.finished).toBe(true);
    return sum + run.time;
  }, 0));
  for (let k = 0; k < 4; k++) expect(totals[k]).toBeGreaterThan(totals[k + 1] * 1.03);
  expect(totals[0] / totals[4]).toBeGreaterThan(1.25); // the weakest is at least a quarter slower than the expert
  expect(totals[0] / totals[4]).toBeLessThan(1.5);
}, 120000);

test('built-in race tracks: the expert finishes each in exactly its pinned time', () => {
  expect(BUILTINS.map(b => expertRace(b.def))).toEqual(BUILTINS.map(b => { const t = parseTrack(b.def); return { rows: t.finishZ - t.startZ, ticks: b.expertTicks, finished: true }; }));
}, 120000);
