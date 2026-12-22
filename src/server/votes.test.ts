import { FLAT, KEY_A, KEY_B, seedKey, seedPlayer, seedResult, seedTrack, testApp, type TestApp } from './testkit';
import { shownBand } from './votes';

const vote = (t: TestApp, id: number, stars: unknown, hard: unknown = 1, key = KEY_A) => t.call('PUT', `/api/tracks/${id}/vote`, { key, json: { stars, hard } });
const names = async (t: TestApp, path: string) => (await t.call('GET', path)).body.tracks.map((x: { name: string }) => x.name);
const votes = async (t: TestApp, track: number, n: number, stars: number, hard = 0) => {
  for (let k = 0; k < n; k++) await t.db.query('insert into vote (player, track, stars, hard) values ($1, $2, $3, $4)', [await seedPlayer(t.db), track, stars, hard]);
};

test('a vote needs a verified run of a quarter of the track, and whole stars from 1 to 5', async () => {
  const t = await testApp();
  const me = await seedKey(t.db, KEY_A), id = await seedTrack(t.db, await seedPlayer(t.db, 'Maker', 'fr'), 'Road');
  expect(await vote(t, id, 4)).toMatchObject({ status: 403, body: { error: 'unraced' } });
  expect(await vote(t, id, 4, 1, KEY_B)).toMatchObject({ status: 403, body: { error: 'unraced' } });
  expect(await t.db.query('select 1 from player')).toHaveLength(2); // an unknown key made no player
  await seedResult(t.db, me, id, 12, 900);
  expect((await vote(t, id, 4)).status).toBe(403);
  await t.db.query('update result set rows = 13 where player = $1', [me]);
  for (const bad of [0, 6, 2.5, '4', null]) expect((await vote(t, id, bad)).status).toBe(400);
  for (const bad of [3, -1, 0.5, null, '1']) expect((await vote(t, id, 4, bad)).status).toBe(400);
  expect((await vote(t, id, 4, 2)).body).toEqual({ stars: 4, hard: 2 });
  expect((await vote(t, id, 2, 0)).body).toEqual({ stars: 2, hard: 0 });
  expect(await t.db.query('select stars, hard from vote')).toEqual([{ stars: 2, hard: 0 }]); // the second replaced the first
});
test('no votes on a private track, on your own track, from a hidden result, or when the size stop is on', async () => {
  const t = await testApp();
  const me = await seedKey(t.db, KEY_A);
  const draft = await seedTrack(t.db, me, 'Draft', { private: true }), own = await seedTrack(t.db, me, 'Own'), other = await seedTrack(t.db, await seedPlayer(t.db), 'Other');
  for (const id of [draft, own]) await seedResult(t.db, me, id, 50, 900);
  await seedResult(t.db, me, other, 50, 900, 0, true);
  expect((await vote(t, draft, 5)).status).toBe(404);
  expect((await vote(t, own, 5)).status).toBe(403);
  expect((await vote(t, other, 5)).status).toBe(403);
  const full = await testApp({ size: async () => 2 });
  const you = await seedKey(full.db, KEY_A), id = await seedTrack(full.db, await seedPlayer(full.db), 'Road');
  await seedResult(full.db, you, id, 50, 900);
  expect(await vote(full, id, 5)).toMatchObject({ status: 503, body: { error: 'full' } });
});
test('the shown difficulty is the computed one until five votes, then the majority; ties lean to the computed one, else the harder', () => {
  expect(shownBand(0, [2, 2, 0])).toBe(0);
  expect(shownBand(0, [1, 4, 0])).toBe(1);
  expect(shownBand(0, [0, 3, 3])).toBe(2);
  expect(shownBand(1, [3, 3, 0])).toBe(1);
  expect(shownBand(2, [5, 0, 0])).toBe(0);
});
test('five difficulty votes move a track to the tab the players chose', async () => {
  const t = await testApp();
  const me = await seedKey(t.db, KEY_A), id = await seedTrack(t.db, await seedPlayer(t.db, 'Maker', 'fr'), 'Sneaky', { band: 0 });
  await votes(t, id, 4, 3, 2);
  await seedResult(t.db, me, id, 50, 900);
  expect(await names(t, '/api/tracks/in/0/top/0')).toContain('Sneaky');
  await vote(t, id, 3, 2);
  expect(await names(t, '/api/tracks/in/0/top/0')).not.toContain('Sneaky');
  const row = (await t.call('GET', '/api/tracks/in/2/top/0')).body.tracks.find((x: { name: string }) => x.name === 'Sneaky');
  expect(row).toMatchObject({ band: 2, stars: 3, votes: 5 });
});
test('top rated: many good votes beat one perfect vote, and more players break a tie', async () => {
  const t = await testApp();
  const maker = await seedPlayer(t.db, 'Maker', 'fr');
  const [a, b, c, e] = [await seedTrack(t.db, maker, 'One Five', { band: 1 }), await seedTrack(t.db, maker, 'Twenty Fours', { band: 1 }), await seedTrack(t.db, maker, 'Few Players', { band: 1 }), await seedTrack(t.db, maker, 'Many Players', { band: 1 })];
  await votes(t, a, 1, 5); await votes(t, b, 20, 4);
  for (let k = 0; k < 3; k++) await seedResult(t.db, await seedPlayer(t.db), c, 10, 900);
  for (let k = 0; k < 30; k++) await seedResult(t.db, await seedPlayer(t.db), e, 10, 900);
  const order = (await names(t, '/api/tracks/in/1/top/0')).filter((n: string) => /One|Twenty|Players/.test(n));
  expect(order).toEqual(['Many Players', 'Twenty Fours', 'One Five', 'Few Players']); // 3.5 + 0.6, 3.9, 3.75, 3.5 + 0.06
  const row = (await t.call('GET', '/api/tracks/in/1/top/0')).body.tracks.find((x: { name: string }) => x.name === 'Twenty Fours');
  expect(row).toMatchObject({ stars: 4, votes: 20 });
});
test('a hidden voter does not count, and a hidden track is not listed', async () => {
  const t = await testApp();
  const id = await seedTrack(t.db, await seedPlayer(t.db, 'Maker', 'fr'), 'Road'), gone = await seedTrack(t.db, await seedPlayer(t.db), 'Gone');
  await t.db.query('update track set hidden = true where id = $1', [gone]);
  await t.db.query('insert into vote (player, track, stars, hard) values ($1, $2, 1, 0)', [await seedPlayer(t.db, 'Troll', 'fr', true), id]);
  await votes(t, id, 1, 5);
  const list = (await t.call('GET', '/api/tracks/in/0/top/0')).body;
  expect(list.tracks.find((x: { name: string }) => x.name === 'Road')).toMatchObject({ stars: 5, votes: 1 });
  expect(list.tracks.map((x: { name: string }) => x.name)).not.toContain('Gone');
  expect(list.counts).toEqual({ top: 5, new: 1 });
});
test('new this month: player tracks of the last 30 days, newest first; built-in tracks never', async () => {
  const t = await testApp();
  const maker = await seedPlayer(t.db, 'Maker', 'fr');
  await seedTrack(t.db, maker, 'Old', { days: 31 }); await seedTrack(t.db, maker, 'Week', { days: 7 }); await seedTrack(t.db, maker, 'Today');
  const list = (await t.call('GET', '/api/tracks/in/0/new/0')).body;
  expect(list.tracks.map((x: { name: string }) => x.name)).toEqual(['Today', 'Week']);
  expect(list.counts).toEqual({ top: 7, new: 2 });
  expect((await t.call('GET', '/api/tracks/in/0/top/0')).body.tracks.map((x: { isNew: boolean }) => x.isNew)).toEqual([false, false, false, false, false, true, true]);
});
test('lists come 50 at a time', async () => {
  const t = await testApp();
  const maker = await seedPlayer(t.db, 'Maker', 'fr');
  for (let n = 0; n < 47; n++) await seedTrack(t.db, maker, `T${n}`, { rows: FLAT });
  const first = (await t.call('GET', '/api/tracks/in/0/top/0')).body, rest = (await t.call('GET', '/api/tracks/in/0/top/50')).body;
  expect([first.tracks.length, first.more, rest.tracks.length, rest.more]).toEqual([50, true, 1, false]);
  expect(new Set([...first.tracks, ...rest.tracks].map((x: { id: number }) => x.id)).size).toBe(51);
  expect((await t.call('GET', '/api/tracks/in/3/top/0')).status).toBe(404);
  expect((await t.call('GET', '/api/tracks/in/0/best/0')).status).toBe(404);
});
test('the answer to a run says whether you may vote, and gives your earlier vote; My tracks shows the figures and the place', async () => {
  const t = await testApp();
  const maker = await seedKey(t.db, KEY_B), id = await seedTrack(t.db, maker, 'Road'), rival = await seedTrack(t.db, await seedPlayer(t.db), 'Rival');
  const { createRecorder, encodeReplay } = await import('../sim/replay');
  const run = (ticks: number, key: string) => { const rec = createRecorder(); for (let n = 0; n < ticks; n++) rec.push({ throttle: 1, steer: 0, jump: false }); return t.call('POST', `/api/tracks/${id}/results`, { key, bytes: encodeReplay(rec.spans()) }); };
  expect((await run(100, KEY_A)).body).toMatchObject({ canVote: false, vote: null });
  expect((await run(1500, KEY_A)).body).toMatchObject({ canVote: true, vote: null });
  await vote(t, id, 5, 2);
  expect((await run(1500, KEY_A)).body).toMatchObject({ canVote: true, vote: { stars: 5, hard: 2 } });
  expect((await run(1500, KEY_B)).body).toMatchObject({ canVote: false }); // the maker does not rate their own track
  await votes(t, rival, 20, 5);
  const mine = (await t.call('GET', '/api/mine', { key: KEY_B })).body.tracks[0];
  expect(mine).toMatchObject({ name: 'Road', players: 1, stars: 5, votes: 1, rank: 2 });
});

// ---- review fixes ----
test('a hidden maker is not named on their public tracks', async () => {
  const t = await testApp();
  await seedTrack(t.db, await seedPlayer(t.db, 'Rude Name', 'fr', true), 'Road');
  const row = (await t.call('GET', '/api/tracks/in/0/top/0')).body.tracks.find((x: { name: string }) => x.name === 'Road');
  expect([row.author, row.country]).toEqual([null, null]);
});
test('votes never move a built-in track out of its tab', async () => {
  const t = await testApp();
  const me = await seedKey(t.db, KEY_A);
  await votes(t, 1, 5, 3, 2);
  await seedResult(t.db, me, 1, 494, 3000);
  await vote(t, 1, 3, 2);
  expect(await names(t, '/api/tracks/in/0/top/0')).toContain('First Light');
  await t.db.query('delete from vote where track = 1');
});
test('a hidden track takes no place among the best, and shows no removal date', async () => {
  const t = await testApp();
  const me = await seedKey(t.db, KEY_A);
  const top = await seedTrack(t.db, me, 'Hidden hit'), mine = await seedTrack(t.db, me, 'Mine'), old = await seedTrack(t.db, me, 'Hidden draft', { private: true, days: 170 });
  await votes(t, top, 6, 5);
  await t.db.query('update track set hidden = true where id in ($1, $2)', [top, old]);
  await t.db.query('update track set below_since = now() where id = $1', [top]);
  const tracks = (await t.call('GET', '/api/mine', { key: KEY_A })).body.tracks as { id: number; rank: number | null; removal: string | null }[];
  expect(tracks.find(x => x.id === mine)).toMatchObject({ rank: 1 });
  expect(tracks.filter(x => x.id !== mine).map(x => [x.rank, x.removal])).toEqual([[null, null], [null, null]]);
});
test('a player whose result is hidden is not asked for a vote that would be refused', async () => {
  const { drive } = await import('./testkit');
  const t = await testApp();
  const me = await seedKey(t.db, KEY_A);
  const race = async () => (await t.call('POST', '/api/tracks/1/results', { key: KEY_A, bytes: drive(0) })).body.canVote;
  expect(await race()).toBe(true);
  await t.db.query('update result set hidden = true where player = $1', [me]);
  expect([await race(), (await vote(t, 1, 5)).status]).toEqual([false, 403]);
});
