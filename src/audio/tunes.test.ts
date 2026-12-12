import { EASY, echoTime, HARD, MEDIUM, tuneFor, type Tune } from './tunes';

const all: Tune[] = [EASY, MEDIUM, HARD];
test('the easy tune is the approved theme', () => {
  expect(EASY).toMatchObject({ bpm: 135, bass: 'eighths', chords: [{ b: 33, t: [57, 60, 64] }, { b: 29, t: [53, 57, 60] }, { b: 36, t: [55, 60, 64] }, { b: 31, t: [55, 59, 62] }] });
  expect(EASY.lead).toHaveLength(16);
});
test('one tune per level: Chase, Skyline, Vanguard', () => {
  expect([0, 0.2, 0.34, 0.6, 0.67, 1].map(d => tuneFor(d).name)).toEqual(['Chase', 'Chase', 'Skyline', 'Skyline', 'Vanguard', 'Vanguard']);
  expect([EASY, MEDIUM, HARD].map(t => t.name)).toEqual(['Chase', 'Skyline', 'Vanguard']);
});
test('the echo follows the tempo: a dotted eighth note', () => {
  expect(echoTime(EASY)).toBeCloseTo((60 / 135) * 0.75);
  expect(echoTime(HARD)).toBeCloseTo((60 / 140) * 0.75);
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
