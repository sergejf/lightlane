import { ENDURANCE } from '../tracks/endurance';
import { TRACKS } from '../tracks/index';
import { createBot, EXPERT, LEVELS, type Skill } from './driver';
import { createGame, ended, stepGame } from './game';
import { parseTrack } from './track';
import { TUNING as T } from './tuning';
import type { Game, Mode, TrackDef } from './types';

// what each mode counts, pinned on whole runs of the seeded computer drivers

/** Plays a track to its end, or for so many steps, with one computer driver per ball. */
function play(mode: Mode, def: TrackDef, skills: Skill[], steps = Infinity): Game {
  const g = createGame(mode, parseTrack(def), 0, skills.length);
  const bots = skills.map((s, i) => createBot(s, i + 1));
  for (let n = 0; n < steps && !ended(g.phase); n++) stepGame(g, bots.map((bot, i) => bot(g, i, T)), T);
  return g;
}

test.each([
  [0, { score: 13209, clock: 25.683, ticks: 3038, jumps: 6 }],
  [5, { score: 19616, clock: 23.092, ticks: 4309, jumps: 7 }],
  [11, { score: 20337, clock: 17.758, ticks: 7229, jumps: 0 }],
])('arcade: the expert on track %i keeps its score, clock and jumps', (i, want) => {
  const g = play('arcade', TRACKS[i], [EXPERT]);
  expect({ score: Math.round(g.score), clock: +g.clock.toFixed(3), ticks: g.ticks, jumps: g.balls[0].jumpsLeft }).toEqual(want);
});
test('match: two rivals keep their times, and nothing is scored', () => {
  const g = play('match', TRACKS[0], [LEVELS[0], LEVELS[2]]);
  expect([...g.balls.map(b => +b.finishTime!.toFixed(3)), g.score]).toEqual([39.567, 32.742, 0]);
});
test('race: a minute of Endurance passes four checkpoints', () => {
  const g = play('race', ENDURANCE, [EXPERT], 120 * 60);
  expect([g.score, +g.clock.toFixed(2), g.nextCheck, g.balls[0].jumpsLeft]).toEqual([1107, 35.45, 4, 9]);
});
