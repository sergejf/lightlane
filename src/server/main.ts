import { mkdirSync } from 'node:fs';
import { Worker } from 'node:worker_threads';
import { createApp, type Deps } from './app';
import { createSize, migrate, openLite, openPg, type Db } from './db';
import { serve } from './http';
import { createJobs } from './jobs';
import { createLimiter, LIMITS } from './limits';
import { cleanup } from './cleanup';
import { routes } from './routes';

const url = process.env.DATABASE_URL;
if (!url) mkdirSync('.data', { recursive: true });
const raw = url ? openPg(url) : await openLite('.data/pg'); // no DATABASE_URL: the laptop, with Postgres inside this process
let setup: Promise<void> | null = null; // one shared attempt: two first requests at once must not both set the tables up
// the database may be down when the server starts: keep serving, and set the tables up on the first request that gets through
const db: Db = {
  async query(sql, params) {
    await (setup ??= migrate(raw).catch(e => { setup = null; throw e; }));
    return raw.query(sql, params);
  },
};
const now = () => Date.now();
const limiter = createLimiter(now);
const deps: Deps = { db, now, limiter, limits: LIMITS, size: createSize(db, now), jobs: createJobs(() => new Worker(new URL('./worker.js', import.meta.url), { resourceLimits: { maxOldGenerationSizeMb: 64 } })) };
const tidy = () => { cleanup(db).catch(() => {}); }; // a database that is down today is tidied tomorrow
tidy();
setInterval(tidy, 24 * 60 * 60 * 1000).unref();
const port = Number(process.env.PORT) || 8787;
serve(createApp(deps, routes), 'dist', limiter, LIMITS, !!process.env.FLY_APP_NAME).listen(port, () => console.log(`Lightlane server on port ${port}, database: ${url ? 'Postgres' : 'embedded (.data/pg)'}`));
db.query('select 1').catch(e => console.error('database not ready:', (e as Error).message));
