import { SIM_VERSION } from '../sim/replay';
import type { Verdict } from '../tracks/judge';
import type { TrackDef } from '../sim/types';
import type { Db, Level } from './db';
import { MINUTE, type Limiter, type LIMITS } from './limits';

export interface Req { method: string; path: string; headers: Record<string, string | undefined>; body: Uint8Array; ip: string }
/** body: a Uint8Array is sent as bytes, anything else as JSON. */
export interface Res { status: number; headers?: Record<string, string>; body?: unknown }
/** Replays a run on a track. Implemented by the worker queue (jobs.ts). */
export interface Jobs {
  run(job: { def: TrackDef; replay: Uint8Array }): Promise<{ rows: number; ticks: number; finished: boolean }>;
  /** Judges an uploaded track's rows: the route check and the three test drivers. */
  check(rows: string[], force?: boolean): Promise<Verdict>;
}
export interface Deps { db: Db; size: () => Promise<Level>; limiter: Limiter; jobs: Jobs; now: () => number; limits: typeof LIMITS }

export type Code = 'bad' | 'nokey' | 'notfound' | 'big' | 'slow' | 'busy' | 'full' | 'down' | 'taken' | 'nameless' | 'untested' | 'unfinished' | 'unraced';
/** A request the server will not serve, answered as { error: code }. */
export class Refuse extends Error {
  /**
   * `ref` is two letters and a digit, different at every place a limit says no: the page shows it, so a report of "code UP2" leads to one line here.
   * `why` tells the page which kind of limit it was, where one code covers several.
   */
  constructor(public status: number, public code: Code, public ref?: string, public why?: string) { super(code); }
}

export type Route = [method: string, path: RegExp, handle: (req: Req, args: string[]) => Promise<Res>];

const SIZE = ['open', 'limited', 'results-closed', 'closed'];

export function createApp(deps: Deps, routes: (d: Deps) => Route[] = () => []): (req: Req) => Promise<Res> {
  // any failure of the database is "down", whatever the route was doing
  const db: Db = { query: (sql, params) => deps.db.query<any>(sql, params).catch(e => { console.error('database:', (e as Error).message); throw new Refuse(503, 'down'); }) };
  const d: Deps = { ...deps, db };
  const table: Route[] = [
    ['GET', /^\/api\/health$/, async () => ({ status: 200, body: { ok: true, sim: SIM_VERSION, db: await deps.size().then(l => SIZE[l], () => 'down') } })],
    ...routes(d),
  ];
  return async req => {
    try {
      if (!d.limiter.take(`ip:${req.ip}`, d.limits.requestsPerMinute, MINUTE)) throw new Refuse(429, 'slow', 'RQ1');
      for (const [method, path, handle] of table) {
        const m = req.method === method && path.exec(req.path);
        if (m) return await handle(req, m.slice(1));
      }
      throw new Refuse(404, 'notfound');
    } catch (e) {
      if (e instanceof Refuse) return { status: e.status, body: { error: e.code, ...(e.why ? { why: e.why } : {}), ...(e.ref ? { ref: e.ref } : {}) } };
      console.error('server:', (e as Error).message);
      return { status: 500, body: { error: 'down' } };
    }
  };
}

/** The request body as JSON: an object, or a refusal. */
export function jsonBody(req: Req): Record<string, unknown> {
  try {
    const v: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(req.body));
    if (typeof v === 'object' && v !== null && !Array.isArray(v)) return v as Record<string, unknown>;
  } catch { /* refused below */ }
  throw new Refuse(400, 'bad');
}
