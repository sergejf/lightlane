import type { Db } from './db';
import { LIMITS } from './limits';
import { PLACES } from './tracks';

/** Removes tracks with everything that hangs on them, in one statement. */
const removeTracks = (db: Db, where: string, params: unknown[]) => db.query(
  `with t as (select id from track where builtin is null and not hidden and ${where}),
        g as (delete from ghost where track in (select id from t)),
        r as (delete from result where track in (select id from t)),
        v as (delete from vote where track in (select id from t))
   delete from track where id in (select id from t)`, params);

/**
 * Daily housekeeping, so abandoned rows do not pile up:
 * - private tracks not tested or edited for 6 months go (My tracks warns their maker in the last 30 days);
 * - each difficulty keeps its 100 best public player tracks: one outside is dated, the date is cleared if it climbs back, and after 6 months outside it goes.
 *   It runs once a day, so a date can be a day late, never early. A hidden track is left alone: hiding keeps its name taken, and only the owner deletes it;
 * - players who never posted a result or made a track within 30 days (anyone can mint a key), and day counters older than 2 days.
 */
export async function cleanup(db: Db, limits: Pick<typeof LIMITS, 'keepBest' | 'keepMonths'> = LIMITS): Promise<void> {
  await removeTracks(db, "private and touched < now() - $1 * interval '1 month'", [limits.keepMonths]);
  await db.query(`update track set below_since = now() where below_since is null and id in (select id from (${PLACES}) x where place > $1)`, [limits.keepBest]);
  await db.query(`update track set below_since = null where below_since is not null and id in (select id from (${PLACES}) x where place <= $1)`, [limits.keepBest]);
  await removeTracks(db, "not private and below_since < now() - $1 * interval '1 month'", [limits.keepMonths]);
  await db.query(`delete from player p where p.created < now() - interval '30 days'
    and not exists (select 1 from result r where r.player = p.id)
    and not exists (select 1 from vote v where v.player = p.id)
    and not exists (select 1 from track t where t.author = p.id)`);
  await db.query('delete from daily where day < current_date - 2');
  await db.query('delete from stats_day where day < current_date - 30');
}
