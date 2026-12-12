import { CANDIDATES, EASY, type Tune } from './tunes';

const all: Tune[] = [EASY, ...CANDIDATES.medium, ...CANDIDATES.hard];
test('the easy tune is the approved theme', () => {
  expect(EASY).toMatchObject({ bpm: 135, bass: 'eighths', chords: [{ b: 33, t: [57, 60, 64] }, { b: 29, t: [53, 57, 60] }, { b: 36, t: [55, 60, 64] }, { b: 31, t: [55, 59, 62] }] });
  expect(EASY.lead).toHaveLength(16);
});
test('three candidates each for medium and hard, with distinct names', () => {
  expect([CANDIDATES.medium.length, CANDIDATES.hard.length]).toEqual([3, 3]);
  expect(new Set(all.map(t => t.name)).size).toBe(7);
});
test.each(all)('$name fits the sequencer: 4 bars of chords, lead notes inside the 64 steps and not overlapping, playable pitches', t => {
  expect(t.chords).toHaveLength(4);
  expect(t.arp).toHaveLength(8);
  for (const k of t.arp) expect([0, 1, 2, 3]).toContain(k);
  let end = 0;
  for (const [at, midi, len] of t.lead) {
    expect(at).toBeGreaterThanOrEqual(end);
    end = at + len;
    expect(midi).toBeGreaterThanOrEqual(60); expect(midi).toBeLessThanOrEqual(96);
  }
  expect(end).toBeLessThanOrEqual(64);
  for (const c of t.chords) { expect(c.b).toBeGreaterThanOrEqual(26); expect(c.b).toBeLessThanOrEqual(40); expect(c.t).toHaveLength(3); }
});
test('tempo rises with the level', () => {
  for (const m of CANDIDATES.medium) expect(m.bpm).toBeGreaterThan(EASY.bpm);
  for (const h of CANDIDATES.hard) expect(h.bpm).toBeGreaterThan(Math.max(...CANDIDATES.medium.map(m => m.bpm)));
});
