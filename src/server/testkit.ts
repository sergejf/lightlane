// Test helpers only: the app over an in-memory Postgres, with a clock the test moves.
import { decodeReplay, maxTicks, runReplay } from '../sim/replay';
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
  await db.query('truncate ghost, result, daily, player restart identity cascade');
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
