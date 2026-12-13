import type { Game } from './sim/types';

export type Screen = 'title' | 'online' | 'matchPick' | 'playing' | 'paused' | 'trackDone' | 'raceDone' | 'runOver' | 'win' | 'matchResult';
export type Action =
  | { type: 'arcade' } | { type: 'match' } | { type: 'race' }
  | { type: 'start'; ghost: boolean } // race: from the online tracks screen, or again from a result
  | { type: 'pick'; track: number }
  | { type: 'pause' } | { type: 'resume' } | { type: 'quit' }
  | { type: 'phase'; phase: Game['phase']; last: boolean } // the sim reports the track ended; last = it was the final tutorial track
  | { type: 'continue' };

export interface AppState {
  screen: Screen;
  mode: 'arcade' | 'match' | 'race'; // arcade is the Tutorial: the twelve tracks in a row, offline
  track: number; // index of the track being played (tutorial and match)
  picks: number[]; // match: the three chosen tracks
  round: number; // match: 0..2
  ghost: boolean; // race: against the record's ghost
}

export const initialApp = (): AppState => ({ screen: 'title', mode: 'arcade', track: 0, picks: [], round: 0, ghost: false });

/** Which screen follows which. Pure; an action that does not fit the current screen changes nothing. */
export function transition(s: AppState, a: Action): AppState {
  switch (s.screen) {
    case 'title':
      if (a.type === 'arcade') return { ...initialApp(), screen: 'playing' };
      if (a.type === 'race') return { ...initialApp(), screen: 'online', mode: 'race' };
      if (a.type === 'match') return { ...initialApp(), screen: 'matchPick', mode: 'match' };
      return s;
    case 'online':
      if (a.type === 'start') return { ...s, screen: 'playing', ghost: a.ghost };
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
      if (a.phase !== 'finished' && a.phase !== 'over') return s;
      if (s.mode === 'race') return { ...s, screen: 'raceDone' };
      if (a.phase === 'finished') return { ...s, screen: s.mode === 'arcade' && a.last ? 'win' : 'trackDone' };
      return { ...s, screen: s.mode === 'arcade' ? 'runOver' : 'trackDone' }; // the tutorial run ends for good; a match round just ends
    case 'paused':
      if (a.type === 'resume') return { ...s, screen: 'playing' };
      if (a.type !== 'quit') return s;
      return s.mode === 'race' ? { ...s, screen: 'online' } : initialApp();
    case 'trackDone':
      if (a.type !== 'continue') return s;
      if (s.mode === 'arcade') return { ...s, screen: 'playing', track: s.track + 1 };
      return s.round < 2 ? { ...s, screen: 'playing', round: s.round + 1, track: s.picks[s.round + 1] } : { ...s, screen: 'matchResult' };
    case 'raceDone':
      if (a.type === 'start') return { ...s, screen: 'playing', ghost: a.ghost };
      return a.type === 'continue' ? { ...s, screen: 'online' } : s;
    case 'runOver':
    case 'win':
    case 'matchResult':
      return a.type === 'continue' ? initialApp() : s;
  }
}
