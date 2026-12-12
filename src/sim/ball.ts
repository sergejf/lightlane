import type { Tuning } from './tuning';
import { DT, type Ball, type Input, type Rules, type SimEvent, type Track } from './types';

export function newBall(track: Track, lane: number, jumps: number): Ball {
  const x = lane + 0.5, z = track.startZ / 2;
  return {
    x, y: 0, z, px: x, py: 0, pz: z,
    speed: 0, vy: 0, grounded: true, jumpHeld: false,
    jumpsLeft: jumps, warp: false, reversed: false,
    dead: 0, safeX: Math.floor(x) + 0.5, safeZ: Math.floor(z) + 0.5,
    chain: 0, sinceLand: 1, finishTime: null,
  };
}

const approach = (v: number, target: number, rate: number) =>
  v < target ? Math.min(target, v + rate) : Math.max(target, v - rate);

function fall(b: Ball, i: number, T: Tuning, events: SimEvent[]) {
  b.dead = T.respawnDelay;
  b.grounded = true; b.y = 0; b.vy = 0;
  events.push({ type: 'fall', ball: i });
}

export function stepBall(b: Ball, i: number, track: Track, input: Input, rules: Rules, T: Tuning, events: SimEvent[]): void {
  b.px = b.x; b.py = b.y; b.pz = b.z;

  if (b.dead > 0) {
    b.dead -= DT;
    if (b.dead <= 0) {
      b.dead = 0; b.x = b.safeX; b.z = b.safeZ; b.y = 0; b.vy = 0; b.speed = 0; b.grounded = true;
      events.push({ type: 'respawn', ball: i });
    }
    return;
  }

  const pressed = input.jump && !b.jumpHeld;
  if (!input.jump && b.jumpHeld && !b.grounded && b.vy > 0) b.vy *= T.jumpCut; // released early: lower jump
  b.jumpHeld = input.jump;

  if (b.grounded) {
    if (track.tileAt(b.x, b.z) === 'hole') return fall(b, i, T, events);
    b.safeX = Math.floor(b.x) + 0.5; b.safeZ = Math.floor(b.z) + 0.5;

    if (b.speed < T.cruiseMin) b.speed = Math.min(T.cruiseMin, b.speed + T.accel * DT);
    else if (input.throttle > 0 && b.speed < T.cruiseMax) b.speed = approach(b.speed, T.cruiseMax, T.accel * input.throttle * DT);
    else if (input.throttle < 0) b.speed = approach(b.speed, T.cruiseMin, T.brake * -input.throttle * DT);

    if (pressed && b.jumpsLeft > 0) {
      if (rules.limitedJumps) b.jumpsLeft--;
      b.vy = T.jumpV; b.grounded = false;
      events.push({ type: 'jump', ball: i });
    }
  }

  b.sinceLand += DT;
  b.x += input.steer * T.steerSpeed * DT;
  b.z = Math.max(0, b.z + b.speed * DT);

  if (!b.grounded) {
    b.vy -= T.gravity * DT;
    b.y += b.vy * DT;
    if (b.y <= 0) {
      if (track.tileAt(b.x, b.z) === 'hole') return fall(b, i, T, events);
      const impact = Math.min(1.5, Math.max(0, -b.vy / T.jumpV));
      b.y = 0; b.vy = 0; b.grounded = true; b.sinceLand = 0;
      events.push({ type: 'land', ball: i, impact });
    }
  }
}
