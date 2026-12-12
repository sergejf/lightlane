// The music as data: one sequencer (music.ts) plays any of these. All original.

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

// shortcut: candidates for Serge to choose from in music-demo.html; once one is picked per level, keep those two and delete the rest.
export const CANDIDATES: { medium: Tune[]; hard: Tune[] } = {
  medium: [
    {
      name: 'Night Drive', about: 'D minor, bass between the kicks, a rising and falling melody. Warm and rolling.', bpm: 140, bass: 'offbeat',
      chords: [{ b: 38, t: [57, 62, 65] }, { b: 34, t: [58, 62, 65] }, { b: 29, t: [57, 60, 65] }, { b: 36, t: [55, 60, 64] }],
      lead: [
        [0, 74, 6], [6, 77, 2], [8, 76, 4], [12, 74, 4], [16, 77, 6], [22, 74, 2], [24, 70, 4], [28, 74, 4],
        [32, 72, 6], [38, 77, 2], [40, 81, 4], [44, 77, 4], [48, 79, 6], [54, 76, 2], [56, 72, 4], [60, 76, 4],
      ],
      arp: [0, 2, 1, 3, 0, 2, 1, 3],
    },
    {
      name: 'Neon Pulse', about: 'E minor, galloping bass, a syncopated hook that holds its last note. The most urgent of the three.', bpm: 144, bass: 'gallop',
      chords: [{ b: 28, t: [59, 64, 67] }, { b: 36, t: [60, 64, 67] }, { b: 31, t: [59, 62, 67] }, { b: 38, t: [57, 62, 66] }],
      lead: [
        [0, 79, 3], [3, 76, 3], [6, 71, 2], [8, 76, 8], [16, 79, 3], [19, 76, 3], [22, 72, 2], [24, 76, 8],
        [32, 74, 3], [35, 79, 3], [38, 83, 2], [40, 79, 8], [48, 78, 3], [51, 74, 3], [54, 69, 2], [56, 74, 8],
      ],
      arp: [0, 1, 2, 1, 3, 2, 1, 2],
    },
    {
      name: 'Skyline', about: 'A minor falling step by step to a bright E major. Steady bass, a descending tune. Dramatic, a little Spanish.', bpm: 138, bass: 'eighths', fill: true,
      chords: [{ b: 33, t: [57, 60, 64] }, { b: 31, t: [55, 59, 62] }, { b: 29, t: [53, 57, 60] }, { b: 28, t: [56, 59, 64] }],
      lead: [
        [0, 81, 4], [4, 76, 4], [8, 72, 4], [12, 76, 4], [16, 79, 4], [20, 74, 4], [24, 71, 4], [28, 74, 4],
        [32, 77, 4], [36, 72, 4], [40, 69, 4], [44, 72, 4], [48, 76, 6], [54, 80, 2], [56, 83, 8],
      ],
      arp: [0, 1, 2, 3, 2, 1, 2, 3],
    },
  ],
  hard: [
    {
      name: 'Redline', about: 'D minor with a tense A major at the end. Bass on every step, short stabbing calls and answers.', bpm: 156, bass: 'sixteenths', hats16: true, fill: true, arpUp: 12,
      chords: [{ b: 38, t: [57, 62, 65] }, { b: 34, t: [58, 62, 65] }, { b: 36, t: [55, 60, 64] }, { b: 33, t: [57, 61, 64] }],
      lead: [
        [0, 86, 2], [3, 86, 1], [6, 81, 2], [8, 84, 2], [12, 81, 4], [16, 82, 2], [19, 82, 1], [22, 77, 2], [24, 81, 2], [28, 77, 4],
        [32, 84, 2], [35, 84, 1], [38, 79, 2], [40, 84, 2], [44, 79, 4], [48, 85, 2], [51, 85, 1], [54, 81, 2], [56, 88, 8],
      ],
      arp: [0, 1, 2, 3, 2, 1, 2, 3],
    },
    {
      name: 'Overclock', about: 'E minor held for two bars, then C and a sharp B major. Galloping bass and fast runs up the scale. The fastest.', bpm: 164, bass: 'gallop', hats16: true, fill: true,
      chords: [{ b: 28, t: [59, 64, 67] }, { b: 28, t: [59, 64, 67] }, { b: 36, t: [60, 64, 67] }, { b: 35, t: [59, 63, 66] }],
      lead: [
        [0, 76, 2], [2, 79, 2], [4, 83, 2], [6, 88, 2], [8, 86, 4], [12, 83, 4], [16, 76, 2], [18, 79, 2], [20, 83, 2], [22, 91, 2], [24, 88, 8],
        [32, 84, 2], [34, 88, 2], [36, 91, 2], [38, 88, 2], [40, 84, 4], [44, 79, 4], [48, 83, 2], [50, 87, 2], [52, 90, 2], [54, 87, 2], [56, 83, 8],
      ],
      arp: [0, 2, 1, 3, 2, 3, 1, 2], arpUp: 12,
    },
    {
      name: 'Black Ice', about: 'A minor, long held notes with wide leaps over a bass on every step. Cold and tense rather than busy.', bpm: 152, bass: 'sixteenths', hats16: true,
      chords: [{ b: 33, t: [57, 60, 64] }, { b: 29, t: [53, 57, 60] }, { b: 38, t: [57, 62, 65] }, { b: 28, t: [56, 59, 64] }],
      lead: [
        [0, 81, 8], [8, 84, 4], [12, 83, 4], [16, 81, 8], [24, 77, 4], [28, 81, 4],
        [32, 86, 8], [40, 89, 4], [44, 86, 4], [48, 88, 6], [54, 86, 2], [56, 80, 8],
      ],
      arp: [0, 1, 2, 3, 2, 1, 2, 3], arpUp: 12,
    },
  ],
};
