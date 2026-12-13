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
