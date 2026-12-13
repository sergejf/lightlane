import { LIMITS } from './limits';
import { EXAMPLE_FILE, trackFileOf } from '../online/trackFile';
import { createRecorder, encodeReplay } from '../sim/replay';
import { Refuse } from './app';
import { placesOf } from './mine';
import { provenSeconds } from '../tracks/judge';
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
  return { deps, call: (method, path, c = {}) => run({ method, path, ip: c.ip ?? '203.0.113.7', headers: c.key ? { 'x-lightlane-key': c.key } : {}, body: c.bytes ?? (c.json !== undefined ? new TextEncoder().encode(JSON.stringify(c.json)) : new Uint8Array(0)) }) as any };
}
const FILE = trackFileOf(FLAT);
let files = 0;
/** A valid file unlike any before it: an identical one would be turned down as a copy. */
const fresh = () => { const n = ++files; return trackFileOf([...FLAT, ...[n >> 5, n & 31].map(v => [...v.toString(2).padStart(5, '0')].map(b => (b === '1' ? 'G' : '.')).join(''))]); };
const up = (t: Pick<TestApp, 'call'>, name: string, o: { key?: string; file?: unknown; tune?: unknown; ip?: string } = {}) =>
  t.call('POST', '/api/mine', { key: o.key ?? KEY_A, ip: o.ip, json: { name, tune: o.tune ?? 1, file: 'file' in o ? o.file : fresh() } });

test('an accepted upload is a private track, listed for its author only', async () => {
  const t = await app();
  const me = await seedKey(t.db, KEY_A);
  const res = await up(t, 'Neon Run', { file: FILE });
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
  expect(all.find(r => r.status === 429)!.body).toMatchObject({ error: 'slow', why: 'shelf', ref: expect.stringMatching(/^SH\d$/) });
  expect(await t.db.query('select 1 from track where private')).toHaveLength(3);
  await t.db.query('update player set unlimited = true where id = $1', [me]);
  expect((await up(t, 'Road 5')).status).toBe(200);
});
test('uploads have a daily limit per player, per address, and a total for everyone; each refusal names its source line by a code', async () => {
  expect([LIMITS.uploadsPlayerDay, LIMITS.uploadsAddressDay, LIMITS.uploadsDay]).toEqual([50, 100, 1000]);
  const t = await app({ uploadsPlayerDay: 2 });
  await seedKey(t.db, KEY_A);
  for (let n = 0; n < 2; n++) expect((await up(t, `Day ${n}`)).status).toBe(200);
  expect(await up(t, 'Day 3')).toEqual({ status: 429, body: { error: 'slow', why: 'day', ref: 'UP1' } });
  const net = await app({ uploadsAddressDay: 1 });
  await seedKey(net.db, KEY_A);
  expect((await up(net, 'One')).status).toBe(200);
  expect((await up(net, 'Two')).body).toEqual({ error: 'slow', why: 'day', ref: 'UP2' });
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

// ---- testing a private track, and publishing ----
/** Full throttle straight ahead for this many ticks: on the open 50-row track, 1500 ticks finish it and 100 do not get a quarter of the way. */
function straight(ticks: number): Uint8Array {
  const rec = createRecorder();
  for (let n = 0; n < ticks; n++) rec.push({ throttle: 1, steer: 0, jump: false });
  return encodeReplay(rec.spans());
}
const race = (t: Pick<TestApp, 'call'>, id: number, key: string, ticks = 1500) => t.call('POST', `/api/tracks/${id}/results`, { key, bytes: straight(ticks) });
const publish = (t: Pick<TestApp, 'call'>, id: number, key = KEY_A) => t.call('POST', `/api/mine/${id}/publish`, { key });

test('only the author can test a private track; the run is a verified result like any other', async () => {
  const t = await app();
  const me = await seedKey(t.db, KEY_A);
  const id = await seedTrack(t.db, me, 'Draft', { private: true, days: 100 });
  expect((await race(t, id, KEY_B)).status).toBe(404);
  expect(await t.db.query('select 1 from player')).toHaveLength(1); // the stranger's try made no player
  const res = await race(t, id, KEY_A);
  expect(res.body).toMatchObject({ finished: true, rows: 50, improved: true, rank: 1 });
  expect((await t.call('GET', `/api/tracks/${id}/ghost`, { key: KEY_A })).status).toBe(200);
  const [{ fresh }] = await t.db.query<{ fresh: boolean }>("select touched > now() - interval '1 minute' as fresh from track where id = $1", [id]);
  expect(fresh).toBe(true); // a test is use: the six months start again
});
test('publishing needs a test run that reached a quarter of the track', async () => {
  const t = await app();
  const me = await seedKey(t.db, KEY_A);
  const id = await seedTrack(t.db, me, 'Draft', { private: true });
  expect(await publish(t, id)).toMatchObject({ status: 409, body: { error: 'untested' } });
  expect((await race(t, id, KEY_A, 100)).body.rows * 4).toBeLessThan(50);
  expect((await publish(t, id)).status).toBe(409);
  await race(t, id, KEY_A);
  const res = await publish(t, id);
  expect([res.status, res.body.track]).toMatchObject([200, { name: 'Draft', private: false, test: { rows: 50 } }]);
  expect((await t.call('GET', '/api/tracks/in/0/top/0')).body.tracks.map((x: { name: string }) => x.name)).toContain('Draft');
  expect((await t.call('GET', `/api/tracks/${id}`)).status).toBe(200);
  expect((await t.call('GET', `/api/tracks/${id}/board`)).body.top).toMatchObject([{ name: 'Maker', rows: 50 }]);
  expect((await publish(t, id)).status).toBe(404); // already public
  expect((await publish(t, await seedTrack(t.db, await seedPlayer(t.db), 'Theirs', { private: true }))).status).toBe(404);
});
test('public places hold their cap, also when publishes arrive together', async () => {
  const t = await app({ publicTracks: 3, publishesPlayerDay: 9 });
  const me = await seedKey(t.db, KEY_A);
  await seedTrack(t.db, me, 'Pub 1'); await seedTrack(t.db, me, 'Pub 2');
  const ids = [await seedTrack(t.db, me, 'D1', { private: true }), await seedTrack(t.db, me, 'D2', { private: true })];
  for (const id of ids) await seedResult(t.db, me, id, 50, 900);
  const both = await Promise.all(ids.map(id => publish(t, id)));
  expect(both.map(r => r.status).sort()).toEqual([200, 429]);
  expect(both.find(r => r.status === 429)!.body).toEqual({ error: 'slow', why: 'places', ref: 'PL1' });
  expect(await t.db.query('select 1 from track where author = $1 and not private', [me])).toHaveLength(3);
});
test('three publishes a day per player; an unlimited player (the owner) is held by neither that nor the address limit, only by the day for everyone; none when the size stop is on', async () => {
  const t = await app();
  const me = await seedKey(t.db, KEY_A);
  const draft = async (n: number) => { const id = await seedTrack(t.db, me, `D${n}`, { private: true }); await seedResult(t.db, me, id, 50, 900); return id; };
  for (let n = 0; n < 3; n++) expect((await publish(t, await draft(n))).status).toBe(200);
  expect(await publish(t, await draft(3))).toMatchObject({ status: 429, body: { error: 'slow', why: 'day' } });
  await t.db.query('update player set unlimited = true where id = $1', [me]);
  for (let n = 10; n < 15; n++) expect((await publish(t, await draft(n))).status).toBe(200); // 8 today from one address: past both 3 and 6
  const all = await keep(t, { publishesDay: 8 });
  expect(await publish(all, await draft(4))).toMatchObject({ status: 503, body: { error: 'full' } });
  const stop = await testApp({ size: async () => 1 });
  const you = await seedKey(stop.db, KEY_A), id = await seedTrack(stop.db, you, 'D', { private: true });
  await seedResult(stop.db, you, id, 50, 900);
  expect(await publish(stop, id)).toMatchObject({ status: 503, body: { error: 'full' } });
});
test('a successful track earns one more public place: 25 players older than 3 days and 3.5 stars from 10 votes', async () => {
  const t = await app();
  const me = await seedKey(t.db, KEY_A), id = await seedTrack(t.db, me, 'Hit');
  const fans: number[] = [];
  for (let n = 0; n < 25; n++) { const p = await seedPlayer(t.db, `F${n}`, 'fr'); fans.push(p); await seedResult(t.db, p, id, 40, 900); }
  for (const [n, p] of fans.slice(0, 10).entries()) await t.db.query('insert into vote (player, track, stars, hard) values ($1, $2, $3, 0)', [p, id, n < 5 ? 4 : 3]);
  expect(await placesOf(t.deps, me)).toBe(20); // the fans arrived today
  await t.db.query("update player set created = now() - interval '4 days'");
  expect(await placesOf(t.deps, me)).toBe(21);
  expect((await t.call('GET', '/api/mine', { key: KEY_A })).body.places).toBe(21);
  await t.db.query('update vote set stars = 3 where player = $1', [fans[0]]); // 3.4 now
  expect(await placesOf(t.deps, me)).toBe(20);
  await t.db.query('update vote set stars = 5');
  for (let k = 0; k < 8; k++) {
    const more = await seedTrack(t.db, me, `Hit ${k}`);
    await t.db.query('insert into result (player, track, rows, ticks, sim) select player, $1, rows, ticks, 1 from result where track = $2', [more, id]);
    await t.db.query('insert into vote (player, track, stars, hard) select player, $1, 5, 0 from vote where track = $2', [more, id]);
  }
  expect(await placesOf(t.deps, me)).toBe(26);
});

// ---- security review, phase 2 ----
test('renaming a private track does not put off its removal: only a test, a new file or a publish counts as use', async () => {
  const t = await app();
  const me = await seedKey(t.db, KEY_A), id = await seedTrack(t.db, me, 'Old', { private: true, days: 170 });
  expect((await t.call('PUT', `/api/mine/${id}`, { key: KEY_A, json: { name: 'Old renamed', tune: 1 } })).status).toBe(200);
  expect((await t.db.query('select 1 from track where id = $1 and touched < now() - interval \'169 days\'', [id]))).toHaveLength(1);
});
test('one address publishes only so many tracks a day, whoever the players are', async () => {
  const t = await app({ publishesAddressDay: 2, publishesPlayerDay: 9 });
  const me = await seedKey(t.db, KEY_A);
  const draft = async (n: number) => { const id = await seedTrack(t.db, me, `D${n}`, { private: true }); await seedResult(t.db, me, id, 50, 900); return id; };
  for (let n = 0; n < 2; n++) expect((await publish(t, await draft(n))).status).toBe(200);
  expect(await publish(t, await draft(2))).toMatchObject({ status: 429, body: { error: 'slow', why: 'day' } });
});
test('a player who only touched the start does not count towards an extra place: a quarter of the track does', async () => {
  const t = await app();
  const me = await seedKey(t.db, KEY_A), id = await seedTrack(t.db, me, 'Hit');
  for (let n = 0; n < 25; n++) {
    const p = await seedPlayer(t.db, `F${n}`, 'fr');
    await seedResult(t.db, p, id, 1, 900);
    if (n < 10) await t.db.query('insert into vote (player, track, stars, hard) values ($1, $2, 5, 0)', [p, id]);
  }
  await t.db.query("update player set created = now() - interval '4 days'");
  expect(await placesOf(t.deps, me)).toBe(20);
  await t.db.query('update result set rows = 40 where track = $1', [id]);
  expect(await placesOf(t.deps, me)).toBe(21);
});

// ---- overruling the test drivers ----
test('a file the drivers could not finish is added when its maker overrules them, and is published only once the maker has finished it', async () => {
  const t = await testApp(); // the real judge
  const me = await seedKey(t.db, KEY_A);
  const rows = Array.from({ length: 10 }, () => [...FLAT.slice(0, 8), '     ', '     ']).flat().concat(FLAT.slice(0, 20));
  const send = (force?: unknown) => t.call('POST', '/api/mine', { key: KEY_A, json: { name: 'Ten Gaps', tune: 0, file: trackFileOf(rows), ...(force === undefined ? {} : { force }) } });
  expect((await send()).body).toMatchObject({ ok: false, stage: 3 });
  expect((await send('yes')).body).toMatchObject({ ok: false, stage: 3 }); // only a plain true overrules
  const made = (await send(true)).body;
  expect(made).toMatchObject({ ok: true, track: { private: true, band: 2, predicted: 0, unproven: true, canPublish: false } });
  const id = made.track.id as number;
  await seedResult(t.db, me, id, rows.length - 1, 5000); // almost all of it is not enough
  expect((await t.call('GET', '/api/mine', { key: KEY_A })).body.tracks[0]).toMatchObject({ canPublish: false });
  expect(await publish(t, id)).toMatchObject({ status: 409, body: { error: 'unfinished' } });
  await t.db.query('update result set rows = $2 where track = $1', [id, rows.length]);
  expect((await t.call('GET', '/api/mine', { key: KEY_A })).body.tracks[0]).toMatchObject({ canPublish: true });
  expect((await publish(t, id)).status).toBe(200);
});
test("the maker's first finish of an overruled track becomes its proof: it sets the clock, once, and opens publishing", async () => {
  const t = await app();
  const me = await seedKey(t.db, KEY_A);
  const id = await seedTrack(t.db, me, 'Unproven', { private: true });
  await t.db.query('update track set expert_ticks = 0, band = 2, shown = 2, seconds = 17 where id = $1', [id]);
  const figures = async () => (await t.db.query<{ expert_ticks: number; seconds: number }>('select expert_ticks, seconds from track where id = $1', [id]))[0];
  await race(t, id, KEY_A, 200); // not to the end: proves nothing
  expect(await figures()).toEqual({ expert_ticks: 0, seconds: 17 });
  const slow = (await race(t, id, KEY_A, 1500)).body;
  expect(slow.finished).toBe(true);
  expect(await figures()).toEqual({ expert_ticks: slow.ticks, seconds: provenSeconds(slow.ticks) });
  expect((await t.call('GET', '/api/mine', { key: KEY_A })).body.tracks[0]).toMatchObject({ unproven: false, canPublish: true });
  await t.db.query('update track set seconds = 99 where id = $1', [id]);
  await t.db.query('delete from result where track = $1', [id]);
  await race(t, id, KEY_A, 1500); // a later finish leaves the clock alone
  expect((await figures()).seconds).toBe(99);
});
test("a public track tells its maker how players voted on difficulty and how many finished; hidden players and the maker's own run are left out", async () => {
  const t = await app();
  const me = await seedKey(t.db, KEY_A);
  const id = await seedTrack(t.db, me, 'Counted');
  await seedResult(t.db, me, id, 50, 900); // the maker's own finish does not count
  const [a, b, c] = [await seedPlayer(t.db), await seedPlayer(t.db), await seedPlayer(t.db)], ghost = await seedPlayer(t.db, null, null, true);
  await seedResult(t.db, a, id, 50, 1000); await seedResult(t.db, b, id, 50, 1100); await seedResult(t.db, c, id, 30, 1100); await seedResult(t.db, ghost, id, 50, 800);
  for (const [p, hard] of [[a, 2], [b, 2], [c, 1], [ghost, 0]]) await t.db.query('insert into vote (player, track, stars, hard) values ($1, $2, 4, $3)', [p, id, hard]);
  expect((await t.call('GET', '/api/mine', { key: KEY_A })).body.tracks[0]).toMatchObject({ players: 3, finished: 2, hard: [0, 1, 2] });
});
test('the maker can set the difficulty of a private track once they have tested it; nobody else, not before, and not once it is public', async () => {
  const t = await app();
  const me = await seedKey(t.db, KEY_A);
  const id = await seedTrack(t.db, me, 'Rated', { private: true });
  const set = (band: unknown, key = KEY_A, track = id) => t.call('POST', `/api/mine/${track}/band`, { key, json: { band } });
  expect(await set(1)).toMatchObject({ status: 409, body: { error: 'untested' } });
  await seedResult(t.db, me, id, 20, 900); // a quarter of 50 rows is enough, as for publishing
  expect((await set(3)).status).toBe(400);
  expect((await set('1')).status).toBe(400);
  expect((await set(1, KEY_B)).status).toBe(404);
  expect(await set(1)).toMatchObject({ status: 200, body: { track: { id, band: 1 } } });
  expect(await t.db.query('select band, shown from track where id = $1', [id])).toEqual([{ band: 1, shown: 1 }]);
  expect((await publish(t, id)).status).toBe(200);
  expect((await set(2)).status).toBe(404); // a public track's difficulty belongs to its players' votes
  expect((await t.call('GET', '/api/tracks/in/1/top/0')).body.tracks.map((r: { id: number }) => r.id)).toContain(id); // listed under the difficulty its maker chose
});
test('a file that is exactly an existing track is turned down before the drivers are asked: the maker\'s own, anyone\'s, or a built-in one', async () => {
  const t = await app();
  const me = await seedKey(t.db, KEY_A), other = await seedPlayer(t.db, 'Other');
  const mine = Array<string>(60).fill('.....').concat('..R..'), theirs = Array<string>(60).fill('.....').concat('..G..'), hid = Array<string>(60).fill('.....').concat('..B..');
  await seedTrack(t.db, me, 'My Own', { private: true, rows: mine });
  await seedTrack(t.db, other, 'Their Public', { rows: theirs });
  await seedTrack(t.db, other, 'Their Secret', { private: true, rows: hid });
  expect((await up(t, 'Copy A', { file: trackFileOf(mine) })).body).toEqual({ ok: false, stage: 1, reasons: ['You already have this exact track: “My Own”.'] });
  expect((await up(t, 'Copy B', { file: trackFileOf(theirs) })).body).toEqual({ ok: false, stage: 1, reasons: ['This exact track is already in the game: “Their Public”.'] });
  expect((await up(t, 'Copy C', { file: trackFileOf(hid) })).body).toEqual({ ok: false, stage: 1, reasons: ['This exact track is already in the game.'] }); // a private track's name is nobody else's business
  const { BUILTINS } = await import('../tracks/builtin');
  const built = BUILTINS[0].def.rows.filter(r => r !== 'SSSSS' && r !== 'FFFFF');
  expect((await up(t, 'Copy D', { file: trackFileOf(built) })).body).toEqual({ ok: false, stage: 1, reasons: [`This exact track is already in the game: “${BUILTINS[0].def.name}”.`] });
  expect(t.asked.n).toBe(0);
  expect((await up(t, 'New One', { file: trackFileOf(mine.slice(1)) })).body).toMatchObject({ ok: true }); // one row fewer is another track
});
test('editing a track with its own unchanged file is not a copy of itself; with another track\'s file it is', async () => {
  const t = await app();
  const me = await seedKey(t.db, KEY_A);
  const a = Array<string>(60).fill('.....').concat('..R..'), b = Array<string>(60).fill('.....').concat('..G..');
  const id = await seedTrack(t.db, me, 'First', { private: true, rows: a });
  await seedTrack(t.db, me, 'Second', { private: true, rows: b });
  const edit = (rows: string[]) => t.call('PUT', `/api/mine/${id}`, { key: KEY_A, json: { name: 'First', tune: 0, file: trackFileOf(rows) } });
  expect((await edit(a)).body).toMatchObject({ ok: true });
  expect((await edit(b)).body).toMatchObject({ ok: false, stage: 1, reasons: ['You already have this exact track: “Second”.'] });
});
