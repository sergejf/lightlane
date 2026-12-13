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
  await api.tracks(1, 'new', 50);
  expect(new Headers(sent[0].init?.headers).get('X-Lightlane-Key')).toBe(KEY);
  expect(sent[0].url).toBe('/api/tracks/in/1/new/50');
});
test('tracks, board, track and me return what the server sent', async () => {
  const { api } = fake(({ url }) => json(url === '/api/tracks/in/0/top/0' ? { tracks: [{ id: 1 }], more: false, counts: { top: 1, new: 0 } } : url.endsWith('/board') ? { top: [], you: null } : url === '/api/me' ? { name: 'Ada', country: 'fr' } : { id: 7, def: { rows: [] } }));
  expect(await api.tracks(0, 'top', 0)).toEqual({ tracks: [{ id: 1 }], more: false, counts: { top: 1, new: 0 } });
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
  await expect(fake(answer as () => Response).api.tracks(0, 'top', 0)).rejects.toThrow(new Error(want));
});
test('a list that is not a list is down', async () => {
  await expect(fake(() => json({ tracks: 'x' })).api.tracks(0, 'top', 0)).rejects.toThrow('down');
});

// ---- phase 2: my tracks and votes ----
const sentJson = (s: Sent) => [s.init?.method ?? 'GET', s.url, s.init?.body ? JSON.parse(s.init.body as string) : null];
test('upload, edit, remove, publish, summary and vote ask the right things', async () => {
  const { api, sent } = fake(({ url }) => json(url.endsWith('/publish') ? { ok: true, track: { id: 9 } } : url.endsWith('/summary') ? { id: 9, name: 'R' } : url.endsWith('/vote') ? { stars: 4, hard: 1 } : { ok: true, track: { id: 9 } }));
  expect(await api.upload('Road', 2, '{}')).toEqual({ ok: true, track: { id: 9 } });
  await api.edit(9, 'Road 2', 0); await api.edit(9, 'Road 2', 0, '{}'); await api.remove(9);
  expect(await api.publish(9)).toEqual({ id: 9 });
  expect(await api.summary(9)).toEqual({ id: 9, name: 'R' });
  await api.vote(9, 4, 1);
  expect(sent.map(sentJson)).toEqual([
    ['POST', '/api/mine', { name: 'Road', tune: 2, file: '{}' }], ['PUT', '/api/mine/9', { name: 'Road 2', tune: 0 }], ['PUT', '/api/mine/9', { name: 'Road 2', tune: 0, file: '{}' }],
    ['DELETE', '/api/mine/9', null], ['POST', '/api/mine/9/publish', null], ['GET', '/api/tracks/9/summary', null], ['PUT', '/api/tracks/9/vote', { stars: 4, hard: 1 }],
  ]);
  expect(sent.every(s => new Headers(s.init?.headers).get('X-Lightlane-Key') === KEY)).toBe(true);
});
test('a rejected file is an answer; a refusal is an error that says which limit', async () => {
  const no = fake(() => json({ ok: false, stage: 1, reasons: ['Row 3: must be exactly 5 tiles wide.'] }));
  expect(await no.api.upload('Road', 0, '{}')).toEqual({ ok: false, stage: 1, reasons: ['Row 3: must be exactly 5 tiles wide.'] });
  const shelf = fake(() => json({ error: 'slow', why: 'shelf' }, 429));
  await expect(shelf.api.upload('Road', 0, '{}')).rejects.toMatchObject({ message: 'slow', why: 'shelf' });
  await expect(fake(() => json({ error: 'slow', ref: 'UP1' }, 429)).api.upload('Road', 0, '{}')).rejects.toMatchObject({ message: 'slow', ref: 'UP1' });
  expect(await fake(() => json({ error: 'slow', ref: '<b>x</b>' }, 429)).api.upload('Road', 0, '{}').catch(e => e.ref)).toBeUndefined(); // only a code shaped like ours is passed on
  for (const code of ['taken', 'nameless', 'untested', 'unraced', 'notfound'])
    await expect(fake(() => json({ error: code }, 409)).api.publish(1)).rejects.toMatchObject({ message: code });
  await expect(fake(() => json({ error: '<b>' }, 400)).api.vote(1, 5, 0)).rejects.toMatchObject({ message: 'down' });
});
test('my tracks: the list as sent, or down if it is not a list', async () => {
  expect(await fake(() => json({ player: 3, places: 20, tracks: [{ id: 1 }] })).api.mine()).toEqual({ player: 3, places: 20, tracks: [{ id: 1 }] });
  await expect(fake(() => json({ player: 3 })).api.mine()).rejects.toThrow('down');
});
