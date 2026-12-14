import { jsonBody, Refuse, type Deps, type Route } from './app';
import { HOUR } from './limits';
import { findPlayer, keyOf } from './players';
import { needTrack, viewerOf } from './tracks';

/** A track is counted in this many equal stretches, whatever its length: the counters are the same size for every track. */
export const STRETCHES = 50;
export const stretchOf = (row: number, rows: number): number => Math.min(STRETCHES - 1, Math.floor(row * STRETCHES / rows));

// who reported a race on which track, and when: in memory only, so it is empty after a restart
const seen = new Map<number, Map<number, number>>();
const RECENT = 180_000;
/** How many players reported a race on this track in the last 3 minutes. Forgets the older ones as it counts. */
export function racingNow(track: number, now: number): number {
  const players = seen.get(track);
  if (!players) return 0;
  for (const [p, at] of players) if (at <= now - RECENT) players.delete(p);
  if (!players.size) seen.delete(track);
  return players.size;
}

const rowIn = (v: unknown, rows: number): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= rows;

/**
 * Race reports: what a browser says happened in one race. Unverified, so they only ever add to fixed-size counters
 * (one row per track, one per track per day) and nothing of value reads them.
 */
export const statsRoutes = (d: Deps): Route[] => [
  ['POST', /^\/api\/tracks\/(\d{1,9})\/report$/, async (req, [id]) => {
    const hash = keyOf(req);
    const t = await needTrack(d.db, id, await viewerOf(d, req)); // a private track does not exist for anyone but its author
    const { rows, finished, falls } = jsonBody(req);
    if (!rowIn(rows, t.rows) || typeof finished !== 'boolean' || (finished && rows !== t.rows)
      || !Array.isArray(falls) || falls.length > d.limits.reportFalls || !falls.every(f => rowIn(f, t.rows))) throw new Refuse(400, 'bad');
    if (t.private) return { status: 204 }; // a test run: nobody to show it to
    const p = await findPlayer(d, hash); // a key nobody knows counts nowhere and makes no player: made-up keys cost nothing
    if (!p) return { status: 204 };
    if (await d.size() >= 2) throw new Refuse(503, 'full', 'SR1');
    if (!d.limiter.take(`report:${p.id}:${t.id}`, 1, d.limits.reportGapMs)) throw new Refuse(429, 'slow', 'RR1');
    if (!d.limiter.take(`report:${p.id}`, d.limits.reportsPlayerHour, HOUR)) throw new Refuse(429, 'slow', 'RR2');
    const fell = Array<number>(STRETCHES).fill(0), ended = Array<number>(STRETCHES).fill(0);
    for (const f of falls as number[]) fell[stretchOf(f, t.rows)]++;
    if (!finished) ended[stretchOf(rows, t.rows)] = 1;
    await d.db.query(
      `insert into stats as s (track, races, finished, falls, ends) values ($1, 1, $2, $3::int[], $4::int[])
       on conflict (track) do update set races = s.races + 1, finished = s.finished + $2,
         falls = (select array_agg(a + b order by i) from unnest(s.falls, $3::int[]) with ordinality as u(a, b, i)),
         ends = (select array_agg(a + b order by i) from unnest(s.ends, $4::int[]) with ordinality as u(a, b, i))`,
      [t.id, finished ? 1 : 0, fell, ended]);
    await d.db.query('insert into stats_day (track, races) values ($1, 1) on conflict (track, day) do update set races = stats_day.races + 1', [t.id]);
    const now = d.now();
    racingNow(t.id, now); // forget the old before noting the new, so the map cannot grow without end on a busy track
    if (!seen.has(t.id)) seen.set(t.id, new Map());
    seen.get(t.id)!.set(p.id, now);
    return { status: 204 };
  }],
];
