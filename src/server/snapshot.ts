import type { Db } from './db';

/**
 * The database's data as text, and back: for keeping the owner's tracks in Git, for filling a new database (Fly), and for backups.
 * One JSON object per line: a header, then a row each. The tables themselves are made by the server at start, and the built-in tracks
 * with them, so neither is in the file; a row about a built-in track names it by its number, not by an id.
 * 'full' is everything (players' names, countries and key fingerprints, and the race counters: private, never for Git). 'content' is what the owner made:
 * the unlimited players, their tracks, and their own results, votes and ghosts on those and on the built-in tracks.
 */
export type Mode = 'full' | 'content';

const TABLES = ['player', 'track', 'result', 'vote', 'ghost', 'tally', 'stats', 'stats_day'] as const; // in the order they must be loaded
type Table = (typeof TABLES)[number];
type Row = Record<string, unknown>;

const pack = (v: unknown): unknown => (v instanceof Date ? { $t: v.toISOString() } : v instanceof Uint8Array ? { $b: Buffer.from(v).toString('base64') } : v);
const unpack = (v: unknown): unknown => {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return v; // a list is a row of counters
  const o = v as { $t?: unknown; $b?: unknown };
  if (typeof o.$t === 'string') return o.$t;
  if (typeof o.$b === 'string') return Buffer.from(o.$b, 'base64');
  throw new Error('not a Lightlane export: a value of an unknown kind');
};

export async function exportData(db: Db, mode: Mode): Promise<string> {
  const mine = mode === 'content';
  const own = 'in (select id from player where unlimited)';
  // a row about a track: of a built-in one by its number, of a player's one by its id (in a content export, only the owner's tracks)
  const about = (table: string, key: string) =>
    `select x.*, t.builtin as "$builtin" from ${table} x join track t on t.id = x.track
     ${mine ? `where x.player ${own} and (t.builtin is not null or t.author ${own})` : ''} order by ${key}`;
  const sql: Record<Table, string | null> = {
    player: `select * from player ${mine ? `where id ${own}` : ''} order by id`,
    track: `select * from track where builtin is null ${mine ? `and author ${own}` : ''} order by id`,
    result: about('result', 'x.track, x.player'),
    vote: about('vote', 'x.track, x.player'),
    ghost: about('ghost', 'x.track'),
    tally: mine ? null : 'select * from tally order by what',
    // race counters: in a backup only. Dates as text, so that no time zone can move one by a day
    stats: mine ? null : `select x.track, x.races, x.finished, x.records, x.falls, x.ends, x.since::text as since, t.builtin as "$builtin" from stats x join track t on t.id = x.track order by x.track`,
    stats_day: mine ? null : `select x.track, x.day::text as day, x.races, t.builtin as "$builtin" from stats_day x join track t on t.id = x.track order by x.track, x.day`,
  };
  const lines = [JSON.stringify({ lightlane: 'export', v: 1, mode })];
  for (const table of TABLES) {
    if (!sql[table]) continue;
    for (const row of await db.query<Row>(sql[table])) {
      if (row.$builtin !== undefined && row.$builtin !== null) row.track = null; else delete row.$builtin;
      lines.push(JSON.stringify({ t: table, r: Object.fromEntries(Object.entries(row).map(([k, v]) => [k, pack(v)])) }));
    }
  }
  return lines.join('\n') + '\n';
}

/**
 * Loads an export into a database that has no players and no players' tracks; anything else is refused before a row is written.
 * Ids are kept, so links to tracks and players' numbers stay good. Returns how many rows went into each table.
 * shortcut: the rows go in one statement at a time, not as one transaction; if it stops half-way, empty the database and load again.
 */
export async function importData(db: Db, text: string): Promise<Record<Table, number>> {
  const lines = text.split('\n').filter(l => l.trim());
  let head: { lightlane?: unknown; v?: unknown } | null = null;
  try { head = JSON.parse(lines[0] ?? ''); } catch { /* not JSON: not an export */ }
  if (head?.lightlane !== 'export' || head.v !== 1) throw new Error('not a Lightlane export');
  const rows: { t: Table; r: Row }[] = lines.slice(1).map((l, i) => {
    let o: { t?: unknown; r?: unknown };
    try { o = JSON.parse(l); } catch { throw new Error(`not a Lightlane export: line ${i + 2} is not JSON`); }
    if (!TABLES.includes(o.t as Table)) throw new Error(`unknown table on line ${i + 2}`);
    if (typeof o.r !== 'object' || o.r === null || Object.keys(o.r).some(k => !/^(\$builtin|[a-z_]{1,30})$/.test(k))) throw new Error(`not a Lightlane export: line ${i + 2} has a column that cannot be`);
    return { t: o.t as Table, r: Object.fromEntries(Object.entries(o.r as Row).map(([k, v]) => [k, unpack(v)])) };
  });
  const [{ n }] = await db.query<{ n: number }>('select ((select count(*) from player) + (select count(*) from track where builtin is null))::int as n');
  if (n > 0) throw new Error('the database is not empty: an export is only loaded into a new one');

  const builtin = new Map((await db.query<{ id: number; builtin: number }>('select id, builtin from track where builtin is not null')).map(t => [t.builtin, t.id]));
  const done = Object.fromEntries(TABLES.map(t => [t, 0])) as Record<Table, number>;
  for (const table of TABLES) {
    for (const { r } of rows.filter(x => x.t === table)) {
      const { $builtin, ...row } = r;
      if ($builtin !== undefined) {
        const id = builtin.get($builtin as number);
        if (id === undefined) continue; // about a built-in track this version of the game no longer has
        row.track = id;
      }
      const cols = Object.keys(row);
      await db.query(`insert into ${table} (${cols.join(', ')}) values (${cols.map((_, k) => `$${k + 1}`).join(', ')})`, cols.map(c => row[c]));
      done[table]++;
    }
  }
  // the id counters must go on after the rows that came with their ids
  for (const t of ['player', 'track']) await db.query(`select setval(pg_get_serial_sequence('${t}', 'id'), greatest((select max(id) from ${t}), 1))`);
  return done;
}
