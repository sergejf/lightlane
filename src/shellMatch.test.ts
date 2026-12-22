// @vitest-environment happy-dom
import { afterEach, expect, test } from 'vitest';
import { closeGame, openGame, type Bench, type Routes } from './shell.testkit';
import { withZones } from './sim/track';

afterEach(closeGame);
const ended = (g: Bench) => g.until(() => g.menu() !== null);
const flat = (n: number) => Array<string>(n).fill('.....');
const row = (id: number, name: string) => ({ id, name, author: 'Maker', country: null, band: 0, rows: 40, checkpoints: 0, record: null, stars: null, votes: 0, isNew: false });
/** A players' track nobody can finish: a gap no jump clears. */
const PIT: Routes = {
  'GET /api/tracks/in/0/top/0': { body: { tracks: [row(9, 'Pit')], more: false, counts: { top: 1, new: 0 } } },
  'GET /api/tracks/9': { body: { id: 9, name: 'Pit', band: 0, tune: 2, def: { name: 'Pit', seconds: 20, rows: withZones([...flat(10), ...Array<string>(60).fill('     '), ...flat(5)]) } } },
};
const pick = async (g: Bench) => { for (let k = 0; k < 4; k++) await g.tap('Enter'); };

test('a match won: rounds, result, record, and on to the next rival', async () => {
  const g = await openGame({ search: '?mode=match' });
  g.hold('ArrowUp');
  await g.pass(50);
  expect(g.$('.hud-mid .hud-label')!.textContent).toBe('Round 1 of 3 · You 0 – 0 Comet');
  const seen: unknown[] = [];
  for (const go of ['Round 2', 'Round 3', 'See the result']) { await ended(g); seen.push(g.menu()); await g.click(go); }
  expect(seen).toMatchInlineSnapshot(`
    [
      [
        "ROUND WON",
        "Round 1 of 3 · 1. One",
        "You 2.41 s  ·  Comet 2.48 s",
        "You were 0.07 s faster",
        "Rounds: you 1 – 0 Comet",
        "> [Round 2: 2. Two]",
      ],
      [
        "ROUND WON",
        "Round 2 of 3 · 2. Two",
        "You 1.98 s  ·  Comet 2.05 s",
        "You were 0.07 s faster",
        "Rounds: you 2 – 0 Comet",
        "> [Round 3: 3. Three]",
      ],
      [
        "ROUND WON",
        "Round 3 of 3 · 3. Three",
        "You 1.69 s  ·  Comet 1.77 s",
        "You were 0.07 s faster",
        "Rounds: you 3 – 0 Comet",
        "> [See the result]",
      ],
    ]
  `);
  expect(g.menu()).toMatchInlineSnapshot(`
    [
      "YOU WIN",
      "Rounds: you 3 – 0 Comet",
      "Total time: you 6.08 s  ·  Comet 6.30 s",
      "Your record against Comet: 1 won, 0 lost",
      "> [Next rival: Ace  ▶]",
      "  [Rematch]",
      "  [Change tracks or rival]",
      "  [Back to the title]",
    ]
  `);
  expect(g.log.slice(-4)).toMatchInlineSnapshot(`
    [
      "audio blip confirm",
      "count screen {"screen":"matchResult","mode":"match"}",
      "audio blip record",
      "audio setMenu true",
    ]
  `);
  expect(g.$('.celebrate')!.textContent).toBe('YOU WIN');
  expect(g.save()).toMatchObject({ opponent: 3, vs: [[0, 0], [0, 0], [1, 0], [0, 0], [0, 0]] });
  await g.click('Next rival');
  expect(g.save()).toMatchObject({ opponent: 4 });
  await g.pass(50);
  expect(g.$('.hud-mid .hud-label')!.textContent).toBe('Round 1 of 3 · You 0 – 0 Ace');
  expect(g.game().trackIndex).toBe(0);
});

test('a match lost, and the ways on from it', async () => {
  const g = await openGame({ search: '?mode=match', save: { opponent: 5, vs: [[0, 0], [0, 0], [0, 0], [0, 0], [2, 3]] } });
  g.hold('ArrowDown');
  await ended(g);
  expect(g.menu()).toMatchInlineSnapshot(`
    [
      "ROUND LOST",
      "Round 1 of 3 · 1. One",
      "You 7.53 s  ·  Machine 2.41 s",
      "Machine was 5.13 s faster",
      "Rounds: you 0 – 1 Machine",
      "> [Round 2: 2. Two]",
    ]
  `);
  for (const go of ['Round 2', 'Round 3', 'See the result']) { await ended(g); await g.click(go); }
  expect(g.menu()).toMatchInlineSnapshot(`
    [
      "MACHINE WINS",
      "Rounds: you 0 – 3 Machine",
      "Total time: you 18.60 s  ·  Machine 6.08 s",
      "Your record against Machine: 2 won, 4 lost",
      "> [Rematch]",
      "  [Change tracks or rival]",
      "  [Back to the title]",
    ]
  `);
  expect(g.$('.celebrate')).toBeNull();
  await g.click('Rematch');
  expect(g.save()).toMatchObject({ opponent: 5, vs: [[0, 0], [0, 0], [0, 0], [0, 0], [2, 4]] });
  await ended(g);
  expect(g.menu()).toContain('Rounds: you 0 – 1 Machine'); // counted afresh
  for (const go of ['Round 2', 'Round 3', 'See the result']) { await ended(g); await g.click(go); }
  await g.click('Change tracks');
  expect(g.page()).toBe('MATCH');
});

test('the strongest rival beaten: nobody comes next', async () => {
  // the player starts in a fast lane, the rival in a slow one, with a gap between them
  const g = await openGame({ save: { opponent: 5 }, routes: { ...PIT, 'GET /api/tracks/9': { body: { id: 9, name: 'Lane', band: 0, tune: 2, def: { name: 'Lane', seconds: 20, rows: withZones(Array<string>(40).fill('.G R ')) } } } } });
  await g.click('Match');
  await pick(g); await g.pass(1300);
  g.hold('ArrowUp');
  for (const go of ['Round 2', 'Round 3', 'See the result']) { await ended(g); await g.click(go); }
  expect(g.menu()!.filter(l => l.includes('[') || l === 'YOU WIN')).toEqual(['YOU WIN', '> [Rematch]', '  [Change tracks or rival]', '  [Back to the title]']);
  await g.click('Back to the title');
  expect(g.menu()![0]).toBe('LIGHTLANE');
});

test("a match set up on a player's track that neither finishes: ties, fetched once", async () => {
  const g = await openGame({ routes: PIT });
  await g.click('Match');
  await pick(g);
  await g.pass(1000);
  expect(g.page()).toBe('MATCH');
  await g.pass(300);
  expect(g.page()).toBeNull();
  await g.pass(50);
  expect(g.game().track.name).toBe('Pit');
  expect(g.level()).toBe(0.83);
  await ended(g);
  expect(g.menu()).toMatchInlineSnapshot(`
    [
      "ROUND TIED",
      "Round 1 of 3 · Pit",
      "You did not finish  ·  Comet did not finish",
      "Rounds: you 0 – 0 Comet",
      "> [Round 2: Pit]",
    ]
  `);
  await g.click('Round 2'); await ended(g); await g.click('Round 3'); await ended(g); await g.click('See the result');
  expect(g.menu()).toMatchInlineSnapshot(`
    [
      "A TIE",
      "Rounds: you 0 – 0 Comet",
      "Total time: you 297.00 s  ·  Comet 297.00 s",
      "Your record against Comet: 0 won, 0 lost",
      "> [Rematch]",
      "  [Change tracks or rival]",
      "  [Back to the title]",
    ]
  `);
  expect(g.save()).toMatchObject({ vs: [[0, 0], [0, 0], [0, 0], [0, 0], [0, 0]] });
  expect(g.calls.filter(c => c.what === 'GET /api/tracks/9')).toHaveLength(1);
});

test("a player's track that cannot be loaded, or is no track, keeps the match screen", async () => {
  for (const answer of ['lost', { body: { id: 9, name: 'Pit', band: 0, tune: 2, def: { name: 'Pit', seconds: 20, rows: ['x'] } } }] as const) {
    const g = await openGame({ routes: { ...PIT, 'GET /api/tracks/9': answer } });
    await g.click('Match');
    await pick(g);
    await g.pass(1300);
    expect(g.page()).toBe('MATCH');
    expect(g.$('section.match')!.textContent).toContain('A track could not be loaded');
    closeGame();
  }
});

test('two balls pressed together: contact is heard at most every 150 ms', async () => {
  const g = await openGame({ routes: { ...PIT, 'GET /api/tracks/9': { body: { id: 9, name: 'Long', band: 0, tune: 2, def: { name: 'Long', seconds: 20, rows: withZones(flat(160)) } } } } });
  await g.click('Match');
  await pick(g); await g.pass(1300); await g.pass(10);
  const press = (code: string, on: boolean) => (on ? g.hold(code) : g.release(code)), at: number[] = [];
  let seen = 0;
  for (let t = 0; t < 8000; t += 10) { // the player keeps leaning on the rival, wherever it goes
    const [me, rival] = g.game().balls;
    press('ArrowUp', rival.z > me.z); press('ArrowDown', rival.z <= me.z); press('ArrowRight', rival.x > me.x); press('ArrowLeft', rival.x < me.x);
    await g.pass(10, 10);
    const n = g.log.filter(l => l.startsWith('heard contact')).length;
    if (n > seen) { at.push(performance.now()); seen = n; }
  }
  const gaps = at.slice(1).map((t, k) => t - at[k]);
  expect(gaps.length).toBeGreaterThan(5);
  expect(Math.min(...gaps)).toBeGreaterThanOrEqual(150);
  expect(Math.min(...gaps)).toBeLessThan(170); // and no less often than that
});
