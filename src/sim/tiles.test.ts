import { newBall } from './ball';
import { free, go, has, limited, mk, rep, run, T, until } from './testkit';
import { DT, type Ball, type Track } from './types';

const at = (track: Track, z: number, speed = T.cruiseMax, jumps = Infinity): Ball => {
  const b = newBall(track, 2, jumps);
  b.z = z; b.speed = speed;
  return b;
};

test('green lane keeps accelerating past cruiseMax up to boostCap', () => {
  const lane = mk(rep('..G..', 120));
  const b = at(lane, 2.1);
  for (let n = 0; n < 0.5 / DT; n++) {
    const before = b.speed;
    run(b, lane, go, DT);
    expect(b.speed).toBeGreaterThan(before);
  }
  run(b, lane, go, 2.5);
  expect(b.speed).toBe(T.boostCap);
});
test('each green tile entered reports once', () => {
  const lane = mk(['..G..', '..G..', '..G..', ...rep('.....', 20)]);
  expect(has(run(at(lane, 1.9), lane, go, 0.5), 'fast')).toBe(3);
});
test('boost decays back to cruiseMax off green', () => {
  const lane = mk([...rep('..G..', 30), ...rep('.....', 150)]);
  const b = at(lane, 2.1);
  run(b, lane, go, 1.2);
  expect(b.speed).toBeGreaterThan(T.cruiseMax + 5);
  run(b, lane, go, 5);
  expect(b.speed).toBeCloseTo(T.cruiseMax, 1);
});
test('red slows to cruiseMin even at full throttle', () => {
  const red = mk(rep('RRRRR', 60));
  const b = at(red, 2.1);
  const ev = run(b, red, go, 2);
  expect(b.speed).toBeCloseTo(T.cruiseMin, 1);
  expect(has(ev, 'slow')).toBeGreaterThan(1);
});
test('blue launches without using a jump', () => {
  const blue = mk([...rep('.....', 4), 'BBBBB', ...rep('.....', 40)]);
  const b = at(blue, 5, T.cruiseMax, 3);
  const ev = until(b, blue, go, 'bounce', limited);
  expect([b.grounded, b.jumpsLeft, has(ev, 'jump')]).toEqual([false, 3, 0]);
  expect(b.vy).toBeCloseTo(T.blueV, 0);
});
test('cyan swaps steering only while on it', () => {
  const cyan = mk([...rep('CCCCC', 10), ...rep('.....', 30)]);
  const b = at(cyan, 2.5, T.cruiseMin);
  const ev = run(b, cyan, { throttle: -1, steer: 1, jump: false }, 0.05);
  expect(b.x).toBeLessThan(2.5);
  expect([b.reversed, has(ev, 'reverse')]).toEqual([true, 1]);
  b.z = 14; const x = b.x;
  run(b, cyan, { throttle: -1, steer: 1, jump: false }, 0.05);
  expect(b.x).toBeGreaterThan(x);
  expect(b.reversed).toBe(false);
});
test('purple throws the ball backwards and ends warp', () => {
  const t = mk([...rep('.....', 2), 'WWWWW', ...rep('.....', 5), 'PPPPP', ...rep('.....', 20)]);
  const b = at(t, 3);
  const ev = until(b, t, go, 'throw', limited);
  expect(b.speed).toBe(-T.throwSpeed);
  expect([has(ev, 'warp'), has(ev, 'warpEnd'), b.warp, b.grounded]).toEqual([1, 1, false, false]);
});
test('purple can be jumped over', () => {
  const t = mk([...rep('.....', 8), 'PPPPP', ...rep('.....', 20)]);
  const b = at(t, 9.2);
  const ev = until(b, t, { throttle: 1, steer: 0, jump: true }, 'land');
  expect(has(ev, 'throw')).toBe(0);
  expect(b.z).toBeGreaterThan(11);
});
test('thrown back past the start stays at z >= 0', () => {
  const t = mk(['PPPPP', ...rep('.....', 20)]);
  const b = newBall(t, 2, Infinity);
  let minZ = b.z;
  for (let n = 0; n < 3 / DT; n++) { run(b, t, { throttle: -1, steer: 0, jump: false }, DT); minZ = Math.min(minZ, b.z); }
  expect(minZ).toBeGreaterThanOrEqual(0);
  expect(b.dead).toBe(0);
});
test('rolling backwards into a hole falls and respawns on a solid tile', () => {
  const t = mk([...rep('     ', 8), ...rep('.....', 20)]); // holes z 2..9
  const b = at(t, 10.5, -T.throwSpeed);
  until(b, t, { throttle: -1, steer: 0, jump: false }, 'fall');
  until(b, t, { throttle: -1, steer: 0, jump: false }, 'respawn');
  expect(b.speed).toBe(0);
  expect(t.tileAt(b.x, b.z)).not.toBe('hole');
  expect(b.z).toBeLessThanOrEqual(10.5);
});
test('warp passes boostCap, stops at warpCap and ignores red', () => {
  const t = mk([...rep('.....', 2), 'WWWWW', ...rep('.....', 30), ...rep('RRRRR', 6), ...rep('.....', 400)]);
  const b = at(t, 4.05); // already on the white tile, so braking is ignored from the first tick
  for (let n = 0; n < 7 / DT; n++) {
    const before = b.speed;
    run(b, t, { throttle: -1, steer: 0, jump: false }, DT, limited);
    expect(b.speed).toBeGreaterThanOrEqual(before);
    expect(b.speed).toBeLessThanOrEqual(T.warpCap);
  }
  expect([b.speed, b.warp]).toEqual([T.warpCap, true]);
});
test('warp ends on a fall', () => {
  const t = mk([...rep('.....', 2), 'WWWWW', ...rep('.....', 15), '     ', ...rep('.....', 20)]);
  const b = at(t, 3);
  const ev = until(b, t, go, 'fall', limited);
  expect([has(ev, 'warp'), has(ev, 'warpEnd')]).toEqual([1, 1]);
  until(b, t, go, 'respawn', limited);
  expect(b.warp).toBe(false);
});
test('white acts as blue when rules.warp is false', () => {
  const t = mk([...rep('.....', 2), 'WWWWW', ...rep('.....', 30)]);
  const b = at(t, 3);
  const ev = until(b, t, go, 'bounce', free);
  expect([b.warp, has(ev, 'warp'), b.grounded]).toEqual([false, 0, false]);
});
test('chained bounces go higher', () => {
  const hop = Math.round(T.cruiseMax * 2 * T.blueV / T.gravity); // rows flown from a blue tile at cruiseMax
  const t = mk([...rep('.....', 3), 'BBBBB', ...rep('.....', hop - 2), ...rep('BBBBB', 3), ...rep('.....', 60)]); // blue at z 5, pad around z 5 + hop
  const b = at(t, 4.9);
  const apexAfter = (events: number) => {
    let top = 0, seen = 0;
    for (let n = 0; seen < events; n++) {
      if (n > 10 / DT) throw new Error('no bounce');
      seen += has(run(b, t, go, DT), 'bounce');
    }
    do { run(b, t, go, DT); top = Math.max(top, b.y); } while (b.vy > 0);
    return top;
  };
  const first = apexAfter(1);
  const land = until(b, t, go, 'land').find(e => e.type === 'land')!;
  expect(land.chain).toBe(1);
  expect(apexAfter(1)).toBeGreaterThan(first * 1.2);
});
test('jumping again right on landing chains, waiting does not', () => {
  const t = mk(rep('.....', 200));
  const second = (wait: number) => {
    const b = at(t, 3, T.cruiseMin);
    const idleIn = { throttle: -1, steer: 0, jump: false }, jumpIn = { throttle: -1, steer: 0, jump: true };
    until(b, t, jumpIn, 'land');
    run(b, t, idleIn, wait);
    run(b, t, jumpIn, DT);
    return b.vy;
  };
  expect(second(DT)).toBeGreaterThan(second(T.chainWindow + 0.1) * 1.1);
});
test('chain multiplier is capped at chainMax', () => {
  const t = mk(rep('BBBBB', 300));
  const b = at(t, 2.1, T.cruiseMin);
  let top = 0;
  for (let n = 0; n < 12 / DT; n++) { run(b, t, { throttle: -1, steer: 0, jump: false }, DT); top = Math.max(top, b.vy); }
  expect(top).toBeCloseTo(T.blueV * T.chainMax - T.gravity * DT, 5); // read after one tick of gravity
});
test('at warpCap a single hole row still kills', () => {
  const t = mk([...rep('.....', 10), '     ', ...rep('.....', 60)]);
  const b = at(t, 9, T.warpCap); b.warp = true;
  expect(has(run(b, t, go, 0.5, limited), 'fall')).toBe(1);
});
test('at warpCap a single purple row still throws', () => {
  const t = mk([...rep('.....', 10), 'PPPPP', ...rep('.....', 60)]);
  const b = at(t, 9, T.warpCap); b.warp = true;
  expect(has(run(b, t, go, 0.2, limited), 'throw')).toBe(1);
});
