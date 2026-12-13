import type { TrackDef } from '../sim/types';

export interface Result { rows: number; ticks: number }
export interface TrackRow { id: number; name: string; author: string; country: string | null; band: 0 | 1 | 2; rows: number; checkpoints: number; record: Result | null }
export interface TrackLoad { id: number; name: string; band: 0 | 1 | 2; tune: 0 | 1 | 2; def: TrackDef }
export interface BoardRow extends Result { name: string | null; country: string | null; at: string }
export interface Board { top: BoardRow[]; you: (BoardRow & { rank: number }) | null }
export interface Posted extends Result { finished: boolean; improved: boolean; rank: number; record: boolean; top10: boolean; named: boolean }
export interface Me { name: string | null; country: string | null }
/** Why a call failed: the server or network is down, the caller is rate-limited, storage is full, the replay queue is busy, or the request was refused. */
export type Fail = 'down' | 'slow' | 'full' | 'busy' | 'bad';
const FAILS: readonly string[] = ['down', 'slow', 'full', 'busy', 'bad'];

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
    const code: unknown = await res.json().then(b => b?.error, () => null);
    throw new Error(typeof code === 'string' && FAILS.includes(code) ? code : 'down');
  }
  /** A JSON object from the server; anything else (a proxy's error page, a wrong shape) counts as down. */
  async function object(path: string, init?: RequestInit): Promise<Record<string, any>> {
    const res = await call(path, init);
    if (!res.ok) return fail(res);
    const body: unknown = await res.json().catch(() => null);
    if (typeof body !== 'object' || body === null || Array.isArray(body)) throw new Error('down');
    return body;
  }
  return {
    async tracks(): Promise<TrackRow[]> {
      const { tracks } = await object('/api/tracks');
      if (!Array.isArray(tracks)) throw new Error('down');
      return tracks;
    },
    track: (id: number) => object(`/api/tracks/${id}`) as Promise<TrackLoad>,
    board: (id: number) => object(`/api/tracks/${id}/board`) as Promise<Board>,
    async ghost(id: number): Promise<Uint8Array | null> {
      const res = await call(`/api/tracks/${id}/ghost`);
      if (res.status === 404) return null;
      if (!res.ok) return fail(res);
      return new Uint8Array(await res.arrayBuffer());
    },
    submit: (id: number, replay: Uint8Array) =>
      object(`/api/tracks/${id}/results`, { method: 'POST', headers: { 'Content-Type': 'application/octet-stream' }, body: replay as BodyInit }) as Promise<Posted>,
    me: () => object('/api/me') as Promise<Me>,
    async setMe(name: string | null, country: string | null): Promise<void> {
      await object('/api/me', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, country }) });
    },
  };
}
