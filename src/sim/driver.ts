import { rng } from '../gen/rng';
import { stepBall } from './ball';
import type { Tuning } from './tuning';
import { DT, type Ball, type Game, type Input, type Rules, type SimEvent, type Track } from './types';

// The computer opponent. Each tick it tries every lane, with and without a jump, by running the
// real ball rules a little way ahead, and takes the best outcome. It always holds full throttle:
// braking only postpones a gap, and a slow ball cannot jump it.

/** How good a computer player is. */
export interface Skill {
  horizon: number; // seconds it looks ahead
  every: number; // seconds it sticks to a decision; 0 = decides each tick
  // human limits, for match opponents (all optional: without them the bot is a machine)
  react?: number; // seconds before it moves at the start and after a respawn
  lag?: number; // seconds between deciding and doing
  slip?: number; // a jump press comes up to this many seconds late, at random
  top?: number; // speed (rows/s) it eases off at, unless a gap is coming that may need more
}
export const EXPERT: Skill = { horizon: 1.2, every: 0 };
export const INTERMEDIATE: Skill = { horizon: 0.6, every: 0.3 };
export const BEGINNER: Skill = { horizon: 0.45, every: 0.45 };
/** Match opponents, level 1 to 5. The top one is the flawless expert. */
export const LEVELS: Skill[] = [
  { horizon: 0.8, every: 0.15, react: 0.7, lag: 0.08, slip: 0.08, top: 15 },
  { horizon: 0.9, every: 0.1, react: 0.6, lag: 0.06, slip: 0.06, top: 17 },
  { horizon: 1.0, every: 0, react: 0.5, lag: 0.02, slip: 0.04, top: 20 },
  { horizon: 1.1, every: 0, react: 0.4, lag: 0.02, slip: 0.02, top: 23 },
  EXPERT,
];
const HOLD = Math.round(0.33 / DT); // ticks a tried jump is held

const steerTo = (b: Ball, x: number): number => {
  const s = Math.max(-1, Math.min(1, (x - b.x) * 6));
  return b.reversed ? -s : s;
};

/** Tries one plan. `bad` is the tick at which it first fell or was thrown back (Infinity if it never did). */
function rollout(b0: Ball, track: Track, rules: Rules, T: Tuning, lane: number, jump: boolean, HORIZON: number, scratch: SimEvent[]): { score: number; bad: number } {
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

type Plan = { lane: number; jump: boolean };
const IDLE: Input = { throttle: 0, steer: 0, jump: false };
const out = (b: Ball) => b.dead > 0 || b.finishTime !== null;

/** The lane to aim for and whether to hold jump, by trying each. */
function decide(g: Game, i: number, T: Tuning, horizon: number): Plan {
  const b = g.balls[i], ticks = Math.round(horizon / DT);
  const scratch: SimEvent[] = [];
  const best = (jump: boolean) => {
    let top = { score: -Infinity, bad: Infinity, lane: Math.floor(b.x), jump };
    for (let lane = 0; lane < 5; lane++) {
      const r = rollout(b, g.track, g.rules, T, lane, jump, ticks, scratch);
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
  return pick;
}

/** The expert computer player. */
export function driverInput(g: Game, i: number, T: Tuning): Input {
  const b = g.balls[i];
  if (out(b)) return IDLE;
  const plan = decide(g, i, T, EXPERT.horizon);
  return { throttle: 1, steer: steerTo(b, plan.lane + 0.5), jump: plan.jump };
}

/** A gap across every lane lies within the next 45 rows: it may need all the speed there is. */
function gapAhead(b: Ball, track: Track): boolean {
  for (let z = Math.floor(b.z) + 1; z <= b.z + 45; z++) {
    if ([0, 1, 2, 3, 4].every(lane => track.tileAt(lane + 0.5, z) === 'hole')) return true;
  }
  return false;
}

/** A computer player of the given skill. It keeps its own state, so make one per ball and per run. */
export function createBot(skill: Skill, seed = 1): (g: Game, i: number, T: Tuning) => Input {
  const ticks = (s = 0) => Math.round(s / DT), r = rng(seed);
  let plan: Plan | null = null, wait = 0, tick = 0, idle = ticks(skill.react);
  let acting: Plan | null = null; // the plan its hands follow: the decided one, `lag` (and `slip`) later
  let queue: { at: number; plan: Plan }[] = [];
  return (g, i, T) => {
    const b = g.balls[i];
    if (out(b)) { plan = acting = null; queue = []; idle = ticks(skill.react); return IDLE; }
    if (idle > 0) { idle--; return IDLE; }
    if (!plan || --wait <= 0) {
      const pressed = plan?.jump ?? false;
      plan = decide(g, i, T, skill.horizon);
      wait = ticks(skill.every);
      queue.push({ at: tick + ticks(skill.lag) + (plan.jump && !pressed ? r.int(0, ticks(skill.slip)) : 0), plan });
    }
    while (queue.length && queue[0].at <= tick) acting = queue.shift()!.plan;
    tick++;
    if (!acting) return { throttle: 1, steer: 0, jump: false };
    const brake = skill.top !== undefined && b.grounded && b.speed > skill.top && !gapAhead(b, g.track);
    return { throttle: brake ? -1 : 1, steer: steerTo(b, acting.lane + 0.5), jump: acting.jump };
  };
}
