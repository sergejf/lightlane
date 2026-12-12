import { hz, type SfxContext } from './sfx';

export interface Layers { drums: boolean; bass: boolean; arp: boolean; lead: boolean; cutoff: number }

/** Which parts play. speed01 is 0 at the slowest roll and 1 at the green-lane cap. */
export function musicLayers(speed01: number, warp: boolean, menu: boolean): Layers {
  if (menu) return { drums: false, bass: true, arp: true, lead: false, cutoff: 1800 };
  if (warp) return { drums: true, bass: true, arp: true, lead: true, cutoff: 12000 };
  return { drums: true, bass: true, arp: speed01 >= 0.33, lead: speed01 >= 0.66, cutoff: 2200 + speed01 * 2500 };
}

// The theme from the approved sketch: 135 bpm, Am F C G, sixteenth-note steps.
const BPM = 135, STEP = 60 / BPM / 4;
const CHORDS = [{ b: 33, t: [57, 60, 64] }, { b: 29, t: [53, 57, 60] }, { b: 36, t: [55, 60, 64] }, { b: 31, t: [55, 59, 62] }];
const LEAD: [step: number, midi: number, len: number][] = [
  [0, 76, 6], [6, 74, 2], [8, 72, 4], [12, 69, 4], [16, 72, 6], [22, 69, 2], [24, 69, 4], [28, 72, 4],
  [32, 79, 6], [38, 76, 2], [40, 76, 4], [44, 72, 4], [48, 74, 6], [54, 71, 2], [56, 74, 4], [60, 79, 4],
];
const ARP = [0, 1, 2, 3, 2, 1, 2, 3];

export interface Music {
  setPlaying(on: boolean): void;
  set(speed01: number, warp: boolean, menu: boolean): void;
  /** Muffles the music (falling into a hole) or brings it back. */
  duck(on: boolean): void;
}

export function createMusic(c: Pick<SfxContext, 'ac' | 'tone' | 'noise'>, filter: BiquadFilterNode): Music {
  const { ac } = c;
  let layers = musicLayers(0, false, true), warp = false, menu = true, ducked = false;
  let step = 0, nextT = 0, timer: ReturnType<typeof setInterval> | undefined;

  const applyFilter = () => filter.frequency.setTargetAtTime(ducked ? 250 : layers.cutoff, ac.currentTime, ducked ? 0.05 : 0.12);

  function schedule(s: number, t: number) {
    const bar = s >> 4, i = s & 15, chord = CHORDS[bar];
    if (layers.drums) {
      if (i % 4 === 0) c.tone({ f0: 150, f1: 45, dur: 0.16, vol: 0.7, t });
      if (i % 8 === 4) c.noise({ f0: 1800, q: 0.8, dur: 0.13, vol: 0.35, t });
      if (i % 4 === 2 || (warp && i % 2 === 1)) c.noise({ type: 'highpass', f0: 7000, dur: 0.03, vol: 0.12, t });
    }
    if (menu) {
      if (i === 0) c.tone({ type: 'sawtooth', f0: hz(chord.b + 12), dur: STEP * 14, vol: 0.2, t, cut: 400, a: 0.2 });
    } else if (layers.bass && i % 2 === 0) {
      c.tone({ type: 'sawtooth', f0: hz(chord.b + (i % 4 === 2 ? 12 : 0)), dur: STEP * 1.6, vol: 0.28, t, cut: 700 });
    }
    if (layers.arp && (!menu || i % 2 === 0)) {
      const k = ARP[(menu ? i / 2 : i) % 8], midi = (k === 3 ? chord.t[0] + 12 : chord.t[k]) + (warp && !menu ? 12 : 0);
      c.tone({ type: 'square', f0: hz(midi), dur: STEP * 0.9, vol: 0.07, t, cut: 2600, send: true });
    }
    if (layers.lead) {
      for (const [at, midi, len] of LEAD) {
        if (at !== s) continue;
        const o = c.tone({ type: 'square', f0: hz(midi), dur: STEP * len * 0.95, vol: 0.1, t, cut: 3200, a: 0.02, send: true });
        const lfo = ac.createOscillator(), depth = ac.createGain(); // vibrato
        lfo.frequency.value = 5.5; depth.gain.value = 5;
        lfo.connect(depth).connect(o.frequency);
        lfo.start(t + 0.12);
        lfo.stop(t + STEP * len + 0.1);
      }
    }
  }

  const pump = () => {
    // after a pause the clock has moved on: start from now instead of flooding the gap
    if (nextT < ac.currentTime - 0.2) nextT = ac.currentTime + 0.05;
    while (nextT < ac.currentTime + 0.12) { schedule(step, nextT); nextT += STEP; step = (step + 1) % 64; }
  };

  return {
    setPlaying(on) {
      clearInterval(timer);
      timer = undefined;
      if (on) { step = 0; nextT = ac.currentTime + 0.05; timer = setInterval(pump, 25); }
    },
    set(speed01, w, m) {
      warp = w; menu = m;
      layers = musicLayers(speed01, w, m);
      applyFilter();
    },
    duck(on) { ducked = on; applyFilter(); },
  };
}
