import { ended } from './sim/game';
import type { Game, Mode } from './sim/types';

export type Screen = 'title' | 'online' | 'mine' | 'matchPick' | 'playing' | 'paused' | 'trackDone' | 'raceDone' | 'runOver' | 'win' | 'matchResult';
export type Action =
  | { type: 'arcade' } | { type: 'match' } | { type: 'race' } | { type: 'mine' }
  | { type: 'start'; ghost: boolean } // race: from the online tracks screen, or again from a result
  | { type: 'picks'; tracks: number[] } | { type: 'rematch' }
  | { type: 'pause' } | { type: 'resume' } | { type: 'quit' }
  | { type: 'phase'; phase: Game['phase']; last: boolean } // the sim reports the track ended; last = it was the final tutorial track
  | { type: 'continue' };

export interface AppState {
  screen: Screen;
  mode: Exclude<Mode, 'practice'>; // arcade is the Tutorial: the twelve tracks in a row, offline
  track: number; // index of the track being played (tutorial and match)
  picks: number[]; // match: the three chosen tracks
  round: number; // match: 0..2
  ghost: boolean; // race: against the record's ghost
  testing: boolean; // race: started from My tracks, and returns there
}

export const initialApp = (): AppState => ({ screen: 'title', mode: 'arcade', track: 0, picks: [], round: 0, ghost: false, testing: false });

/** Where leaving a run leads: from a race to the list it was started from, from a match or the tutorial to the title. */
export const runHome = (s: AppState): 'title' | 'online' | 'mine' => (s.mode !== 'race' ? 'title' : s.testing ? 'mine' : 'online');
const goHome = (s: AppState): AppState => { const screen = runHome(s); return screen === 'title' ? initialApp() : { ...s, screen }; };

/** Which screen follows which. Pure; an action that does not fit the current screen changes nothing. */
export function transition(s: AppState, a: Action): AppState {
  switch (s.screen) {
    case 'title':
      if (a.type === 'arcade') return { ...initialApp(), screen: 'playing' };
      if (a.type === 'race') return { ...initialApp(), screen: 'online', mode: 'race' };
      if (a.type === 'match') return { ...initialApp(), screen: 'matchPick', mode: 'match' };
      if (a.type === 'mine') return { ...initialApp(), screen: 'mine', mode: 'race' };
      return s;
    case 'online':
      if (a.type === 'start') return { ...s, screen: 'playing', ghost: a.ghost, testing: false };
      if (a.type === 'mine') return { ...s, screen: 'mine' };
      return a.type === 'quit' ? initialApp() : s;
    case 'mine':
      if (a.type === 'start') return { ...s, screen: 'playing', ghost: false, testing: true };
      if (a.type === 'race') return { ...s, screen: 'online' };
      return a.type === 'quit' ? initialApp() : s;
    case 'matchPick': {
      if (a.type === 'quit') return initialApp();
      if (a.type !== 'picks' || a.tracks.length !== 3) return s;
      return { ...s, picks: a.tracks, screen: 'playing', track: a.tracks[0], round: 0 };
    }
    case 'playing':
      if (a.type === 'pause') return { ...s, screen: 'paused' };
      if (a.type !== 'phase') return s;
      if (!ended(a.phase)) return s;
      if (s.mode === 'race') return { ...s, screen: 'raceDone' };
      if (a.phase === 'finished') return { ...s, screen: s.mode === 'arcade' && a.last ? 'win' : 'trackDone' };
      return { ...s, screen: s.mode === 'arcade' ? 'runOver' : 'trackDone' }; // the tutorial run ends for good; a match round just ends
    case 'paused':
      if (a.type === 'resume') return { ...s, screen: 'playing' };
      return a.type === 'quit' ? goHome(s) : s;
    case 'trackDone':
      if (a.type !== 'continue') return s;
      if (s.mode === 'arcade') return { ...s, screen: 'playing', track: s.track + 1 };
      return s.round < 2 ? { ...s, screen: 'playing', round: s.round + 1, track: s.picks[s.round + 1] } : { ...s, screen: 'matchResult' };
    case 'raceDone':
      if (a.type === 'start') return { ...s, screen: 'playing', ghost: a.ghost };
      return a.type === 'continue' ? goHome(s) : s;
    case 'matchResult':
      if (a.type === 'rematch') return { ...s, screen: 'playing', track: s.picks[0], round: 0 };
      if (a.type === 'match') return { ...initialApp(), screen: 'matchPick', mode: 'match' };
      return a.type === 'continue' ? initialApp() : s;
    case 'runOver':
    case 'win':
      return a.type === 'continue' ? initialApp() : s;
  }
}

export type Effect = 'screenView' | 'newMatch' | 'newRun' | 'nextTrack' | 'matchOver' | 'menuBackdrop';
/** What the step from one state to the next means for the game on screen, in the order to do it. */
export function effects(prev: AppState, next: AppState): Effect[] {
  const out: Effect[] = [];
  if (next === prev) return out;
  const moved = next.screen !== prev.screen;
  if (moved && next.screen !== 'paused' && prev.screen !== 'paused') out.push('screenView');
  if (next.screen === 'playing' && prev.screen !== 'paused') {
    if (next.mode === 'match' && next.round === 0) out.push('newMatch');
    out.push(next.mode === 'arcade' && prev.screen === 'trackDone' ? 'nextTrack' : 'newRun'); // the next track takes over time, jumps and score
  }
  if (moved && next.screen === 'matchResult') out.push('matchOver');
  if (moved && (next.screen === 'title' || next.screen === 'online')) out.push('menuBackdrop');
  return out;
}
