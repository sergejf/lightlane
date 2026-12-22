// @vitest-environment happy-dom
import { afterEach, expect, test } from 'vitest';
import { closeGame, GAP_TRACK, ONLINE_TRACK, openGame, POSTED, type Bench, type Setup } from './shell.testkit';
import { encodeReplay } from './sim/replay';
import { withZones } from './sim/track';

afterEach(closeGame);
const RACE = '?mode=race&t=7';
const ended = (g: Bench) => g.until(() => g.menu() !== null);
const posts = (g: Bench) => g.calls.filter(c => c.what.startsWith('POST')).map(c => c.what);
const answer = (body: object) => ({ 'POST /api/tracks/7/results': { body: { ...POSTED, ...body } } });
const refused = (body: object, status = 400) => ({ 'POST /api/tracks/7/results': { status, body } });
const load = (body: object) => ({ 'GET /api/tracks/7': { body: { id: 7, name: 'Neon', band: 0, tune: 1, def: ONLINE_TRACK, ...body } } });
async function raced(setup: Setup = {}, key = 'ArrowUp'): Promise<Bench> {
  const g = await openGame({ search: RACE, ...setup });
  g.hold(key);
  await ended(g);
  g.release(key);
  return g;
}
/** An answer the test gives when it wants to. */
function later() {
  let give!: (body: object) => void;
  const answer = new Promise<{ body: unknown }>(r => { give = body => r({ body: { ...POSTED, ...body } }); });
  return { give, route: () => answer };
}

test('a race posted: result, rank, banner, report after the result', async () => {
  const g = await raced();
  expect(g.menu()).toMatchInlineSnapshot(`
    [
      "FINISHED",
      "Neon",
      "Your result: 3.13 s",
      "Rank 12",
      "> [Race again]",
      "  [Back to the tracks]",
      "  [Copy challenge | Dare a friend to beat you]",
    ]
  `);
  expect(g.$('.celebrate')!.textContent).toBe('PERSONAL BEST');
  expect(g.log.slice(-4)).toMatchInlineSnapshot(`
    [
      "count race_end {"track":7,"finished":true,"falls":0,"private":false,"ghost":false}",
      "count screen {"screen":"raceDone","mode":"race"}",
      "audio setMenu true",
      "audio blip best",
    ]
  `);
  expect(posts(g)).toEqual(['POST /api/tracks/7/results', 'POST /api/tracks/7/report']);
  expect(g.calls.at(-1)!.body).toEqual({ rows: 40, finished: true, falls: [] });
  await g.click('Back to the tracks');
  expect(g.page()).toBe('ONLINE TRACKS');
});

test('while the server checks the run, the screen says so', async () => {
  const wait = later();
  const g = await raced({ routes: { 'POST /api/tracks/7/results': wait.route } });
  expect(g.menu()).toMatchInlineSnapshot(`
    [
      "FINISHED",
      "Neon",
      "Your result: 3.13 s",
      "Checking your run…",
      "> [Race again]",
      "  [Back to the tracks]",
    ]
  `);
  expect(posts(g)).toEqual(['POST /api/tracks/7/results']);
  wait.give({});
  await g.pass(50);
  expect(g.menu()).toContain('Rank 12');
});

test('what each answer says', async () => {
  const say = async (setup: Setup) => { const g = await raced(setup); const out = [...g.menu()!.slice(2).filter(l => !l.includes('[')), g.$('.celebrate')?.textContent ?? 'no banner', g.log.at(-1), ...posts(g)]; closeGame(); return out; };
  expect({
    record: await say({ routes: answer({ record: true, top10: true, rank: 1 }) }),
    top10: await say({ routes: answer({ top10: true, rank: 4 }) }),
    first: await say({ routes: answer({ rank: 1, players: 9, finishers: 1 }) }),
    notBetter: await say({ routes: answer({ improved: false, rank: 15 }) }),
    unranked: await say({ routes: answer({ rank: 0 }) }),
    bad: await say({ routes: refused({ error: 'bad' }) }),
    limit: await say({ routes: refused({ error: 'slow', ref: 'RP2' }, 429) }),
    lost: await say({ routes: { 'POST /api/tracks/7/results': 'lost' } }),
  }).toMatchInlineSnapshot(`
    {
      "bad": [
        "Your result: 3.13 s",
        "The server could not confirm this run: it was not posted.",
        "no banner",
        "audio setMenu true",
        "POST /api/tracks/7/results",
        "POST /api/tracks/7/report",
      ],
      "first": [
        "Your result: 3.13 s",
        "Rank 1",
        "You are the first player to finish this track!",
        "PERSONAL BEST",
        "audio blip best",
        "POST /api/tracks/7/results",
        "POST /api/tracks/7/report",
      ],
      "limit": [
        "Your result: 3.13 s",
        "Your result was not posted. You have posted a lot of runs in the last hour. Take a break, then try again. (code RP2)",
        "no banner",
        "audio setMenu true",
        "POST /api/tracks/7/results",
        "POST /api/tracks/7/report",
      ],
      "lost": [
        "Your result: 3.13 s",
        "Could not reach the server: your result was not posted.",
        "no banner",
        "audio setMenu true",
        "POST /api/tracks/7/results",
        "POST /api/tracks/7/report",
      ],
      "notBetter": [
        "Your result: 3.13 s",
        "Your best stays at rank 15",
        "no banner",
        "audio setMenu true",
        "POST /api/tracks/7/results",
        "POST /api/tracks/7/report",
      ],
      "record": [
        "Your result: 3.13 s",
        "Rank 1",
        "You beat 100% of players.",
        "NEW RECORD",
        "audio blip record",
        "POST /api/tracks/7/results",
        "POST /api/tracks/7/report",
      ],
      "top10": [
        "Your result: 3.13 s",
        "Rank 4",
        "You beat 84% of players.",
        "TOP 10",
        "audio blip top10",
        "POST /api/tracks/7/results",
        "POST /api/tracks/7/report",
      ],
      "unranked": [
        "Your result: 3.13 s",
        "PERSONAL BEST",
        "audio blip best",
        "POST /api/tracks/7/results",
        "POST /api/tracks/7/report",
      ],
    }
  `);
});

test('out of time and out of jumps', async () => {
  const slow = await raced({}, 'ArrowDown');
  expect(slow.menu()).toMatchInlineSnapshot(`
    [
      "OUT OF TIME",
      "Neon",
      "Your result: 35 rows",
      "Rank 12",
      "> [Race again]",
      "  [Back to the tracks]",
      "  [Copy challenge | Dare a friend to beat you]",
    ]
  `);
  closeGame();
  const g = await openGame({ search: RACE, routes: { ...load({ def: GAP_TRACK }), ...answer({ rows: 58 }) } });
  g.hold('ArrowUp');
  for (let k = 0; k < 8; k++) { g.hold('Space'); await g.pass(100); g.release('Space'); await g.pass(500); }
  expect(g.$('.hud-hint')!.textContent).toBe('No jumps left');
  await ended(g);
  expect(g.menu()).toMatchInlineSnapshot(`
    [
      "OUT OF JUMPS",
      "Neon",
      "No jumps left to cross the gap",
      "Your result: 58 rows",
      "Rank 12",
      "> [Race again]",
      "  [Back to the tracks]",
      "  [Copy challenge | Dare a friend to beat you]",
    ]
  `);
});

test('checkpoints tell what they give', async () => {
  const g = await openGame({ search: RACE });
  g.hold('ArrowUp');
  await g.until(() => g.$('.hud-hint')!.textContent !== '');
  expect(g.$('.hud-hint')!.textContent).toBe('Checkpoint  +3 s  +2 jumps');
  expect(g.$('.hud-mid .hud-label')!.textContent).toBe('Neon');
  expect(g.level()).toBe(0.5); // the music of the track's tune, not of its place in a list
});

test('started from the list: the known best is not posted again, the race is still reported', async () => {
  const g = await openGame({ search: '?t=7', routes: { 'GET /api/tracks/7/board': { body: { top: [], you: { rows: 40, ticks: 1, rank: 2, name: null, country: null, at: '' } } } } });
  await g.pass(100);
  await g.tap('Enter');
  await g.pass(1000);
  expect(g.page()).toBe('ONLINE TRACKS');
  await g.pass(200);
  expect(g.page()).toBeNull();
  g.hold('ArrowUp');
  await ended(g);
  expect(g.menu()).toMatchInlineSnapshot(`
    [
      "FINISHED",
      "Neon",
      "Your result: 3.13 s",
      "Your best: 0.01 s",
      "> [Race again]",
      "  [Back to the tracks]",
    ]
  `);
  expect(posts(g)).toEqual(['POST /api/tracks/7/report']);
  await g.click('Race again');
  await g.pass(50);
  expect(g.game().phase).toBe('ready');
});

test('against the ghost of the record, again after R and Race again; without one, a hint', async () => {
  const ghost = { body: encodeReplay([{ count: 600, throttle: 1, steer: 0, jump: false }]) };
  const g = await openGame({ search: '?t=7', routes: { 'GET /api/tracks/7/ghost': ghost } });
  await g.pass(100);
  await g.tap('KeyG'); await g.pass(1200); await g.pass(50);
  g.hold('ArrowUp'); await g.pass(600);
  expect(Math.abs(g.ghost()!.z - g.game().balls[0].z)).toBeLessThan(1); // driven alike
  await g.tap('KeyR');
  await g.pass(50);
  expect(g.ghost()).toBeDefined();
  await ended(g);
  expect(g.log.find(l => l.startsWith('count race_end'))).toContain('"ghost":true');
  await g.click('Race again'); await g.pass(50);
  expect(g.ghost()).toBeDefined();
  closeGame();
  const h = await openGame({ search: '?t=7' });
  await h.pass(100);
  await h.tap('KeyG'); await h.pass(1200); await h.pass(50);
  expect(h.$('.hud-hint')!.textContent).toBe('No ghost for this track yet');
  expect(h.ghost()).toBeUndefined();
});

test('R starts the race over, unposted and uncounted; not while paused', async () => {
  const g = await openGame({ search: RACE });
  g.hold('ArrowUp'); await g.pass(1000);
  const first = g.game();
  g.log.length = 0;
  await g.tap('KeyR');
  expect(g.game()).not.toBe(first);
  expect(g.log).toEqual(['audio setMenu false']);
  expect(posts(g)).toEqual([]);
  await g.tap('Escape');
  const paused = g.game();
  await g.tap('KeyR');
  expect(g.game()).toBe(paused);
  await g.click('Back to the tracks');
  expect(g.page()).toBe('ONLINE TRACKS');
});

test('falls are reported by row', async () => {
  const g = await openGame({ search: RACE });
  g.hold('ArrowUp'); g.hold('ArrowRight');
  await g.until(() => g.log.includes('heard fall 0'));
  g.release('ArrowRight');
  await ended(g);
  expect(g.calls.at(-1)).toMatchInlineSnapshot(`
    {
      "body": {
        "falls": [
          0,
        ],
        "finished": true,
        "rows": 40,
      },
      "what": "POST /api/tracks/7/report",
    }
  `);
});

test('a top 10 without a name is asked for one after the banner, then for a vote', async () => {
  const g = await raced({ routes: { ...answer({ top10: true, named: false, canVote: true }), 'PUT /api/me': { body: {} }, 'PUT /api/tracks/7/vote': { body: {} } } });
  await g.pass(2300);
  expect(g.$('.namebox')).toBeNull();
  await g.pass(200);
  expect(g.$('.namebox h2')!.textContent).toBe('You made the top 10!');
  expect(g.$('.votebox')).toBeNull();
  await g.click('Stay anonymous');
  expect(g.$('.namebox')).toBeNull();
  await g.click('Easy'); g.$('.votebox [aria-label="4 stars"]')!.click(); await g.pass(50);
  expect(g.calls.at(-1)).toEqual({ what: 'PUT /api/tracks/7/vote', body: { stars: 4, hard: 0 } });
  await g.click('Race again');
  expect(g.$('.votebox')).toBeNull();
});

test('a vote is asked at once without a banner, after 2.4 s with one, and never of who raced on', async () => {
  const plain = await raced({ routes: answer({ improved: false, canVote: true, vote: { stars: 2, hard: 1 } }) });
  await plain.pass(10);
  expect(plain.$('.votebox')!.textContent).toContain('Your vote');
  closeGame();
  const g = await raced({ routes: answer({ canVote: true }) });
  await g.pass(2300);
  expect(g.$('.votebox')).toBeNull();
  await g.pass(200);
  expect(g.$('.votebox')).not.toBeNull();
  closeGame();
  const on = await raced({ routes: answer({ canVote: true, top10: true, named: false }) });
  await on.click('Race again'); await on.pass(2500);
  expect([on.$('.votebox'), on.$('.namebox')]).toEqual([null, null]);
  closeGame();
  // even when the next race is over before the first one's box was due
  const quick = await raced({ routes: { ...load({ def: { ...ONLINE_TRACK, checkpoints: [], rows: withZones(Array<string>(15).fill('.....')) } }), ...answer({ canVote: true }) } });
  const from = performance.now();
  await quick.click('Race again'); quick.hold('ArrowUp'); await ended(quick);
  expect(performance.now() - from).toBeLessThan(2400);
  await quick.pass(2400);
  expect(quick.$('.votebox')).toBeNull();
});

test('a challenge copied, and the link shown where the clipboard is blocked', async () => {
  const g = await raced();
  await g.click('Copy challenge');
  expect(g.copied).toMatchInlineSnapshot(`
    [
      "I finished “Neon” on Lightlane in 3.33 s. 14 of 19 other players have finished it. Can you beat me?
    http://localhost:3000/?t=7&by=5",
    ]
  `);
  expect(g.menu()!.slice(-3)).toMatchInlineSnapshot(`
    [
      "  [Race again]",
      "  [Back to the tracks]",
      "> [✓ Challenge copied | Paste it in a message]",
    ]
  `);
  closeGame();
  const h = await raced({ clipboard: false });
  await h.click('Copy challenge');
  expect(h.menu()!.find(l => l.startsWith('Copy this link'))).toMatchInlineSnapshot(`"Copy this link and send it: http://localhost:3000/?t=7&by=5"`);
});

test('a race from a challenge link says who is ahead', async () => {
  const from = (ticks: number) => ({ 'GET /api/tracks/7/by/3': { body: { name: 'Ana', country: null, rows: 40, ticks, players: 3, finished: 2 } } });
  const g = await raced({ search: `${RACE}&by=3`, routes: from(1) });
  expect(g.menu()).toMatchInlineSnapshot(`
    [
      "FINISHED",
      "Neon",
      "Your result: 3.13 s",
      "Rank 12",
      "Ana is still ahead: 0.01 s",
      "> [Race again]",
      "  [Back to the tracks]",
      "  [Copy challenge | Dare a friend to beat you]",
    ]
  `);
  closeGame();
  const h = await raced({ search: `${RACE}&by=3`, routes: from(9999) });
  expect(h.menu()).toContain('You beat Ana’s challenge!');
});

test('a private test from My tracks: no rank, no report, and back there', async () => {
  const mine = { id: 7, name: 'Neon', tune: 1, band: 0, rows: 40, checkpoints: 1, seconds: 6, predicted: 6, private: true, hidden: false, test: null, canPublish: false, unproven: false, finished: 0, hard: [0, 0, 0], players: 0, stars: null, votes: 0, rank: null, removal: null };
  const from = async (more: object, key = 'ArrowUp') => {
    const g = await openGame({ routes: { ...load({ private: true, ...more }), ...answer({ rows: key === 'ArrowUp' ? 40 : 5, canVote: true }), 'GET /api/mine': { body: { player: 5, places: 20, tracks: [mine] } } } });
    await g.click('My tracks'); await g.pass(50);
    await g.tap('Enter'); await g.pass(50);
    expect(g.page()).toBeNull();
    g.hold(key);
    await ended(g);
    g.release(key);
    await g.pass(3000);
    return g;
  };
  const g = await from({});
  expect(g.menu()).toMatchInlineSnapshot(`
    [
      "FINISHED",
      "Neon",
      "Your result: 3.13 s",
      "Test run saved: the track can be published.",
      "> [Race again]",
      "  [Back to My tracks]",
    ]
  `);
  expect(posts(g)).toEqual(['POST /api/tracks/7/results']);
  expect([g.$('.celebrate'), g.$('.votebox')]).toEqual([null, null]);
  await g.click('Back to My tracks');
  expect(g.page()).toBe('MY TRACKS');
  await g.tap('Escape');
  expect(g.menu()![0]).toBe('LIGHTLANE');
  closeGame();
  expect((await from({ unproven: true }, 'ArrowDown')).menu()![3]).toMatchInlineSnapshot(`"Test run saved. Finish the track to publish it: the test drivers could not."`);
});

test('runs with changed physics, or driven by the computer on the public site, are neither posted nor counted', async () => {
  for (const setup of [{ search: `${RACE}&tune=1` }, { search: `${RACE}&autopilot=1`, dev: false }]) {
    const g = await raced(setup);
    expect(posts(g)).toEqual([]);
    expect(g.log.some(l => l.startsWith('count race_end'))).toBe(false);
    expect(g.menu()!.filter(l => !l.includes('['))).toHaveLength(3);
    closeGame();
  }
  const g = await raced({ search: `${RACE}&autopilot=1` });
  expect(posts(g)).toHaveLength(2);
});

test('a track that is no track keeps the list and says so', async () => {
  const g = await openGame({ search: '?t=7', routes: load({ def: { name: 'Neon', seconds: 6, rows: ['x'] } }) });
  await g.pass(100);
  await g.tap('Enter'); await g.pass(1200);
  expect(g.page()).toBe('ONLINE TRACKS');
  expect(g.$('section.tracks footer')!.textContent).toBe('The track could not be loaded. Try again in a moment.');
});

test('the track of the address arrives late, while another is being raced: the race goes on and ends', async () => {
  let give!: () => void;
  const first = new Promise<{ body: unknown }>(done => { give = () => done({ body: { id: 7, name: 'Neon', band: 0, tune: 1, def: ONLINE_TRACK } }); });
  let n = 0;
  const g = await openGame({ search: RACE, routes: { 'GET /api/tracks/7': () => (n++ ? { body: { id: 7, name: 'Neon', band: 0, tune: 1, def: ONLINE_TRACK } } : first) } });
  await g.pass(100); await g.tap('Enter'); await g.pass(1200); await g.pass(50);
  const run = g.game();
  give(); await g.pass(50);
  await g.tap('KeyR');
  expect(g.game()).toBe(run);
  g.hold('ArrowUp'); await ended(g);
  expect(g.menu()).toEqual(['FINISHED', 'Neon', '> [Race again]', '  [Back to the tracks]']);
  expect(posts(g)).toEqual([]);
});

test('a ghost race asked for, left while it loads, and answered later: the hint goes by the run on screen', async () => {
  const track = { body: { id: 7, name: 'Neon', band: 0, tune: 1, def: ONLINE_TRACK } };
  const ghost = { body: encodeReplay([{ count: 600, throttle: 1, steer: 0, jump: false }]) };
  const leave = async () => {
    let give!: () => void;
    const slow = new Promise<typeof track>(done => { give = () => done(track); });
    let n = 0;
    const g = await openGame({ search: '?t=7', routes: { 'GET /api/tracks/7': () => (n++ ? track : slow), 'GET /api/tracks/7/ghost': ghost } });
    await g.pass(100); await g.tap('KeyG'); await g.click('Esc  Back');
    return { g, give };
  };
  const { g, give } = await leave();
  await g.click('Race'); await g.pass(100); await g.tap('KeyG'); await g.pass(1200); await g.pass(50);
  expect(g.ghost()).toBeDefined();
  give(); await g.pass(1200);
  expect(g.$('.hud-hint')!.textContent).toBe('');
  closeGame();
  const other = await leave();
  await other.g.click('Tutorial'); await other.g.pass(1200);
  other.give(); await other.g.pass(50);
  expect(other.g.$('.hud-hint')!.textContent).toBe('No ghost for this track yet'); // odd, and as it was
});

// The next two look like bugs. They are written down as they are, so that a change to them is a decision.
test('odd: after a copied challenge, the next result has the focus on leaving until the server answers', async () => {
  const wait = later();
  let n = 0;
  const g = await raced({ routes: { 'POST /api/tracks/7/results': () => (n++ ? wait.route() : { body: { ...POSTED, ticks: 9999 } }) } });
  await g.click('Copy challenge');
  await g.click('Race again');
  g.hold('ArrowUp'); await ended(g);
  expect(g.menu()!.slice(-2)).toEqual(['  [Race again]', '> [Back to the tracks]']);
});

test('odd: an answer that comes after the player raced on celebrates in the new run', async () => {
  const wait = later();
  const g = await raced({ routes: { 'POST /api/tracks/7/results': wait.route } });
  await g.click('Race again'); await g.pass(200);
  wait.give({ record: true });
  await g.pass(50);
  expect(g.menu()).toBeNull();
  expect(g.$('.celebrate')!.textContent).toBe('NEW RECORD');
});
