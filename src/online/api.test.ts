import { createApi } from './api';

const KEY = 'K'.repeat(43);
type Sent = { url: string; init?: RequestInit };
function fake(answer: (s: Sent) => Response | Promise<Response>) {
  const sent: Sent[] = [];
  const api = createApi((async (url: string, init?: RequestInit) => { sent.push({ url, init }); return answer({ url, init }); }) as typeof fetch, () => KEY);
  return { api, sent };
}
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

test('every call carries the key in its header and never in the address', async () => {
  const { api, sent } = fake(() => json({ tracks: [] }));
  await api.tracks();
  expect(new Headers(sent[0].init?.headers).get('X-Lightlane-Key')).toBe(KEY);
  expect(sent[0].url).toBe('/api/tracks');
});
test('tracks, board, track and me return what the server sent', async () => {
  const { api } = fake(({ url }) => json(url === '/api/tracks' ? { tracks: [{ id: 1 }] } : url.endsWith('/board') ? { top: [], you: null } : url === '/api/me' ? { name: 'Ada', country: 'fr' } : { id: 7, def: { rows: [] } }));
  expect(await api.tracks()).toEqual([{ id: 1 }]);
  expect(await api.board(7)).toEqual({ top: [], you: null });
  expect(await api.track(7)).toMatchObject({ id: 7 });
  expect(await api.me()).toEqual({ name: 'Ada', country: 'fr' });
});
test('submit posts the replay bytes', async () => {
  const { api, sent } = fake(() => json({ rows: 5, ticks: 9, finished: false, improved: true, rank: 1, record: true, top10: true, named: false }));
  expect((await api.submit(3, new Uint8Array([1, 2, 0, 8, 8]))).rank).toBe(1);
  expect([sent[0].url, sent[0].init?.method, [...(sent[0].init?.body as Uint8Array)]]).toEqual(['/api/tracks/3/results', 'POST', [1, 2, 0, 8, 8]]);
});
test('setMe puts the name and country', async () => {
  const { api, sent } = fake(() => json({ name: 'Ada', country: 'fr' }));
  await api.setMe('Ada', 'fr');
  expect([sent[0].init?.method, sent[0].init?.body]).toEqual(['PUT', '{"name":"Ada","country":"fr"}']);
});
test('the ghost is bytes, or null when the track has none', async () => {
  expect([...(await fake(() => new Response(new Uint8Array([1, 5, 0, 8, 8]))).api.ghost(1))!]).toEqual([1, 5, 0, 8, 8]);
  expect(await fake(() => json({ error: 'notfound' }, 404)).api.ghost(1)).toBeNull();
});
test.each([
  ['the server says down', () => json({ error: 'down' }, 503), 'down'], ['the server says slow', () => json({ error: 'slow' }, 429), 'slow'],
  ['the server says full', () => json({ error: 'full' }, 503), 'full'], ['the server says busy', () => json({ error: 'busy' }, 503), 'busy'],
  ['the server says bad', () => json({ error: 'bad' }, 400), 'bad'], ['the network fails', () => { throw new TypeError('failed to fetch'); }, 'down'],
  ['a proxy answers with a page', () => new Response('<html>502</html>', { status: 502 }), 'down'],
  ['the answer is a page with status 200', () => new Response('<html>hello</html>'), 'down'],
  ['an unknown error code', () => json({ error: '<b>' }, 500), 'down'],
] as const)('when %s the call fails as "%s"', async (_n, answer, want) => {
  await expect(fake(answer as () => Response).api.tracks()).rejects.toThrow(new Error(want));
});
test('a list that is not a list is down', async () => {
  await expect(fake(() => json({ tracks: 'x' })).api.tracks()).rejects.toThrow('down');
});
