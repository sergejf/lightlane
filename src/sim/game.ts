import { launches, newBall, respawnSpot, stepBall } from './ball';
import { collideBalls } from './collide';
import type { Tuning } from './tuning';
import { DT, type Ball, type Game, type Goal, type Input, type Mode, type Rules, type Track } from './types';

const IDLE: Input = { throttle: 0, steer: 0, jump: false };

export function rulesFor(mode: Mode): Rules {
  return mode === 'arcade' || mode === 'race'
    ? { limitedJumps: true, warp: true, countdown: true, limit: 0 }
    : { limitedJumps: false, warp: true, countdown: false, limit: 99 };
}

const GOALS: Record<Mode, Goal> = {
  arcade: { score: 'points', checkpoints: false },
  race: { score: 'rows', checkpoints: true },
  match: { score: 'none', checkpoints: false },
  practice: { score: 'none', checkpoints: false },
};

/** The most time the clock can hold, so a fast start cannot buy a slow finish. */
const MAX_CLOCK = 40;

export interface Carry { clock: number; jumps: number; score: number }

export function createGame(mode: Mode, track: Track, trackIndex: number, ballCount: number, carry?: Carry): Game {
  const rules = rulesFor(mode);
  const jumps = rules.limitedJumps ? Math.min(9, 7 + (carry?.jumps ?? 0)) : Infinity;
  const lanes = ballCount === 1 ? [2] : [1, 3];
  return {
    mode, rules, goal: GOALS[mode], track, trackIndex,
    balls: lanes.map(lane => newBall(track, lane, jumps)),
    clock: rules.countdown ? (carry?.clock ?? 0) + track.seconds : 0,
    score: carry?.score ?? 0,
    maxRow: track.startZ - 1,
    nextCheck: 0,
    elapsed: 0, ticks: 0, reachedAt: 0,
    phase: 'ready', stranded: false,
    events: [],
  };
}

const LANES = [0, 1, 2, 3, 4];
/**
 * No jumps left and nothing but jumping would get the ball on: a gap across all five lanes is within two rows ahead
 * (or the ball just fell into it), and from where a fall would put it back there is no tile to launch it and no
 * checkpoint to hand it jumps. Without this the ball can only fall, come back and fall again until the clock runs out.
 */
function isStranded(g: Game, b: Ball, T: Tuning): boolean {
  if (!g.rules.limitedJumps || b.jumpsLeft > 0 || b.finishTime !== null || !(b.grounded || b.dead > 0)) return false;
  const { track } = g, row = Math.floor(b.z);
  const gap = [row, row + 1, row + 2].find(r => track.isGap(r));
  if (gap === undefined) return false;
  const check = track.checkpoints[g.nextCheck];
  if (g.goal.checkpoints && check && check.row <= gap) return false;
  for (let r = Math.floor(respawnSpot(b, track, T)[1]); r < gap; r++) {
    if (LANES.some(lane => launches(track.tileAt(lane + 0.5, r + 0.5), g.rules))) return false;
  }
  return true;
}

/** True once the track has ended, whether the ball finished or the run is over; stepGame then does nothing more. */
export const ended = (phase: Game['phase']): boolean => phase === 'finished' || phase === 'over';

export function stepGame(g: Game, inputs: Input[], T: Tuning): void {
  g.events = [];
  if (ended(g.phase)) return;
  const { track, rules } = g;

  g.balls.forEach((b, i) => {
    if (b.finishTime !== null && b.grounded) { // done: park it, or it rolls off the end while the other ball races on
      b.speed = 0; b.px = b.x; b.py = b.y; b.pz = b.z;
      return;
    }
    stepBall(b, i, track, b.finishTime === null ? inputs[i] ?? IDLE : IDLE, rules, T, g.events);
  });

  if (g.balls.length > 1) collideBalls(g.balls, T, g.events);

  if (g.goal.checkpoints) {
    const b = g.balls[0];
    for (let c = track.checkpoints[g.nextCheck]; c && b.z >= c.row; c = track.checkpoints[++g.nextCheck]) {
      g.clock = Math.min(MAX_CLOCK, g.clock + c.seconds);
      b.jumpsLeft = Math.min(9, b.jumpsLeft + 2);
      g.events.push({ type: 'checkpoint', ball: 0 });
    }
  }

  if (g.phase === 'ready' && g.balls.some(b => b.z >= track.startZ)) g.phase = 'running';
  if (g.phase !== 'running') return;

  g.elapsed += DT;
  g.ticks++;
  if (g.goal.score === 'rows') {
    const rows = Math.min(Math.floor(g.balls[0].z), track.finishZ) - track.startZ;
    if (rows > g.score) { g.score = rows; g.reachedAt = g.ticks; }
  }
  if (rules.countdown) {
    const before = Math.ceil(g.clock);
    g.clock -= DT;
    const left = Math.ceil(g.clock);
    if (left !== before && left >= 1 && left <= 5) g.events.push({ type: 'tick', ball: 0 });
  } else {
    g.clock += DT;
  }

  if (g.goal.score === 'points') {
    const b = g.balls[0];
    const row = Math.min(Math.floor(b.z), track.finishZ - 1);
    if (row > g.maxRow) {
      const mult = Math.max(1, 1 + 2 * (b.speed - T.cruiseMax) / (T.boostCap - T.cruiseMax));
      g.score += 10 * mult * (row - g.maxRow);
      g.maxRow = row;
    }
  }

  g.balls.forEach((b, i) => {
    if (b.finishTime === null && b.z >= track.finishZ) {
      b.finishTime = g.elapsed;
      g.events.push({ type: 'finish', ball: i });
    }
  });

  if (g.balls.every(b => b.finishTime !== null)) {
    g.phase = 'finished';
    if (g.goal.score === 'points') g.score += Math.round(100 * g.clock);
  } else if (rules.countdown && g.clock <= 0) {
    g.clock = 0; g.phase = 'over';
    g.events.push({ type: 'timeout', ball: 0 });
  } else if (isStranded(g, g.balls[0], T)) {
    g.phase = 'over'; g.stranded = true;
    g.events.push({ type: 'stranded', ball: 0 });
  } else if (!rules.countdown && g.clock >= rules.limit) {
    g.clock = rules.limit; g.phase = 'over';
    for (const b of g.balls) b.finishTime ??= rules.limit;
  }
}

/** A race's result: rows from the start, and the tick that row was first reached. More rows wins, then fewer ticks. */
export const raceResult = (g: Game): { rows: number; ticks: number; finished: boolean } =>
  ({ rows: g.score, ticks: g.reachedAt, finished: g.phase === 'finished' });

/** The next arcade track, carrying leftover time, unused jumps and the score. Null after the last. */
export function nextArcade(g: Game, tracks: Track[]): Game | null {
  const next = g.trackIndex + 1;
  if (next >= tracks.length) return null;
  return createGame('arcade', tracks[next], next, g.balls.length, { clock: g.clock, jumps: g.balls[0].jumpsLeft, score: g.score });
}

/** Who took a round, from the two finish times (99 = did not finish): 0 the player, 1 the rival, -1 a tie. */
export const roundWinner = (times: [number, number]): 0 | 1 | -1 => (times[0] === times[1] ? -1 : times[0] < times[1] ? 0 : 1);

/** Who took the match: most rounds won; level on rounds, the lower total time; level on both, a tie (-1). */
export function matchWinner(rounds: (0 | 1 | -1)[], totals: [number, number]): 0 | 1 | -1 {
  const won = (who: 0 | 1) => rounds.filter(r => r === who).length;
  return won(0) !== won(1) ? (won(0) > won(1) ? 0 : 1) : roundWinner(totals);
}
