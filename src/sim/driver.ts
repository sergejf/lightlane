import { stepBall } from './ball';
import type { Tuning } from './tuning';
import { DT, type Ball, type Game, type Input, type Rules, type SimEvent, type Track } from './types';

// The computer opponent. Each tick it tries every lane, with and without a jump, by running the
// real ball rules a little way ahead, and takes the best outcome. It always holds full throttle:
// braking only postpones a gap, and a slow ball cannot jump it.

const HORIZON = Math.round(1.2 / DT);
const HOLD = Math.round(0.33 / DT); // ticks a tried jump is held

const steerTo = (b: Ball, x: number): number => {
  const s = Math.max(-1, Math.min(1, (x - b.x) * 6));
  return b.reversed ? -s : s;
};

/** Tries one plan. `bad` is the tick at which it first fell or was thrown back (Infinity if it never did). */
function rollout(b0: Ball, track: Track, rules: Rules, T: Tuning, lane: number, jump: boolean, scratch: SimEvent[]): { score: number; bad: number } {
  const b = { ...b0 };
  let jumps = 0, bad = Infinity;
  // run past the horizon until the ball is back on the ground, so a jump is judged by where it lands
  for (let k = 0; k < HORIZON || (!b.grounded && k < HORIZON * 2); k++) {
    scratch.length = 0;
    stepBall(b, 0, track, { throttle: 1, steer: steerTo(b, lane + 0.5), jump: jump && k < HOLD }, rules, T, scratch);
    for (const e of scratch) {
      if (e.type === 'jump') jumps++;
      else if (e.type === 'throw') bad = Math.min(bad, k);
      // When every plan dies (a plan holds one lane, so "stay, then move" looks fatal), die latest: by then
      // a better plan has come into view. The bonus is tiny so that it never pays for a wasted jump.
      else if (e.type === 'fall') return { score: -1000 + k * 0.01 - jumps * 8, bad: Math.min(bad, k) };
    }
  }
  return { score: (b.z - b0.z) - jumps * 8 - (bad < Infinity ? 40 : 0) - Math.abs(lane + 0.5 - b0.x) * 0.3, bad };
}

export function driverInput(g: Game, i: number, T: Tuning): Input {
  const b = g.balls[i];
  if (b.dead > 0 || b.finishTime !== null) return { throttle: 0, steer: 0, jump: false };
  const scratch: SimEvent[] = [];
  const best = (jump: boolean) => {
    let top = { score: -Infinity, bad: Infinity, lane: Math.floor(b.x), jump };
    for (let lane = 0; lane < 5; lane++) {
      const r = rollout(b, g.track, g.rules, T, lane, jump, scratch);
      if (r.score > top.score) top = { ...r, lane, jump };
    }
    return top;
  };
  let pick = best(false);
  // Pressing jump is only worth trying when rolling on ends badly within one jump's flight;
  // from further away a jump just looks good because the trouble drops out of view.
  // In the air the same choice is whether to keep the button held.
  const flight = (2 * T.jumpV / T.gravity + 0.05) / DT; // ticks in the air for a full jump
  if (!b.grounded || pick.bad < flight) {
    const jumping = best(true);
    if (jumping.score > pick.score) pick = jumping;
  }
  return { throttle: 1, steer: steerTo(b, pick.lane + 0.5), jump: pick.jump };
}
