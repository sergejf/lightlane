import { createGame, raceResult, stepGame } from './game';
import { createRecorder, decodeReplay, encodeReplay, maxTicks, quantise, runReplay } from './replay';
import { rep, T } from './testkit';
import { parseTrack } from './track';

const def = { name: 't', seconds: 30, rows: ['SSSSS', 'SSSSS', ...rep('.....', 60), 'FFFFF', 'FFFFF'] };

test('a recorded run replays to the same result', () => {
  const g = createGame('race', parseTrack(def), 0, 1), rec = createRecorder();
  for (let n = 0; g.phase === 'ready' || g.phase === 'running'; n++) {
    const i = quantise({ throttle: 1, steer: Math.sin(n / 40) * 0.37, jump: n % 200 < 20 });
    rec.push(i); stepGame(g, [i], T);
  }
  const spans = decodeReplay(encodeReplay(rec.spans()), maxTicks(def));
  expect(raceResult(g).rows).toBeGreaterThan(10);
  expect(runReplay(def, spans, T)).toEqual(raceResult(g));
});
test('quantise gives whole eighths within -1..1', () => {
  expect(quantise({ throttle: 5, steer: -0.3, jump: true })).toEqual({ throttle: 1, steer: -0.25, jump: true });
});
test('steady keys make one span per change', () => {
  const rec = createRecorder();
  for (let n = 0; n < 300; n++) rec.push({ throttle: 1, steer: 0, jump: false });
  for (let n = 0; n < 10; n++) rec.push({ throttle: 1, steer: -1, jump: true });
  expect(rec.spans()).toEqual([{ count: 300, throttle: 8, steer: 0, jump: false }, { count: 10, throttle: 8, steer: -8, jump: true }]);
});
test('a hold longer than one span can count is split, and survives encoding', () => {
  const rec = createRecorder();
  for (let n = 0; n < 70000; n++) rec.push({ throttle: 0, steer: 0, jump: false });
  const back = decodeReplay(encodeReplay(rec.spans()), 70000);
  expect(back.map(s => s.count)).toEqual([65535, 4465]);
});
test.each([
  ['empty', new Uint8Array(0)], ['wrong version', new Uint8Array([9, 1, 0, 8, 8])], ['cut short', new Uint8Array([1, 1, 0, 8])],
  ['zero count', new Uint8Array([1, 0, 0, 8, 8])], ['throttle out of range', new Uint8Array([1, 1, 0, 17, 8])], ['steer out of range', new Uint8Array([1, 1, 0, 8, 17])],
])('decodeReplay refuses %s', (_n, bytes) => { expect(() => decodeReplay(bytes, 1000)).toThrow('replay'); });
test('decodeReplay refuses more ticks than allowed', () => {
  expect(() => decodeReplay(new Uint8Array([1, 255, 255, 8, 8, 255, 255, 8, 8]), 100000)).toThrow('replay');
});
test('maxTicks counts the start clock, every checkpoint and 30 s of grace', () => {
  expect(maxTicks({ ...def, checkpoints: [{ row: 20, seconds: 6 }] })).toBe(120 * 66);
});
test('a replay that stops early gives the rows reached so far', () => {
  const r = runReplay(def, [{ count: 240, throttle: 8, steer: 0, jump: false }], T);
  expect([r.finished, r.rows > 0, r.rows < 60]).toEqual([false, true, true]);
});
