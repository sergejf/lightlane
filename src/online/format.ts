import type { Result } from './api';

/** A result as players read it: the time if the track was finished, otherwise how far it got. */
export const shown = (r: Result, trackRows: number): string =>
  r.rows >= trackRows ? `${(r.ticks / 120).toFixed(2)} s` : `${r.rows} ${r.rows === 1 ? 'row' : 'rows'}`;

/** What a maker hears after a test run: a quarter of the track opens publishing, or all of it when the test drivers could not finish it (`unproven`). */
export const testLine = (best: number, trackRows: number, unproven: boolean): string =>
  (unproven ? best >= trackRows : best * 4 >= trackRows) ? 'Test run saved: the track can be published.'
    : `Test run saved. ${unproven ? 'Finish the track to publish it: the test drivers could not.' : 'Reach a quarter of the track to publish it.'}`;

/** How far a result is behind the best one: time at equal distance, rows otherwise. Empty for the best itself. */
export const gap = (r: Result, best: Result): string =>
  r.rows < best.rows ? `−${best.rows - r.rows} rows` : r.ticks > best.ticks ? `+${((r.ticks - best.ticks) / 120).toFixed(2)} s` : '';

/** The ranking rule: more rows first, then fewer ticks. */
export const better = (a: Result, b: Result | null): boolean => !b || a.rows > b.rows || (a.rows === b.rows && a.ticks < b.ticks);

/** A rating as players read it: the mean, whole stars, and how many voted. */
export const starsText = (mean: number | null, votes: number): string => {
  if (mean === null || !votes) return 'not rated yet';
  const n = Math.max(1, Math.min(5, Math.round(mean)));
  return `${mean.toFixed(1)} ${'★'.repeat(n)}${'☆'.repeat(5 - n)} (${votes})`;
};

/** A download's file name from a track's name: letters, digits, spaces, - and _ stay. */
export const fileName = (track: string): string => `${track.replace(/[^\p{L}\p{N} _-]/gu, '_')}.json`;
