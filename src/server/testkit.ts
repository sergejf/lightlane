// Test helpers only: the app over an in-memory Postgres, with a clock the test moves.
import { createBot, EXPERT } from '../sim/driver';
import { createGame, stepGame } from '../sim/game';
import { createRecorder, decodeReplay, encodeReplay, maxTicks, quantise, runReplay, type Span } from '../sim/replay';
import { parseTrack } from '../sim/track';
import { BUILTINS } from '../tracks/builtin';
import { TUNING } from '../sim/tuning';
import { createApp, type Deps, type Res } from './app';
import { createSize, migrate, openLite, type Db } from './db';
import { createLimiter, LIMITS } from './limits';
import { routes } from './routes';

export const KEY_A = 'A'.repeat(43), KEY_B = 'B'.repeat(43);
export interface Call { key?: string; ip?: string; json?: unknown; bytes?: Uint8Array }
export interface TestApp { db: Db; clock: { ms: number }; deps: Deps; call(method: string, path: string, c?: Call): Promise<Res & { body: any }> }

let shared: Db | null = null;
/** A fresh app. The database is shared by the tests of a file and emptied here (the built-in tracks stay). */
export async function testApp(over: Partial<Deps> = {}): Promise<TestApp> {
  shared ??= await openLite();
  const db = shared;
  await migrate(db);
  for (const table of ['ghost', 'result', 'daily', 'player']) await db.query(`delete from ${table}`); // not truncate ... cascade: that would empty track too
  const clock = { ms: Date.UTC(2027, 0, 15, 12) };
  const now = () => clock.ms;
  const deps: Deps = {
    db, now, size: createSize(db, now), limiter: createLimiter(now), limits: LIMITS,
    jobs: { run: async job => runReplay(job.def, decodeReplay(job.replay, maxTicks(job.def)), TUNING) },
    ...over,
  };
  const app = createApp(deps, routes);
  return {
    db, clock, deps,
    call: (method, path, c = {}) => app({
      method, path, ip: c.ip ?? '203.0.113.7',
      headers: { ...(c.key ? { 'x-lightlane-key': c.key } : {}), ...(c.json !== undefined ? { 'content-type': 'application/json' } : {}) },
      body: c.bytes ?? (c.json !== undefined ? new TextEncoder().encode(JSON.stringify(c.json)) : new Uint8Array(0)),
    }) as Promise<Res & { body: any }>,
  };
}

let seeded = 0;
/** A player put straight into the database. */
export async function seedPlayer(db: Db, name: string | null = null, country: string | null = null, hidden = false): Promise<number> {
  const [{ id }] = await db.query<{ id: number }>('insert into player (key_hash, name, country, hidden) values ($1, $2, $3, $4) returning id',
    [Buffer.from(`seeded player ${++seeded}`.padEnd(32)), name, country, hidden]);
  return id;
}
/** A result put straight into the database; `minute` orders results that are otherwise equal. */
export async function seedResult(db: Db, player: number, track: number, rows: number, ticks: number, minute = 0, hidden = false): Promise<void> {
  await db.query(`insert into result (player, track, rows, ticks, sim, hidden, at) values ($1, $2, $3, $4, 1, $5, timestamptz '2027-01-10 10:00+00' + $6 * interval '1 minute')`,
    [player, track, rows, ticks, hidden, minute]);
}

const driven = new Map<number, Span[]>();
/** The expert driver's run on built-in track `index`, as a replay. `ticks` cuts it short: a worse result. */
export function drive(index: number, ticks = Infinity): Uint8Array {
  if (!driven.has(index)) {
    const g = createGame('race', parseTrack(BUILTINS[index].def), 0, 1), bot = createBot(EXPERT), rec = createRecorder();
    while (g.phase === 'ready' || g.phase === 'running') { const i = quantise(bot(g, 0, TUNING)); rec.push(i); stepGame(g, [i], TUNING); }
    driven.set(index, rec.spans());
  }
  const out: Span[] = [];
  let left = ticks;
  for (const s of driven.get(index)!) {
    if (left <= 0) break;
    out.push({ ...s, count: Math.min(s.count, left) });
    left -= s.count;
  }
  return encodeReplay(out);
}
