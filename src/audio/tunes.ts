// The music as data: one sequencer (music.ts) plays any of these. All original.
import { bandOf } from '../gen/levels';

export interface Tune {
  name: string;
  about: string;
  bpm: number;
  /** One chord per bar, four bars: bass note and three chord notes (MIDI numbers). */
  chords: { b: number; t: [number, number, number] }[];
  /** [sixteenth step 0..63, MIDI note, length in steps] */
  lead: [step: number, midi: number, len: number][];
  /** Order of the chord notes over eight steps; 3 = the first note an octave up. */
  arp: number[];
  arpUp?: number; // semitones the arpeggio is raised
  /** eighths: steady. offbeat: between the kicks. gallop: da-dada. sixteenths: every step. */
  bass: 'eighths' | 'offbeat' | 'gallop' | 'sixteenths';
  hats16?: boolean; // hi-hats on every second step instead of the off-beats
  fill?: boolean; // snare roll at the end of the fourth bar
  kick?: number[]; // steps of the bar (0..15) with a kick; default every beat
}

/** Low tracks: the theme approved from the first sketch. */
export const EASY: Tune = {
  name: 'Chase', about: 'The current theme.', bpm: 135, bass: 'eighths',
  chords: [{ b: 33, t: [57, 60, 64] }, { b: 29, t: [53, 57, 60] }, { b: 36, t: [55, 60, 64] }, { b: 31, t: [55, 59, 62] }],
  lead: [
    [0, 76, 6], [6, 74, 2], [8, 72, 4], [12, 69, 4], [16, 72, 6], [22, 69, 2], [24, 69, 4], [28, 72, 4],
    [32, 79, 6], [38, 76, 2], [40, 76, 4], [44, 72, 4], [48, 74, 6], [54, 71, 2], [56, 74, 4], [60, 79, 4],
  ],
  arp: [0, 1, 2, 3, 2, 1, 2, 3],
};

/** Medium tracks (chosen by Serge from the demo). */
export const MEDIUM: Tune = {
  name: 'Skyline', about: 'A minor falling step by step to a bright E major. Steady bass, a descending tune. Dramatic, a little Spanish.', bpm: 138, bass: 'eighths', fill: true,
  chords: [{ b: 33, t: [57, 60, 64] }, { b: 31, t: [55, 59, 62] }, { b: 29, t: [53, 57, 60] }, { b: 28, t: [56, 59, 64] }],
  lead: [
    [0, 81, 4], [4, 76, 4], [8, 72, 4], [12, 76, 4], [16, 79, 4], [20, 74, 4], [24, 71, 4], [28, 74, 4],
    [32, 77, 4], [36, 72, 4], [40, 69, 4], [44, 72, 4], [48, 76, 6], [54, 80, 2], [56, 83, 8],
  ],
  arp: [0, 1, 2, 3, 2, 1, 2, 3],
};

/** High tracks (chosen by Serge from the demo). */
export const HARD: Tune = {
  name: 'Vanguard', about: 'Heroic: C minor rising through A flat, E flat and B flat; galloping bass and a fanfare that climbs each bar.', bpm: 140, bass: 'gallop', fill: true,
  chords: [{ b: 36, t: [55, 60, 63] }, { b: 32, t: [56, 60, 63] }, { b: 39, t: [55, 58, 63] }, { b: 34, t: [53, 58, 62] }],
  lead: [
    [0, 72, 2], [2, 72, 1], [3, 72, 1], [4, 75, 4], [8, 79, 8], [16, 80, 2], [18, 80, 1], [19, 80, 1], [20, 79, 4], [24, 75, 8],
    [32, 79, 2], [34, 79, 1], [35, 79, 1], [36, 82, 4], [40, 87, 8], [48, 82, 4], [52, 86, 4], [56, 89, 8],
  ],
  arp: [0, 1, 2, 3, 2, 1, 2, 3],
};

/** The tune for a difficulty 0..1: one per level. */
export const tuneFor = (d: number): Tune => ({ low: EASY, medium: MEDIUM, high: HARD })[bandOf(d)];
/** Echo delay that sits on the beat: a dotted eighth note. */
export const echoTime = (t: Tune): number => (60 / t.bpm) * 0.75;
