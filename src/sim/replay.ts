import { createGame, raceResult, stepGame } from './game';
import { parseTrack } from './track';
import type { Tuning } from './tuning';
import type { Input, TrackDef } from './types';

/** Raised whenever the physics change: results, ghosts and track clocks made by another version cannot be replayed. */
export const SIM_VERSION = 1;

/** A stretch of ticks with the same input. throttle and steer are whole eighths, -8..8. */
export interface Span { count: number; throttle: number; steer: number; jump: boolean }

const eighths = (v: number) => Math.round(Math.max(-1, Math.min(1, v)) * 8) + 0; // + 0 turns -0 into 0

/** The input the simulation is given: each axis in eighths, so that what is recorded is exactly what was played. */
export const quantise = (i: Input): Input => ({ throttle: eighths(i.throttle) / 8, steer: eighths(i.steer) / 8, jump: i.jump });

/** Collects the inputs of a run, one push per tick, already quantised. */
export function createRecorder(): { push(i: Input): void; spans(): Span[] } {
  const spans: Span[] = [];
  return {
    push(i) {
      const throttle = eighths(i.throttle), steer = eighths(i.steer), last = spans[spans.length - 1];
      if (last && last.count < 65535 && last.throttle === throttle && last.steer === steer && last.jump === i.jump) last.count++;
      else spans.push({ count: 1, throttle, steer, jump: i.jump });
    },
    spans: () => spans,
  };
}

/** Byte 0 is the version; then 4 bytes per span: count (16 bits, low byte first), throttle + 8, (steer + 8) | 128 if jumping. */
export function encodeReplay(spans: Span[]): Uint8Array {
  const out = new Uint8Array(1 + 4 * spans.length);
  out[0] = SIM_VERSION;
  spans.forEach((s, k) => out.set([s.count & 255, s.count >> 8, s.throttle + 8, (s.steer + 8) | (s.jump ? 128 : 0)], 1 + 4 * k));
  return out;
}

/** Strict: anything that is not exactly a replay of at most maxTicks ticks throws Error('replay'). */
export function decodeReplay(bytes: Uint8Array, maxTicks: number): Span[] {
  const bad = () => new Error('replay');
  if (bytes.length < 5 || bytes[0] !== SIM_VERSION || (bytes.length - 1) % 4 !== 0) throw bad();
  const spans: Span[] = [];
  let total = 0;
  for (let at = 1; at < bytes.length; at += 4) {
    const count = bytes[at] | (bytes[at + 1] << 8), throttle = bytes[at + 2] - 8, steer = (bytes[at + 3] & 127) - 8;
    total += count;
    if (count < 1 || throttle > 8 || steer > 8 || total > maxTicks) throw bad();
    spans.push({ count, throttle, steer, jump: bytes[at + 3] >= 128 });
  }
  return spans;
}

/** The most ticks a run on this track can take: its whole clock, every checkpoint, and 30 s of grace for the start zone. */
export const maxTicks = (def: TrackDef): number =>
  120 * (def.seconds + (def.checkpoints ?? []).reduce((sum, c) => sum + c.seconds, 0) + 30);

/** Plays the spans on the track under the race rules. Stops when the race ends or the spans run out. */
export function runReplay(def: TrackDef, spans: Span[], T: Tuning): { rows: number; ticks: number; finished: boolean } {
  const g = createGame('race', parseTrack(def), 0, 1);
  for (const s of spans) {
    const input = [{ throttle: s.throttle / 8, steer: s.steer / 8, jump: s.jump }];
    for (let n = 0; n < s.count; n++) {
      if (g.phase !== 'ready' && g.phase !== 'running') return raceResult(g);
      stepGame(g, input, T);
    }
  }
  return raceResult(g);
}
