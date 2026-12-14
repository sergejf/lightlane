/** Abuse and cost limits (design section 9). Per-address and per-player counts live in memory; totals are enforced in SQL. */
export const LIMITS = {
  bodyBytes: 100_000, requestsPerMinute: 120,
  newPlayersPerAddressDay: 3, newPlayersDay: 300, players: 20_000,
  results: 200_000, firstResultsPlayerDay: 40, replaysPlayerHour: 30, renamesPlayerDay: 5,
  ghostBytes: 64_000, waiting: 3, jobMs: 30_000,
  fileBytes: 64_000, privateTracks: 20, publicTracks: 20, publicTracksMost: 26, tracksPublic: 2000, tracksPrivate: 2000, keepBest: 100, keepMonths: 6,
  uploadsPlayerDay: 50, uploadsAddressDay: 100, uploadsDay: 1000, publishesPlayerDay: 3, publishesAddressDay: 6, publishesDay: 20, votesPlayerHour: 30,
  keyChangesPlayerDay: 3,
  reportsPlayerHour: 120, reportGapMs: 10_000, reportFalls: 40,
};
export const MINUTE = 60_000, HOUR = 3_600_000, DAY = 86_400_000;

export interface Limiter { take(key: string, max: number, windowMs: number): boolean }

/** Counts per key in fixed windows. Memory is bounded: past 10,000 keys the expired ones go, and past 50,000 live keys the oldest is forgotten (the totals in the database are the hard stop). */
export function createLimiter(now: () => number): Limiter {
  const seen = new Map<string, { until: number; n: number }>();
  let sweepAt = 10_000, swept = 0; // sweeping is a walk over every key, so it is done every 10,000 new keys, or once a second when full
  return {
    take(key, max, windowMs) {
      const t = now();
      let e = seen.get(key);
      if (e && e.until <= t) { seen.delete(key); e = undefined; }
      if (!e) {
        if (seen.size >= sweepAt || (seen.size >= 50_000 && t >= swept + 1000)) {
          for (const [k, v] of seen) if (v.until <= t) seen.delete(k);
          sweepAt = seen.size + 10_000; swept = t;
        }
        if (seen.size >= 50_000) seen.delete(seen.keys().next().value!); // full of live keys: the oldest makes room, or a flood of addresses would lock every newcomer out
        seen.set(key, e = { until: t + windowMs, n: 0 });
      }
      if (e.n >= max) return false;
      e.n++;
      return true;
    },
  };
}
