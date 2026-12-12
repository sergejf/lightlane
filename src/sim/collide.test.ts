import { newBall } from './ball';
import { collideBalls } from './collide';
import { createGame, stepGame } from './game';
import { flat, idle, mk, rep, T } from './testkit';
import { DT, type SimEvent } from './types';

const pair = (ax: number, az: number, bx: number, bz: number) => {
  const a = newBall(flat, 2, Infinity), b = newBall(flat, 2, Infinity);
  Object.assign(a, { x: ax, z: az }); Object.assign(b, { x: bx, z: bz });
  return [a, b];
};
const contacts = (ev: SimEvent[]) => ev.filter(e => e.type === 'contact').length;

test('overlapping balls are pushed apart and report contact', () => {
  const balls = pair(2.0, 10, 2.4, 10), ev: SimEvent[] = [];
  collideBalls(balls, T, ev);
  expect(Math.hypot(balls[1].x - balls[0].x, balls[1].z - balls[0].z)).toBeGreaterThanOrEqual(2 * T.radius - 1e-9);
  expect(balls[0].x).toBeLessThan(2.0);
  expect(contacts(ev)).toBe(1);
});
test('balls that do not touch are left alone', () => {
  const balls = pair(1.5, 10, 3.5, 10), ev: SimEvent[] = [];
  collideBalls(balls, T, ev);
  expect([balls[0].x, balls[1].x, ev.length]).toEqual([1.5, 3.5, 0]);
});
test('a ball in the air above another does not collide', () => {
  const balls = pair(2.5, 10, 2.5, 10), ev: SimEvent[] = [];
  balls[1].y = 2; balls[1].grounded = false;
  collideBalls(balls, T, ev);
  expect(ev.length).toBe(0);
});
test('a faster ball from behind shoves the one in front forward', () => {
  const balls = pair(2.5, 10, 2.5, 10.5), ev: SimEvent[] = [];
  balls[0].speed = 20; balls[1].speed = 8;
  collideBalls(balls, T, ev);
  expect(balls[1].speed).toBeGreaterThan(8);
  expect(balls[0].speed).toBeLessThan(20);
  expect(ev[0].impact).toBeGreaterThan(0.5);
});
test('balls exactly on top of each other still separate', () => {
  const balls = pair(2.5, 10, 2.5, 10), ev: SimEvent[] = [];
  collideBalls(balls, T, ev);
  expect(Math.abs(balls[1].x - balls[0].x)).toBeCloseTo(2 * T.radius, 5);
  expect([balls[0].x, balls[1].x].every(Number.isFinite)).toBe(true);
});
test('dead balls do not collide', () => {
  const balls = pair(2.0, 10, 2.4, 10), ev: SimEvent[] = [];
  balls[0].dead = 1;
  collideBalls(balls, T, ev);
  expect([balls[1].x, ev.length]).toEqual([2.4, 0]);
});
test('a sideways shove can put the other ball in a hole', () => {
  const g = createGame('match', mk(rep(' ....', 60)), 0, 2); // hole down the left edge
  let fell = false;
  for (let n = 0; n < 3 / DT && !fell; n++) {
    stepGame(g, [idle, { throttle: 0, steer: -1, jump: false }], T);
    fell = g.events.some(e => e.type === 'fall' && e.ball === 0);
  }
  expect(fell).toBe(true);
});
