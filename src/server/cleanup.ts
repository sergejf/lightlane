import type { Db } from './db';

/**
 * Daily housekeeping, so abandoned rows do not pile up: players who never posted a result or made a track within 30 days
 * (anyone can mint a key), and day counters older than 2 days.
 */
export async function cleanup(db: Db): Promise<void> {
  await db.query(`delete from player p where p.created < now() - interval '30 days'
    and not exists (select 1 from result r where r.player = p.id)
    and not exists (select 1 from track t where t.author = p.id)`);
  await db.query('delete from daily where day < current_date - 2');
}
