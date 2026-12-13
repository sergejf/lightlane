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

const ID = '(\\d{1,9})';

export const trackRoutes = (d: Deps): Route[] => [
  ['GET', /^\/api\/tracks$/, async () => {
    const rows = await d.db.query<{ id: number; builtin: number | null; name: string; band: number; rows: number; author: string | null; country: string | null; best_rows: number | null; best_ticks: number | null }>(
      `select t.id, t.builtin, t.name, t.band, t.rows, a.name as author, a.country, best.rows as best_rows, best.ticks as best_ticks
       from track t left join player a on a.id = t.author
       left join lateral (select r.rows, r.ticks from result r join player p on p.id = r.player
                          where r.track = t.id and not r.hidden and not p.hidden order by ${ORDER} limit 1) best on true
       where not t.hidden and not t.private order by t.builtin nulls last, t.id`);
    return {
      status: 200,
      body: {
        tracks: rows.map(t => ({
          id: t.id, name: t.name, author: t.builtin === null ? t.author : 'Lightlane', country: t.builtin === null ? t.country : null, band: t.band, rows: t.rows,
          checkpoints: t.builtin === null ? checkpointCount(t.rows) : BUILTINS[t.builtin].def.checkpoints?.length ?? 0,
          record: t.best_rows === null ? null : { rows: t.best_rows, ticks: t.best_ticks },
        })),
      },
    };
  }],
  ['GET', new RegExp(`^/api/tracks/${ID}$`), async (req, [id]) => {
    const t = await needTrack(d.db, id, await viewerOf(d, req));
    return { status: 200, headers: { 'Cache-Control': t.private ? 'no-store' : 'public, max-age=86400' }, body: { id: t.id, name: t.name, band: t.band, tune: t.tune, sim: SIM_VERSION, def: trackDef(t) } };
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
  ['GET', new RegExp(`^/api/tracks/${ID}/ghost$`), async (req, [id]) => {
    const t = await needTrack(d.db, id, await viewerOf(d, req));
    const [g] = await d.db.query<{ replay: Uint8Array }>(
      `select g.replay from ghost g join player p on p.id = g.player join result r on r.player = g.player and r.track = g.track
       where g.track = $1 and g.sim = $2 and not p.hidden and not r.hidden`, [t.id, SIM_VERSION]);
    if (!g) throw new Refuse(404, 'notfound');
    return { status: 200, body: new Uint8Array(g.replay) };
  }],
];
