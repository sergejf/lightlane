import { better, gap, shown, fileName, starsText, testLine } from './format';

test('a finished result is shown as a time, an unfinished one as rows', () => {
  expect(shown({ rows: 494, ticks: 4944 }, 494)).toBe('41.20 s');
  expect(shown({ rows: 312, ticks: 4944 }, 494)).toBe('312 rows');
  expect(shown({ rows: 1, ticks: 5 }, 494)).toBe('1 row');
});
test('the gap to the record: seconds between finishers, rows otherwise, nothing for the record itself', () => {
  const best = { rows: 494, ticks: 4800 };
  expect(gap(best, best)).toBe('');
  expect(gap({ rows: 494, ticks: 4962 }, best)).toBe('+1.35 s');
  expect(gap({ rows: 454, ticks: 100 }, best)).toBe('−40 rows');
  expect(gap({ rows: 300, ticks: 900 }, { rows: 340, ticks: 100 })).toBe('−40 rows');
  expect(gap({ rows: 340, ticks: 220 }, { rows: 340, ticks: 100 })).toBe('+1.00 s');
});
test('better: more rows, or the same rows sooner; anything beats nothing', () => {
  const r = { rows: 100, ticks: 500 };
  expect([better({ rows: 101, ticks: 9999 }, r), better({ rows: 100, ticks: 499 }, r), better(r, r), better({ rows: 99, ticks: 1 }, r), better(r, null)]).toEqual([true, true, false, false, true]);
});

test('a rating as players read it', () => {
  expect(starsText(null, 0)).toBe('not rated yet');
  expect(starsText(4.24, 17)).toBe('4.2 ★★★★☆ (17)');
  expect(starsText(4.5, 1)).toBe('4.5 ★★★★★ (1)');
  expect(starsText(1, 3)).toBe('1.0 ★☆☆☆☆ (3)');
});
test('a file name made from a track name holds nothing a file system minds', () => {
  expect(fileName('Neon: Run!')).toBe('Neon_ Run_.json');
  expect(fileName('Zoë 99')).toBe('Zoë 99.json');
  expect(fileName('../..')).toBe('_____.json');
});
test('after a test run: whether the track can be published now, and if not, what is missing', () => {
  expect([testLine(25, 100, false), testLine(24, 100, false)]).toEqual(['Test run saved: the track can be published.', 'Test run saved. Reach a quarter of the track to publish it.']);
  expect([testLine(100, 100, true), testLine(99, 100, true)]).toEqual(['Test run saved: the track can be published.', 'Test run saved. Finish the track to publish it: the test drivers could not.']);
});
