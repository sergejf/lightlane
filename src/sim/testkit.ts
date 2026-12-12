// Test helpers only: not imported by game code.
import { stepBall } from './ball';
import { parseTrack } from './track';
import { TUNING } from './tuning';
import { DT, type Ball, type Input, type Rules, type SimEvent, type Track } from './types';

export const T = TUNING;
export const free: Rules = { limitedJumps: false, warp: false, countdown: false, limit: 99 };
export const limited: Rules = { limitedJumps: true, warp: true, countdown: true, limit: 0 };
export const idle: Input = { throttle: 0, steer: 0, jump: false };
export const go: Input = { throttle: 1, steer: 0, jump: false };
export const rep = (row: string, n: number): string[] => Array<string>(n).fill(row);
/** Track with 2 start rows, the given body, 2 finish rows. Body row i is at z = 2 + i. */
export const mk = (body: string[], seconds = 30): Track =>
  parseTrack({ name: 't', seconds, rows: ['SSSSS', 'SSSSS', ...body, 'FFFFF', 'FFFFF'] });
export const flat = mk(rep('.....', 60));

export function run(b: Ball, track: Track, input: Input, seconds: number, rules: Rules = free): SimEvent[] {
  const events: SimEvent[] = [];
  for (let n = Math.round(seconds / DT); n > 0; n--) stepBall(b, 0, track, input, rules, T, events);
  return events;
}
/** Steps until an event of the given type appears (inclusive). Throws after maxSeconds. */
export function until(b: Ball, track: Track, input: Input, type: SimEvent['type'], rules: Rules = free, maxSeconds = 20): SimEvent[] {
  const events: SimEvent[] = [];
  for (let n = Math.round(maxSeconds / DT); n > 0; n--) {
    stepBall(b, 0, track, input, rules, T, events);
    if (events.some(e => e.type === type)) return events;
  }
  throw new Error(`no "${type}" event within ${maxSeconds} s`);
}
export const has = (events: SimEvent[], type: SimEvent['type']) => events.filter(e => e.type === type).length;
