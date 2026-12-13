// If this fails, the physics changed. Before launch: update the numbers. After launch: raise SIM_VERSION (spec section 8).
import { createBot, EXPERT } from './driver';
import { createGame, stepGame } from './game';
import { createRecorder, decodeReplay, encodeReplay, maxTicks, quantise, runReplay, SIM_VERSION } from './replay';
import { parseTrack } from './track';
import { TUNING } from './tuning';
import { BUILTINS } from '../tracks/builtin';

/** The expert driver's run with its inputs rounded as a player's are, as the bytes a browser would post. */
function expertReplay(index: number): Uint8Array {
  const def = BUILTINS[index].def, g = createGame('race', parseTrack(def), 0, 1), bot = createBot(EXPERT), rec = createRecorder();
  while (g.phase === 'ready' || g.phase === 'running') {
    const input = quantise(bot(g, 0, TUNING));
    rec.push(input);
    stepGame(g, [input], TUNING);
  }
  return encodeReplay(rec.spans());
}

test('the simulation version is 1', () => expect(SIM_VERSION).toBe(1));
test.each([
  [0, 'First Light', { rows: 494, ticks: 3038, finished: true }],
  [11, 'Event Horizon', { rows: 994, ticks: 7229, finished: true }],
])('the recorded expert run of track %i (%s) still replays to the same result', (index, name, want) => {
  const def = BUILTINS[index].def;
  expect(def.name).toBe(name);
  expect(runReplay(def, decodeReplay(expertReplay(index), maxTicks(def)), TUNING)).toEqual(want);
});
