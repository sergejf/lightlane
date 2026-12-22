import { SIM_VERSION } from '../sim/replay';
import type { TrackDef } from '../sim/types';
import { BUILTINS } from '../tracks/builtin';
import { checkpointCount, uploadDef } from '../tracks/judge';
import { Refuse, type Deps, type Req, type Route } from './app';
import type { Db } from './db';
import { findPlayer, hashOf, KEY } from './players';

export interface TrackRow { id: number; builtin: number | null; name: string; band: number; tune: number; rows: number; expert_ticks: number; author: number | null; private: boolean; seconds: number | null; body: string | null }

/** The track as the game plays it. Built-in tracks stay generated from code; player tracks are built from their stored rows. */
export function trackDef(row: { builtin: number | null; name: string; band: number; seconds: number | null; body: string | null }): TrackDef {
  if (row.builtin === null && row.body !== null) return uploadDef(row.name, row.body.split('\n'), row.band as 0 | 1 | 2, row.seconds ?? 30);
  const b = row.builtin === null ? undefined : BUILTINS[row.builtin];
  if (!b) throw new Refuse(404, 'notfound');
  return b.def;
}

/** Who is asking, if their key is a known player's. Never makes a player. */
export async function viewerOf(d: Deps, req: Req): Promise<number | undefined> {
  const key = req.headers['x-lightlane-key'];
  return key && KEY.test(key) ? (await findPlayer(d, hashOf(key)))?.id : undefined;
}

/** A visible track by the id in the URL, or 404. A private track exists only for its author. */
export async function needTrack(db: Db, id: string, viewer?: number): Promise<TrackRow> {
  const [row] = await db.query<TrackRow>('select id, builtin, name, band, tune, rows, expert_ticks, author, private, seconds, body from track where id = $1 and not hidden', [Number(id)]);
  if (!row || (row.private && row.author !== viewer)) throw new Refuse(404, 'notfound');
  return row;
}

// results that count: neither the result nor its player is hidden
const VISIBLE = 'from result r join player p on p.id = r.player where r.track = $1 and not r.hidden and not p.hidden';

// the order of a board; an equal result ranks behind the one set first
const ORDER = 'r.rows desc, r.ticks, r.at, r.player';
/** A player's place on a track, in the board's own order: one more than the number of visible results ahead of theirs. */
export const rankOf = async (db: Db, track: number, player: number): Promise<number> =>
  (await db.query<{ n: number }>(`select count(*)::int + 1 as n ${VISIBLE.replace('where', 'join result m on m.track = r.track and m.player = $2 where')}
    and (r.rows > m.rows or (r.rows = m.rows and (r.ticks < m.ticks or (r.ticks = m.ticks and (r.at, r.player) < (m.at, m.player)))))`, [track, player]))[0].n;

/** How many visible players have a result on a track, and how many of them reached its finish. */
export const countsOf = async (db: Db, track: number, rows: number): Promise<{ players: number; finished: number }> =>
  (await db.query<{ players: number; finished: number }>(`select count(*)::int as players, (count(*) filter (where r.rows >= $2))::int as finished ${VISIBLE}`, [track, rows]))[0];

const ID = '(\\d{1,9})';
const PAGE = 50;
const NEW = "t.builtin is null and t.published > now() - interval '30 days'";

// The figures a track is judged by: its votes (not those of hidden players) and how many different players have a result on it, its maker aside.
const FIGURES = `
  left join (select v.track, count(*)::int as votes, sum(v.stars)::float8 as stars from vote v join player p on p.id = v.player where not p.hidden group by v.track) vt on vt.track = t.id
  left join (select o.track, count(*)::int as players from result o join player p on p.id = o.player join track ot on ot.id = o.track
             where not o.hidden and not p.hidden and o.player is distinct from ot.author group by o.track) pl on pl.track = t.id`;
/** Highest rated and most played, as one number: the stars as if every track began with five votes of 3.5, plus up to one point for its first 50 players. */
export const SCORE = '((17.5 + coalesce(vt.stars, 0)) / (5 + coalesce(vt.votes, 0)) + least(coalesce(pl.players, 0), 50) / 50.0)';
/** The order of Top rated, and of who stays among a difficulty's best. */
export const BEST = `${SCORE} desc, coalesce(vt.votes, 0) desc, t.id`;

/** Each public player track's place among those of its shown difficulty. A hidden track takes no place: it is in no list, and must not push a visible track out. */
export const PLACES = `select t.id, t.shown, (row_number() over (partition by t.shown order by ${BEST}))::int as place from track t ${FIGURES} where not t.private and not t.hidden and t.builtin is null`;
export const placesOfTracks = async (db: Db, ids: number[]): Promise<Map<number, number>> =>
  new Map((await db.query<{ id: number; place: number }>(`select id, place from (${PLACES}) x where id = any($1::int[])`, [ids])).map(r => [r.id, r.place]));

/** Tracks as the lists show them. */
async function listed(db: Db, where: string, params: unknown[], order: string, page: string) {
  const rows = await db.query<{ id: number; builtin: number | null; name: string; shown: number; rows: number; author: string | null; country: string | null; best_rows: number | null; best_ticks: number | null; votes: number; stars: number | null; is_new: boolean }>(
    `select t.id, t.builtin, t.name, t.shown, t.rows, case when a.hidden then null else a.name end as author, case when a.hidden then null else a.country end as country, best.rows as best_rows, best.ticks as best_ticks,
            coalesce(vt.votes, 0) as votes, round((vt.stars / vt.votes)::numeric, 1)::float8 as stars, (${NEW}) as is_new
     from track t left join player a on a.id = t.author ${FIGURES}
     left join lateral (select r.rows, r.ticks from result r join player p on p.id = r.player
                        where r.track = t.id and not r.hidden and not p.hidden order by ${ORDER} limit 1) best on true
     where ${where} order by ${order} ${page}`, params);
  return rows.map(t => ({
    id: t.id, name: t.name, author: t.builtin === null ? t.author : 'Lightlane', country: t.builtin === null ? t.country : null, band: t.shown, rows: t.rows,
    checkpoints: t.builtin === null ? checkpointCount(t.rows) : BUILTINS[t.builtin].def.checkpoints?.length ?? 0,
    record: t.best_rows === null ? null : { rows: t.best_rows, ticks: t.best_ticks },
    stars: t.stars, votes: t.votes, isNew: t.is_new,
  }));
}

export const trackRoutes = (d: Deps): Route[] => [
  ['GET', /^\/api\/tracks\/in\/([012])\/(top|new)\/(\d{1,5})$/, async (_req, [band, list, offset]) => {
    const fresh = list === 'new' ? `and ${NEW}` : '';
    const rows = await listed(d.db, `not t.hidden and not t.private and t.shown = $1 ${fresh}`, [Number(band)], list === 'new' ? 't.published desc, t.id desc' : BEST, `limit ${PAGE + 1} offset ${Number(offset)}`);
    const [counts] = await d.db.query<{ top: number; new: number }>(
      `select count(*)::int as top, (count(*) filter (where ${NEW}))::int as new from track t where not t.hidden and not t.private and t.shown = $1`, [Number(band)]);
    return { status: 200, body: { tracks: rows.slice(0, PAGE), more: rows.length > PAGE, counts } };
  }],
  ['GET', new RegExp(`^/api/tracks/${ID}/summary$`), async (req, [id]) => {
    const t = await needTrack(d.db, id, await viewerOf(d, req));
    return { status: 200, headers: { 'Cache-Control': 'no-store' }, body: (await listed(d.db, 't.id = $1', [t.id], 't.id', ''))[0] };
  }],
  ['GET', new RegExp(`^/api/tracks/${ID}$`), async (req, [id]) => {
    const t = await needTrack(d.db, id, await viewerOf(d, req));
    return { status: 200, headers: { 'Cache-Control': t.private ? 'no-store' : 'public, max-age=86400' }, body: { id: t.id, name: t.name, band: t.band, tune: t.tune, sim: SIM_VERSION, def: trackDef(t), ...(t.private ? { private: true, ...(t.expert_ticks === 0 ? { unproven: true } : {}) } : {}) } };
  }],
  ['GET', new RegExp(`^/api/tracks/${ID}/board$`), async (req, [id]) => {
    const t = await needTrack(d.db, id, await viewerOf(d, req));
    const line = 'p.name, p.country, r.rows, r.ticks, r.at';
    type Line = { name: string | null; country: string | null; rows: number; ticks: number; at: Date };
    const iso = (r: Line) => ({ ...r, at: new Date(r.at).toISOString() });
    const top = await d.db.query<Line>(`select ${line} ${VISIBLE} order by ${ORDER} limit 10`, [t.id]);
    const key = req.headers['x-lightlane-key'];
    const me = key && KEY.test(key) ? await findPlayer(d, hashOf(key)) : null;
    const [mine] = me ? await d.db.query<Line>(`select ${line} ${VISIBLE} and r.player = $2`, [t.id, me.id]) : [];
    return { status: 200, body: { top: top.map(iso), you: mine ? { ...iso(mine), rank: await rankOf(d.db, t.id, me!.id) } : null } };
  }],
  // a challenge link names its sender by player number: their result on the track, and how many have raced and finished it
  ['GET', new RegExp(`^/api/tracks/${ID}/by/${ID}$`), async (req, [id, player]) => {
    const t = await needTrack(d.db, id, await viewerOf(d, req));
    const [by] = await d.db.query<{ name: string | null; country: string | null; rows: number; ticks: number }>(`select p.name, p.country, r.rows, r.ticks ${VISIBLE} and r.player = $2`, [t.id, Number(player)]);
    if (!by) throw new Refuse(404, 'notfound');
    return { status: 200, body: { ...by, ...await countsOf(d.db, t.id, t.rows) } };
  }],
  ['GET', new RegExp(`^/api/tracks/${ID}/ghost$`), async (req, [id]) => {
    const t = await needTrack(d.db, id, await viewerOf(d, req));
    const [g] = await d.db.query<{ replay: Uint8Array }>(
      `select g.replay from ghost g join player p on p.id = g.player join result r on r.player = g.player and r.track = g.track
       where g.track = $1 and g.sim = $2 and not p.hidden and not r.hidden`, [t.id, SIM_VERSION]);
    if (!g) throw new Refuse(404, 'notfound');
    return { status: 200, body: new Uint8Array(g.replay) };
  }],
];
