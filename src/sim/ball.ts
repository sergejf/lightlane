import type { Tuning } from './tuning';
import { DT, type Ball, type Input, type Rules, type SimEvent, type Tile, type Track } from './types';

export function newBall(track: Track, lane: number, jumps: number): Ball {
  const x = lane + 0.5, z = track.startZ / 2;
  return {
    x, y: 0, z, px: x, py: 0, pz: z,
    speed: 0, vy: 0, grounded: true, jumpHeld: false,
    jumpsLeft: jumps, warp: false, reversed: false, kx: 0,
    dead: 0, safeX: Math.floor(x) + 0.5, safeZ: Math.floor(z) + 0.5,
    chain: 0, sinceLand: 1, finishTime: null,
  };
}

const approach = (v: number, target: number, rate: number) =>
  v < target ? Math.min(target, v + rate) : Math.max(target, v - rate);

function endWarp(b: Ball, i: number, events: SimEvent[]) {
  if (b.warp) events.push({ type: 'warpEnd', ball: i });
  b.warp = false;
}

function fall(b: Ball, i: number, T: Tuning, events: SimEvent[]) {
  b.dead = T.respawnDelay;
  b.grounded = true; b.y = 0; b.vy = 0; b.reversed = false; b.chain = 0;
  events.push({ type: 'fall', ball: i });
  endWarp(b, i, events);
}

/** Solid ground a run-up behind where the ball last stood, in its lane if possible. */
export function respawnSpot(b: Ball, track: Track, T: Tuning): [number, number] {
  const lanes = [0, 1, 2, 3, 4].sort((p, q) => Math.abs(p + 0.5 - b.safeX) - Math.abs(q + 0.5 - b.safeX));
  for (let row = Math.max(0, Math.floor(b.safeZ - T.respawnBack)); row >= 0; row--) {
    for (const lane of lanes) {
      if (RESTS[track.tileAt(lane + 0.5, row + 0.5)]) return [lane + 0.5, row + 0.5];
    }
  }
  return [b.safeX, b.safeZ];
}

/** Leaves the ground. Launching right after a landing builds on the chain. */
function launch(b: Ball, vy: number, T: Tuning) {
  let gain = 1;
  for (let n = 0; n < b.chain && gain < T.chainMax; n++) gain *= T.chainGain; // a loop, not **: replays need exactly defined maths
  b.vy = vy * Math.min(gain, T.chainMax);
  b.grounded = false;
}

/** Whether a tile throws the ball up as it lands: blue does, and so does white where the mode has no warp. */
export const launches = (tile: Tile, rules: Rules): boolean => tile === 'jump' || (tile === 'warp' && !rules.warp);

/**
 * Where a fallen ball may be put back. A tile that moves a ball at rest is no place for one: on blue or white it bounces
 * on the spot and dribbles into the gap.
 */
const RESTS: Record<Tile, boolean> = {
  normal: true, fast: true, slow: true, reverse: true, start: true, finish: true,
  hole: false, throw: false, jump: false, warp: false,
};

export function stepBall(b: Ball, i: number, track: Track, input: Input, rules: Rules, T: Tuning, events: SimEvent[]): void {
  // tile the ball stood on at the previous tick, to detect entering a new one
  const lastX = Math.floor(b.px), lastZ = Math.floor(b.pz);
  b.px = b.x; b.py = b.y; b.pz = b.z;

  if (b.dead > 0) {
    b.dead -= DT;
    if (b.dead <= 0) {
      [b.x, b.z] = respawnSpot(b, track, T);
      b.dead = 0; b.safeX = b.x; b.safeZ = b.z; b.y = 0; b.vy = 0; b.speed = 0; b.kx = 0; b.grounded = true;
      events.push({ type: 'respawn', ball: i });
    }
    return;
  }

  const pressed = input.jump && !b.jumpHeld;
  if (!input.jump && b.jumpHeld && !b.grounded && b.vy > 0) b.vy *= T.jumpCut; // released early: lower jump
  b.jumpHeld = input.jump;
  let steer = input.steer;

  if (b.grounded) {
    let tile = track.tileAt(b.x, b.z);
    if (tile === 'hole') return fall(b, i, T, events);
    if (launches(tile, rules)) tile = 'jump';
    b.safeX = Math.floor(b.x) + 0.5; b.safeZ = Math.floor(b.z) + 0.5;
    const entered = b.sinceLand === 0 || Math.floor(b.x) !== lastX || Math.floor(b.z) !== lastZ;
    if (b.sinceLand > T.chainWindow) b.chain = 0;

    if (tile === 'warp' && !b.warp) {
      b.warp = true;
      events.push({ type: 'warp', ball: i });
    }
    if (!b.warp) {
      if (b.speed < T.cruiseMin) b.speed = Math.min(T.cruiseMin, b.speed + T.accel * DT);
      else if (input.throttle > 0 && b.speed < T.cruiseMax) b.speed = approach(b.speed, T.cruiseMax, T.accel * input.throttle * DT);
      else if (input.throttle < 0) b.speed = approach(b.speed, T.cruiseMin, T.brake * -input.throttle * DT);
    }

    b.reversed = tile === 'reverse';
    if (b.reversed) steer = -steer;
    if (tile === 'fast') {
      if (b.speed < T.boostCap) b.speed = Math.min(T.boostCap, b.speed + T.fastAccel * DT);
      if (entered) events.push({ type: 'fast', ball: i });
    } else if (tile === 'slow' && !b.warp) {
      b.speed = Math.max(T.cruiseMin, b.speed - T.slowDecel * DT);
      if (entered) events.push({ type: 'slow', ball: i });
    } else if (tile === 'reverse') {
      if (entered) events.push({ type: 'reverse', ball: i });
    }
    if (b.warp) b.speed = Math.min(T.warpCap, b.speed + T.warpAccel * DT);
    else if (tile !== 'fast' && b.speed > T.cruiseMax) b.speed = Math.max(T.cruiseMax, b.speed - T.boostDecay * DT);

    if (tile === 'throw') {
      b.speed = -T.throwSpeed; b.vy = T.throwHop; b.grounded = false; b.chain = 0;
      events.push({ type: 'throw', ball: i });
      endWarp(b, i, events);
    } else if (tile === 'jump') {
      launch(b, T.blueV, T);
      events.push({ type: 'bounce', ball: i });
    } else if (pressed && b.jumpsLeft > 0) {
      if (rules.limitedJumps) b.jumpsLeft--;
      if (b.sinceLand <= T.chainWindow) b.chain++;
      launch(b, T.jumpV, T);
      events.push({ type: 'jump', ball: i });
    } else if (pressed) {
      events.push({ type: 'nojump', ball: i });
    }
  } else {
    b.reversed = false;
  }

  b.sinceLand += DT;
  // knocked sideways by another ball: it slides, and steering only bites again as the knock fades
  b.x += (steer * T.steerSpeed * Math.max(0, 1 - Math.abs(b.kx) / T.knockGrip) + b.kx) * DT;
  b.kx = approach(b.kx, 0, T.knockDecay * DT);
  b.z = Math.max(0, b.z + b.speed * DT);

  if (!b.grounded) {
    b.vy -= T.gravity * DT;
    b.y += b.vy * DT;
    if (b.y <= 0) {
      const tile = track.tileAt(b.x, b.z);
      if (tile === 'hole') return fall(b, i, T, events);
      const impact = Math.min(1.5, Math.max(0, -b.vy / T.jumpV));
      b.y = 0; b.vy = 0; b.grounded = true; b.sinceLand = 0;
      if (tile === 'fast' || launches(tile, rules)) b.chain++;
      events.push({ type: 'land', ball: i, impact, chain: b.chain });
    }
  }
}
