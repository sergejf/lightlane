import { HOUR } from './limits';
import { cleanup } from './cleanup';
import { racingNow } from './stats';
import { drive, KEY_A, KEY_B, seedKey, seedPlayer, seedResult, seedTrack, testApp, type TestApp } from './testkit';

const HUNDRED = Array<string>(100).fill('.....');
const report = (t: TestApp, id: number, body: unknown, key: string | undefined = KEY_A) => t.call('POST', `/api/tracks/${id}/report`, { key, json: body });
const row = async (t: TestApp, id: number) => (await t.db.query<{ races: number; finished: number; records: number; falls: number[]; ends: number[] }>('select * from stats where track = $1', [id]))[0];
const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
/** An app with a known player (KEY_A) and a public track of 100 rows by someone else. */
async function world(over: Parameters<typeof testApp>[0] = {}) {
  const t = await testApp(over);
  const me = await seedKey(t.db, KEY_A), maker = await seedPlayer(t.db, 'Maker');
  return { t, me, maker, track: await seedTrack(t.db, maker, 'Hundred', { rows: HUNDRED }) };
}

test('a report adds one race, its falls by stretch, and where the run ended', async () => {
  const { t, track } = await world();
  expect((await report(t, track, { rows: 37, finished: false, falls: [3, 3, 99] })).status).toBe(204);
  const s = await row(t, track);
  expect(s).toMatchObject({ races: 1, finished: 0, records: 0 });
  expect([s.falls.length, s.ends.length, s.falls[1], s.falls[49], sum(s.falls), s.ends[18], sum(s.ends)]).toEqual([50, 50, 2, 1, 3, 1, 1]);
  expect(await t.db.query('select races, day = current_date as today from stats_day where track = $1', [track])).toEqual([{ races: 1, today: true }]);
});
test('a finished race counts as finished and adds nothing to where runs ended', async () => {
  const { t, track } = await world();
  await report(t, track, { rows: 100, finished: true, falls: [] });
  const s = await row(t, track);
  expect([s.races, s.finished, sum(s.ends)]).toEqual([1, 1, 0]);
});
test('a second report adds to the same row: there is still one stats row and one row for today', async () => {
  const { t, track } = await world();
  await report(t, track, { rows: 10, finished: false, falls: [5] });
  t.clock.ms += 10_000;
  expect((await report(t, track, { rows: 10, finished: false, falls: [5] })).status).toBe(204);
  const s = await row(t, track);
  expect([s.races, s.falls[2], s.ends[5], s.falls.length]).toEqual([2, 2, 2, 50]);
  expect(await t.db.query('select races from stats_day where track = $1', [track])).toEqual([{ races: 2 }]);
  expect(await t.db.query('select 1 from stats')).toHaveLength(1);
});
test.each([
  ['rows past the end', { rows: 101, finished: false, falls: [] }],
  ['a negative row', { rows: -1, finished: false, falls: [] }],
  ['a fraction', { rows: 3.5, finished: false, falls: [] }],
  ['finished as text', { rows: 3, finished: 'yes', falls: [] }],
  ['a fall past the end', { rows: 3, finished: false, falls: [101] }],
  ['a fall that is text', { rows: 3, finished: false, falls: ['1'] }],
  ['41 falls', { rows: 3, finished: false, falls: Array(41).fill(1) }],
  ['falls that is not a list', { rows: 3, finished: false, falls: 'x' }],
  ['finished without reaching the end', { rows: 99, finished: true, falls: [] }],
  ['a list', [1, 2]],
])('%s is refused and nothing is counted', async (_n, body) => {
  const { t, track } = await world();
  expect(await report(t, track, body)).toMatchObject({ status: 400, body: { error: 'bad' } });
  expect(await row(t, track)).toBeUndefined();
});
test('a key the server does not know is answered 204, counted nowhere, and makes no player', async () => {
  const { t, track } = await world();
  expect((await report(t, track, { rows: 5, finished: false, falls: [] }, KEY_B)).status).toBe(204);
  expect(await row(t, track)).toBeUndefined();
  expect(await t.db.query('select 1 from player')).toHaveLength(2);
});
test('a private track answers 404 to anyone but its author, and counts nothing even for its author', async () => {
  const { t, me, maker } = await world();
  const theirs = await seedTrack(t.db, maker, 'Their Secret', { private: true }), mine = await seedTrack(t.db, me, 'My Secret', { private: true });
  expect((await report(t, theirs, { rows: 5, finished: false, falls: [] })).status).toBe(404);
  expect((await report(t, mine, { rows: 5, finished: false, falls: [] })).status).toBe(204);
  expect(await t.db.query('select 1 from stats')).toHaveLength(0);
});
test('a hidden track answers 404 and counts nothing', async () => {
  const { t, track } = await world();
  await t.db.query('update track set hidden = true where id = $1', [track]);
  expect((await report(t, track, { rows: 5, finished: false, falls: [] })).status).toBe(404);
  expect(await row(t, track)).toBeUndefined();
});
test('a built-in track is counted', async () => {
  const { t } = await world();
  expect((await report(t, 1, { rows: 5, finished: false, falls: [] })).status).toBe(204);
  expect(await row(t, 1)).toMatchObject({ races: 1 });
});
test('the second report on the same track inside 10 seconds is refused with RR1; after 10 seconds it counts', async () => {
  const { t, track } = await world();
  const body = { rows: 5, finished: false, falls: [] };
  await report(t, track, body);
  t.clock.ms += 9_999;
  expect(await report(t, track, body)).toMatchObject({ status: 429, body: { error: 'slow', ref: 'RR1' } });
  expect((await report(t, 1, body)).status).toBe(204); // another track is not held back
  t.clock.ms += 10_000;
  expect((await report(t, track, body)).status).toBe(204);
  expect((await row(t, track)).races).toBe(2);
});
test('the 121st report in an hour is refused with RR2', async () => {
  const { t, track } = await world();
  const body = { rows: 5, finished: false, falls: [] };
  for (let k = 0; k < 120; k++) { expect((await report(t, track, body)).status).toBe(204); t.clock.ms += 10_000; }
  expect(await report(t, track, body)).toMatchObject({ status: 429, body: { error: 'slow', ref: 'RR2' } });
  expect((await row(t, track)).races).toBe(120);
  t.clock.ms += HOUR;
  expect((await report(t, track, body)).status).toBe(204);
});
test('when the database is nearly full a report is refused with SR1', async () => {
  const { t, track } = await world({ size: async () => 2 });
  expect(await report(t, track, { rows: 5, finished: false, falls: [] })).toMatchObject({ status: 503, body: { error: 'full', ref: 'SR1' } });
  expect(await row(t, track)).toBeUndefined();
});
test('racing now counts the players who reported in the last 3 minutes, each once', async () => {
  const { t, track } = await world();
  await seedKey(t.db, KEY_B, 'Other');
  const body = { rows: 5, finished: false, falls: [] };
  await report(t, track, body); await report(t, track, body, KEY_B);
  t.clock.ms += 60_000;
  await report(t, track, body);
  expect(racingNow(track, t.clock.ms)).toBe(2);
  expect(racingNow(track, t.clock.ms + 120_001)).toBe(1); // the one who came back a minute later
  expect(racingNow(track, t.clock.ms + 180_001)).toBe(0);
});
test('a verified result that takes rank 1 from another player raises records by one; the first result on a track does not', async () => {
  const t = await testApp();
  const post = (bytes: Uint8Array, key: string) => t.call('POST', '/api/tracks/1/results', { key, bytes });
  expect((await post(drive(0, 1200), KEY_A)).body).toMatchObject({ record: true });
  expect(await row(t, 1)).toBeUndefined();
  expect((await post(drive(0), KEY_B)).body).toMatchObject({ record: true });
  expect(await row(t, 1)).toMatchObject({ records: 1, races: 0 });
  expect((await post(drive(0, 600), KEY_A)).body).toMatchObject({ record: false });
  expect((await row(t, 1)).records).toBe(1);
});
test('clean-up removing a track removes its statistics with it, and days older than 30 go', async () => {
  const { t, maker, track } = await world();
  const stale = await seedTrack(t.db, maker, 'Stale', { private: true, days: 200 });
  await t.db.query('insert into stats (track) values ($1), ($2)', [stale, track]);
  await t.db.query("insert into stats_day (track, day) values ($1, current_date), ($2, current_date - 31), ($2, current_date - 30)", [stale, track]);
  await seedResult(t.db, maker, track, 50, 900);
  await cleanup(t.db);
  expect(await t.db.query('select track from stats')).toEqual([{ track }]);
  expect(await t.db.query('select current_date - day as age from stats_day')).toEqual([{ age: 30 }]);
});
