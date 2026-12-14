import { KEY_A, KEY_B, testApp } from './testkit';

const key = (n: number) => String(n).padStart(43, 'k');

test('PUT /api/me stores a cleaned name and a known country, GET returns them', async () => {
  const t = await testApp();
  expect((await t.call('PUT', '/api/me', { key: KEY_A, json: { name: '  Ada   L ', country: 'fr' } })).status).toBe(200);
  expect((await t.call('GET', '/api/me', { key: KEY_A })).body).toEqual({ name: 'Ada L', country: 'fr', wish: false });
  expect((await t.call('GET', '/api/me', { key: KEY_B })).body).toEqual({ name: null, country: null, wish: false });
});
test('a name of null makes the player anonymous again', async () => {
  const t = await testApp();
  await t.call('PUT', '/api/me', { key: KEY_A, json: { name: 'Ada', country: 'fr' } });
  expect((await t.call('PUT', '/api/me', { key: KEY_A, json: { name: null } })).status).toBe(200);
  expect((await t.call('GET', '/api/me', { key: KEY_A })).body).toEqual({ name: null, country: null, wish: false });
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
