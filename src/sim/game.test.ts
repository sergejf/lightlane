import { createGame, matchWinner, nextArcade, roundWinner, raceResult, rulesFor, stepGame } from './game';
import { parseTrack } from './track';
import { flat, go, has, idle, mk, rep, T } from './testkit';
import { DT, type Game, type Input, type Mode, type SimEvent } from './types';

const long = mk(rep('.....', 300), 30);
const short = mk(rep('.....', 20), 30);

/** Steps until the predicate holds; returns every event seen. Throws after maxSeconds. */
function play(g: Game, inputs: Input[], done: (g: Game) => boolean, maxSeconds = 150): SimEvent[] {
  const seen: SimEvent[] = [];
  for (let n = Math.round(maxSeconds / DT); n > 0; n--) {
    stepGame(g, inputs, T);
    seen.push(...g.events);
    if (done(g)) return seen;
  }
  throw new Error('condition not reached');
}
const seconds = (s: number) => { let n = Math.round(s / DT); return () => --n <= 0; };
const count = (ev: SimEvent[], type: SimEvent['type']) => ev.filter(e => e.type === type).length;

test('rules per mode', () => {
  expect(rulesFor('arcade')).toEqual({ limitedJumps: true, warp: true, countdown: true, limit: 0 });
  expect(rulesFor('practice')).toEqual({ limitedJumps: false, warp: true, countdown: false, limit: 99 });
  expect(rulesFor('match').warp).toBe(true);
  expect(rulesFor('match')).toEqual(rulesFor('practice'));
});
test('arcade starts with the track allowance and 7 jumps', () => {
  const g = createGame('arcade', long, 0, 1);
  expect([g.clock, g.balls[0].jumpsLeft, g.phase, g.score, g.balls[0].x]).toEqual([30, 7, 'ready', 0, 2.5]);
});
test('clock waits for the ball to leave the start zone', () => {
  const g = createGame('arcade', long, 0, 1);
  stepGame(g, [go], T);
  expect([g.clock, g.phase]).toEqual([30, 'ready']);
  play(g, [go], x => x.phase === 'running');
  expect(g.balls[0].z).toBeGreaterThanOrEqual(long.startZ);
  play(g, [go], seconds(1));
  expect(g.clock).toBeCloseTo(29, 1);
});
test('clock stops at the finish zone and the time bonus is added', () => {
  const g = createGame('arcade', short, 0, 1);
  const ev = play(g, [go], x => x.phase !== 'running' && x.phase !== 'ready');
  expect([g.phase, count(ev, 'finish')]).toEqual(['finished', 1]);
  expect(g.balls[0].finishTime).toBeCloseTo(30 - g.clock, 5);
  const rows = short.finishZ - short.startZ;
  expect(g.score).toBeCloseTo(10 * rows + Math.round(100 * g.clock), 5);
  const [clock, score] = [g.clock, g.score];
  stepGame(g, [go], T);
  expect([g.clock, g.score, g.events]).toEqual([clock, score, []]);
});
test('running out of time ends the run', () => {
  const g = createGame('arcade', mk(rep('.....', 300), 0.5), 0, 1);
  const ev = play(g, [go], x => x.phase === 'over');
  expect([count(ev, 'timeout'), g.clock]).toEqual([1, 0]);
  const z = g.balls[0].z;
  stepGame(g, [go], T);
  expect([g.phase, g.clock, g.balls[0].z, g.events]).toEqual(['over', 0, z, []]);
});
test('the last five seconds tick', () => {
  const g = createGame('arcade', mk(rep('.....', 300), 6), 0, 1);
  expect(count(play(g, [go], x => x.phase === 'over'), 'tick')).toBe(5);
});
test('a fall costs time but does not restart the track', () => {
  const gap = mk([...rep('.....', 20), '     ', ...rep('.....', 100)]); // hole at z 22
  const g = createGame('arcade', gap, 0, 1);
  play(g, [go], x => x.events.some(e => e.type === 'fall'));
  const clock = g.clock;
  play(g, [idle], seconds(1));
  expect(g.clock).toBeCloseTo(clock - 1, 1);
  play(g, [idle], x => x.events.some(e => e.type === 'respawn'));
  expect(g.balls[0].z).toBeGreaterThan(15);
  expect(g.phase).toBe('running');
});
test('carry: leftover time and jumps, capped at 9, and the score', () => {
  const tracks = [short, mk(rep('.....', 20), 40)];
  const g = createGame('arcade', short, 0, 1);
  play(g, [go], x => x.phase === 'finished');
  g.clock = 12.5; g.balls[0].jumpsLeft = 5; g.score = 777;
  const next = nextArcade(g, tracks)!;
  expect([next.trackIndex, next.clock, next.balls[0].jumpsLeft, next.score, next.phase]).toEqual([1, 52.5, 9, 777, 'ready']);
  g.balls[0].jumpsLeft = 1;
  expect(nextArcade(g, tracks)!.balls[0].jumpsLeft).toBe(8);
});
test('nextArcade returns null after the last track', () => {
  expect(nextArcade(createGame('arcade', short, 1, 1), [long, short])).toBeNull();
});
const perRow = (body: string, speed: number) => {
  const g = createGame('arcade', mk(rep(body, 300)), 0, 1);
  play(g, [go], x => x.phase === 'running');
  g.balls[0].speed = speed;
  play(g, [go], seconds(0.2));
  const [score, row] = [g.score, g.maxRow];
  play(g, [go], seconds(1));
  return (g.score - score) / (g.maxRow - row);
};
test('rows score 10 at cruise and 30 at boostCap', () => {
  expect(perRow('.....', T.cruiseMax)).toBeCloseTo(10, 5);
  expect(perRow('GGGGG', T.boostCap)).toBeCloseTo(30, 5);
});
test('rows crossed again after a throw score nothing', () => {
  const t = mk([...rep('.....', 10), 'PPPPP', ...rep('.....', 50)]); // purple at z 12
  const g = createGame('arcade', t, 0, 1);
  const ev = play(g, [go], seconds(6));
  expect(count(ev, 'throw')).toBeGreaterThan(1);
  expect(g.maxRow).toBe(12);
  expect(g.score).toBeCloseTo(10 * (12 - t.startZ + 1), 5);
});
test('practice: unlimited jumps, clock counts up, white starts warp as everywhere', () => {
  const g = createGame('practice', mk(['.....', 'WWWWW', ...rep('.....', 100)]), 0, 1);
  expect([g.clock, g.balls[0].jumpsLeft]).toEqual([0, Infinity]);
  const ev = play(g, [go], seconds(2));
  expect([count(ev, 'bounce'), count(ev, 'warp'), g.score]).toEqual([0, 1, 0]);
  expect(g.balls[0].speed).toBeGreaterThan(T.cruiseMax);
  expect(g.clock).toBeGreaterThan(1.4);
});
test('practice ends at 99 seconds', () => {
  const g = createGame('practice', long, 0, 1);
  play(g, [go], x => x.phase === 'running');
  g.clock = 98.9;
  play(g, [idle], x => x.phase === 'over', 1);
  expect([g.clock, g.balls[0].finishTime]).toEqual([99, 99]);
});
test('match: two balls, each with its own finish time', () => {
  const g = createGame('match', short, 0, 2);
  expect(g.balls.map(b => b.x)).toEqual([1.5, 3.5]);
  play(g, [go, idle], x => x.balls[0].finishTime !== null);
  expect([g.phase, g.balls[1].finishTime]).toEqual(['running', null]);
  play(g, [go, idle], x => x.phase === 'finished');
  expect(g.balls[1].finishTime!).toBeGreaterThan(g.balls[0].finishTime!);
});
test('a finished ball ignores input', () => {
  const g = createGame('match', short, 0, 2);
  play(g, [go, idle], x => x.balls[0].finishTime !== null);
  const x = g.balls[0].x;
  play(g, [{ throttle: 1, steer: 1, jump: true }, idle], seconds(0.2));
  expect([g.balls[0].x, g.balls[0].y]).toEqual([x, 0]);
});
test('a round goes to the faster ball; equal times, or nobody finishing, is a tied round', () => {
  expect([roundWinner([25.3, 26.1]), roundWinner([30, 26.1]), roundWinner([99, 99]), roundWinner([99, 40])]).toEqual([0, 1, -1, 1]);
});
test('a match is best of three rounds; level on rounds, the total time decides; level on both is a tie', () => {
  expect([matchWinner([0, 0, 1], [80, 70]), matchWinner([1, 0, 1], [70, 80]), matchWinner([0, 1, -1], [70, 80]), matchWinner([0, 1, -1], [80, 70]), matchWinner([-1, -1, -1], [99, 99])])
    .toEqual([0, 1, 0, 1, -1]);
});
test('match: a ball that has finished stops in the finish zone instead of rolling off the end', () => {
  const g = createGame('match', short, 0, 2);
  play(g, [go, idle], x => x.balls[0].finishTime !== null);
  for (let n = 0; n < 120 * 2; n++) stepGame(g, [go, idle], T);
  expect(g.phase).toBe('running');
  expect(g.balls[0].z).toBeLessThan(short.length);
  expect([g.balls[0].speed, g.balls[0].pz]).toEqual([0, g.balls[0].z]);
});

// ---------- race: a fall costs time, deadlines at checkpoints, the result is distance then time ----------
const course = (body: string[], checkpoints: { row: number; seconds: number }[], seconds = 10) =>
  parseTrack({ name: 'e', seconds, rows: ['SSSSS', ...body, 'FFFFF'], checkpoints });
test('race: a fall costs time but does not end the run', () => {
  const g = createGame('race', course([...rep('.....', 10), ...rep('     ', 8), ...rep('.....', 10)], []), 0, 1);
  const ev = play(g, [go], x => x.events.some(e => e.type === 'respawn'));
  expect([g.phase, count(ev, 'fall'), count(ev, 'respawn')]).toEqual(['running', 1, 1]);
});
test('race: the result is the farthest row and the tick it was first reached', () => {
  const g = createGame('race', course(rep('.....', 60), []), 0, 1);
  play(g, [go], x => x.phase !== 'ready' && x.phase !== 'running');
  expect(raceResult(g)).toEqual({ rows: 60, ticks: Math.round(g.balls[0].finishTime! * 120), finished: true });
});
test('race: a run that times out keeps the rows it reached and when', () => {
  const g = createGame('race', course(rep('.....', 300), [], 2), 0, 1);
  play(g, [go], x => x.phase !== 'ready' && x.phase !== 'running');
  const r = raceResult(g);
  expect([r.finished, r.rows > 5, r.ticks > 0 && r.ticks <= 240]).toEqual([false, true, true]);
});
test('race: the score is the distance in rows from the start', () => {
  const g = createGame('race', course(rep('.....', 60), []), 0, 1);
  play(g, [go], x => x.balls[0].z >= 31);
  expect(g.score).toBe(30);
});
test('race: a checkpoint adds its seconds and two jumps, and says so', () => {
  const g = createGame('race', course(rep('.....', 80), [{ row: 21, seconds: 6 }]), 0, 1);
  expect([g.clock, g.balls[0].jumpsLeft]).toEqual([10, 7]);
  play(g, [go], x => x.balls[0].z >= 20.9);
  const before = g.clock;
  const ev = play(g, [go], x => x.balls[0].z >= 22);
  expect(count(ev, 'checkpoint')).toBe(1);
  expect(g.clock).toBeGreaterThan(before + 5.5);
  expect(g.balls[0].jumpsLeft).toBe(9);
});
test('race: the clock never holds more than 40 seconds and jumps never more than 9', () => {
  const g = createGame('race', course(rep('.....', 80), [{ row: 11, seconds: 30 }, { row: 21, seconds: 30 }]), 0, 1);
  play(g, [go], x => x.balls[0].z >= 22);
  expect(g.clock).toBeLessThanOrEqual(40);
  expect(g.clock).toBeGreaterThan(38);
  expect(g.balls[0].jumpsLeft).toBe(9);
});
test('race: missing a deadline ends the run', () => {
  const g = createGame('race', course(rep('.....', 300), [], 2), 0, 1);
  const ev = play(g, [idle], x => x.phase !== 'ready' && x.phase !== 'running');
  expect([g.phase, count(ev, 'timeout')]).toEqual(['over', 1]);
});
test('race: reaching the end finishes the run', () => {
  const g = createGame('race', course(rep('.....', 30), []), 0, 1);
  play(g, [go], x => x.phase !== 'ready' && x.phase !== 'running');
  expect([g.phase, g.score]).toEqual(['finished', 30]);
});
test('checkpoints must lie on the track, in order', () => {
  expect(() => course(rep('.....', 30), [{ row: 20, seconds: 5 }, { row: 10, seconds: 5 }])).toThrow(/checkpoint/);
  expect(() => course(rep('.....', 30), [{ row: 99, seconds: 5 }])).toThrow(/checkpoint/);
  expect(() => course(rep('.....', 30), [{ row: 10, seconds: 0 }])).toThrow(/checkpoint/);
});

// out of jumps at a gap across the whole track: the run ends there instead of falling until the clock runs out
const gapAt = (before: string[], gap = '     ') => [...rep('.....', 40), ...before, gap, gap, ...rep('.....', 40)];
const GAP = 2 + 40; // z of the gap when nothing is put before it
function noJumps(mode: 'race' | 'arcade' | 'match', body: string[], jumps = 0, checkpoints?: { row: number; seconds: number }[]) {
  const g = createGame(mode, parseTrack({ name: 't', seconds: 30, rows: ['SSSSS', 'SSSSS', ...body, 'FFFFF', 'FFFFF'], checkpoints }), 0, mode === 'match' ? 2 : 1);
  g.balls[0].jumpsLeft = jumps;
  return g;
}
const ended = (g: Game) => g.phase !== 'ready' && g.phase !== 'running';
const firstFall = (g: Game) => g.events.some(e => e.type === 'fall') || ended(g);

test.each(['race', 'arcade'] as const)('%s: no jumps left at a gap across all five lanes ends the run at once, before any fall', mode => {
  const g = noJumps(mode, gapAt([]));
  const seen = play(g, [go], firstFall, 20);
  expect([g.phase, g.stranded, has(seen, 'fall'), has(seen, 'stranded')]).toEqual(['over', true, 0, 1]);
  expect(Math.floor(g.balls[0].z)).toBeGreaterThanOrEqual(GAP - 3); // it was let roll up to the edge
});
test('a race ended that way keeps the rows reached', () => {
  const g = noJumps('race', gapAt([]));
  play(g, [go], ended, 20);
  expect(raceResult(g)).toMatchObject({ rows: expect.any(Number), finished: false });
  expect(raceResult(g).rows).toBeGreaterThanOrEqual(GAP - 3 - 2);
});
test('with one jump left the run goes on', () => {
  const g = noJumps('race', gapAt([]), 1);
  play(g, [go], firstFall, 20);
  expect([g.phase, g.stranded]).toEqual(['running', false]);
});
test('landing in the gap after spending the last jump ends the run at the fall', () => {
  const g = noJumps('race', gapAt([]), 1);
  play(g, [go], g => g.balls[0].z >= GAP - 6, 20); // far too early: the jump comes down short of the gap
  const seen = play(g, [{ ...go, jump: true }], ended, 20);
  expect([g.phase, g.stranded, has(seen, 'fall') <= 1]).toEqual(['over', true, true]);
});
test('no jumps, but a blue tile on the run-up: the run goes on', () => {
  const g = noJumps('race', gapAt(['B....', '.....']));
  play(g, [go], firstFall, 20); // the blue tile is in another lane: missed, and the ball falls
  expect([g.phase, g.stranded]).toEqual(['running', false]);
});
test('no jumps, but a checkpoint before the gap will give two: the run goes on', () => {
  const g = noJumps('race', gapAt([]), 0, [{ row: GAP - 2, seconds: 5 }]);
  play(g, [go], g => g.nextCheck === 1, 20);
  expect([g.phase, g.stranded, g.balls[0].jumpsLeft]).toEqual(['running', false, 2]);
});
test('no jumps at a gap with one lane left to roll through: the run goes on', () => {
  const g = noJumps('race', gapAt([], '    .'));
  play(g, [go], firstFall, 20);
  expect([g.phase, g.stranded]).toEqual(['running', false]);
});
test('a match has unlimited jumps and never ends that way', () => {
  const g = noJumps('match', gapAt([]), Infinity);
  play(g, [go, go], firstFall, 20);
  expect([g.phase, g.stranded]).toEqual(['running', false]);
});
test('pressing jump with none left says so, once per press', () => {
  const g = noJumps('race', rep('.....', 200));
  play(g, [go], g => g.phase === 'running', 5);
  const seen = play(g, [{ ...go, jump: true }], g => g.elapsed > 1, 5);
  expect([has(seen, 'nojump'), has(seen, 'jump')]).toEqual([1, 0]);
});
test('what each mode counts', () => {
  const goal = (m: Mode) => createGame(m, flat, 0, 1).goal;
  expect(goal('arcade')).toEqual({ score: 'points', checkpoints: false });
  expect(goal('race')).toEqual({ score: 'rows', checkpoints: true });
  expect([goal('match'), goal('practice')]).toEqual(Array(2).fill({ score: 'none', checkpoints: false }));
});
