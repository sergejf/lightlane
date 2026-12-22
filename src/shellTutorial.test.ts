// @vitest-environment happy-dom
import { afterEach, expect, test } from 'vitest';
import { closeGame, openGame, type Bench } from './shell.testkit';

afterEach(closeGame);
const ended = (g: Bench) => g.until(() => g.menu() !== null);

test('the tutorial from the first track to the last, time and score carried over', async () => {
  const g = await openGame({ save: { bestScore: 700, reached: 1 } });
  await g.click('Tutorial');
  g.hold('ArrowUp');
  await ended(g);
  expect(g.menu()).toMatchInlineSnapshot(`
    [
      "TRACK COMPLETE",
      "1. One",
      "Time left 3.59 s  ·  Jumps left 7",
      "Score 659",
      "> [Continue]",
    ]
  `);
  expect(g.save()).toMatchObject({ bestScore: 700, reached: 1 });
  const { clock, score } = g.game();
  await g.click('Continue');
  await g.pass(10);
  expect(g.level()).toBe(1 / 12);
  expect(g.game()).toMatchObject({ trackIndex: 1, score, clock: clock + 6 });
  await ended(g);
  g.log.length = 0;
  await g.click('Continue');
  expect(g.log).toEqual(['audio blip confirm', 'count screen {"screen":"playing","mode":"arcade"}', 'audio setMenu false']);
  await ended(g);
  expect(g.menu()).toMatchInlineSnapshot(`
    [
      "ALL TRACKS COMPLETE",
      "Final score 3052",
      "New best score!",
      "> [Continue]",
    ]
  `);
  expect(g.save()).toMatchObject({ reached: 2, bestScore: Math.round(g.game().score) });
  await g.click('Continue');
  expect(g.menu()![0]).toBe('LIGHTLANE');
});

test('hints appear at their rows, one after another, and again in the next run', async () => {
  const g = await openGame({ search: '?mode=arcade' });
  const hint = () => g.$('.hud-hint')!.textContent;
  g.hold('ArrowUp');
  await g.until(() => hint() !== '');
  expect([hint(), Math.floor(g.game().balls[0].z)]).toMatchInlineSnapshot(`
    [
      "First hint",
      6,
    ]
  `);
  await g.until(() => hint() !== 'First hint');
  expect(hint()).toBe('Second hint');
  await g.tap('Escape'); await g.click('Back to the title'); await g.click('Tutorial');
  await g.until(() => hint() === 'First hint');
});

test('out of time, with and without a best score', async () => {
  const g = await openGame({ search: '?mode=arcade' });
  g.hold('ArrowDown');
  await ended(g);
  expect(g.menu()).toMatchInlineSnapshot(`
    [
      "OUT OF TIME",
      "You reached 1. One",
      "Score 240",
      "New best score!",
      "> [Continue]",
    ]
  `);
  expect(g.log.filter(l => /blip|count screen/.test(l)).slice(-2)).toEqual(['audio blip record', 'count screen {"screen":"runOver","mode":"arcade"}']);
  closeGame();
  const h = await openGame({ search: '?mode=arcade&track=2', save: { bestScore: 9000 } });
  h.hold('ArrowDown');
  await ended(h);
  expect(h.menu()).toMatchInlineSnapshot(`
    [
      "OUT OF TIME",
      "You reached 2. Two",
      "Score 240",
      "Best 9000",
      "> [Continue]",
    ]
  `);
  expect(h.log).not.toContain('audio blip record');
});

test('R does nothing here', async () => {
  const g = await openGame({ search: '?mode=arcade' });
  g.hold('ArrowUp'); await g.pass(800);
  const before = g.game();
  await g.tap('KeyR');
  expect(g.game()).toBe(before);
});
