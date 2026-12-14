import { summary } from './stats';
import type { Stats } from './api';

const stats = (o: Partial<Stats> = {}): Stats => ({ since: '2026-12-14', players: 0, finishers: 0, races: 0, finished: 0, records: 0, now: 0,
  falls: Array(50).fill(0), ends: Array(50).fill(0), days: Array(30).fill(0), stars: [0, 0, 0, 0, 0], hard: [0, 0, 0], countries: [], ...o });
const falls = (at: Record<number, number>) => Array.from({ length: 50 }, (_, k) => at[k] ?? 0);

test('finish rate and races per player are worked out, and are a dash when there is nothing to divide by', () => {
  expect(summary(stats({ races: 40, finished: 10, players: 8 }), 100)).toMatchObject({ finishRate: '25%', perPlayer: '5.0' });
  expect(summary(stats(), 100)).toMatchObject({ finishRate: '–', perPlayer: '–' });
  expect(summary(stats({ races: 3, finished: 3 }), 100)).toMatchObject({ finishRate: '100%', perPlayer: '–' });
});
test('the worst stretch is named in rows of this track, with its share of all falls', () => {
  expect(summary(stats({ falls: falls({ 12: 30, 3: 10 }) }), 200).worst).toEqual({ from: 49, to: 52, share: 75 });
});
test('with no falls there is no worst stretch', () => expect(summary(stats(), 200).worst).toBeNull());
test('the first stretch starts on row 1 and the last ends on the last row', () => {
  expect(summary(stats({ falls: falls({ 0: 1 }) }), 494).worst).toMatchObject({ from: 1 });
  expect(summary(stats({ falls: falls({ 49: 1 }) }), 494).worst).toMatchObject({ to: 494 });
});
