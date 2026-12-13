import type { SimEvent, SimEventType } from '../sim/types';

// Ported from the sound sketch Serge approved (.superpowers/brainstorm/.../sound-demo.html).

interface ToneOpts { type?: OscillatorType; f0: number; f1?: number; dur?: number; vol?: number; t?: number; a?: number; cut?: number; send?: boolean }
interface NoiseOpts { type?: BiquadFilterType; f0?: number; f1?: number; q?: number; dur?: number; vol?: number; t?: number; a?: number }

export interface SfxContext {
  ac: AudioContext;
  tone(o: ToneOpts): OscillatorNode;
  noise(o: NoiseOpts): void;
  /** Seconds left on the arcade clock, for the countdown pitch. */
  clock: number;
}

export const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

function env(g: GainNode, t: number, a: number, d: number, v: number) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(v, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
}

/** One-shot oscillator and noise voices into `out`; `send` also feeds the echo. */
export function createVoices(ac: AudioContext, out: AudioNode, echo: AudioNode): Pick<SfxContext, 'tone' | 'noise'> {
  const buffer = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return {
    tone({ type = 'sine', f0, f1 = f0, dur = 0.2, vol = 0.2, t = ac.currentTime, a = 0.005, cut, send }) {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f0, t);
      if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
      env(g, t, a, dur, vol);
      let node: AudioNode = o;
      if (cut) { const f = ac.createBiquadFilter(); f.frequency.value = cut; o.connect(f); node = f; }
      node.connect(g);
      g.connect(out);
      if (send) g.connect(echo);
      o.start(t);
      o.stop(t + a + dur + 0.05);
      return o;
    },
    noise({ type = 'bandpass', f0 = 1000, f1 = f0, q = 1, dur = 0.2, vol = 0.2, t = ac.currentTime, a = 0.005 }) {
      const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
      s.buffer = buffer; s.loop = true;
      f.type = type; f.Q.value = q;
      f.frequency.setValueAtTime(f0, t);
      if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
      env(g, t, a, dur, vol);
      s.connect(f).connect(g).connect(out);
      s.start(t);
      s.stop(t + a + dur + 0.05);
    },
  };
}

export function fanfare(c: SfxContext, notes: number[]) {
  const t = c.ac.currentTime;
  notes.forEach((m, i) => c.tone({ type: 'square', f0: hz(m), dur: i === notes.length - 1 ? 0.6 : 0.12, vol: 0.12, t: t + i * 0.11, cut: 3500, send: true }));
}

/** One sound per sim event. The Record type makes the compiler prove none is missing. */
export const SOUNDS: Record<SimEventType, (c: SfxContext, e: SimEvent) => void> = {
  jump: c => {
    c.tone({ type: 'triangle', f0: 320, f1: 980, dur: 0.16, vol: 0.25 });
    c.noise({ type: 'highpass', f0: 4000, dur: 0.02, vol: 0.15 });
  },
  land: (c, e) => {
    const impact = Math.min(1, e.impact ?? 0.3), step = 2 ** (((e.chain ?? 0) * 2) / 12); // two semitones up per chained bounce
    c.tone({ f0: 150, f1: 45, dur: 0.14 + 0.1 * impact, vol: 0.25 + 0.4 * impact });
    c.noise({ type: 'lowpass', f0: 600, dur: 0.08, vol: 0.1 + 0.2 * impact });
    c.tone({ type: 'triangle', f0: (900 - 250 * impact) * step, dur: 0.3, vol: 0.07 + 0.05 * impact });
  },
  fast: c => c.tone({ type: 'square', f0: 900, dur: 0.03, vol: 0.06 }), // the lane whoosh is played by audio.ts
  slow: c => c.tone({ type: 'sawtooth', f0: 420, f1: 110, dur: 0.45, vol: 0.2, cut: 900 }),
  bounce: c => {
    const t = c.ac.currentTime, o = c.tone({ f0: 240, f1: 900, dur: 0.1, vol: 0.3 });
    o.frequency.exponentialRampToValueAtTime(520, t + 0.35);
    c.tone({ f0: 520, f1: 480, dur: 0.3, vol: 0.15, t: t + 0.1 });
    c.tone({ type: 'triangle', f0: 2600, dur: 0.25, vol: 0.05 });
  },
  checkpoint: c => {
    const t = c.ac.currentTime;
    [76, 83].forEach((m, i) => c.tone({ type: 'triangle', f0: hz(m), dur: 0.18, vol: 0.14, t: t + i * 0.09, send: true }));
  },
  reverse: () => {}, // a held wobble, driven by ball.reversed in audio.ts
  throw: c => {
    c.tone({ type: 'square', f0: 95, f1: 70, dur: 0.25, vol: 0.25, cut: 700 });
    c.tone({ f0: 130, f1: 38, dur: 0.3, vol: 0.5 });
    c.noise({ type: 'lowpass', f0: 900, dur: 0.12, vol: 0.3 });
  },
  warp: c => {
    c.noise({ f0: 200, f1: 5000, q: 1, dur: 2, vol: 0.35, a: 0.8 });
    c.tone({ type: 'sawtooth', f0: 55, f1: 260, dur: 2, vol: 0.2, cut: 1200, a: 0.6 });
  },
  warpEnd: () => {}, // the held thrust fades out in audio.ts
  fall: c => {
    const t = c.ac.currentTime;
    for (let i = 0; i < 14; i++) c.tone({ type: 'triangle', f0: 2000 + Math.random() * 5000, dur: 0.08 + Math.random() * 0.15, vol: 0.08, t: t + Math.random() * 0.25 });
    c.noise({ type: 'highpass', f0: 3000, dur: 0.3, vol: 0.3 });
    c.tone({ f0: 500, f1: 55, dur: 1, vol: 0.2, t: t + 0.15, send: true });
  },
  respawn: c => [81, 88].forEach((m, i) => c.tone({ f0: hz(m), dur: 0.4, vol: 0.15, t: c.ac.currentTime + i * 0.07 })),
  contact: c => {
    c.tone({ type: 'triangle', f0: 1900, dur: 0.05, vol: 0.3 });
    c.tone({ type: 'triangle', f0: 2850, dur: 0.04, vol: 0.2 });
    c.noise({ type: 'highpass', f0: 5000, dur: 0.02, vol: 0.2 });
  },
  tick: c => c.tone({ type: 'square', f0: 880 * 2 ** ((5 - Math.ceil(c.clock)) / 12), dur: 0.06, vol: 0.12 }),
  finish: c => fanfare(c, [72, 76, 79, 84]),
  nojump: c => c.tone({ type: 'square', f0: 110, f1: 80, dur: 0.12, vol: 0.2, cut: 900 }), // a dull refusal
  stranded: c => [0, 1, 2].forEach(i => c.tone({ type: 'square', f0: 330 / (1 + i * 0.25), dur: 0.25, vol: 0.14, t: c.ac.currentTime + i * 0.22, cut: 1500 })),
  timeout: c => [0, 1, 2].forEach(i => c.tone({ type: 'square', f0: 330 / (1 + i * 0.25), dur: 0.25, vol: 0.14, t: c.ac.currentTime + i * 0.22, cut: 1500 })),
};
