import type { Stats } from './api';

/** The figures worked out from a track's counters. A dash where there is nothing to divide by. */
export function summary(s: Stats, trackRows: number): { finishRate: string; perPlayer: string; worst: { from: number; to: number; share: number } | null } {
  const all = s.falls.reduce((a, b) => a + b, 0), most = Math.max(...s.falls), k = s.falls.indexOf(most), n = s.falls.length;
  return {
    finishRate: s.races ? `${Math.round(s.finished / s.races * 100)}%` : '–',
    perPlayer: s.races && s.players ? (s.races / s.players).toFixed(1) : '–',
    // stretch k of n, in rows of this track
    worst: all ? { from: Math.floor(k * trackRows / n) + 1, to: Math.floor((k + 1) * trackRows / n), share: Math.round(most / all * 100) } : null,
  };
}
