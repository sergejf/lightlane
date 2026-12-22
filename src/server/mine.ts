import { cleanName, isReserved } from '../online/names';
import { roadOf } from '../sim/track';
import { BUILTINS } from '../tracks/builtin';
import { parseTrackFile } from '../online/trackFile';
import { checkpointCount, type Verdict } from '../tracks/judge';
import { jsonBody, Refuse, type Deps, type Req, type Route } from './app';
import type { Db } from './db';
import { DAY } from './limits';
import { findPlayer, keyOf, needPlayer, type Player } from './players';
import { placesOfTracks } from './tracks';

// the built-in tracks as an uploaded file would hold them (no start or finish zone), by name
const BUILT = new Map(BUILTINS.map(b => [roadOf(b.def.rows).join('\n'), b.def.name]));

/** One of a maker's tracks, as My tracks shows it. */
export interface Mine {
  id: number; name: string; tune: number; band: number; rows: number; checkpoints: number; seconds: number; predicted: number;
  private: boolean; hidden: boolean;
  test: { rows: number; ticks: number } | null; canPublish: boolean; // the maker's own verified run: a quarter of the track opens publishing
  unproven: boolean; // the maker overruled the test drivers: only finishing it opens publishing
  players: number; stars: number | null; votes: number; rank: number | null;
  finished: number; hard: number[]; // of those players, how many reached the finish; and the votes for easy, medium, hard
  removal: string | null; // when it will be removed if nothing changes: an unused private track, or a public one outside its difficulty's best
}

/** A maker's tracks, private first, newest first; or just the one with this id. */
export async function mineOf(d: Deps, player: number, id?: number): Promise<Mine[]> {
  const rows = await d.db.query<Omit<Mine, 'test' | 'canPublish' | 'unproven' | 'checkpoints' | 'predicted' | 'removal' | 'rank'> & { expert_ticks: number; test_rows: number | null; test_ticks: number | null; removal: Date | null }>(
    `select t.id, t.name, t.tune, case when t.private then t.band else t.shown end as band, t.rows, t.seconds, t.expert_ticks, t.private, t.hidden,
            r.rows as test_rows, r.ticks as test_ticks,
            (select count(*)::int from result o join player p on p.id = o.player where o.track = t.id and o.player <> t.author and not o.hidden and not p.hidden) as players,
            (select round(avg(v.stars), 1)::float8 from vote v join player p on p.id = v.player where v.track = t.id and not p.hidden) as stars,
            (select count(*)::int from vote v join player p on p.id = v.player where v.track = t.id and not p.hidden) as votes,
            (select count(*)::int from result o join player p on p.id = o.player where o.track = t.id and o.player <> t.author and not o.hidden and not p.hidden and o.rows >= t.rows) as finished,
            (select array[count(*) filter (where v.hard = 0), count(*) filter (where v.hard = 1), count(*) filter (where v.hard = 2)]::int[]
             from vote v join player p on p.id = v.player where v.track = t.id and not p.hidden) as hard,
            case when t.hidden then null when t.private and t.touched + $3 * interval '1 month' < now() + interval '30 days' then t.touched + $3 * interval '1 month'
                 when not t.private and t.below_since is not null then t.below_since + $3 * interval '1 month' end as removal
     from track t left join result r on r.track = t.id and r.player = t.author
     where t.author = $1 and ($2::int is null or t.id = $2) order by t.private desc, t.id desc`, [player, id ?? null, d.limits.keepMonths]);
  const places = await placesOfTracks(d.db, rows.filter(t => !t.private).map(t => t.id));
  return rows.map(({ expert_ticks, test_rows, test_ticks, removal, ...t }) => ({
    ...t, checkpoints: checkpointCount(t.rows), predicted: Math.round(expert_ticks / 120 * 1.2),
    test: test_rows === null ? null : { rows: test_rows, ticks: test_ticks! }, unproven: expert_ticks === 0,
    canPublish: t.private && test_rows !== null && (expert_ticks === 0 ? test_rows >= t.rows : test_rows * 4 >= t.rows),
    rank: places.get(t.id) ?? null, removal: removal ? new Date(removal).toISOString() : null,
  }));
}

/** What makes a public track a success that earns its maker one more public place. */
const EARN = { players: 25, votes: 10, stars: 3.5, days: 3 };

/** How many public places a maker has: the base, plus one per successful track, up to the most. Players newer than 3 days, or who drove less than a quarter of it, do not count: they are too cheap to make. */
export const placesOf = async (d: Deps, player: number): Promise<number> =>
  (await d.db.query<{ n: number }>(
    `select least($3, $2 + count(*))::int as n from track t
     where t.author = $1 and not t.private and not t.hidden
       and (select count(*) from result o join player p on p.id = o.player
            where o.track = t.id and o.player <> t.author and o.rows * 4 >= t.rows and not o.hidden and not p.hidden and p.created < now() - $4 * interval '1 day') >= $5
       and (select count(*) from vote v join player p on p.id = v.player where v.track = t.id and not p.hidden) >= $6
       and (select avg(v.stars) from vote v join player p on p.id = v.player where v.track = t.id and not p.hidden) >= $7`,
    [player, d.limits.publicTracks, d.limits.publicTracksMost, EARN.days, EARN.players, EARN.votes, EARN.stars]))[0].n;

const taken = async (db: Db, name: string, except = 0): Promise<boolean> =>
  (await db.query('select 1 from track where lower(name) = lower($1) and id <> $2', [name, except])).length > 0;

export const mineRoutes = (d: Deps): Route[] => {
  // A maker's uploads and publishes go one after another, so two arriving together cannot both pass a count that only one fits.
  // (One server process is all there ever is: design section 9. The totals for everyone may overshoot by the few that arrive in the same instant.)
  const turns = new Map<number, Promise<unknown>>();
  const inTurn = <R>(player: number, work: () => Promise<R>): Promise<R> => {
    const mine = (turns.get(player) ?? Promise.resolve()).then(work, work);
    const settled = mine.catch(() => {}).then(() => { if (turns.get(player) === settled) turns.delete(player); });
    turns.set(player, settled);
    return mine;
  };
  /** The name and tune of a request, or a refusal. */
  const labelOf = (body: Record<string, unknown>) => {
    const name = cleanName(body.name, 32), tune = body.tune;
    if (!name || isReserved(name) || (tune !== 0 && tune !== 1 && tune !== 2)) throw new Refuse(400, 'bad');
    return { name, tune };
  };
  /** A maker: a known player with a nickname. Uploading never makes a player out of a bare key without one. */
  const maker = async (req: Req): Promise<Player> => {
    const p = await needPlayer(d, req);
    if (p.name === null) throw new Refuse(403, 'nameless');
    return p;
  };
  /** Runs the checks on a file's rows: the caps that guard the checker first, the drivers last. */
  const judge = async (req: Req, p: Player, rows: string[], force: boolean): Promise<Verdict> => {
    if (!d.limiter.take(`upload:${p.id}`, d.limits.uploadsPlayerDay, DAY)) throw new Refuse(429, 'slow', 'UP1', 'day');
    if (!d.limiter.take(`upload:${req.ip}`, d.limits.uploadsAddressDay, DAY)) throw new Refuse(429, 'slow', 'UP2', 'day');
    const [day] = await d.db.query(
      `insert into daily (day, what, n) values (current_date, 'uploads', 1)
       on conflict (day, what) do update set n = daily.n + 1 where daily.n < $1 returning n`, [d.limits.uploadsDay]);
    if (!day) throw new Refuse(503, 'full', 'UP3');
    return d.jobs.check(rows, force);
  };
  /**
   * Why this file is not a new track, if it is exactly one the game already has (its own track `except` aside): found by checksum, then
   * confirmed against the one match. A built-in track is compared in memory. A change of a single tile makes it another track.
   */
  const copyOf = async (rows: string[], player: number, except = 0): Promise<string | null> => {
    const body = rows.join('\n');
    const [same] = await d.db.query<{ name: string; author: number | null; open: boolean }>(
      'select name, author, not private and not hidden as open from track where md5(body) = md5($1) and body = $1 and id <> $2 limit 1', [body, except]);
    if (same) return same.author === player ? `You already have this exact track: “${same.name}”.` : `This exact track is already in the game${same.open ? `: “${same.name}”` : ''}.`;
    const built = BUILT.get(body);
    return built ? `This exact track is already in the game: “${built}”.` : null;
  };
  const answer = async (p: Player, id: number) => ({ status: 200, body: { ok: true, track: (await mineOf(d, p.id, id))[0] } });
  const rejected = (stage: number, reasons: string[]) => ({ status: 200, body: { ok: false, stage, reasons } }); // a file that fails its checks is an answer, not an error

  return [
    ['GET', /^\/api\/mine$/, async req => {
      const p = await findPlayer(d, keyOf(req));
      return { status: 200, body: p ? { player: p.id, places: await placesOf(d, p.id), tracks: await mineOf(d, p.id) } : { player: 0, places: d.limits.publicTracks, tracks: [] } };
    }],
    ['POST', /^\/api\/mine$/, async req => {
      keyOf(req);
      const body = jsonBody(req), { name, tune } = labelOf(body);
      if (typeof body.file !== 'string') throw new Refuse(400, 'bad');
      const file = parseTrackFile(body.file);
      if ('errors' in file) return rejected(file.stage, file.errors);
      if (await d.size() >= 1) throw new Refuse(503, 'full', 'ST1');
      const p = await maker(req);
      return inTurn(p.id, async () => {
      if (await taken(d.db, name)) throw new Refuse(409, 'taken');
      const [{ full, unlimited }] = await d.db.query<{ full: boolean; unlimited: boolean }>(
        'select (select count(*) from track where author = $1 and private) >= $2 as full, unlimited from player where id = $1', [p.id, d.limits.privateTracks]);
      if (full && !unlimited) throw new Refuse(429, 'slow', 'SH1', 'shelf'); // said before the drivers are spent on it; the insert below is what holds the cap
      const copy = await copyOf(file.rows, p.id); // before the drivers are spent on it
      if (copy) return rejected(1, [copy]);
      const v = await judge(req, p, file.rows, body.force === true);
      if (!v.ok) return rejected(v.stage, v.reasons);
      // one statement holds both caps and the name
      const [made] = await d.db.query<{ id: number }>(
        `insert into track (name, author, band, shown, rows, tune, expert_ticks, body, seconds, private, published)
         select $1, $2, $3, $3, $4, $5, $6, $7, $8, true, null
         where ((select unlimited from player where id = $2) or (select count(*) from track where author = $2 and private) < $9)
           and (select count(*) from track where private) < $10
         on conflict do nothing returning id`,
        [name, p.id, v.band, file.rows.length, tune, v.expertTicks, file.rows.join('\n'), v.seconds, d.limits.privateTracks, d.limits.tracksPrivate]);
      if (made) return answer(p, made.id);
      if (await taken(d.db, name)) throw new Refuse(409, 'taken');
      const [{ n }] = await d.db.query<{ n: number }>('select count(*)::int as n from track where private');
      throw n >= d.limits.tracksPrivate ? new Refuse(503, 'full', 'TT1') : new Refuse(429, 'slow', 'SH2', 'shelf');
      });
    }],
    ['POST', /^\/api\/mine\/(\d{1,9})\/publish$/, async (req, [id]) => {
      const p = await findPlayer(d, keyOf(req));
      if (!p) throw new Refuse(404, 'notfound');
      return inTurn(p.id, async () => {
        const [t] = await d.db.query<{ tested: boolean; finished: boolean; unlimited: boolean; pub: number; today: number }>(
          `select exists (select 1 from result r where r.track = t.id and r.player = t.author and r.rows * 4 >= t.rows) as tested, a.unlimited,
                  t.expert_ticks > 0 or exists (select 1 from result r where r.track = t.id and r.player = t.author and r.rows >= t.rows) as finished,
                  (select count(*)::int from track where author = t.author and not private) as pub,
                  (select count(*)::int from track where author = t.author and not private and published > now() - interval '1 day') as today
           from track t join player a on a.id = t.author where t.id = $1 and t.author = $2 and t.private and not t.hidden`, [Number(id), p.id]);
        if (!t) throw new Refuse(404, 'notfound');
        if (!t.tested) throw new Refuse(409, 'untested');
        if (!t.finished) throw new Refuse(409, 'unfinished'); // the drivers were overruled: the maker's own finish is the proof it can be done
        if (await d.size() >= 1) throw new Refuse(503, 'full', 'ST2');
        if (!t.unlimited && t.pub >= await placesOf(d, p.id)) throw new Refuse(429, 'slow', 'PL1', 'places');
        // an unlimited player is the owner: held by neither the player's day nor the address's, only by the day for everyone below
        if (!t.unlimited && t.today >= d.limits.publishesPlayerDay) throw new Refuse(429, 'slow', 'PB1', 'day');
        // so a few players at one address cannot take the day's publishes from everyone else
        if (!t.unlimited && !d.limiter.take(`publish:${req.ip}`, d.limits.publishesAddressDay, DAY)) throw new Refuse(429, 'slow', 'PB2', 'day');
        // the day's count for everyone and the total, taken with the change itself
        const [done] = await d.db.query(
          `with day as (insert into daily (day, what, n)
                        select current_date, 'publishes', 1 where (select count(*) from track where not private and builtin is null) < $4
                        on conflict (day, what) do update set n = daily.n + 1 where daily.n < $3 returning n)
           update track set private = false, published = now(), touched = now() where id = $1 and author = $2 and private and exists (select 1 from day) returning id`,
          [Number(id), p.id, d.limits.publishesDay, d.limits.tracksPublic]);
        if (!done) throw new Refuse(503, 'full', 'PB3');
        return answer(p, Number(id));
      });
    }],
    ['PUT', /^\/api\/mine\/(\d{1,9})$/, async (req, [id]) => {
      keyOf(req);
      const body = jsonBody(req), { name, tune } = labelOf(body);
      const file = body.file === undefined ? null : typeof body.file === 'string' ? parseTrackFile(body.file) : null;
      if (body.file !== undefined && !file) throw new Refuse(400, 'bad');
      if (file && 'errors' in file) return rejected(file.stage, file.errors);
      if (await d.size() >= (file ? 1 : 3)) throw new Refuse(503, 'full', 'ST3');
      const p = await findPlayer(d, keyOf(req));
      const own = p && (await d.db.query('select 1 from track where id = $1 and author = $2 and private and not hidden', [Number(id), p.id])).length > 0;
      if (!p || !own) throw new Refuse(404, 'notfound');
      if (await taken(d.db, name, Number(id))) throw new Refuse(409, 'taken');
      if (!file) {
        // shortcut: a name taken by someone else in this same instant fails as "down" rather than "taken"; the page's retry then says taken
        // a new name is not use: it must not put off the 6-month removal for free
        await d.db.query('update track set name = $3, tune = $4 where id = $1 and author = $2 and private', [Number(id), p.id, name, tune]);
        return answer(p, Number(id));
      }
      const copy = await copyOf(file.rows, p.id, Number(id));
      if (copy) return rejected(1, [copy]);
      const v = await judge(req, p, file.rows, body.force === true);
      if (!v.ok) return rejected(v.stage, v.reasons);
      // one statement: the new file and the end of the old file's test run and ghost go together
      await d.db.query(
        `with t as (update track set name = $3, tune = $4, band = $5, shown = $5, rows = $6, expert_ticks = $7, body = $8, seconds = $9, touched = now()
                    where id = $1 and author = $2 and private returning id),
              g as (delete from ghost where track in (select id from t))
         delete from result where track in (select id from t)`,
        [Number(id), p.id, name, tune, v.band, file.rows.length, v.expertTicks, file.rows.join('\n'), v.seconds]);
      return answer(p, Number(id));
    }],
    // the maker has driven it and knows better than the test drivers how hard it is; once public, the players' votes decide
    ['POST', /^\/api\/mine\/(\d{1,9})\/band$/, async (req, [id]) => {
      const p = await findPlayer(d, keyOf(req));
      const { band } = jsonBody(req);
      if (band !== 0 && band !== 1 && band !== 2) throw new Refuse(400, 'bad');
      if (!p) throw new Refuse(404, 'notfound');
      const [t] = await d.db.query<{ tested: boolean }>(
        `select exists (select 1 from result r where r.track = t.id and r.player = t.author and (r.rows >= t.rows or (t.expert_ticks > 0 and r.rows * 4 >= t.rows))) as tested
         from track t where t.id = $1 and t.author = $2 and t.private and not t.hidden`, [Number(id), p.id]);
      if (!t) throw new Refuse(404, 'notfound');
      if (!t.tested) throw new Refuse(409, 'untested');
      await d.db.query('update track set band = $3, shown = $3 where id = $1 and author = $2 and private', [Number(id), p.id, band]);
      return answer(p, Number(id));
    }],
    ['DELETE', /^\/api\/mine\/(\d{1,9})$/, async (req, [id]) => {
      const p = await findPlayer(d, keyOf(req));
      if (await d.size() >= 3) throw new Refuse(503, 'full', 'ST4');
      const gone = p ? await d.db.query(
        `with t as (select id from track where id = $1 and author = $2 and private and not hidden),
              g as (delete from ghost where track in (select id from t)),
              r as (delete from result where track in (select id from t)),
              v as (delete from vote where track in (select id from t))
         delete from track where id in (select id from t) returning id`, [Number(id), p.id]) : [];
      if (!gone.length) throw new Refuse(404, 'notfound');
      return { status: 200, body: { ok: true } };
    }],
  ];
};
