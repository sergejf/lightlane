import { plainRun, raceRun, type Run } from './run';
import { createBot, EXPERT } from './sim/driver';
import { createGame, ended, raceResult } from './sim/game';
import { decodeReplay, maxTicks, runReplay, SIM_VERSION } from './sim/replay';
import { parseTrack } from './sim/track';
import { TUNING } from './sim/tuning';
import type { TrackDef } from './sim/types';
import { TRACKS } from './tracks/index';

const first = TRACKS[0];
const rep = (row: string, n: number) => Array<string>(n).fill(row);
const gapDef: TrackDef = { name: 'gap', seconds: 20, rows: [...rep('SSSSS', 3), ...rep('.....', 20), ...rep('     ', 3), ...rep('.....', 20), ...rep('FFFFF', 3)] };
const race = (def: TrackDef, record: Uint8Array | null = null) => raceRun({ def, track: parseTrack(def), level: 0, record }, TUNING);
/** The expert drives it to its end; its input is not rounded beforehand, as a gamepad's is not. */
function drive<R extends Run>(run: R, each = () => {}): R {
  const bot = createBot(EXPERT);
  while (!ended(run.game.phase)) { run.step(bot(run.game, 0, TUNING)); each(); }
  return run;
}
function straightOn(def: TrackDef) {
  const run = race(def);
  while (!ended(run.game.phase)) run.step({ throttle: 1, steer: 0, jump: false });
  return run;
}

test('what is recorded is what was played', () => {
  const r = drive(race(first));
  expect(raceResult(r.game)).toEqual({ rows: 494, ticks: 3038, finished: true });
  expect(runReplay(first, decodeReplay(r.replay(), maxTicks(first)), TUNING)).toEqual(raceResult(r.game));
});
test('falls are noted by row, forty at most', () => {
  expect(straightOn(gapDef).falls).toEqual(Array(7).fill(20));
  expect(straightOn({ ...gapDef, seconds: 200 }).falls).toHaveLength(40);
});
test('the ghost of the same run stays level with it', () => {
  const run = race(first, drive(race(first)).replay());
  let level = 0;
  drive(run, () => { if (run.game.phase === 'running') { expect(run.ghost!.z).toBe(run.game.balls[0].z); level++; } });
  expect(level).toBeGreaterThan(3000);
});
test('a second run starts empty', () => {
  const one = race(gapDef);
  for (let n = 0; n < 400; n++) one.step({ throttle: 1, steer: 0, jump: false });
  expect([one.falls.length > 0, one.replay().length > 1]).toEqual([true, true]);
  const two = race(gapDef);
  expect([...two.falls]).toEqual([]);
  expect([...two.replay()]).toEqual([SIM_VERSION]);
});
test('a plain run has no ghost', () => {
  expect(plainRun(createGame('practice', parseTrack(first), 0, 1), 0, TUNING).ghost).toBeUndefined();
});
