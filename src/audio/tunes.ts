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

// shortcut: candidates for Serge to choose from in music-demo.html; once one is picked for hard, keep it and delete the rest.
// Second round: 135-145 bpm with a clear beat, heroic or scary.
export const CANDIDATES: { hard: Tune[] } = {
  hard: [
    {
      name: 'Vanguard', about: 'Heroic. C minor rising through A flat, E flat and B flat; galloping bass and a fanfare that climbs each bar.', bpm: 140, bass: 'gallop', fill: true,
      chords: [{ b: 36, t: [55, 60, 63] }, { b: 32, t: [56, 60, 63] }, { b: 39, t: [55, 58, 63] }, { b: 34, t: [53, 58, 62] }],
      lead: [
        [0, 72, 2], [2, 72, 1], [3, 72, 1], [4, 75, 4], [8, 79, 8], [16, 80, 2], [18, 80, 1], [19, 80, 1], [20, 79, 4], [24, 75, 8],
        [32, 79, 2], [34, 79, 1], [35, 79, 1], [36, 82, 4], [40, 87, 8], [48, 82, 4], [52, 86, 4], [56, 89, 8],
      ],
      arp: [0, 1, 2, 3, 2, 1, 2, 3],
    },
    {
      name: 'Last Stand', about: 'Heroic and bright. D major, a marching kick, long soaring notes that end on a high A.', bpm: 138, bass: 'eighths', fill: true, kick: [0, 6, 8, 10],
      chords: [{ b: 38, t: [57, 62, 66] }, { b: 35, t: [59, 62, 66] }, { b: 31, t: [59, 62, 67] }, { b: 33, t: [57, 61, 64] }],
      lead: [
        [0, 78, 6], [6, 81, 2], [8, 86, 8], [16, 86, 4], [20, 85, 2], [22, 83, 2], [24, 78, 8],
        [32, 79, 6], [38, 83, 2], [40, 86, 8], [48, 85, 4], [52, 88, 4], [56, 93, 8],
      ],
      arp: [0, 2, 1, 3, 0, 2, 1, 3],
    },
    {
      name: 'Undertow', about: 'Scary. E minor leaning on the note a half step above, a pulsing low bass, a melody that creeps in half steps and falls down a diminished chord.', bpm: 136, bass: 'sixteenths', kick: [0, 6, 10],
      chords: [{ b: 28, t: [59, 64, 67] }, { b: 29, t: [60, 65, 69] }, { b: 28, t: [59, 64, 67] }, { b: 35, t: [57, 63, 66] }],
      lead: [
        [0, 76, 6], [6, 77, 2], [8, 76, 8], [16, 77, 6], [22, 81, 2], [24, 84, 8],
        [32, 76, 4], [36, 79, 4], [40, 82, 8], [48, 81, 4], [52, 78, 4], [56, 75, 8],
      ],
      arp: [0, 1, 2, 1, 0, 1, 2, 1],
    },
    {
      name: 'Night Watch', about: 'Scary, like being followed. The bass never leaves A while the chord above sinks a half step each bar; short high stabs answer it.', bpm: 142, bass: 'offbeat', hats16: true,
      chords: [{ b: 33, t: [57, 60, 64] }, { b: 33, t: [56, 60, 64] }, { b: 33, t: [55, 60, 64] }, { b: 33, t: [54, 60, 63] }],
      lead: [
        [0, 81, 2], [4, 84, 2], [8, 83, 6], [16, 80, 2], [20, 84, 2], [24, 83, 6],
        [32, 79, 2], [36, 84, 2], [40, 83, 6], [48, 78, 2], [52, 84, 2], [54, 87, 2], [56, 90, 8],
      ],
      arp: [0, 1, 2, 3, 2, 1, 2, 3], arpUp: 12,
    },
  ],
};
