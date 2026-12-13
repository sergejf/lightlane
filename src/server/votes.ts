import { jsonBody, Refuse, type Deps, type Route } from './app';
import { HOUR } from './limits';
import { findPlayer, keyOf } from './players';
import { needTrack } from './tracks';

/** The difficulty players see: the computed band until five have voted, then the band most chose. Level votes lean to the computed band, else to the harder one. */
export function shownBand(computed: number, votes: [number, number, number]): number {
  if (votes[0] + votes[1] + votes[2] < 5) return computed;
  const most = Math.max(...votes);
  return votes[computed] === most ? computed : votes.lastIndexOf(most);
}

export const voteRoutes = (d: Deps): Route[] => [
  ['PUT', /^\/api\/tracks\/(\d{1,9})\/vote$/, async (req, [id]) => {
    const hash = keyOf(req);
    const { stars, hard } = jsonBody(req);
    if (!Number.isInteger(stars) || (stars as number) < 1 || (stars as number) > 5 || (hard !== 0 && hard !== 1 && hard !== 2)) throw new Refuse(400, 'bad');
    const t = await needTrack(d.db, id); // a private track is not there to be voted on
    if (await d.size() >= 2) throw new Refuse(503, 'full', 'ST8');
    const p = await findPlayer(d, hash); // a voter has raced, so is a player already: none is made here
    // only someone who really drove a quarter of it, and not its maker
    const raced = p && p.id !== t.author && (await d.db.query('select 1 from result where player = $1 and track = $2 and not hidden and rows * 4 >= $3', [p.id, t.id, t.rows])).length > 0;
    if (!p || !raced) throw new Refuse(403, 'unraced');
    if (!d.limiter.take(`vote:${p.id}`, d.limits.votesPlayerHour, HOUR)) throw new Refuse(429, 'slow', 'VT1');
    await d.db.query(
      `insert into vote (player, track, stars, hard) values ($1, $2, $3, $4)
       on conflict (player, track) do update set stars = excluded.stars, hard = excluded.hard, at = now()`, [p.id, t.id, stars, hard]);
    // shortcut: two votes in the same instant can leave the shown difficulty one vote behind; the next vote corrects it
    const counts = await d.db.query<{ hard: number; n: number }>('select v.hard, count(*)::int as n from vote v join player q on q.id = v.player where v.track = $1 and not q.hidden group by v.hard', [t.id]);
    const tally: [number, number, number] = [0, 0, 0];
    for (const c of counts) tally[c.hard] = c.n;
    await d.db.query('update track set shown = $2 where id = $1 and shown <> $2 and builtin is null', [t.id, shownBand(t.band, tally)]);
    return { status: 200, body: { stars, hard } };
  }],
];
