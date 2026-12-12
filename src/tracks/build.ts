import type { TrackDef } from '../sim/types';

export const r = (row: string, n = 1): string[] => Array<string>(n).fill(row);
export const hint = (text: string) => ({ hint: text });

/** A track from its parts, with start and finish zones added. A hint shows when the ball reaches the rows that follow it. */
export function course(name: string, ...parts: (string[] | { hint: string })[]): TrackDef {
  const rows = r('SSSSS', 3);
  const hints: { row: number; text: string }[] = [];
  for (const p of parts) {
    if (Array.isArray(p)) rows.push(...p);
    else hints.push({ row: rows.length, text: p.hint });
  }
  rows.push(...r('FFFFF', 3));
  // a ball at steady top cruise speed covers the track in 80% of the allowance
  const seconds = Math.max(25, Math.min(50, Math.round(rows.length / 11.2)));
  return { name, seconds, rows, hints };
}
