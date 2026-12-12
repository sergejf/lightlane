import { slice } from '../tracks/slice';
import { BEGINNER, createBot, driverInput, EXPERT, LEVELS, type Skill } from './driver';
import { createGame, stepGame } from './game';
import { mk, rep, T } from './testkit';
import { parseTrack } from './track';
import { DT, type Game, type SimEvent, type Track } from './types';

/** An arcade run of one track with the computer steering. */
function drive(track: Track, maxSeconds = 120): { g: Game; events: SimEvent[] } {
  const g = createGame('arcade', track, 0, 1), events: SimEvent[] = [];
  for (let n = Math.round(maxSeconds / DT); n > 0 && (g.phase === 'ready' || g.phase === 'running'); n--) {
    stepGame(g, [driverInput(g, 0, T)], T);
    events.push(...g.events);
  }
  return { g, events };
}
const count = (ev: SimEvent[], type: SimEvent['type']) => ev.filter(e => e.type === type).length;

test('finishes the slice track in arcade rules within its allowance', () => {
  expect(drive(parseTrack(slice)).g.phase).toBe('finished');
});
test('takes the green lane', () => {
  const { g } = drive(mk([...rep('.....', 6), ...rep('G....', 60), ...rep('.....', 4)]));
  expect(g.phase).toBe('finished');
  expect(g.balls[0].finishTime!).toBeLessThan(66 / T.cruiseMax); // faster than cruising the whole way
});
test('avoids red and purple when another lane is clear', () => {
  const { events } = drive(mk([...rep('.....', 6), ...rep('RR.PP', 30), ...rep('.....', 6)]));
  expect([count(events, 'slow'), count(events, 'throw')]).toEqual([0, 0]);
});
test('jumps a gap that spans every lane, using one jump', () => {
  const { g, events } = drive(mk([...rep('.....', 20), ...rep('     ', 2), ...rep('.....', 20)]));
  expect([g.phase, count(events, 'fall'), g.balls[0].jumpsLeft]).toEqual(['finished', 0, 6]);
});
test('steers around a hole instead of spending a jump', () => {
  const { g, events } = drive(mk([...rep('.....', 20), ...rep('.. ..', 4), ...rep('.....', 20)]));
  expect([g.phase, count(events, 'fall'), g.balls[0].jumpsLeft]).toEqual(['finished', 0, 7]);
});
test('steers the right way on cyan', () => {
  const { g, events } = drive(mk([...rep('.....', 10), ...rep('CCCCC', 8), ...rep('CC CC', 5), ...rep('.....', 20)]));
  expect([g.phase, count(events, 'fall')]).toEqual(['finished', 0]);
});
test('a dead or finished ball gets no input', () => {
  const g = createGame('arcade', mk(rep('.....', 20)), 0, 1);
  g.balls[0].dead = 1;
  expect(driverInput(g, 0, T)).toEqual({ throttle: 0, steer: 0, jump: false });
});
test('is deterministic', () => {
  const t = parseTrack(slice);
  expect(drive(t).g.balls[0].finishTime).toBe(drive(t).g.balls[0].finishTime);
});

test('leaves a single-lane stretch that ends in a hole further on without falling', () => {
  // from inside the bridge every fixed-lane plan dies within the look-ahead: staying hits the hole at the far end
  const track = mk(['SSSSS', ...rep('.....', 10), ...rep('  .  ', 10), ...rep('.....', 8), ...rep('.   .', 10), ...rep('.....', 10), 'FFFFF']);
  const g = createGame('practice', track, 0, 1);
  let falls = 0;
  for (let n = 0; n < 120 * 30 && g.phase !== 'finished' && g.phase !== 'over'; n++) {
    stepGame(g, [driverInput(g, 0, T)], T);
    falls += g.events.filter(e => e.type === 'fall').length;
  }
  expect([g.phase, falls]).toEqual(['finished', 0]);
});

test('an expert bot gives the same inputs as driverInput', () => {
  const a = createGame('arcade', parseTrack(slice), 0, 1), b = createGame('arcade', parseTrack(slice), 0, 1);
  const bot = createBot(EXPERT);
  for (let n = 0; n < 120 * 5; n++) {
    const want = driverInput(a, 0, T), got = bot(b, 0, T);
    expect(got).toEqual(want);
    stepGame(a, [want], T); stepGame(b, [got], T);
  }
});
test('a beginner bot keeps a decision for 0.3 s: its jump input changes at most once per 36 ticks', () => {
  const g = createGame('practice', mk([...rep('.....', 10), ...rep('     ', 2), ...rep('.....', 10), ...rep('     ', 2), ...rep('.....', 20)]), 0, 1);
  const bot = createBot(BEGINNER);
  let prev = false, lastChange = -99, closest = 99;
  for (let n = 0; n < 120 * 6 && g.phase !== 'finished'; n++) {
    const input = bot(g, 0, T);
    if (input.jump !== prev) { closest = Math.min(closest, n - lastChange); lastChange = n; prev = input.jump; }
    stepGame(g, [input], T);
  }
  expect(closest).toBeGreaterThanOrEqual(36);
});
test('a beginner bot still clears a 2-row gap on an otherwise flat track', () => {
  const g = createGame('practice', mk([...rep('.....', 30), ...rep('     ', 2), ...rep('.....', 30)]), 0, 1);
  const bot = createBot(BEGINNER);
  let falls = 0;
  for (let n = 0; n < 120 * 30 && g.phase === 'ready' || g.phase === 'running'; n++) {
    stepGame(g, [bot(g, 0, T)], T);
    falls += g.events.filter(e => e.type === 'fall').length;
  }
  expect([g.phase, falls]).toEqual(['finished', 0]);
});

describe('human limits (match opponents)', () => {
  const flat = () => createGame('match', mk(rep('.....', 80)), 0, 1);
  const human = (extra: Partial<Skill>): Skill => ({ ...EXPERT, ...extra });

  test('reaction: it does nothing for that long at the start, and again after a respawn', () => {
    const g = createGame('match', mk([...rep('.....', 12), ...rep('  .  ', 1), ...rep('     ', 40), ...rep('.....', 20)]), 0, 1);
    const bot = createBot(human({ react: 0.5 }));
    const throttle: number[] = [];
    let respawnAt = -1;
    for (let n = 0; n < 120 * 12 && respawnAt < 0; n++) {
      const input = bot(g, 0, T);
      throttle.push(input.throttle);
      stepGame(g, [input], T);
      if (g.events.some(e => e.type === 'respawn')) respawnAt = n + 1;
    }
    expect(throttle.slice(0, 60).every(t => t === 0)).toBe(true);
    expect(throttle[60]).toBe(1);
    expect(respawnAt).toBeGreaterThan(0); // the gap cannot be crossed, so it fell
    for (let n = 0; n < 60; n++) expect(bot(g, 0, T).throttle).toBe(0);
    expect(bot(g, 0, T).throttle).toBe(1);
  });
  test('lag: it presses jump later than a bot without lag', () => {
    const firstJumpZ = (skill: Skill) => {
      const g = createGame('match', mk([...rep('.....', 30), ...rep('     ', 2), ...rep('.....', 30)]), 0, 1);
      const bot = createBot(skill);
      for (let n = 0; n < 120 * 10; n++) {
        const input = bot(g, 0, T);
        if (input.jump) return g.balls[0].z;
        stepGame(g, [input], T);
      }
      return -1;
    };
    const sharp = firstJumpZ(EXPERT), late = firstJumpZ(human({ lag: 0.1 }));
    expect(sharp).toBeGreaterThan(0);
    expect(late - sharp).toBeGreaterThan(0.8); // 0.1 s at 14 rows/s is 1.4 rows
    expect(late - sharp).toBeLessThan(2);
  });
  test('top: it eases off at that speed on a green lane, but not when a gap is coming', () => {
    const topSpeed = (skill: Skill, tail: string[]) => {
      const g = createGame('match', mk([...rep('.....', 10), ...rep('..G..', 40), ...tail]), 0, 1);
      const bot = createBot(skill);
      let top = 0;
      for (let n = 0; n < 120 * 20 && g.phase !== 'finished'; n++) {
        stepGame(g, [bot(g, 0, T)], T);
        top = Math.max(top, g.balls[0].speed);
      }
      expect(g.phase).toBe('finished');
      return top;
    };
    const road = rep('.....', 70), gap = [...rep('     ', 8), ...rep('.....', 60)];
    expect(topSpeed(EXPERT, road)).toBeGreaterThan(24);
    expect(topSpeed(human({ top: 17 }), road)).toBeLessThan(17.5);
    expect(topSpeed(human({ top: 17 }), gap)).toBeGreaterThan(22); // it needs the speed to clear 8 rows
  });
  test('slip: jump timing varies with the seed and repeats for the same seed', () => {
    const jumpTicks = (seed: number) => {
      const g = createGame('match', mk([...rep('.....', 30), ...rep('     ', 2), ...rep('.....', 30), ...rep('     ', 2), ...rep('.....', 30)]), 0, 1);
      const bot = createBot(human({ slip: 0.12 }), seed), at: number[] = [];
      let prev = false;
      for (let n = 0; n < 120 * 12; n++) {
        const input = bot(g, 0, T);
        if (input.jump && !prev) at.push(n);
        prev = input.jump;
        stepGame(g, [input], T);
      }
      return at;
    };
    expect(jumpTicks(1)).toEqual(jumpTicks(1));
    expect([2, 3, 4, 5].some(seed => String(jumpTicks(seed)) !== String(jumpTicks(1)))).toBe(true);
  });
  test('five levels; the top one is the flawless expert, the others all have a start reaction', () => {
    expect(LEVELS).toHaveLength(5);
    expect(LEVELS[4]).toEqual(EXPERT);
    for (const l of LEVELS.slice(0, 4)) expect(l.react).toBeGreaterThanOrEqual(0.3);
    const g = flat(), bot = createBot(LEVELS[0]);
    expect(bot(g, 0, T).throttle).toBe(0);
  });
});
