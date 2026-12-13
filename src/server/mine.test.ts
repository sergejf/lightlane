import { EXAMPLE_FILE, trackFileOf } from '../online/trackFile';
import { Refuse } from './app';
import { FLAT, KEY_A, KEY_B, seedKey, seedPlayer, seedResult, seedTrack, testApp, type TestApp } from './testkit';

const GOOD = { ok: true as const, band: 1 as const, seconds: 22, checkpoints: 0, expertTicks: 1200, predicted: 12 };
/** An app whose track check answers at once, and counts how often it was asked. */
async function app(limits: Partial<TestApp['deps']['limits']> = {}, verdict: unknown = GOOD) {
  const asked = { n: 0 };
  const base = await testApp();
  const t = await keep(base, limits, { run: base.deps.jobs.run, check: async () => { asked.n++; if (verdict instanceof Error) throw verdict; return verdict as typeof GOOD; } });
  return { ...base, ...t, asked };
}
async function keep(t: TestApp, limits: Partial<TestApp['deps']['limits']>, jobs = t.deps.jobs): Promise<Pick<TestApp, 'call' | 'deps'>> {
  const { createApp } = await import('./app'), { routes } = await import('./routes');
  const deps = { ...t.deps, jobs, limits: { ...t.deps.limits, ...limits } };
  const run = createApp(deps, routes);
  return { deps, call: (method, path, c = {}) => run({ method, path, ip: c.ip ?? '203.0.113.7', headers: c.key ? { 'x-lightlane-key': c.key } : {}, body: c.json !== undefined ? new TextEncoder().encode(JSON.stringify(c.json)) : new Uint8Array(0) }) as any };
}
const FILE = trackFileOf(FLAT);
const up = (t: Pick<TestApp, 'call'>, name: string, o: { key?: string; file?: unknown; tune?: unknown; ip?: string } = {}) =>
  t.call('POST', '/api/mine', { key: o.key ?? KEY_A, ip: o.ip, json: { name, tune: o.tune ?? 1, file: 'file' in o ? o.file : FILE } });

test('an accepted upload is a private track, listed for its author only', async () => {
  const t = await app();
  const me = await seedKey(t.db, KEY_A);
  const res = await up(t, 'Neon Run');
  expect(res.status).toBe(200);
  expect(res.body).toMatchObject({ ok: true, track: { name: 'Neon Run', tune: 1, band: 1, rows: 50, checkpoints: 0, seconds: 22, predicted: 12, private: true, test: null, canPublish: false, players: 0, stars: null, votes: 0, removal: null, rank: null } });
  const mine = (await t.call('GET', '/api/mine', { key: KEY_A })).body;
  expect(mine).toMatchObject({ player: me, places: 20 });
  expect(mine.tracks.map((x: { name: string }) => x.name)).toEqual(['Neon Run']);
  expect((await t.call('GET', '/api/mine', { key: KEY_B })).body).toEqual({ player: 0, places: 20, tracks: [] });
  expect(await t.db.query('select 1 from player')).toHaveLength(1); // asking made no player
  const [row] = await t.db.query<{ body: string; private: boolean; published: unknown; shown: number }>('select body, private, published, shown from track where id = $1', [res.body.track.id]);
  expect(row).toEqual({ body: FLAT.join('\n'), private: true, published: null, shown: 1 });
});
test('the real judge accepts the example file', async () => {
  const t = await testApp();
  await seedKey(t.db, KEY_A);
  expect((await up(t, 'Example', { file: EXAMPLE_FILE })).body).toMatchObject({ ok: true, track: { rows: 60 } });
});
test('a file the reader refuses is answered with its reasons, before any driver or player', async () => {
  const t = await app();
  const res = await up(t, 'Bad', { file: '{"lightlane":1,"rows":[],"evil":1}' });
  expect([res.status, res.body]).toEqual([200, { ok: false, stage: 0, reasons: ['Unknown entry "evil": only "lightlane", "rows" and "comment" are allowed.'] }]);
  expect((await up(t, 'Big', { file: FILE + ' '.repeat(64_001) })).body).toMatchObject({ ok: false, stage: 0, reasons: ['The file is larger than 64 KB.'] });
  expect([t.asked.n, (await t.db.query('select 1 from player')).length]).toEqual([0, 0]);
});
test('a track the judge rejects is answered with its reasons and stored nowhere', async () => {
  const t = await app({}, { ok: false, stage: 3, reasons: ['Our expert test driver could not finish: it got no further than row 12.'] });
  await seedKey(t.db, KEY_A);
  expect((await up(t, 'Hard')).body).toEqual({ ok: false, stage: 3, reasons: ['Our expert test driver could not finish: it got no further than row 12.'] });
  expect(await t.db.query('select 1 from track where builtin is null')).toHaveLength(0);
});
test('bad requests: no file, a bad tune, a bad or reserved name', async () => {
  const t = await app();
  await seedKey(t.db, KEY_A);
  for (const res of [await up(t, 'A', { file: undefined }), await up(t, 'A', { tune: 3 }), await up(t, 'A', { tune: '1' }), await up(t, 'x'.repeat(33)), await up(t, 'Lightlane'), await up(t, '<b>x</b>'), await up(t, '  ')])
    expect([res.status, res.body]).toEqual([400, { error: 'bad' }]);
  expect((await t.call('POST', '/api/mine', { json: { name: 'A', tune: 0, file: FILE } })).status).toBe(401);
  expect(t.asked.n).toBe(0);
});
test('a name is taken whatever its case, and a maker needs a nickname', async () => {
  const t = await app();
  await seedKey(t.db, KEY_A);
  await seedKey(t.db, KEY_B, null, null);
  expect((await up(t, 'Neon Run')).status).toBe(200);
  expect(await up(t, 'neon RUN')).toMatchObject({ status: 409, body: { error: 'taken' } });
  expect(await up(t, 'First Light')).toMatchObject({ status: 409, body: { error: 'taken' } });
  expect(await up(t, 'Other', { key: KEY_B })).toMatchObject({ status: 403, body: { error: 'nameless' } });
  expect(t.asked.n).toBe(1);
});
test('the private shelf holds its cap, also when uploads arrive together; an unlimited player is not held', async () => {
  const t = await app({ privateTracks: 3 });
  const me = await seedKey(t.db, KEY_A);
  const all = await Promise.all([1, 2, 3, 4].map(n => up(t, `Road ${n}`)));
  expect(all.map(r => r.status).sort()).toEqual([200, 200, 200, 429]);
  expect(all.find(r => r.status === 429)!.body).toEqual({ error: 'slow', why: 'shelf' });
  expect(await t.db.query('select 1 from track where private')).toHaveLength(3);
  await t.db.query('update player set unlimited = true where id = $1', [me]);
  expect((await up(t, 'Road 5')).status).toBe(200);
});
test('five uploads a day per player, ten per address, and a total for everyone', async () => {
  const t = await app();
  await seedKey(t.db, KEY_A);
  for (let n = 0; n < 5; n++) expect((await up(t, `Day ${n}`)).status).toBe(200);
  expect(await up(t, 'Day 6')).toMatchObject({ status: 429, body: { error: 'slow', why: 'day' } });
  const total = await app({ uploadsDay: 1 });
  await seedKey(total.db, KEY_A);
  expect((await up(total, 'One')).status).toBe(200);
  expect(await up(total, 'Two')).toMatchObject({ status: 503, body: { error: 'full' } });
});
test('the totals and the size stop close uploads', async () => {
  const t = await app({ tracksPrivate: 2 });
  await seedKey(t.db, KEY_A);
  await up(t, 'One'); await up(t, 'Two');
  expect(await up(t, 'Three')).toMatchObject({ status: 503, body: { error: 'full' } });
  const full = await testApp({ size: async () => 1 });
  await seedKey(full.db, KEY_A);
  expect(await up(full, 'One')).toMatchObject({ status: 503, body: { error: 'full' } });
});
test('a busy checker is answered as busy and stores nothing', async () => {
  const t = await app({}, new Refuse(503, 'busy'));
  await seedKey(t.db, KEY_A);
  expect(await up(t, 'One')).toMatchObject({ status: 503, body: { error: 'busy' } });
  expect(await t.db.query('select 1 from track where builtin is null')).toHaveLength(0);
});
test('editing: a new name and tune keep the test result; a new file is checked again and clears it', async () => {
  const t = await app();
  const me = await seedKey(t.db, KEY_A);
  const id = (await up(t, 'Draft')).body.track.id;
  await seedResult(t.db, me, id, 30, 900);
  await t.db.query('insert into ghost (track, player, sim, replay) values ($1, $2, 1, $3)', [id, me, Buffer.from([1])]);
  const renamed = await t.call('PUT', `/api/mine/${id}`, { key: KEY_A, json: { name: 'Final', tune: 2 } });
  expect(renamed.body.track).toMatchObject({ name: 'Final', tune: 2, test: { rows: 30, ticks: 900 }, canPublish: true });
  expect(t.asked.n).toBe(1);
  const refiled = await t.call('PUT', `/api/mine/${id}`, { key: KEY_A, json: { name: 'Final', tune: 2, file: trackFileOf([...FLAT, '.....']) } });
  expect(refiled.body.track).toMatchObject({ rows: 51, test: null, canPublish: false });
  expect([t.asked.n, (await t.db.query('select 1 from result')).length, (await t.db.query('select 1 from ghost')).length]).toEqual([2, 0, 0]);
  expect((await t.call('PUT', `/api/mine/${id}`, { key: KEY_A, json: { name: 'First Light', tune: 0 } })).status).toBe(409);
});
test('only your own private tracks can be edited or deleted; deleting takes the test result with it', async () => {
  const t = await app();
  const me = await seedKey(t.db, KEY_A), other = await seedPlayer(t.db, 'Other', 'de');
  const theirs = await seedTrack(t.db, other, 'Theirs', { private: true }), pub = await seedTrack(t.db, me, 'Public'), mine = await seedTrack(t.db, me, 'Mine', { private: true });
  await seedResult(t.db, me, mine, 30, 900);
  for (const id of [theirs, pub, 999999]) {
    expect((await t.call('PUT', `/api/mine/${id}`, { key: KEY_A, json: { name: 'X', tune: 0 } })).status).toBe(404);
    expect((await t.call('DELETE', `/api/mine/${id}`, { key: KEY_A })).status).toBe(404);
  }
  expect((await t.call('DELETE', `/api/mine/${mine}`, { key: KEY_A })).status).toBe(200);
  expect((await t.db.query<{ name: string }>('select name from track where builtin is null order by name')).map(r => r.name)).toEqual(['Public', 'Theirs']);
  expect(await t.db.query('select 1 from result')).toHaveLength(0);
});
test('a private track unused for over five months shows its removal date; a fresh one does not', async () => {
  const t = await app();
  const me = await seedKey(t.db, KEY_A);
  await seedTrack(t.db, me, 'Old', { private: true, days: 160 }); await seedTrack(t.db, me, 'New', { private: true, days: 1 });
  const tracks = (await t.call('GET', '/api/mine', { key: KEY_A })).body.tracks as { name: string; removal: string | null }[];
  const old = tracks.find(x => x.name === 'Old')!.removal!;
  expect(tracks.find(x => x.name === 'New')!.removal).toBeNull();
  const days = (new Date(old).getTime() - Date.now()) / 86_400_000;
  expect(days).toBeGreaterThan(15); expect(days).toBeLessThan(30);
});
