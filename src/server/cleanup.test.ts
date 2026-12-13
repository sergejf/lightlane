import { cleanup } from './cleanup';
import { seedPlayer, seedResult, testApp } from './testkit';

import type { Db } from './db';
const ids = async (db: Db, sql: string) => (await db.query(sql)).map((r: any) => r.id ?? r.what);

test('an old player with no result is forgotten; one with a result, and a new one without, stay', async () => {
  const { db } = await testApp();
  const idle = await seedPlayer(db), racer = await seedPlayer(db), fresh = await seedPlayer(db);
  await seedResult(db, racer, 1, 100, 500);
  await db.query(`update player set created = now() - interval '31 days' where id in ($1, $2)`, [idle, racer]);
  await cleanup(db);
  expect(await ids(db, 'select id from player order by id')).toEqual([racer, fresh]);
});
test('an old player who only made a track stays', async () => {
  const { db } = await testApp();
  const author = await seedPlayer(db);
  await db.query(`insert into track (name, author, band, rows, tune, expert_ticks) values ('Mine', $1, 0, 100, 0, 1000)`, [author]);
  await db.query(`update player set created = now() - interval '31 days'`);
  await cleanup(db);
  expect(await ids(db, 'select id from player')).toEqual([author]);
  await db.query(`delete from track where author = $1`, [author]);
});
test('a player just under 30 days old stays', async () => {
  const { db } = await testApp();
  const p = await seedPlayer(db);
  await db.query(`update player set created = now() - interval '29 days'`);
  await cleanup(db);
  expect(await ids(db, 'select id from player')).toEqual([p]);
});
test('daily counts older than 2 days go; newer ones stay', async () => {
  const { db } = await testApp();
  await db.query(`insert into daily (day, what, n) values (current_date - 3, 'old', 5), (current_date - 1, 'yesterday', 5), (current_date, 'today', 5)`);
  await cleanup(db);
  expect(await ids(db, 'select what from daily order by day')).toEqual(['yesterday', 'today']);
});

// ---- phase 2: keeping the best, and unused private tracks ----
import { LIMITS } from './limits';
import { seedTrack } from './testkit';
const few = { ...LIMITS, keepBest: 2 };
const loved = async (db: Db, track: number, n = 6) => { for (let k = 0; k < n; k++) await db.query('insert into vote (player, track, stars, hard) values ($1, $2, 5, 0)', [await seedPlayer(db), track]); };
const marks = async (db: Db) => Object.fromEntries((await db.query<{ name: string; out: boolean }>('select name, below_since is not null as out from track where builtin is null')).map(r => [r.name, r.out]));

test('a private track unused for over 6 months goes, with its test result and ghost; a used one and any public one stay', async () => {
  const { db } = await testApp();
  const me = await seedPlayer(db, 'Maker', 'fr');
  const old = await seedTrack(db, me, 'Old draft', { private: true, days: 185 });
  await seedTrack(db, me, 'Recent draft', { private: true, days: 150 }); await seedTrack(db, me, 'Old public', { days: 400 });
  await seedResult(db, me, old, 30, 900);
  await db.query('insert into ghost (track, player, sim, replay) values ($1, $2, 1, $3)', [old, me, Buffer.from([1])]);
  await db.query(`update player set created = now() - interval '300 days'`);
  await cleanup(db);
  expect(Object.keys(await marks(db)).sort()).toEqual(['Old public', 'Recent draft']);
  expect([(await db.query('select 1 from result')).length, (await db.query('select 1 from ghost')).length]).toEqual([0, 0]);
  expect(await db.query('select 1 from player')).toHaveLength(1); // a maker with only a private track is not forgotten
});
test('tracks outside the best of their difficulty are marked, keep their first date, and are cleared when they climb back', async () => {
  const { db } = await testApp();
  const me = await seedPlayer(db, 'Maker', 'fr');
  const [a, b, c] = [await seedTrack(db, me, 'A'), await seedTrack(db, me, 'B'), await seedTrack(db, me, 'C')];
  await seedTrack(db, me, 'D'); await seedTrack(db, me, 'Other band', { band: 1 }); await seedTrack(db, me, 'Draft', { private: true });
  await loved(db, a); await loved(db, b);
  await db.query(`update track set below_since = now() - interval '40 days' where id = $1`, [c]);
  await cleanup(db, few);
  expect(await marks(db)).toEqual({ A: false, B: false, C: true, D: true, 'Other band': false, Draft: false });
  const [{ days }] = await db.query<{ days: number }>('select extract(day from now() - below_since)::int as days from track where id = $1', [c]);
  expect(days).toBe(40); // the count did not start again
  expect((await db.query('select 1 from track where builtin is not null and below_since is not null')).length).toBe(0); // built-in tracks are not judged
  await loved(db, c, 12);
  await cleanup(db, few);
  expect(await marks(db)).toMatchObject({ A: false, B: true, C: false }); // A and B are level: the older track holds the place
});
test('a track outside for over 6 months is removed with all that hangs on it, and its name is free again; a hidden one is left for the owner', async () => {
  const { db } = await testApp();
  const me = await seedPlayer(db, 'Maker', 'fr');
  const [a, b] = [await seedTrack(db, me, 'A'), await seedTrack(db, me, 'B')];
  const gone = await seedTrack(db, me, 'Gone'), soon = await seedTrack(db, me, 'Soon'), hid = await seedTrack(db, me, 'Hidden');
  await loved(db, a); await loved(db, b);
  await db.query('update track set hidden = true where id = $1', [hid]);
  await db.query(`update track set below_since = now() - interval '185 days' where id in ($1, $2)`, [gone, hid]);
  await db.query(`update track set below_since = now() - interval '150 days' where id = $1`, [soon]);
  const fan = await seedPlayer(db);
  await seedResult(db, fan, gone, 30, 900);
  await db.query('insert into vote (player, track, stars, hard) values ($1, $2, 1, 0)', [fan, gone]);
  await db.query('insert into ghost (track, player, sim, replay) values ($1, $2, 1, $3)', [gone, fan, Buffer.from([1])]);
  await cleanup(db, few);
  expect(Object.keys(await marks(db)).sort()).toEqual(['A', 'B', 'Hidden', 'Soon']); // hiding keeps an abusive name taken: only the owner deletes it
  expect([(await db.query('select 1 from result')).length, (await db.query('select 1 from ghost')).length, (await db.query('select 1 from vote where track = $1', [gone])).length]).toEqual([0, 0, 0]);
  await seedTrack(db, me, 'Gone'); // the name can be used again
});
