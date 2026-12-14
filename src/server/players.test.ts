import { KEY_A, KEY_B, seedKey, testApp } from './testkit';

const key = (n: number) => String(n).padStart(43, 'k');

test('PUT /api/me stores a cleaned name and a known country, GET returns them', async () => {
  const t = await testApp();
  expect((await t.call('PUT', '/api/me', { key: KEY_A, json: { name: '  Ada   L ', country: 'fr' } })).status).toBe(200);
  expect((await t.call('GET', '/api/me', { key: KEY_A })).body).toEqual({ player: expect.any(Number), name: 'Ada L', country: 'fr', wish: false });
  expect((await t.call('GET', '/api/me', { key: KEY_B })).body).toMatchObject({ name: null, country: null, wish: false });
});
test('a name of null makes the player anonymous again', async () => {
  const t = await testApp();
  await t.call('PUT', '/api/me', { key: KEY_A, json: { name: 'Ada', country: 'fr' } });
  expect((await t.call('PUT', '/api/me', { key: KEY_A, json: { name: null } })).status).toBe(200);
  expect((await t.call('GET', '/api/me', { key: KEY_A })).body).toMatchObject({ name: null, country: null, wish: false });
});
test.each([[{ name: 'Lightlane', country: 'fr' }], [{ name: 'ANONYMOUS', country: 'fr' }], [{ name: 'Ada', country: 'zz' }], [{ name: 'Ada', country: 'FR' }], [{ name: '<i>', country: 'fr' }], [{ name: 'Ada' }], [{ country: 'fr' }], [[1]], ['Ada']])(
  'PUT /api/me refuses %j as bad and creates nothing', async json => {
    const t = await testApp();
    expect(await t.call('PUT', '/api/me', { key: KEY_A, json })).toMatchObject({ status: 400, body: { error: 'bad' } });
    expect(await t.db.query('select count(*)::int as n from player')).toEqual([{ n: 0 }]);
  });
test('a body that is not JSON is bad', async () => {
  const t = await testApp();
  expect(await t.call('PUT', '/api/me', { key: KEY_A, bytes: new Uint8Array([123, 255, 0]) })).toMatchObject({ status: 400, body: { error: 'bad' } });
});
test.each([undefined, 'A'.repeat(42), 'A'.repeat(44), 'A'.repeat(42) + '=', 'A'.repeat(42) + ' '])('key %j is 401 nokey', async k => {
  const t = await testApp();
  expect(await t.call('GET', '/api/me', { key: k })).toMatchObject({ status: 401, body: { error: 'nokey' } });
  expect(await t.call('PUT', '/api/me', { key: k, json: { name: 'Ada', country: 'fr' } })).toMatchObject({ status: 401, body: { error: 'nokey' } });
});
test('GET /api/me with an unknown key creates nothing', async () => {
  const t = await testApp();
  await t.call('GET', '/api/me', { key: KEY_A });
  expect(await t.db.query('select count(*)::int as n from player')).toEqual([{ n: 0 }]);
});
test('the fourth new player from one address in a day is refused as slow; the next day is fine', async () => {
  const t = await testApp();
  const put = (n: number, ip = '203.0.113.7') => t.call('PUT', '/api/me', { key: key(n), ip, json: { name: 'Ada', country: 'fr' } });
  expect([(await put(1)).status, (await put(2)).status, (await put(3)).status]).toEqual([200, 200, 200]);
  expect(await put(4)).toMatchObject({ status: 429, body: { error: 'slow' } });
  expect((await put(1)).status).toBe(200); // an existing player is not a new one
  expect((await put(5, '198.51.100.9')).status).toBe(200);
  t.clock.ms += 86_400_000;
  expect((await put(4)).status).toBe(200);
});
test('the 301st new player of the day is refused as slow', async () => {
  const t = await testApp();
  await t.db.query("insert into daily (day, what, n) values (current_date, 'players', 299)");
  expect((await t.call('PUT', '/api/me', { key: key(1), json: { name: 'Ada', country: 'fr' } })).status).toBe(200);
  expect(await t.call('PUT', '/api/me', { key: key(2), json: { name: 'Bob', country: 'fr' } })).toMatchObject({ status: 429, body: { error: 'slow' } });
  expect(await t.db.query('select count(*)::int as n from player')).toEqual([{ n: 1 }]);
});
test('no new player once the total cap is reached, or once the database passes its first size mark', async () => {
  let t = await testApp();
  t = await testApp({ limits: { ...t.deps.limits, players: 1 } });
  expect((await t.call('PUT', '/api/me', { key: key(1), json: { name: 'Ada', country: 'fr' } })).status).toBe(200);
  expect(await t.call('PUT', '/api/me', { key: key(2), json: { name: 'Bob', country: 'fr' } })).toMatchObject({ status: 503, body: { error: 'full' } });
  t = await testApp({ size: async () => 1 });
  expect(await t.call('PUT', '/api/me', { key: key(3), json: { name: 'Cy', country: 'fr' } })).toMatchObject({ status: 503, body: { error: 'full' } });
});
test('an existing player can still rename at size level 2, but not at 3', async () => {
  let level: 0 | 2 | 3 = 0;
  const t = await testApp({ size: async () => level });
  const put = () => t.call('PUT', '/api/me', { key: KEY_A, json: { name: 'Ada', country: 'fr' } });
  expect((await put()).status).toBe(200);
  level = 2; expect((await put()).status).toBe(200);
  level = 3; expect(await put()).toMatchObject({ status: 503, body: { error: 'full' } });
});
test('the sixth rename in a day is refused as slow', async () => {
  const t = await testApp();
  for (let n = 0; n < 5; n++) expect((await t.call('PUT', '/api/me', { key: KEY_A, json: { name: `Ada${n}`, country: 'fr' } })).status).toBe(200);
  expect(await t.call('PUT', '/api/me', { key: KEY_A, json: { name: 'Ada9', country: 'fr' } })).toMatchObject({ status: 429, body: { error: 'slow' } });
  expect((await t.call('GET', '/api/me', { key: KEY_A })).body.name).toBe('Ada4');
});
test('two requests creating the same player at once make one player', async () => {
  const t = await testApp();
  const put = () => t.call('PUT', '/api/me', { key: KEY_A, json: { name: 'Ada', country: 'fr' } });
  expect((await Promise.all([put(), put()])).map(r => r.status)).toEqual([200, 200]);
  expect(await t.db.query('select count(*)::int as n from player')).toEqual([{ n: 1 }]);
});
test('the database stores a hash, never the key', async () => {
  const t = await testApp();
  await t.call('PUT', '/api/me', { key: KEY_A, json: { name: 'Ada', country: 'fr' } });
  const [{ key_hash }] = await t.db.query<{ key_hash: Uint8Array }>('select key_hash from player');
  expect(key_hash.length).toBe(32);
  expect(Buffer.from(key_hash).toString('latin1')).not.toContain('AAAA');
});
test('"I would play this": a player\'s wish for matches against a friend is counted once, however often it is sent', async () => {
  const t = await testApp();
  const total = async () => (await t.db.query<{ n: number }>("select n from tally where what = 'friend'"))[0]?.n ?? 0;
  expect((await t.call('GET', '/api/me', { key: KEY_A })).body).toMatchObject({ wish: false });
  expect((await t.call('POST', '/api/wish/friend', { key: KEY_A })).status).toBe(200);
  expect((await t.call('POST', '/api/wish/friend', { key: KEY_A })).status).toBe(200);
  expect(await total()).toBe(1);
  expect((await t.call('GET', '/api/me', { key: KEY_A })).body).toMatchObject({ wish: true });
  expect((await t.call('GET', '/api/me', { key: KEY_B })).body).toMatchObject({ wish: false });
  await t.call('POST', '/api/wish/friend', { key: KEY_B });
  expect(await total()).toBe(2);
  expect((await t.call('POST', '/api/wish/friend', {})).status).toBe(401); // nobody without a key
});

// play on another device
const KEY_C = 'C'.repeat(43), KEY_D = 'D'.repeat(43), KEY_E = 'E'.repeat(43);
const me = async (t: Awaited<ReturnType<typeof testApp>>, k: string) => (await t.call('GET', '/api/me', { key: k })).body;
const swap = (t: Awaited<ReturnType<typeof testApp>>, from: string | undefined, next: unknown) => t.call('POST', '/api/me/key', { key: from, json: { next } });
const players = async (t: Awaited<ReturnType<typeof testApp>>) => (await t.db.query<{ n: number }>('select count(*)::int as n from player'))[0].n;

test('me says which player a key is, and null for a key nobody has used; asking never makes a player', async () => {
  const t = await testApp();
  const id = await seedKey(t.db, KEY_A);
  expect((await me(t, KEY_A)).player).toBe(id);
  expect((await me(t, KEY_B)).player).toBeNull();
  expect(await players(t)).toBe(1);
});
test('replacing a key moves the player to the new key: the old one is no player any more', async () => {
  const t = await testApp();
  const id = await seedKey(t.db, KEY_A, 'Ada', 'fr');
  expect(await swap(t, KEY_A, KEY_B)).toEqual({ status: 200, body: { ok: true } });
  expect(await me(t, KEY_B)).toMatchObject({ player: id, name: 'Ada', country: 'fr' });
  expect((await me(t, KEY_A)).player).toBeNull();
  expect(await players(t)).toBe(1);
});
test('a key nobody has used cannot be replaced: 404, and no player is made', async () => {
  const t = await testApp();
  expect(await swap(t, KEY_A, KEY_B)).toMatchObject({ status: 404, body: { error: 'notfound' } });
  expect(await players(t)).toBe(0);
});
test.each([['too short', KEY_B.slice(1)], ['with a wrong character', KEY_B.slice(1) + '!'], ['not text', 5], ['the same key', KEY_A], ['missing', undefined]])(
  'a new key that is %s is refused with 400', async (_n, next) => {
    const t = await testApp();
    const id = await seedKey(t.db, KEY_A);
    expect(await swap(t, KEY_A, next)).toMatchObject({ status: 400, body: { error: 'bad' } });
    expect((await me(t, KEY_A)).player).toBe(id);
  });
test('a new key that already belongs to another player is refused with 409 taken, and neither player changes', async () => {
  const t = await testApp();
  const a = await seedKey(t.db, KEY_A), b = await seedKey(t.db, KEY_B);
  expect(await swap(t, KEY_A, KEY_B)).toMatchObject({ status: 409, body: { error: 'taken' } });
  expect([(await me(t, KEY_A)).player, (await me(t, KEY_B)).player]).toEqual([a, b]);
});
test('the fourth replacement in a day is refused with KY1; the key in use still works', async () => {
  const t = await testApp();
  const id = await seedKey(t.db, KEY_A);
  for (const [from, to] of [[KEY_A, KEY_B], [KEY_B, KEY_C], [KEY_C, KEY_D]]) expect((await swap(t, from, to)).status).toBe(200);
  expect(await swap(t, KEY_D, KEY_E)).toMatchObject({ status: 429, body: { error: 'slow', ref: 'KY1' } });
  expect((await me(t, KEY_D)).player).toBe(id);
});
test('of two replacements sent at once with the same old key, one wins and the player answers to exactly one key', async () => {
  const t = await testApp();
  const id = await seedKey(t.db, KEY_A);
  const both = await Promise.all([swap(t, KEY_A, KEY_B), swap(t, KEY_A, KEY_C)]);
  expect(both.map(r => r.status).sort()).toEqual([200, 404]);
  expect([(await me(t, KEY_B)).player, (await me(t, KEY_C)).player].filter(p => p === id)).toHaveLength(1);
  expect((await me(t, KEY_A)).player).toBeNull();
});
test('replacing a key without a key: 401', async () => {
  const t = await testApp();
  expect((await swap(t, undefined, KEY_B)).status).toBe(401);
});
