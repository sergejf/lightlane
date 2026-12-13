import type { Result } from './api';

/** A result as players read it: the time if the track was finished, otherwise how far it got. */
export const shown = (r: Result, trackRows: number): string =>
  r.rows >= trackRows ? `${(r.ticks / 120).toFixed(2)} s` : `${r.rows} ${r.rows === 1 ? 'row' : 'rows'}`;

/** How far a result is behind the best one: time at equal distance, rows otherwise. Empty for the best itself. */
export const gap = (r: Result, best: Result): string =>
  r.rows < best.rows ? `−${best.rows - r.rows} rows` : r.ticks > best.ticks ? `+${((r.ticks - best.ticks) / 120).toFixed(2)} s` : '';

/** The ranking rule: more rows first, then fewer ticks. */
export const better = (a: Result, b: Result | null): boolean => !b || a.rows > b.rows || (a.rows === b.rows && a.ticks < b.ticks);
