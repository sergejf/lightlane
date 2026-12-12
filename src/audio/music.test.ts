import { createMusic, musicLayers } from './music';
import { HARD } from './tunes';

test('layers follow speed; the melody is in at cruising speed, so each tune can be told apart', () => {
  expect(musicLayers(0.1, false, false)).toMatchObject({ drums: true, bass: true, arp: false, lead: false });
  expect(musicLayers(0.2, false, false)).toMatchObject({ arp: true, lead: false });
  expect(musicLayers(0.45, false, false)).toMatchObject({ arp: true, lead: true }); // 14 rows/s, full throttle off green
});
test('the filter opens with speed', () => {
  expect(musicLayers(1, false, false).cutoff).toBeGreaterThan(musicLayers(0, false, false).cutoff);
});
test('warp brings everything in and opens the filter', () => {
  const l = musicLayers(0, true, false);
  expect([l.drums, l.arp, l.lead, l.cutoff]).toEqual([true, true, true, 12000]);
});
test('menu version has no drums and no lead, whatever the speed', () => {
  expect(musicLayers(1, false, true)).toEqual({ drums: false, bass: true, arp: true, lead: false, cutoff: 1800 });
  expect(musicLayers(1, true, true).drums).toBe(false);
});

describe('changing tune', () => {
  // records the bass notes the sequencer schedules; at speed 0 only drums and bass play
  function rig() {
    const ac = { currentTime: 0 }, bass: number[] = [];
    const voices = { ac, tone: (o: { type?: string; f0: number }) => { if (o.type === 'sawtooth') bass.push(Math.round(o.f0)); return {}; }, noise: () => {} };
    const music = createMusic(voices as never, { frequency: { setTargetAtTime() {} } } as never);
    music.set(0, false, false);
    const run = (seconds: number) => { for (let k = 0; k < seconds * 40; k++) { ac.currentTime += 0.025; vi.advanceTimersByTime(25); } };
    return { music, bass, run };
  }
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  test('a new tune waits for the bar line, then starts from its first bar', () => {
    const { music, bass, run } = rig();
    music.setPlaying(true);
    run(0.5); // inside bar 1 of Chase (A: 55 Hz and its octave)
    music.setTune(HARD);
    const before = bass.length;
    run(2);
    music.setPlaying(false);
    const bar = 16 * 60 / 135 / 4; // 1.78 s: the rest of this bar is still Chase
    expect(before).toBeLessThan(8);
    expect(bass.slice(0, 8).every(f => f === 55 || f === 110)).toBe(true);
    expect(bass.slice(8).every(f => f === 65 || f === 131)).toBe(true); // Vanguard bar 1: C
    expect(bass.length).toBeGreaterThan(8);
    expect(bar).toBeGreaterThan(0.5);
  });
  test('while stopped, a new tune applies at once', () => {
    const { music, bass, run } = rig();
    music.setTune(HARD);
    music.setPlaying(true);
    run(0.3);
    music.setPlaying(false);
    expect(bass[0]).toBe(65);
  });
});
