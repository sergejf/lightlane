import { hz, type SfxContext } from './sfx';
import { EASY, type Tune } from './tunes';

export interface Layers { drums: boolean; bass: boolean; arp: boolean; lead: boolean; cutoff: number }

/** Which parts play. speed01 is 0 at the slowest roll and 1 at the green-lane cap. */
export function musicLayers(speed01: number, warp: boolean, menu: boolean): Layers {
  if (menu) return { drums: false, bass: true, arp: true, lead: false, cutoff: 1800 };
  if (warp) return { drums: true, bass: true, arp: true, lead: true, cutoff: 12000 };
  return { drums: true, bass: true, arp: speed01 >= 0.33, lead: speed01 >= 0.66, cutoff: 2200 + speed01 * 2500 };
}

export interface Music {
  setPlaying(on: boolean): void;
  set(speed01: number, warp: boolean, menu: boolean): void;
  /** Muffles the music (falling into a hole) or brings it back. */
  duck(on: boolean): void;
  /** Changes the tune: at the next bar line while playing, and from its first bar. */
  setTune(tune: Tune): void;
}

export function createMusic(c: Pick<SfxContext, 'ac' | 'tone' | 'noise'>, filter: BiquadFilterNode): Music {
  const { ac } = c;
  let tune = EASY, pending = EASY, STEP = 60 / tune.bpm / 4;
  const swap = () => { tune = pending; STEP = 60 / tune.bpm / 4; step = 0; };
  let layers = musicLayers(0, false, true), warp = false, menu = true, ducked = false;
  let step = 0, nextT = 0, timer: ReturnType<typeof setInterval> | undefined;

  const applyFilter = () => filter.frequency.setTargetAtTime(ducked ? 250 : layers.cutoff, ac.currentTime, ducked ? 0.05 : 0.12);

  function schedule(s: number, t: number) {
    const bar = s >> 4, i = s & 15, chord = tune.chords[bar];
    if (layers.drums) {
      if (tune.kick ? tune.kick.includes(i) : i % 4 === 0) c.tone({ f0: 150, f1: 45, dur: 0.16, vol: 0.7, t });
      if (i % 8 === 4) c.noise({ f0: 1800, q: 0.8, dur: 0.13, vol: 0.35, t });
      if (i % 4 === 2 || ((warp || tune.hats16) && i % 2 === 1)) c.noise({ type: 'highpass', f0: 7000, dur: 0.03, vol: 0.12, t });
      if (tune.fill && bar === 3 && i >= 12) c.noise({ f0: 1800, q: 0.8, dur: 0.07, vol: 0.2 + 0.05 * (i - 12), t });
    }
    if (menu) {
      if (i === 0) c.tone({ type: 'sawtooth', f0: hz(chord.b + 12), dur: STEP * 14, vol: 0.2, t, cut: 400, a: 0.2 });
    } else if (layers.bass) {
      // per pattern: does this step sound, and is it the octave?
      const [on, up] = tune.bass === 'eighths' ? [i % 2 === 0, i % 4 === 2]
        : tune.bass === 'offbeat' ? [i % 4 === 2 || i % 8 === 7, i % 8 === 7]
        : tune.bass === 'gallop' ? [i % 4 !== 1, i % 4 === 3]
        : [true, i % 4 === 2];
      if (on) c.tone({ type: 'sawtooth', f0: hz(chord.b + (up ? 12 : 0)), dur: STEP * (tune.bass === 'sixteenths' || tune.bass === 'gallop' ? 0.9 : 1.6), vol: 0.28, t, cut: 700 });
    }
    if (layers.arp && (!menu || i % 2 === 0)) {
      const k = tune.arp[(menu ? i / 2 : i) % 8], midi = (k === 3 ? chord.t[0] + 12 : chord.t[k]) + (menu ? 0 : (tune.arpUp ?? 0) + (warp ? 12 : 0));
      c.tone({ type: 'square', f0: hz(midi), dur: STEP * 0.9, vol: 0.07, t, cut: 2600, send: true });
    }
    if (layers.lead) {
      for (const [at, midi, len] of tune.lead) {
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
    while (nextT < ac.currentTime + 0.12) {
      if (pending !== tune && step % 16 === 0) swap(); // a new tune comes in on the bar line
      schedule(step, nextT); nextT += STEP; step = (step + 1) % 64;
    }
  };

  return {
    setPlaying(on) {
      clearInterval(timer);
      timer = undefined;
      if (on) { swap(); nextT = ac.currentTime + 0.05; timer = setInterval(pump, 25); }
    },
    set(speed01, w, m) {
      warp = w; menu = m;
      layers = musicLayers(speed01, w, m);
      applyFilter();
    },
    duck(on) { ducked = on; applyFilter(); },
    setTune(next) { pending = next; if (!timer) swap(); },
  };
}
