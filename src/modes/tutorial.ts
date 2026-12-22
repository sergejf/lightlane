import type { Action } from '../app';
import { plainRun, type Run } from '../run';
import type { Save } from '../save';
import { createGame, nextArcade } from '../sim/game';
import type { Tuning } from '../sim/tuning';
import type { Game, Track } from '../sim/types';
import { difficultyNow } from '../tracks/index';
import { numbered, seconds, type ModePlay } from './mode';

/** The tutorial ("arcade" in the code): the built-in tracks in a row, time, jumps and score carried from one to the next. */
export interface Tutorial extends ModePlay {
  /** The track after the one just finished. */
  next(): Run;
  /** A later track with a fresh clock, for the address switch. It does not count as reached. */
  startAt(track: number): Run;
}
export interface TutorialDeps {
  tracks: Track[];
  T: Tuning;
  save: Pick<Save, 'bestScore' | 'reached'>;
  persist(): void;
  dispatch(a: Action): void;
  recordSound(): void;
}

export function createTutorial({ tracks, T, save, persist, dispatch, recordSound }: TutorialDeps): Tutorial {
  let game: Game;
  let newRecord = false; // the last track ended with the best score so far
  function play(next: Game): Run {
    game = next;
    return plainRun(game, difficultyNow(game), T);
  }
  function reach(next: Game): Run {
    save.reached = Math.max(save.reached, next.trackIndex);
    persist();
    return play(next);
  }
  const label = () => numbered(game.track, game.trackIndex);
  const go = { label: 'Continue', onPress: () => dispatch({ type: 'continue' }) };
  const best = () => (newRecord ? 'New best score!' : `Best ${save.bestScore}`);
  return {
    canRestart: false,
    newRun: () => reach(createGame('arcade', tracks[0], 0, 1)),
    next: () => reach(nextArcade(game, tracks)!), // there is one: after the last track comes the win
    startAt: track => play(createGame('arcade', tracks[track], track, 1)),
    label,
    ended() {
      newRecord = game.score > save.bestScore;
      if (!newRecord) return;
      save.bestScore = Math.round(game.score);
      recordSound();
    },
    view(s) {
      const score = Math.round(game.score);
      if (s.screen === 'win') return { title: 'ALL TRACKS COMPLETE', lines: [`Final score ${score}`, best()], buttons: [go] };
      if (s.screen === 'runOver') return {
        title: game.stranded ? 'OUT OF JUMPS' : 'OUT OF TIME',
        lines: [...(game.stranded ? ['No jumps left to cross the gap'] : []), `You reached ${label()}`, `Score ${score}`, best()],
        buttons: [go],
      };
      return {
        title: 'TRACK COMPLETE',
        lines: [label(), `Time left ${seconds(game.clock)}  ·  Jumps left ${game.balls[0].jumpsLeft}`, `Score ${score}`],
        buttons: [go],
      };
    },
  };
}
