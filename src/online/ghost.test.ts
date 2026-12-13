import { createGame, raceResult, stepGame } from '../sim/game';
import { createRecorder, encodeReplay, quantise } from '../sim/replay';
import { rep, T } from '../sim/testkit';
import { parseTrack } from '../sim/track';
import { createGhost } from './ghost';

const def = { name: 't', seconds: 30, rows: ['SSSSS', 'SSSSS', ...rep('.....', 60), 'FFFFF', 'FFFFF'] };
/** A run that idles in the start zone for a while, then drives; stops after `ticks`. */
function record(ticks = Infinity) {
  const g = createGame('race', parseTrack(def), 0, 1), rec = createRecorder();
  for (let n = 0; n < ticks && (g.phase === 'ready' || g.phase === 'running'); n++) {
    const i = quantise({ throttle: n < 40 ? -1 : 1, steer: 0, jump: false });
    rec.push(i); stepGame(g, [i], T);
  }
  return { bytes: encodeReplay(rec.spans()), result: raceResult(g), game: g };
}

test('a fresh ghost waits at the start line: its clock has just started', () => {
  const ghost = createGhost(def, record().bytes, T)!;
  expect(ghost.ball.z).toBeGreaterThanOrEqual(2);
  expect(ghost.ball.z).toBeLessThan(2.5);
});
test('following the clock tick by tick, the ghost repeats the recorded run and then stays where it ended', () => {
  const run = record(), ghost = createGhost(def, run.bytes, T)!;
  for (let t = 1; t < run.result.ticks; t++) ghost.follow(t);
  expect(ghost.ball.finishTime).toBeNull();
  ghost.follow(run.result.ticks);
  expect(ghost.ball.finishTime).toBe(run.game.balls[0].finishTime);
  const z = ghost.ball.z;
  ghost.follow(run.result.ticks + 500);
  expect(ghost.ball.z).toBe(z);
});
test('the ghost of a run that was cut short stops where the run stopped', () => {
  const run = record(400), ghost = createGhost(def, run.bytes, T)!;
  ghost.follow(2000);
  expect(ghost.ball.z).toBe(run.game.balls[0].z);
});
test.each([['garbage', new Uint8Array([1, 2, 3])], ['another simulation version', new Uint8Array([9, 10, 0, 16, 8])], ['nothing', new Uint8Array(0)]])('%s gives no ghost', (_n, bytes) => {
  expect(createGhost(def, bytes, T)).toBeNull();
});
test('a ghost for a track it does not fit gives no ghost', () => {
  expect(createGhost({ ...def, seconds: 1 }, new Uint8Array([1, ...Array.from({ length: 40 }, (_, k) => [255, 255, 16, 8][k % 4])]), T)).toBeNull(); // more ticks than the track allows
});
