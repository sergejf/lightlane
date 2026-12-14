import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { connect } from 'node:net';
import { Worker } from 'node:worker_threads';
import { createApp, type Deps } from './app';
import { createSize, migrate, openLite, openPg, type Db } from './db';
import { serve } from './http';
import { createJobs } from './jobs';
import { createLimiter, LIMITS } from './limits';
import { cleanup } from './cleanup';
import { routes } from './routes';
import { exportData, importData } from './snapshot';

const url = process.env.DATABASE_URL;
const port = Number(process.env.PORT) || 8787;
// `export <file> [--content]` and `import <file>` do that one thing and leave: see snapshot.ts
const [cmd, file, flag] = process.argv.slice(2);
const tool = cmd === 'export' || cmd === 'import';
if (tool) {
  if (!file) { console.error(`usage: ${cmd} <file>${cmd === 'export' ? ' [--content]' : ''}`); process.exit(2); }
  // the laptop's database is a folder that only one program may have open: a second one would damage it
  if (!url && await new Promise<boolean>(res => {
    // no answer counts as no server: on WSL2 a closed port may not refuse the connection at all, it just never answers
    const s = connect(port, '127.0.0.1'), end = (up: boolean) => { s.destroy(); res(up); };
    s.once('connect', () => end(true)); s.once('error', () => end(false)); setTimeout(() => end(false), 700);
  })) {
    console.error(`A Lightlane server is running on port ${port}: stop it first, then run this again.`); process.exit(1);
  }
}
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
if (tool) {
  try {
    if (cmd === 'export') {
      const text = await exportData(db, flag === '--content' ? 'content' : 'full');
      writeFileSync(file, text);
      console.log(`${text.split('\n').length - 2} rows written to ${file}${flag === '--content' ? " (the owner's content only)" : ' (everything: keep it private)'}`);
    } else console.log('loaded:', await importData(db, readFileSync(file, 'utf8')));
    process.exit(0);
  } catch (e) { console.error((e as Error).message); process.exit(1); }
}
const now = () => Date.now();
const limiter = createLimiter(now);
const deps: Deps = { db, now, limiter, limits: LIMITS, size: createSize(db, now), jobs: createJobs(() => new Worker(new URL('./worker.js', import.meta.url), { resourceLimits: { maxOldGenerationSizeMb: 64 } })) };
const tidy = () => { cleanup(db).catch(() => {}); }; // a database that is down today is tidied tomorrow
tidy();
setInterval(tidy, 24 * 60 * 60 * 1000).unref();
serve(createApp(deps, routes), 'dist', limiter, LIMITS, !!process.env.FLY_APP_NAME).listen(port, () => console.log(`Lightlane server on port ${port}, database: ${url ? 'Postgres' : 'embedded (.data/pg)'}`));
db.query('select 1').catch(e => console.error('database not ready:', (e as Error).message));
