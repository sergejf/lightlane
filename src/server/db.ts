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
  // phase 2: player tracks. Added column by column so a phase 1 database upgrades in place.
  'alter table track add column if not exists body text', // the file's rows joined by newlines; empty for built-in tracks
  'alter table track add column if not exists seconds int',
  'alter table track add column if not exists private boolean not null default false',
  'alter table track add column if not exists touched timestamptz not null default now()', // last test or edit of a private track
  'alter table track add column if not exists shown smallint', // the difficulty players see: the computed band until votes move it
  'alter table track add column if not exists below_since timestamptz', // when it dropped out of its difficulty's best; empty while inside
  'alter table track alter column published drop not null', // empty while private
  'create index if not exists track_author on track (author)',
  // what players ask for (matches against a friend): one mark per player and one running total, so it costs no row per click
  'alter table player add column if not exists wish boolean not null default false',
  'create table if not exists tally (what text primary key, n int not null default 0)',
  'create index if not exists track_body on track (md5(body))', // finds an identical file by its checksum, without reading every track
  `create table if not exists vote (player int not null references player(id), track int not null references track(id),
     stars smallint not null check (stars between 1 and 5), hard smallint not null check (hard between 0 and 2),
     at timestamptz not null default now(), primary key (player, track))`,
  `create table if not exists daily (day date not null, what text not null, n int not null default 0, primary key (day, what))`,
  // phase 3: what players' browsers report about races. Fixed size: one row per track, and one per track per day (30 kept).
  // "on delete cascade" so that every statement that removes a track keeps working as it is.
  `create table if not exists stats (track int primary key references track(id) on delete cascade,
     races int not null default 0, finished int not null default 0, records int not null default 0,
     falls int[] not null default array_fill(0, array[50]), ends int[] not null default array_fill(0, array[50]),
     since date not null default current_date)`,
  `create table if not exists stats_day (track int not null references track(id) on delete cascade,
     day date not null default current_date, races int not null default 0, primary key (track, day))`,
];

/** Creates what is missing. Safe to run at every start. */
export async function migrate(db: Db): Promise<void> {
  for (const sql of SCHEMA) await db.query(sql);
  for (const [i, b] of BUILTINS.entries()) {
    const t = parseTrack(b.def);
    await db.query(
      'insert into track (builtin, name, band, shown, rows, tune, expert_ticks) values ($1, $2, $3, $3, $4, $5, $6) on conflict (builtin) do nothing',
      [i, b.def.name, b.band, t.finishZ - t.startZ, b.tune, b.expertTicks]);
  }
  await db.query('update track set shown = band where shown is null');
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
