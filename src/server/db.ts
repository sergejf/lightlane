import pg from 'pg';
import { parseTrack } from '../sim/track';
import { BUILTINS } from '../tracks/builtin';

/** All the database the server needs: one parameterised statement at a time. */
export interface Db { query<R = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<R[]> }

/** Production: at most 3 connections (the shared Postgres is small and Lightlane's login is capped at 4), and nothing waits long. */
export function openPg(url: string): Db {
  const pool = new pg.Pool({ connectionString: url, max: 3, connectionTimeoutMillis: 3000, statement_timeout: 5000, idleTimeoutMillis: 30_000 });
  pool.on('error', () => {}); // a dropped idle connection must not stop the server; the next query reconnects
  return { query: async (sql, params) => (await pool.query(sql, params)).rows };
}

/** Tests and the laptop: Postgres inside this process, in memory or in a folder. */
export async function openLite(dir?: string): Promise<Db> {
  const { PGlite } = await import('@electric-sql/pglite');
  const lite = new PGlite(dir);
  return { query: async (sql, params) => (await lite.query(sql, params as any[])).rows as any[] };
}

const SCHEMA = [
  `create table if not exists player (id serial primary key, key_hash bytea not null unique, name text, country text,
     unlimited boolean not null default false, hidden boolean not null default false, created timestamptz not null default now())`,
  `create table if not exists track (id serial primary key, builtin smallint unique, name text not null, author int references player(id),
     band smallint not null, rows int not null, tune smallint not null, expert_ticks int not null,
     hidden boolean not null default false, published timestamptz not null default now())`,
  `create unique index if not exists track_name on track (lower(name))`,
  `create table if not exists result (player int not null references player(id), track int not null references track(id),
     rows int not null, ticks int not null, sim smallint not null, flagged boolean not null default false, hidden boolean not null default false,
     first timestamptz not null default now(), at timestamptz not null default now(), primary key (player, track))`,
  `create index if not exists result_board on result (track, rows desc, ticks, at)`,
  `create table if not exists ghost (track int primary key references track(id), player int not null references player(id), sim smallint not null, replay bytea not null)`,
  `create table if not exists daily (day date not null, what text not null, n int not null default 0, primary key (day, what))`,
];

/** Creates what is missing. Safe to run at every start. */
export async function migrate(db: Db): Promise<void> {
  for (const sql of SCHEMA) await db.query(sql);
  for (const [i, b] of BUILTINS.entries()) {
    const t = parseTrack(b.def);
    await db.query(
      'insert into track (builtin, name, band, rows, tune, expert_ticks) values ($1, $2, $3, $4, $5, $6) on conflict (builtin) do nothing',
      [i, b.def.name, b.band, t.finishZ - t.startZ, b.tune, b.expertTicks]);
  }
}

export type Level = 0 | 1 | 2 | 3;
const MARKS = [120, 160, 200]; // MB at which level 1, 2 and 3 begin; a level is left only 20 MB below its mark

/** 0 open; 1 no new players; 2 no results either; 3 no writes at all. */
export function nextLevel(prev: Level, mb: number): Level {
  let level = 0;
  MARKS.forEach((mark, k) => { if (mb >= mark || (prev > k && mb >= mark - 20)) level = k + 1; });
  return level as Level;
}

/** The size level, asked of the database at most once a minute. */
export function createSize(db: Db, now: () => number): () => Promise<Level> {
  let level: Level = 0, asked = -Infinity;
  return async () => {
    if (now() - asked >= 60_000) {
      const [{ mb }] = await db.query<{ mb: number }>('select pg_database_size(current_database())::float8 / 1048576 as mb');
      level = nextLevel(level, mb);
      asked = now();
    }
    return level;
  };
}
