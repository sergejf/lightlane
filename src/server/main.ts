import { mkdirSync } from 'node:fs';
import { createApp, Refuse, type Deps } from './app';
import { createSize, migrate, openLite, openPg, type Db } from './db';
import { serve } from './http';
import { createLimiter, LIMITS } from './limits';
import { routes } from './routes';

const url = process.env.DATABASE_URL;
if (!url) mkdirSync('.data', { recursive: true });
const raw = url ? openPg(url) : await openLite('.data/pg'); // no DATABASE_URL: the laptop, with Postgres inside this process
let migrated = false;
// the database may be down when the server starts: keep serving, and set the tables up on the first request that gets through
const db: Db = {
  async query(sql, params) {
    if (!migrated) { await migrate(raw); migrated = true; }
    return raw.query(sql, params);
  },
};
const now = () => Date.now();
const limiter = createLimiter(now);
const deps: Deps = { db, now, limiter, limits: LIMITS, size: createSize(db, now), jobs: { run: async () => { throw new Refuse(503, 'busy'); } } };
const port = Number(process.env.PORT) || 8787;
serve(createApp(deps, routes), 'dist', limiter, LIMITS, !!process.env.FLY_APP_NAME).listen(port, () => console.log(`Lightlane server on port ${port}, database: ${url ? 'Postgres' : 'embedded (.data/pg)'}`));
db.query('select 1').catch(e => console.error('database not ready:', (e as Error).message));
