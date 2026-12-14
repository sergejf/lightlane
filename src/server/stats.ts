import { jsonBody, Refuse, type Deps, type Route } from './app';
import { HOUR } from './limits';
import { findPlayer, keyOf } from './players';
import { countsOf, needTrack, viewerOf } from './tracks';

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
    if (!d.limiter.take(`report:${p.id}`, d.limits.reportsPlayerHour, HOUR)) throw new Refuse(429, 'slow', 'RR2'); // a fixed window: up to twice this can pass around its edge, which only inflates counters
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
    for (const k of [...seen.keys()]) racingNow(k, now); // forget the stale on every track, or tracks nobody races again would hold their last players until a restart
    if (!seen.has(t.id)) seen.set(t.id, new Map());
    seen.get(t.id)!.set(p.id, now);
    return { status: 204 };
  }],
  // what a maker sees of their own public track; nobody else is shown it
  ['GET', /^\/api\/mine\/(\d{1,9})\/stats$/, async (req, [id]) => {
    const p = await findPlayer(d, keyOf(req)); // never makes a player: someone the server does not know has no tracks
    if (!p) throw new Refuse(404, 'notfound');
    const [t] = await d.db.query<{ id: number; rows: number }>('select id, rows from track where id = $1 and author = $2 and not private and not hidden', [Number(id), p.id]);
    if (!t) throw new Refuse(404, 'notfound');
    const [s] = await d.db.query<{ races: number; finished: number; records: number; falls: number[]; ends: number[]; since: string }>(
      'select races, finished, records, falls, ends, since::text as since from stats where track = $1', [t.id]);
    const days = await d.db.query<{ races: number }>(
      `select coalesce(s.races, 0)::int as races from generate_series(current_date - 29, current_date, interval '1 day') g
       left join stats_day s on s.track = $1 and s.day = g::date order by g`, [t.id]);
    // votes and countries are of players who are not hidden, as everywhere else
    const votes = await d.db.query<{ stars: number; hard: number; n: number }>(
      'select v.stars, v.hard, count(*)::int as n from vote v join player q on q.id = v.player where v.track = $1 and not q.hidden group by v.stars, v.hard', [t.id]);
    const countries = await d.db.query<{ country: string; n: number }>(
      `select q.country, count(*)::int as n from result r join player q on q.id = r.player
       where r.track = $1 and not r.hidden and not q.hidden and q.country is not null group by q.country order by n desc, q.country limit 5`, [t.id]);
    const counts = await countsOf(d.db, t.id, t.rows);
    const stars = [0, 0, 0, 0, 0], hard = [0, 0, 0];
    for (const v of votes) { stars[v.stars - 1] += v.n; hard[v.hard] += v.n; }
    const zeros = Array<number>(STRETCHES).fill(0);
    return { status: 200, body: {
      since: s?.since ?? (await d.db.query<{ today: string }>('select current_date::text as today'))[0].today,
      players: counts.players, finishers: counts.finished, races: s?.races ?? 0, finished: s?.finished ?? 0, records: s?.records ?? 0, now: racingNow(t.id, d.now()),
      falls: s?.falls ?? zeros, ends: s?.ends ?? zeros, days: days.map(x => x.races), stars, hard, countries: countries.map(c => [c.country, c.n]),
    } };
  }],
];
