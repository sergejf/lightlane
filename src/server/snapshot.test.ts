import { exportData, importData } from './snapshot';
import { KEY_A, seedKey, seedPlayer, seedResult, seedTrack, testApp } from './testkit';

/** A small world: the owner with two tracks, a stranger with one, results on a built-in and a player's track, a vote, a ghost, a wish. */
async function world() {
  const t = await testApp();
  const owner = await seedKey(t.db, KEY_A, 'Owner', 'gb'), other = await seedPlayer(t.db, 'Other', 'fr');
  await t.db.query('update player set unlimited = true, wish = true where id = $1', [owner]);
  const pub = await seedTrack(t.db, owner, 'Owner Public'), priv = await seedTrack(t.db, owner, 'Owner Private', { private: true });
  const theirs = await seedTrack(t.db, other, 'Their Track');
  await seedResult(t.db, owner, 1, 494, 3000); await seedResult(t.db, owner, pub, 50, 900); await seedResult(t.db, other, pub, 40, 950); await seedResult(t.db, other, theirs, 50, 800);
  await t.db.query('insert into vote (player, track, stars, hard) values ($1, $2, 4, 1)', [other, pub]);
  await t.db.query('insert into ghost (track, player, sim, replay) values ($1, $2, 1, $3)', [pub, owner, Buffer.from([1, 2, 3, 250])]);
  await t.db.query("insert into tally (what, n) values ('friend', 7)");
  await t.db.query("insert into stats (track, races, records, falls, since) values ($1, 9, 2, array_fill(0, array[49]) || 4, date '2026-11-30'), (1, 3, 0, array_fill(0, array[50]), date '2026-12-01')", [pub]);
  await t.db.query("insert into stats_day (track, day, races) values ($1, date '2026-12-01', 5), (1, date '2026-12-02', 3)", [pub]);
  return { t, owner, other, pub, priv, theirs };
}

test('a full export loaded into an empty database gives the same export again: ids, times and bytes included', async () => {
  const { t, pub } = await world();
  const text = await exportData(t.db, 'full');
  expect(text).toContain('"Owner Private"');
  const fresh = await testApp(); // the same database, emptied (the built-in tracks stay)
  expect(await fresh.db.query('select 1 from player')).toHaveLength(0);
  expect(await importData(fresh.db, text)).toMatchObject({ player: 2, track: 3, result: 4, vote: 1, ghost: 1, tally: 1, stats: 2, stats_day: 2 });
  expect(await exportData(fresh.db, 'full')).toBe(text);
  expect((await fresh.db.query<{ replay: Uint8Array }>('select replay from ghost where track = $1', [pub]))[0].replay).toEqual(new Uint8Array([1, 2, 3, 250]));
  expect(await fresh.db.query("select races, falls[50] as last, since::text as since from stats where track = $1", [pub])).toEqual([{ races: 9, last: 4, since: '2026-11-30' }]);
  const next = await seedPlayer(fresh.db, 'Later'); // the id counters go on after the loaded rows
  expect(next).toBeGreaterThan((await fresh.db.query<{ m: number }>("select max(id)::int as m from player where name <> 'Later'"))[0].m);
});
test("a content export holds only the owner's tracks, results, votes and ghosts: nobody else's name or key", async () => {
  const { t } = await world();
  const text = await exportData(t.db, 'content');
  expect(text).toContain('"Owner Public"');
  expect(text).not.toContain('Other');
  expect(text).not.toContain('Their Track');
  expect(text).not.toContain('"t":"stats');
  const fresh = await testApp();
  expect(await importData(fresh.db, text)).toMatchObject({ player: 1, track: 2, result: 2, vote: 0, ghost: 1 });
});
test('an import never lands on top of existing players or tracks, and a file that is not an export is refused whole', async () => {
  const { t } = await world();
  const text = await exportData(t.db, 'full');
  await expect(importData(t.db, text)).rejects.toThrow(/not empty/);
  const fresh = await testApp();
  await expect(importData(fresh.db, 'hello')).rejects.toThrow(/not a Lightlane export/);
  await expect(importData(fresh.db, text.replace('"player"', '"users; drop table player"'))).rejects.toThrow(/unknown table/);
  expect(await fresh.db.query('select 1 from player')).toHaveLength(0);
});
