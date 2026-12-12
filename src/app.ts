import type { Game, Mode } from './sim/types';

export type Screen = 'title' | 'select' | 'matchPick' | 'playing' | 'paused' | 'trackDone' | 'runOver' | 'win' | 'matchResult';
export type Action =
  | { type: 'arcade' } | { type: 'practice' } | { type: 'match' } | { type: 'endurance' }
  | { type: 'pick'; track: number }
  | { type: 'pause' } | { type: 'resume' } | { type: 'quit' }
  | { type: 'phase'; phase: Game['phase']; last: boolean } // the sim reports the track ended; last = it was the final arcade track
  | { type: 'continue' };

export interface AppState {
  screen: Screen;
  mode: Mode;
  track: number; // index of the track being played
  picks: number[]; // match: the three chosen tracks
  round: number; // match: 0..2
}

export const initialApp = (): AppState => ({ screen: 'title', mode: 'arcade', track: 0, picks: [], round: 0 });

/** Which screen follows which. Pure; an action that does not fit the current screen changes nothing. */
export function transition(s: AppState, a: Action): AppState {
  switch (s.screen) {
    case 'title':
      if (a.type === 'arcade') return { ...initialApp(), screen: 'playing' };
      if (a.type === 'endurance') return { ...initialApp(), screen: 'playing', mode: 'endurance' };
      if (a.type === 'practice') return { ...initialApp(), screen: 'select', mode: 'practice' };
      if (a.type === 'match') return { ...initialApp(), screen: 'matchPick', mode: 'match' };
      return s;
    case 'select':
      if (a.type === 'pick') return { ...s, screen: 'playing', track: a.track };
      return a.type === 'quit' ? initialApp() : s;
    case 'matchPick': {
      if (a.type === 'quit') return initialApp();
      if (a.type !== 'pick') return s;
      const picks = [...s.picks, a.track];
      return picks.length < 3 ? { ...s, picks } : { ...s, picks, screen: 'playing', track: picks[0], round: 0 };
    }
    case 'playing':
      if (a.type === 'pause') return { ...s, screen: 'paused' };
      if (a.type !== 'phase') return s;
      const run = s.mode === 'arcade' || s.mode === 'endurance'; // a run ends for good; a practice or match track just ends
      if (a.phase === 'finished') return { ...s, screen: s.mode === 'endurance' || (s.mode === 'arcade' && a.last) ? 'win' : 'trackDone' };
      if (a.phase === 'over') return { ...s, screen: run ? 'runOver' : 'trackDone' };
      return s;
    case 'paused':
      if (a.type === 'resume') return { ...s, screen: 'playing' };
      return a.type === 'quit' ? initialApp() : s;
    case 'trackDone':
      if (a.type !== 'continue') return s;
      if (s.mode === 'arcade') return { ...s, screen: 'playing', track: s.track + 1 };
      if (s.mode === 'practice') return { ...s, screen: 'select' };
      return s.round < 2 ? { ...s, screen: 'playing', round: s.round + 1, track: s.picks[s.round + 1] } : { ...s, screen: 'matchResult' };
    case 'runOver':
    case 'win':
    case 'matchResult':
      return a.type === 'continue' ? initialApp() : s;
  }
}
