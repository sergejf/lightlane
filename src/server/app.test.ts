import { createApp } from './app';
import { migrate, nextLevel } from './db';
import { createLimiter } from './limits';
import { addressKey } from './http';
import { testApp } from './testkit';

test('health reports the simulation version and an open database', async () => {
  const t = await testApp();
  expect(await t.call('GET', '/api/health')).toMatchObject({ status: 200, body: { ok: true, sim: 1, db: 'open' } });
});
test('migrate is repeatable and seeds the 13 built-in tracks once', async () => {
  const t = await testApp();
  await migrate(t.db); await migrate(t.db);
  expect(await t.db.query('select count(*)::int as n from track')).toEqual([{ n: 13 }]);
  expect(await t.db.query('select name, band, rows, expert_ticks from track where builtin = 12')).toEqual([{ name: 'Endurance', band: 2, rows: 5994, expert_ticks: 42968 }]);
});
test('a failing database answers 503 down, and health still answers', async () => {
  const t = await testApp();
  const app = createApp({ ...t.deps, db: { query: async () => { throw new Error('connection refused'); } }, size: async () => { throw new Error('connection refused'); } },
    d => [['GET', /^\/api\/probe$/, async () => ({ status: 200, body: await d.db.query('select 1') })]]);
  const get = (path: string) => app({ method: 'GET', path, headers: {}, body: new Uint8Array(0), ip: '203.0.113.7' });
  vi.spyOn(console, 'error').mockImplementation(() => {});
  expect(await get('/api/probe')).toEqual({ status: 503, body: { error: 'down' } });
  expect(await get('/api/health')).toMatchObject({ status: 200, body: { ok: true, db: 'down' } });
  vi.restoreAllMocks();
});
test('an unknown api path is 404 notfound', async () => {
  const t = await testApp();
  expect(await t.call('GET', '/api/nothing')).toMatchObject({ status: 404, body: { error: 'notfound' } });
  expect(await t.call('DELETE', '/api/health')).toMatchObject({ status: 404, body: { error: 'notfound' } });
});
test('the 121st request in a minute from one address is refused as slow, another address is not', async () => {
  const t = await testApp();
  for (let n = 0; n < 120; n++) expect((await t.call('GET', '/api/health')).status).toBe(200);
  expect(await t.call('GET', '/api/health')).toMatchObject({ status: 429, body: { error: 'slow' } });
  expect((await t.call('GET', '/api/health', { ip: '198.51.100.9' })).status).toBe(200);
  t.clock.ms += 60_000;
  expect((await t.call('GET', '/api/health')).status).toBe(200);
});
test.each([[0, 119, 0], [0, 120, 1], [1, 101, 1], [1, 99, 0], [1, 160, 2], [2, 141, 2], [2, 139, 1], [0, 250, 3], [3, 181, 3], [3, 179, 2], [3, 50, 0]])(
  'size level %i at %i MB becomes %i', (prev, mb, want) => { expect(nextLevel(prev as 0, mb)).toBe(want); });
test('the limiter forgets a window once it has passed', () => {
  let ms = 0;
  const l = createLimiter(() => ms);
  expect([l.take('a', 2, 1000), l.take('a', 2, 1000), l.take('a', 2, 1000)]).toEqual([true, true, false]);
  ms = 1000;
  expect(l.take('a', 2, 1000)).toBe(true);
});
test.each([
  ['203.0.113.7', '203.0.113.7'], ['2001:db8:1:2:3:4:5:6', '2001:db8:1:2'], ['2001:db8::1', '2001:db8:0:0'], ['::1', '0:0:0:0'], ['::ffff:203.0.113.7', '203.0.113.7'],
])('address %s counts as %s', (ip, want) => { expect(addressKey(ip)).toBe(want); });
test('a flood of 60,000 different keys does not lock a new key out: the oldest entries make room', () => {
  const l = createLimiter(() => 0);
  for (let k = 0; k < 60_000; k++) l.take(`flood:${k}`, 1, 86_400_000);
  expect(l.take('visitor', 1, 60_000)).toBe(true);
  expect(l.take('visitor', 1, 60_000)).toBe(false); // and it is still counted
});
