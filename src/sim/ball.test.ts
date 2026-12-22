import { launches, newBall } from './ball';
import { flat, free, go, has, idle, limited, mk, rep, run, T, until } from './testkit';
import type { Ball } from './types';

let b: Ball;
beforeEach(() => { b = newBall(flat, 2, Infinity); });
const jumpIn = { throttle: 0, steer: 0, jump: true };

test('starts at rest in the start zone', () => {
  expect([b.x, b.z, b.y, b.speed, b.grounded, b.dead]).toEqual([2.5, 1, 0, 0, true, 0]);
});
test('throttle reaches cruiseMax and no more', () => {
  run(b, flat, go, 4);
  expect(b.speed).toBeCloseTo(T.cruiseMax, 1);
});
test('no throttle settles at cruiseMin from rest', () => {
  run(b, flat, idle, 3);
  expect(b.speed).toBeCloseTo(T.cruiseMin, 1);
});
test('brake does not go below cruiseMin', () => {
  b.speed = T.cruiseMax;
  run(b, flat, { throttle: -1, steer: 0, jump: false }, 3);
  expect(b.speed).toBeCloseTo(T.cruiseMin, 1);
});
test('steer moves across at steerSpeed', () => {
  run(b, flat, { throttle: 0, steer: -1, jump: false }, 0.1);
  expect(2.5 - b.x).toBeCloseTo(T.steerSpeed * 0.1, 1);
});
test('jump uses one jump and only on a fresh press', () => {
  b = newBall(flat, 2, 2);
  const ev = run(b, flat, jumpIn, 3, limited);
  expect([has(ev, 'jump'), b.jumpsLeft]).toEqual([1, 1]);
});
test('no jump with none left', () => {
  b = newBall(flat, 2, 0);
  const ev = run(b, flat, jumpIn, 0.2, limited);
  expect([has(ev, 'jump'), b.y]).toEqual([0, 0]);
});
test('unlimited rules do not use up jumps', () => {
  b = newBall(flat, 2, Infinity);
  run(b, flat, jumpIn, 0.1, free);
  expect(b.jumpsLeft).toBe(Infinity);
});
const apex = (hold: number) => {
  const ball = newBall(flat, 2, Infinity);
  let top = 0;
  for (let t = 0; t < 1; t += 1 / 120) {
    run(ball, flat, { throttle: 0, steer: 0, jump: t < hold }, 1 / 120);
    top = Math.max(top, ball.y);
  }
  return top;
};
test('holding jump goes higher than tapping', () => {
  expect(apex(1)).toBeGreaterThan(apex(2 / 120) * 1.5);
});
test('faster ball jumps further', () => {
  const dist = (speed: number) => {
    const ball = newBall(flat, 2, Infinity);
    ball.speed = speed;
    run(ball, flat, { throttle: speed > T.cruiseMin ? 1 : -1, steer: 0, jump: true }, 1 / 120);
    const z0 = ball.z;
    until(ball, flat, { throttle: speed > T.cruiseMin ? 1 : -1, steer: 0, jump: true }, 'land');
    return ball.z - z0;
  };
  expect(dist(T.cruiseMax)).toBeGreaterThan(dist(T.cruiseMin) * 2);
});
test('land event carries impact', () => {
  const ev = until(b, flat, jumpIn, 'land');
  const land = ev.find(e => e.type === 'land')!;
  expect(land.impact).toBeGreaterThan(0.5);
  expect([b.y, b.grounded]).toEqual([0, true]);
});
const gap = mk([...rep('.....', 8), '     ', ...rep('.....', 30)]); // hole row at z = 10
test('rolling into a hole is a fall', () => {
  b = newBall(gap, 2, Infinity);
  const ev = until(b, gap, go, 'fall');
  expect(Math.floor(b.z)).toBe(10);
  expect(b.dead).toBeCloseTo(T.respawnDelay, 5);
  expect(has(ev, 'fall')).toBe(1);
});
test('jumping over a hole is not a fall', () => {
  b = newBall(gap, 2, Infinity);
  b.z = 9; b.speed = T.cruiseMax;
  const ev = until(b, gap, { throttle: 1, steer: 0, jump: true }, 'land');
  expect(has(ev, 'fall')).toBe(0);
  expect(b.z).toBeGreaterThan(11);
});
test('landing in a hole is a fall, not a landing', () => {
  const wide = mk([...rep('.....', 8), ...rep('     ', 20), ...rep('.....', 5)]);
  b = newBall(wide, 2, Infinity);
  b.z = 9; b.speed = T.cruiseMax;
  const ev = until(b, wide, { throttle: 1, steer: 0, jump: true }, 'fall');
  expect(has(ev, 'land')).toBe(0);
});
test('off the side is a fall', () => {
  expect(has(run(b, flat, { throttle: 0, steer: 1, jump: false }, 1), 'fall')).toBe(1);
});
test('a dead ball does not move', () => {
  b = newBall(gap, 2, Infinity);
  until(b, gap, go, 'fall');
  const [x, z] = [b.x, b.z];
  run(b, gap, { throttle: 1, steer: 1, jump: true }, T.respawnDelay / 2);
  expect([b.x, b.z]).toEqual([x, z]);
});
test('respawns at rest a run-up behind where it fell, after the delay', () => {
  b = newBall(gap, 2, Infinity);
  until(b, gap, go, 'fall');
  until(b, gap, go, 'respawn', free, T.respawnDelay + 0.1);
  expect([b.x, b.z, b.y, b.speed, b.dead, b.grounded]).toEqual([2.5, 9.5 - T.respawnBack, 0, 0, 0, true]);
  expect(gap.tileAt(b.x, b.z)).toBe('normal');
});
test('a respawned ball can build enough speed to jump the hole it fell into', () => {
  const wide = mk([...rep('.....', 20), ...rep('     ', 3), ...rep('.....', 20)]); // holes z 22..24
  b = newBall(wide, 2, Infinity);
  until(b, wide, go, 'fall');
  until(b, wide, go, 'respawn');
  while (b.z < 21.6) run(b, wide, go, 1 / 120);
  const ev = until(b, wide, { throttle: 1, steer: 0, jump: true }, 'land');
  expect(has(ev, 'fall')).toBe(0);
  expect(b.z).toBeGreaterThan(25);
});
test('respawn skips back over holes to solid ground', () => {
  const t = mk([...rep('.....', 3), ...rep('     ', 4), ...rep('.....', 3), '     ', ...rep('.....', 20)]); // holes z 5..8 and z 12
  b = newBall(t, 2, Infinity);
  b.z = 9.2; b.speed = T.cruiseMin;
  until(b, t, go, 'fall');
  until(b, t, go, 'respawn');
  expect(t.tileAt(b.x, b.z)).not.toBe('hole');
  expect(b.z).toBeLessThan(12);
});
test('respawn after falling off the side of the start zone is on a start tile', () => {
  until(b, flat, { throttle: -1, steer: 1, jump: false }, 'fall');
  until(b, flat, idle, 'respawn');
  expect(b.z).toBeGreaterThanOrEqual(0);
  expect(flat.tileAt(b.x, b.z)).toBe('start');
});
test('records the previous position', () => {
  b.speed = 12;
  const z0 = b.z;
  run(b, flat, go, 1 / 120);
  expect(b.pz).toBe(z0);
  expect(b.z).toBeGreaterThan(b.pz);
});
test('never respawns on a blue or white row, where a ball at rest would bounce on the spot', () => {
  const t = mk([...rep('.....', 9), 'WWWWW', 'BBBBB', ...rep('     ', 5), ...rep('.....', 20)]);
  const blue = [...Array(40).keys()].find(z => t.tileAt(2.5, z + 0.5) === 'jump')!;
  b = newBall(t, 2, Infinity);
  Object.assign(b, { x: 2.5, z: blue + 0.5 + T.respawnBack, safeX: 2.5, safeZ: blue + 0.5 + T.respawnBack, dead: 0.01, grounded: false });
  until(b, t, idle, 'respawn', free, 1);
  expect([t.tileAt(b.x, b.z), b.z]).toEqual(['normal', blue - 1.5]);
});
test('blue launches; white does so only where there is no warp', () => {
  expect([launches('jump', limited), launches('warp', limited), launches('warp', free), launches('fast', free)]).toEqual([true, false, true, false]);
});
