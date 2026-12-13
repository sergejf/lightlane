import { EXAMPLE_FILE, parseTrackFile } from '../online/trackFile';
import { judgeTrack, provenSeconds, uploadDef } from './judge';
import { allowanceFactor } from './proof';

const flat = (n: number) => Array<string>(n).fill('.....');
test('an open road is easy, with a clock from the expert and no checkpoints', () => {
  const v = judgeTrack(flat(200));
  expect(v).toMatchObject({ ok: true, band: 0, checkpoints: 0 });
  if (v.ok) { expect(v.seconds).toBe(Math.ceil(v.expertTicks / 120 * allowanceFactor(0.17))); expect(v.predicted).toBe(Math.round(v.expertTicks / 120 * 1.2)); }
});
test('a gap nobody can jump: no way to the finish', () => {
  expect(judgeTrack([...flat(30), ...Array<string>(8).fill('     '), ...flat(30)])).toEqual({ ok: false, stage: 2, reasons: ['There is no way from the start to the finish: a gap is too long to jump.'] });
});
test('more gaps than jumps: the expert cannot finish, and the row it reached is named', () => {
  const v = judgeTrack(Array.from({ length: 10 }, () => [...flat(8), '     ', '     ']).flat().concat(flat(20))); // 10 full gaps, 7 jumps
  expect(v).toMatchObject({ ok: false, stage: 3 });
  if (!v.ok) expect(v.reasons[0]).toMatch(/^Our expert test driver could not finish: it got no further than row \d+\.$/);
});
test('uploadDef: zones, and checkpoints only past 1000 rows', () => {
  expect(uploadDef('A', flat(50), 0, 20)).toEqual({ name: 'A', seconds: 20, rows: ['SSSSS', 'SSSSS', 'SSSSS', ...flat(50), 'FFFFF', 'FFFFF', 'FFFFF'], checkpoints: [] });
  const long = uploadDef('B', flat(1001), 1, 24);
  expect(long.checkpoints).toEqual([253, 503, 753, 1003].map(row => ({ row, seconds: Math.round(250 / 10.5) })));
});
test('the example file is a track the game accepts', () => {
  expect(judgeTrack((parseTrackFile(EXAMPLE_FILE) as { rows: string[] }).rows)).toMatchObject({ ok: true });
});
test('a long track gets checkpoints, and the drivers still finish it', () => {
  expect(judgeTrack(flat(1001))).toMatchObject({ ok: true, band: 0, checkpoints: 4, seconds: Math.round(250 / (9 + 3 * 0.17)) });
});
test('a long track too slow for its own checkpoints is rejected: the expert must also beat the real clock', () => {
  const v = judgeTrack([...flat(300), ...Array<string>(900).fill('RRRRR')]);
  expect(v).toMatchObject({ ok: false, stage: 3 });
  if (!v.ok) expect(v.reasons[0]).toMatch(/^Our expert test driver ran out of time at row \d+: the track is too slow for its checkpoints\.$/);
});
test("the maker can overrule the test drivers, not the map: the track is taken as hard, with no expert's time and a clock from its length", () => {
  const gaps = Array.from({ length: 10 }, () => [...flat(8), '     ', '     ']).flat().concat(flat(20)); // 10 full gaps, 7 jumps
  expect(judgeTrack(gaps, true)).toEqual({ ok: true, band: 2, expertTicks: 0, predicted: 0, seconds: Math.ceil(gaps.length / 3), checkpoints: 0 }); // a second for every three rows: time to learn it
  expect(judgeTrack([...flat(30), ...Array<string>(8).fill('     '), ...flat(30)], true)).toMatchObject({ ok: false, stage: 2 }); // no way at all stays refused
  expect(judgeTrack(flat(60), true)).toEqual(judgeTrack(flat(60))); // a track the drivers finish is judged as ever
});
test("an overruled track's clock comes from its maker's first finish, by the formula every hard track has", () => {
  expect(provenSeconds(3000)).toBe(Math.ceil(3000 / 120 * allowanceFactor(0.83))); // 25 s driven: 36 s on the clock
  expect(provenSeconds(3000)).toBe(36);
});
