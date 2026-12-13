import { cleanName, isReserved } from '../online/names';
import { parseTrackFile } from '../online/trackFile';
import { checkpointCount, type Verdict } from '../tracks/judge';
import { jsonBody, Refuse, type Deps, type Req, type Route } from './app';
import type { Db } from './db';
import { DAY } from './limits';
import { findPlayer, keyOf, needPlayer, type Player } from './players';

/** One of a maker's tracks, as My tracks shows it. */
export interface Mine {
  id: number; name: string; tune: number; band: number; rows: number; checkpoints: number; seconds: number; predicted: number;
  private: boolean; hidden: boolean;
  test: { rows: number; ticks: number } | null; canPublish: boolean; // the maker's own verified run: a quarter of the track opens publishing
  players: number; stars: number | null; votes: number; rank: number | null;
  removal: string | null; // when it will be removed if nothing changes: an unused private track, or a public one outside its difficulty's best
}

/** A maker's tracks, private first, newest first; or just the one with this id. */
export async function mineOf(d: Deps, player: number, id?: number): Promise<Mine[]> {
  const rows = await d.db.query<Omit<Mine, 'test' | 'canPublish' | 'checkpoints' | 'predicted' | 'removal' | 'rank'> & { expert_ticks: number; test_rows: number | null; test_ticks: number | null; removal: Date | null }>(
    `select t.id, t.name, t.tune, case when t.private then t.band else t.shown end as band, t.rows, t.seconds, t.expert_ticks, t.private, t.hidden,
            r.rows as test_rows, r.ticks as test_ticks,
            (select count(*)::int from result o join player p on p.id = o.player where o.track = t.id and o.player <> t.author and not o.hidden and not p.hidden) as players,
            (select round(avg(v.stars), 1)::float8 from vote v join player p on p.id = v.player where v.track = t.id and not p.hidden) as stars,
            (select count(*)::int from vote v join player p on p.id = v.player where v.track = t.id and not p.hidden) as votes,
            case when t.private and t.touched + $3 * interval '1 month' < now() + interval '30 days' then t.touched + $3 * interval '1 month'
                 when not t.private and t.below_since is not null then t.below_since + $3 * interval '1 month' end as removal
     from track t left join result r on r.track = t.id and r.player = t.author
     where t.author = $1 and ($2::int is null or t.id = $2) order by t.private desc, t.id desc`, [player, id ?? null, d.limits.keepMonths]);
  return rows.map(({ expert_ticks, test_rows, test_ticks, removal, ...t }) => ({
    ...t, checkpoints: checkpointCount(t.rows), predicted: Math.round(expert_ticks / 120 * 1.2),
    test: test_rows === null ? null : { rows: test_rows, ticks: test_ticks! }, canPublish: t.private && test_rows !== null && test_rows * 4 >= t.rows,
    rank: null, removal: removal ? new Date(removal).toISOString() : null,
  }));
}

const taken = async (db: Db, name: string, except = 0): Promise<boolean> =>
  (await db.query('select 1 from track where lower(name) = lower($1) and id <> $2', [name, except])).length > 0;

export const mineRoutes = (d: Deps): Route[] => {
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
  const judge = async (req: Req, p: Player, rows: string[]): Promise<Verdict> => {
    if (!d.limiter.take(`upload:${p.id}`, d.limits.uploadsPlayerDay, DAY) || !d.limiter.take(`upload:${req.ip}`, d.limits.uploadsAddressDay, DAY)) throw new Refuse(429, 'slow', 'day');
    const [day] = await d.db.query(
      `insert into daily (day, what, n) values (current_date, 'uploads', 1)
       on conflict (day, what) do update set n = daily.n + 1 where daily.n < $1 returning n`, [d.limits.uploadsDay]);
    if (!day) throw new Refuse(503, 'full');
    return d.jobs.check(rows);
  };
  const answer = async (p: Player, id: number) => ({ status: 200, body: { ok: true, track: (await mineOf(d, p.id, id))[0] } });
  const rejected = (stage: number, reasons: string[]) => ({ status: 200, body: { ok: false, stage, reasons } }); // a file that fails its checks is an answer, not an error

  return [
    ['GET', /^\/api\/mine$/, async req => {
      const p = await findPlayer(d, keyOf(req));
      return { status: 200, body: p ? { player: p.id, places: d.limits.publicTracks, tracks: await mineOf(d, p.id) } : { player: 0, places: d.limits.publicTracks, tracks: [] } };
    }],
    ['POST', /^\/api\/mine$/, async req => {
      keyOf(req);
      const body = jsonBody(req), { name, tune } = labelOf(body);
      if (typeof body.file !== 'string') throw new Refuse(400, 'bad');
      const file = parseTrackFile(body.file);
      if ('errors' in file) return rejected(file.stage, file.errors);
      if (await d.size() >= 1) throw new Refuse(503, 'full');
      const p = await maker(req);
      if (await taken(d.db, name)) throw new Refuse(409, 'taken');
      const [{ full, unlimited }] = await d.db.query<{ full: boolean; unlimited: boolean }>(
        'select (select count(*) from track where author = $1 and private) >= $2 as full, unlimited from player where id = $1', [p.id, d.limits.privateTracks]);
      if (full && !unlimited) throw new Refuse(429, 'slow', 'shelf'); // said before the drivers are spent on it; the insert below is what holds the cap
      const v = await judge(req, p, file.rows);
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
      throw n >= d.limits.tracksPrivate ? new Refuse(503, 'full') : new Refuse(429, 'slow', 'shelf');
    }],
    ['PUT', /^\/api\/mine\/(\d{1,9})$/, async (req, [id]) => {
      keyOf(req);
      const body = jsonBody(req), { name, tune } = labelOf(body);
      const file = body.file === undefined ? null : typeof body.file === 'string' ? parseTrackFile(body.file) : null;
      if (body.file !== undefined && !file) throw new Refuse(400, 'bad');
      if (file && 'errors' in file) return rejected(file.stage, file.errors);
      if (await d.size() >= (file ? 1 : 3)) throw new Refuse(503, 'full');
      const p = await findPlayer(d, keyOf(req));
      const own = p && (await d.db.query('select 1 from track where id = $1 and author = $2 and private and not hidden', [Number(id), p.id])).length > 0;
      if (!p || !own) throw new Refuse(404, 'notfound');
      if (await taken(d.db, name, Number(id))) throw new Refuse(409, 'taken');
      if (!file) {
        // shortcut: a name taken by someone else in this same instant fails as "down" rather than "taken"; the page's retry then says taken
        await d.db.query('update track set name = $3, tune = $4, touched = now() where id = $1 and author = $2 and private', [Number(id), p.id, name, tune]);
        return answer(p, Number(id));
      }
      const v = await judge(req, p, file.rows);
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
    ['DELETE', /^\/api\/mine\/(\d{1,9})$/, async (req, [id]) => {
      const p = await findPlayer(d, keyOf(req));
      if (await d.size() >= 3) throw new Refuse(503, 'full');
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
