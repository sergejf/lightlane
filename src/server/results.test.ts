import { decodeReplay, maxTicks, runReplay } from '../sim/replay';
import { TUNING } from '../sim/tuning';
import { BUILTINS } from '../tracks/builtin';
import { drive, KEY_A, KEY_B, testApp, type TestApp } from './testkit';

const post = (t: TestApp, track: number, bytes: Uint8Array, key = KEY_A, ip?: string) => t.call('POST', `/api/tracks/${track}/results`, { key, bytes, ip });
const stored = (t: TestApp) => t.db.query('select track, rows, ticks, sim, flagged from result order by track, player');
const local = (index: number, bytes: Uint8Array) => runReplay(BUILTINS[index].def, decodeReplay(bytes, maxTicks(BUILTINS[index].def)), TUNING);

test('a real run is stored with the result the server computed', async () => {
  const t = await testApp();
  const want = local(0, drive(0));
  expect(want).toEqual({ rows: 494, ticks: BUILTINS[0].expertTicks, finished: true });
  expect(await post(t, 1, drive(0))).toEqual({ status: 200, body: { ...want, improved: true, rank: 1, record: true, top10: true, named: false, canVote: true, vote: null, player: expect.any(Number), players: 1, finishers: 1 } });
  expect(await stored(t)).toEqual([{ track: 1, rows: want.rows, ticks: want.ticks, sim: 1, flagged: true }]);
});
test('a run that stops early gets the rows it really reached, and is not flagged', async () => {
  const t = await testApp();
  const want = local(0, drive(0, 600));
  expect([want.finished, want.rows > 5, want.rows < 200]).toEqual([false, true, true]);
  expect((await post(t, 1, drive(0, 600))).body).toMatchObject({ ...want, improved: true });
  expect(await stored(t)).toEqual([{ track: 1, rows: want.rows, ticks: want.ticks, sim: 1, flagged: false }]);
});
test('a worse second run changes nothing; a better one replaces it', async () => {
  const t = await testApp();
  const mid = local(0, drive(0, 1200)), full = local(0, drive(0));
  await post(t, 1, drive(0, 1200));
  expect((await post(t, 1, drive(0, 600))).body).toMatchObject({ improved: false, record: false, top10: false, rank: 1 });
  expect(await stored(t)).toMatchObject([{ rows: mid.rows, ticks: mid.ticks }]);
  expect((await post(t, 1, drive(0))).body).toMatchObject({ improved: true, record: true, rank: 1 });
  expect(await stored(t)).toMatchObject([{ rows: full.rows, ticks: full.ticks }]);
});
test('rank counts the players ahead', async () => {
  const t = await testApp();
  await post(t, 1, drive(0), KEY_A);
  expect((await post(t, 1, drive(0, 900), KEY_B)).body).toMatchObject({ improved: true, rank: 2, record: false, top10: true });
});
test('two posts at once for one player and track: one is verified, the other is refused as slow, and one row exists', async () => {
  const t = await testApp();
  const answers = await Promise.all([post(t, 1, drive(0, 900)), post(t, 1, drive(0))]);
  expect(answers.map(a => a.status).sort()).toEqual([200, 429]);
  expect(await stored(t)).toHaveLength(1);
});
test('two different players posting at once both get stored', async () => {
  const t = await testApp();
  const answers = await Promise.all([post(t, 1, drive(0, 900), KEY_A), post(t, 1, drive(0), KEY_B)]);
  expect(answers.map(a => a.status)).toEqual([200, 200]);
  expect(await stored(t)).toHaveLength(2);
});
test("the record holder's replay becomes the ghost; a later non-record run does not replace it", async () => {
  const t = await testApp();
  await post(t, 1, drive(0, 900), KEY_A);
  expect([...(await t.call('GET', '/api/tracks/1/ghost')).body]).toEqual([...drive(0, 900)]);
  await post(t, 1, drive(0, 600), KEY_B);
  expect([...(await t.call('GET', '/api/tracks/1/ghost')).body]).toEqual([...drive(0, 900)]);
  await post(t, 1, drive(0), KEY_B);
  expect([...(await t.call('GET', '/api/tracks/1/ghost')).body]).toEqual([...drive(0)]);
});
test('a record replay too large to keep is stored without a ghost and removes the old one', async () => {
  let t = await testApp();
  await post(t, 1, drive(0, 900), KEY_A);
  t = { ...t, ...(await keep(t, { ghostBytes: 10 })) };
  expect((await post(t, 1, drive(0), KEY_B)).body).toMatchObject({ record: true });
  expect((await t.call('GET', '/api/tracks/1/ghost')).status).toBe(404);
});
test.each([['garbage', new Uint8Array([1, 2, 3])], ['empty', new Uint8Array(0)], ['wrong version', new Uint8Array([2, 1, 0, 8, 8])],
  ['too many ticks', new Uint8Array([1, ...Array.from({ length: 4 * 200 }, (_, k) => [255, 255, 8, 8][k % 4])])]])('%s is 400 bad and stores nothing, not even a player', async (_n, bytes) => {
  const t = await testApp();
  expect(await post(t, 1, bytes)).toMatchObject({ status: 400, body: { error: 'bad' } });
  expect(await t.db.query('select (select count(*)::int from result) as r, (select count(*)::int from player) as p')).toEqual([{ r: 0, p: 0 }]);
});
test('a run that never leaves the start zone is answered but not stored', async () => {
  const t = await testApp();
  expect(await post(t, 1, new Uint8Array([1, 5, 0, 8, 8]))).toEqual({ status: 200, body: { rows: 0, ticks: 0, finished: false, improved: false, rank: 0, record: false, top10: false, named: false, canVote: false, vote: null, player: expect.any(Number), players: 0, finishers: 0 } });
  expect(await stored(t)).toEqual([]);
});
test('named tells whether the player has a nickname', async () => {
  const t = await testApp();
  await t.call('PUT', '/api/me', { key: KEY_A, json: { name: 'Ada', country: 'fr' } });
  expect((await post(t, 1, drive(0, 600))).body.named).toBe(true);
});
test('no key is 401 and an unknown track is 404', async () => {
  const t = await testApp();
  expect((await t.call('POST', '/api/tracks/1/results', { bytes: drive(0, 600) })).status).toBe(401);
  expect((await post(t, 999, drive(0, 600))).status).toBe(404);
});
test('the 31st replay in an hour is refused as slow', async () => {
  const t = await testApp();
  for (let n = 0; n < 30; n++) expect((await post(t, 1, new Uint8Array([1, 1, 0, 8, 8]))).status).toBe(200);
  expect(await post(t, 1, new Uint8Array([1, 1, 0, 8, 8]))).toMatchObject({ status: 429, body: { error: 'slow' } });
  t.clock.ms += 3_600_000;
  expect((await post(t, 1, new Uint8Array([1, 1, 0, 8, 8]))).status).toBe(200);
});
test('results close at size level 2', async () => {
  const t = await testApp({ size: async () => 2 });
  expect(await post(t, 1, drive(0, 600))).toMatchObject({ status: 503, body: { error: 'full' } });
});
test('no new result row once the total cap is reached, but an existing one can still improve', async () => {
  let t = await testApp();
  t = { ...t, ...(await keep(t, { results: 1 })) };
  expect((await post(t, 1, drive(0, 600), KEY_A)).status).toBe(200);
  expect(await post(t, 1, drive(0, 600), KEY_B)).toMatchObject({ status: 503, body: { error: 'full' } });
  expect((await post(t, 1, drive(0, 900), KEY_A)).body).toMatchObject({ improved: true });
});
test('a player\'s first results on new tracks are capped per day, improving is not', async () => {
  let t = await testApp();
  t = { ...t, ...(await keep(t, { firstResultsPlayerDay: 1 })) };
  expect((await post(t, 1, drive(0, 600))).status).toBe(200);
  expect(await post(t, 2, drive(1, 600))).toMatchObject({ status: 429, body: { error: 'slow' } });
  expect((await post(t, 1, drive(0, 900))).body).toMatchObject({ improved: true });
});
test('a busy queue is answered as busy and stores nothing', async () => {
  const { Refuse } = await import('./app');
  const t = await testApp({ jobs: { run: async () => { throw new Refuse(503, 'busy'); }, check: async () => { throw new Refuse(503, 'busy'); } } });
  expect(await post(t, 1, drive(0, 600))).toMatchObject({ status: 503, body: { error: 'busy' } });
  expect((await post(t, 1, drive(0, 600))).status).toBe(503); // and the player is free to try again
});

/** The same database and clock with some limits changed (testApp would empty the database). */
async function keep(t: TestApp, limits: Partial<TestApp['deps']['limits']>): Promise<Pick<TestApp, 'call' | 'deps'>> {
  const { createApp } = await import('./app');
  const { routes } = await import('./routes');
  const deps = { ...t.deps, limits: { ...t.deps.limits, ...limits } };
  const app = createApp(deps, routes);
  return { deps, call: (method, path, c = {}) => app({ method, path, ip: c.ip ?? '203.0.113.7', headers: c.key ? { 'x-lightlane-key': c.key } : {}, body: c.bytes ?? new Uint8Array(0) }) as any };
}
test('a run that only equals the record is second: no record, the first holder keeps the ghost, and each sees their own place', async () => {
  const t = await testApp();
  await post(t, 1, drive(0), KEY_A);
  const [{ player: holder }] = await t.db.query<{ player: number }>('select player from ghost where track = 1');
  expect((await post(t, 1, drive(0), KEY_B)).body).toMatchObject({ improved: true, rank: 2, record: false, top10: true });
  expect(await t.db.query('select player from ghost where track = 1')).toEqual([{ player: holder }]);
  expect((await t.call('GET', '/api/tracks/1/board', { key: KEY_A })).body.you.rank).toBe(1);
  expect((await t.call('GET', '/api/tracks/1/board', { key: KEY_B })).body.you.rank).toBe(2);
});
test('a refused post from a key that is no player leaves nothing behind in the limiter', async () => {
  const taken: string[] = [];
  const t = await testApp();
  const real = t.deps.limiter.take.bind(t.deps.limiter);
  t.deps.limiter.take = (key, max, ms) => { taken.push(key); return real(key, max, ms); };
  expect((await post(t, 1, new Uint8Array([1, 2, 3]))).status).toBe(400);
  expect(taken.filter(k => k.startsWith('replay:'))).toEqual([]);
});
test('the hourly replay allowance still counts once the player exists', async () => {
  const t = await testApp();
  for (let n = 0; n < 30; n++) expect((await post(t, 1, drive(0, 5))).status).toBe(200);
  expect((await post(t, 1, drive(0, 5))).status).toBe(429);
});

test('a challenge link names its sender by player number: the server gives that player\'s result on the track, with how many raced and finished it', async () => {
  const { seedPlayer, seedResult } = await import('./testkit');
  const t = await testApp();
  const [{ rows }] = await t.db.query<{ rows: number }>("select rows from track where id = 1");
  const a = await seedPlayer(t.db, 'Ann', 'fr'), b = await seedPlayer(t.db, 'Bob'), hid = await seedPlayer(t.db, 'Hid', null, true);
  await seedResult(t.db, a, 1, rows, 4000); await seedResult(t.db, b, 1, 30, 4000); await seedResult(t.db, hid, 1, rows, 100);
  expect(await t.call('GET', `/api/tracks/1/by/${a}`)).toMatchObject({ status: 200, body: { name: 'Ann', country: 'fr', rows, ticks: 4000, players: 2, finished: 1 } });
  expect((await t.call('GET', `/api/tracks/1/by/${hid}`)).status).toBe(404); // a hidden player challenges nobody
  expect((await t.call('GET', '/api/tracks/1/by/999999')).status).toBe(404);
});
test('the answer to a posted run says who the player is and how many have raced and finished the track, themselves included', async () => {
  const { seedPlayer, seedResult } = await import('./testkit');
  const t = await testApp();
  await seedResult(t.db, await seedPlayer(t.db), 1, 30, 4000);
  const res = (await post(t, 1, drive(0))).body;
  expect(res).toMatchObject({ finished: true, players: 2, finishers: 1 });
  expect(res.player).toBe((await t.db.query<{ id: number }>('select id from player order by id desc limit 1'))[0].id);
});
test('a run of the old file is not saved when its maker put a new file in place while it was being checked', async () => {
  const { FLAT, seedKey, seedTrack } = await import('./testkit');
  const { trackFileOf } = await import('../online/trackFile');
  let id = 0;
  const t: TestApp = await testApp({ jobs: {
    run: async () => { // the new file arrives while the old one's run is in the queue; the drivers could not finish it, so only its maker's finish may prove it
      expect((await t.call('PUT', `/api/mine/${id}`, { key: KEY_A, json: { name: 'Swap', tune: 0, file: trackFileOf([...FLAT, '..R..']), force: true } })).body).toMatchObject({ ok: true, track: { unproven: true } });
      return { rows: 50, ticks: 900, finished: true };
    },
    check: async () => ({ ok: true, band: 2, expertTicks: 0, predicted: 0, seconds: 17, checkpoints: 0 }),
  } });
  id = await seedTrack(t.db, await seedKey(t.db, KEY_A), 'Swap', { private: true });
  expect(await post(t, id, drive(0, 600))).toMatchObject({ status: 400, body: { error: 'bad' } });
  expect([await stored(t), await t.db.query('select 1 from ghost')]).toEqual([[], []]);
  expect((await t.call('GET', '/api/mine', { key: KEY_A })).body.tracks[0]).toMatchObject({ rows: 51, test: null, unproven: true, canPublish: false });
});
test.each([['the proof', /^update track set expert_ticks/], ['the ghost', /insert into ghost/]])('a new file put in place just before %s is written gets nothing from the old run', async (_, statement) => {
  const { FLAT, seedKey, seedTrack } = await import('./testkit');
  const { trackFileOf } = await import('../online/trackFile');
  const { db } = await testApp();
  let id = 0, swapped = false;
  const t: TestApp = await testApp({
    db: { query: async (sql, params) => {
      if (!swapped && statement.test(sql)) {
        swapped = true;
        expect((await t.call('PUT', `/api/mine/${id}`, { key: KEY_A, json: { name: 'Swap', tune: 0, file: trackFileOf([...FLAT, '..R..']), force: true } })).status).toBe(200);
      }
      return db.query(sql, params);
    } },
    jobs: { run: async () => ({ rows: 50, ticks: 900, finished: true }), check: async () => ({ ok: true, band: 2, expertTicks: 0, predicted: 0, seconds: 17, checkpoints: 0 }) },
  });
  id = await seedTrack(db, await seedKey(db, KEY_A), 'Swap', { private: true });
  await db.query('update track set expert_ticks = 0 where id = $1', [id]);
  await post(t, id, drive(0, 600));
  expect(swapped).toBe(true);
  expect(await db.query('select expert_ticks, seconds, rows from track where id = $1', [id])).toEqual([{ expert_ticks: 0, seconds: 17, rows: 51 }]);
  expect(await db.query('select 1 from ghost')).toEqual([]);
});
