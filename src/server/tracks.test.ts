import { parseTrack } from '../sim/track';
import { hashOf } from './players';
import { uploadDef } from '../tracks/judge';
import { FLAT, KEY_A, KEY_B, seedKey, seedPlayer, seedResult, seedTrack, testApp } from './testkit';

test('the list has the 13 built-ins in order with band, length and no record yet', async () => {
  const t = await testApp();
  const lists = await Promise.all([0, 1, 2].map(async band => (await t.call('GET', `/api/tracks/in/${band}/top/0`)).body));
  const tracks = lists.flatMap(l => l.tracks);
  expect(lists.map(l => [l.more, l.counts])).toEqual([[false, { top: 4, new: 0 }], [false, { top: 4, new: 0 }], [false, { top: 5, new: 0 }]]);
  expect(tracks).toHaveLength(13);
  expect(tracks[0]).toEqual({ id: 1, name: 'First Light', author: 'Lightlane', country: null, band: 0, rows: tracks[0].rows, checkpoints: 0, record: null, stars: null, votes: 0, isNew: false });
  expect(tracks[12]).toMatchObject({ id: 13, name: 'Endurance', band: 2, rows: 5994, checkpoints: 23, record: null });
  expect(tracks.map((x: { band: number }) => x.band)).toEqual([0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 2]);
});
test('a record is the best result: most rows, then fewest ticks', async () => {
  const t = await testApp();
  const [a, b, c] = [await seedPlayer(t.db), await seedPlayer(t.db), await seedPlayer(t.db)];
  await seedResult(t.db, a, 1, 400, 3000); await seedResult(t.db, b, 1, 500, 9000); await seedResult(t.db, c, 1, 500, 8000);
  expect((await t.call('GET', '/api/tracks/in/0/top/0')).body.tracks[0].record).toEqual({ rows: 500, ticks: 8000 });
});
test('the board orders by rows, then ticks, then date, and stops at 10', async () => {
  const t = await testApp();
  for (let n = 0; n < 12; n++) await seedResult(t.db, await seedPlayer(t.db, `P${n}`, 'fr'), 2, 300, 5000 + n);
  const early = await seedPlayer(t.db, 'Early', 'de'), late = await seedPlayer(t.db, 'Late', 'de'), far = await seedPlayer(t.db, 'Far', 'jp');
  await seedResult(t.db, late, 2, 300, 4000, 5); await seedResult(t.db, early, 2, 300, 4000, 1); await seedResult(t.db, far, 2, 301, 99999);
  const { top, you } = (await t.call('GET', '/api/tracks/2/board')).body;
  expect(top.map((r: { name: string }) => r.name)).toEqual(['Far', 'Early', 'Late', 'P0', 'P1', 'P2', 'P3', 'P4', 'P5', 'P6']);
  expect(top[0]).toEqual({ name: 'Far', country: 'jp', rows: 301, ticks: 99999, at: '2027-01-10T10:00:00.000Z' });
  expect(you).toBeNull();
});
test('a hidden result and a hidden player are not on the board, in the record, or served as a ghost', async () => {
  const t = await testApp();
  const cheat = await seedPlayer(t.db, 'Cheat', 'fr', true), flagged = await seedPlayer(t.db, 'Flagged', 'fr'), fair = await seedPlayer(t.db, 'Fair', 'fr');
  await seedResult(t.db, cheat, 3, 900, 10); await seedResult(t.db, flagged, 3, 800, 10, 0, true); await seedResult(t.db, fair, 3, 100, 5000);
  await t.db.query('insert into ghost (track, player, sim, replay) values (3, $1, 1, $2)', [cheat, Buffer.from([1, 1, 0, 8, 8])]);
  expect((await t.call('GET', '/api/tracks/in/0/top/0')).body.tracks.find((x: { id: number }) => x.id === 3).record).toEqual({ rows: 100, ticks: 5000 });
  expect((await t.call('GET', '/api/tracks/3/board')).body.top.map((r: { name: string }) => r.name)).toEqual(['Fair']);
  expect((await t.call('GET', '/api/tracks/3/ghost')).status).toBe(404);
});
test('"you" gives your result and rank even outside the top 10, and is null without a result or with no key', async () => {
  const t = await testApp();
  for (let n = 0; n < 11; n++) await seedResult(t.db, await seedPlayer(t.db, `P${n}`, 'fr'), 1, 300, 5000 + n);
  const [{ id }] = await t.db.query<{ id: number }>('insert into player (key_hash) values ($1) returning id', [hashOf(KEY_A)]);
  expect((await t.call('GET', '/api/tracks/1/board', { key: KEY_A })).body.you).toBeNull();
  await seedResult(t.db, id, 1, 200, 100);
  expect((await t.call('GET', '/api/tracks/1/board', { key: KEY_A })).body.you).toEqual({ name: null, country: null, rows: 200, ticks: 100, at: '2027-01-10T10:00:00.000Z', rank: 12 });
  expect((await t.call('GET', '/api/tracks/1/board')).body.you).toBeNull();
  expect((await t.call('GET', '/api/tracks/1/board', { key: 'not a key' })).body.you).toBeNull();
});
test('the ghost is served as bytes', async () => {
  const t = await testApp();
  const p = await seedPlayer(t.db);
  await seedResult(t.db, p, 4, 100, 100);
  await t.db.query('insert into ghost (track, player, sim, replay) values (4, $1, 1, $2)', [p, Buffer.from([1, 5, 0, 16, 8])]);
  const res = await t.call('GET', '/api/tracks/4/ghost');
  expect([res.status, [...(res.body as Uint8Array)]]).toEqual([200, [1, 5, 0, 16, 8]]);
});
test('the track payload parses and matches the list', async () => {
  const t = await testApp();
  const res = await t.call('GET', '/api/tracks/13');
  const track = parseTrack(res.body.def);
  expect(res.body).toMatchObject({ id: 13, name: 'Endurance', band: 2, tune: 2, sim: 1 });
  expect([track.finishZ - track.startZ, track.checkpoints.length]).toEqual([5994, 23]);
  expect(res.headers?.['Cache-Control']).toBe('public, max-age=86400');
});
test.each(['/api/tracks/999', '/api/tracks/abc', '/api/tracks/0', '/api/tracks/1.5', '/api/tracks/99999999999999999999', '/api/tracks/1/ghost', '/api/tracks/999/board'])('%s is 404', async path => {
  const t = await testApp();
  expect(await t.call('GET', path)).toMatchObject({ status: 404, body: { error: 'notfound' } });
});
test('a hidden track is not listed and cannot be fetched', async () => {
  const t = await testApp();
  await t.db.query('update track set hidden = true where id = 5');
  expect((await t.call('GET', '/api/tracks/in/1/top/0')).body.tracks).toHaveLength(3);
  expect((await t.call('GET', '/api/tracks/5')).status).toBe(404);
  await t.db.query('update track set hidden = false where id = 5');
});

test('a private track is seen by its author only: not listed, and 404 to anyone else on every route', async () => {
  const t = await testApp();
  const a = await seedKey(t.db, KEY_A);
  await seedKey(t.db, KEY_B);
  const id = await seedTrack(t.db, a, 'Secret Road', { private: true });
  await seedResult(t.db, a, id, 20, 900);
  await t.db.query('insert into ghost (track, player, sim, replay) values ($1, $2, 1, $3)', [id, a, Buffer.from([1, 5, 0, 16, 8])]);
  expect((await t.call('GET', '/api/tracks/in/0/top/0')).body.tracks.map((x: { name: string }) => x.name)).not.toContain('Secret Road');
  for (const path of ['', '/board', '/ghost']) {
    expect([path, (await t.call('GET', `/api/tracks/${id}${path}`)).status]).toEqual([path, 404]);
    expect([path, (await t.call('GET', `/api/tracks/${id}${path}`, { key: KEY_B })).status]).toEqual([path, 404]);
    expect([path, (await t.call('GET', `/api/tracks/${id}${path}`, { key: KEY_A })).status]).toEqual([path, 200]);
  }
  const mine = await t.call('GET', `/api/tracks/${id}`, { key: KEY_A });
  expect(mine.headers).toEqual({ 'Cache-Control': 'no-store' });
  expect(mine.body.def).toEqual(uploadDef('Secret Road', FLAT, 0, 20));
  expect(mine.body.private).toBe(true);
});
test('a public player track is listed with its author and served to anyone', async () => {
  const t = await testApp();
  const a = await seedKey(t.db, KEY_A, 'Zoë', 'jp');
  const id = await seedTrack(t.db, a, 'Open Road', { band: 1 });
  const row = (await t.call('GET', '/api/tracks/in/1/top/0')).body.tracks.find((x: { id: number }) => x.id === id);
  expect(row).toMatchObject({ name: 'Open Road', author: 'Zoë', country: 'jp', band: 1, rows: 50, checkpoints: 0, isNew: true });
  expect((await t.call('GET', `/api/tracks/${id}/summary`)).body).toEqual(row);
  const res = await t.call('GET', `/api/tracks/${id}`);
  expect([res.status, res.headers]).toEqual([200, { 'Cache-Control': 'public, max-age=86400' }]);
});
test('a private track says so to its maker, and says when only their own finish will open publishing', async () => {
  const t = await testApp();
  const id = await seedTrack(t.db, await seedKey(t.db, KEY_A), 'Draft', { private: true });
  const get = async () => (await t.call('GET', `/api/tracks/${id}`, { key: KEY_A })).body;
  expect([(await get()).private, (await get()).unproven]).toEqual([true, undefined]);
  await t.db.query('update track set expert_ticks = 0 where id = $1', [id]);
  expect((await get()).unproven).toBe(true);
});
