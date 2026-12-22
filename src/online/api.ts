import type { TrackDef } from '../sim/types';

export interface Result { rows: number; ticks: number }
export interface TrackRow { id: number; name: string; author: string; country: string | null; band: 0 | 1 | 2; rows: number; checkpoints: number; record: Result | null; stars: number | null; votes: number; isNew: boolean }
/** The two lists of a difficulty: the players' favourites, and what was published in the last 30 days. */
export type ListName = 'top' | 'new';
export interface TrackList { tracks: TrackRow[]; more: boolean; counts: { top: number; new: number } }
export interface Vote { stars: number; hard: number }
/** One of the player's own tracks (the server's `Mine`). */
export interface Mine {
  id: number; name: string; tune: 0 | 1 | 2; band: 0 | 1 | 2; rows: number; checkpoints: number; seconds: number; predicted: number;
  private: boolean; hidden: boolean; test: Result | null; canPublish: boolean; unproven: boolean; finished: number; hard: number[];
  players: number; stars: number | null; votes: number; rank: number | null; removal: string | null;
}
export interface MyTracks { player: number; places: number; tracks: Mine[] }
/** The answer to an upload: the track, or why the file was turned down (stage 0 file, 1 rows, 2 no way through, 3 test drivers). */
export type Checked = { ok: true; track: Mine } | { ok: false; stage: 0 | 1 | 2 | 3; reasons: string[] };
export interface TrackLoad { id: number; name: string; band: 0 | 1 | 2; tune: 0 | 1 | 2; def: TrackDef; private?: boolean; unproven?: boolean }
export interface BoardRow extends Result { name: string | null; country: string | null; at: string }
export interface Board { top: BoardRow[]; you: (BoardRow & { rank: number }) | null }
export interface Posted extends Result { finished: boolean; improved: boolean; rank: number; record: boolean; top10: boolean; named: boolean; canVote: boolean; vote: Vote | null; player: number; players: number; finishers: number }
/** How a public track is played, for its maker. Races, finishes, falls and ends are what browsers reported; the rest is verified. */
export interface Stats {
  since: string; players: number; finishers: number; races: number; finished: number; records: number; now: number;
  falls: number[]; ends: number[]; days: number[]; stars: number[]; hard: number[]; countries: [code: string, players: number][];
}
export interface Me { player: number | null; name: string | null; country: string | null; wish: boolean }
/** Why a call failed: the server or network is down, the caller is rate-limited, storage is full, the queue is busy, the request was refused, or one of the track-making refusals. */
export type Fail = 'down' | 'slow' | 'full' | 'busy' | 'bad' | 'taken' | 'nameless' | 'untested' | 'unfinished' | 'unraced' | 'notfound';
const FAILS: readonly string[] = ['down', 'slow', 'full', 'busy', 'bad', 'taken', 'nameless', 'untested', 'unfinished', 'unraced', 'notfound'];
const WHYS: readonly string[] = ['shelf', 'day', 'places'];
/** A failed call. `why` names the limit when one code covers several. */
export type ApiError = Error & { why?: string; ref?: string };

export type Api = ReturnType<typeof createApi>;

/** The game's calls to its server. Every failure is an Error whose message is a Fail. */
export function createApi(fetchFn: typeof fetch, key: () => string) {
  async function call(path: string, init: RequestInit = {}): Promise<Response> {
    let res: Response;
    try {
      res = await fetchFn(path, { ...init, headers: { ...init.headers, 'X-Lightlane-Key': key() } });
    } catch {
      throw new Error('down');
    }
    return res;
  }
  async function fail(res: Response): Promise<never> {
    const body: any = await res.json().catch(() => null);
    const code: unknown = body?.error, why: unknown = body?.why, ref: unknown = body?.ref;
    throw Object.assign(new Error(typeof code === 'string' && FAILS.includes(code) ? code : 'down'), typeof why === 'string' && WHYS.includes(why) ? { why } : {},
      typeof ref === 'string' && /^[A-Z]{2}\d$/.test(ref) ? { ref } : {});
  }
  /** A JSON object from the server; anything else (a proxy's error page, a wrong shape) counts as down. */
  async function object(path: string, init?: RequestInit): Promise<Record<string, any>> {
    const res = await call(path, init);
    if (!res.ok) return fail(res);
    const body: unknown = await res.json().catch(() => null);
    if (typeof body !== 'object' || body === null || Array.isArray(body)) throw new Error('down');
    return body;
  }
  const json = (method: string, body: unknown): RequestInit => ({ method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  return {
    async tracks(band: number, list: ListName, offset: number): Promise<TrackList> {
      const page = await object(`/api/tracks/in/${band}/${list}/${offset}`);
      if (!Array.isArray(page.tracks)) throw new Error('down');
      return page as TrackList;
    },
    summary: (id: number) => object(`/api/tracks/${id}/summary`) as Promise<TrackRow>,
    async mine(): Promise<MyTracks> {
      const mine = await object('/api/mine');
      if (!Array.isArray(mine.tracks)) throw new Error('down');
      return mine as MyTracks;
    },
    /** `force` overrules the test drivers (stage 3), nothing else. */
    upload: (name: string, tune: number, file: string, force = false) => object('/api/mine', json('POST', { name, tune, file, ...(force ? { force } : {}) })) as Promise<Checked>,
    edit: (id: number, name: string, tune: number, file?: string, force = false) => object(`/api/mine/${id}`, json('PUT', { name, tune, ...(file === undefined ? {} : { file }), ...(force ? { force } : {}) })) as Promise<Checked>,
    async remove(id: number): Promise<void> { await object(`/api/mine/${id}`, { method: 'DELETE' }); },
    /** The maker's own word on how hard a private track is, once they have tested it. */
    setBand: async (id: number, band: number) => (await object(`/api/mine/${id}/band`, json('POST', { band }))).track as Mine,
    publish: async (id: number) => (await object(`/api/mine/${id}/publish`, { method: 'POST' })).track as Mine,
    async vote(id: number, stars: number, hard: number): Promise<void> { await object(`/api/tracks/${id}/vote`, json('PUT', { stars, hard })); },
    track: (id: number) => object(`/api/tracks/${id}`) as Promise<TrackLoad>,
    board: (id: number) => object(`/api/tracks/${id}/board`) as Promise<Board>,
    /** The result a challenge link names: that player's, on that track; with how many have raced and finished it. */
    challenger: (id: number, player: number) => object(`/api/tracks/${id}/by/${player}`) as Promise<Result & { name: string | null; country: string | null; players: number; finished: number }>,
    async ghost(id: number): Promise<Uint8Array | null> {
      const res = await call(`/api/tracks/${id}/ghost`);
      if (res.status === 404) return null;
      if (!res.ok) return fail(res);
      return new Uint8Array(await res.arrayBuffer());
    },
    submit: (id: number, replay: Uint8Array) =>
      object(`/api/tracks/${id}/results`, { method: 'POST', headers: { 'Content-Type': 'application/octet-stream' }, body: replay as BodyInit }) as Promise<Posted>,
    me: () => object('/api/me') as Promise<Me>,
    /** "I'd play this": this player would like matches against a friend. Counted once. */
    /** Moves this player to a new key; the one in use stops being anyone. */
    replaceKey: async (next: string): Promise<void> => { await object('/api/me/key', json('POST', { next })); },
    wish: async (): Promise<void> => { await object('/api/wish/friend', { method: 'POST' }); },
    /** Tells the server how a race went, for the track's statistics. Never awaited: a report that fails is simply not counted. */
    report(id: number, body: { rows: number; finished: boolean; falls: number[] }): void { call(`/api/tracks/${id}/report`, json('POST', body)).catch(() => {}); },
    stats: (id: number) => object(`/api/mine/${id}/stats`) as Promise<Stats>,
    async setMe(name: string | null, country: string | null): Promise<void> {
      await object('/api/me', json('PUT', { name, country }));
    },
  };
}
