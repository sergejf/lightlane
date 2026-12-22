import { createGhost } from './online/ghost';
import { createGame, stepGame } from './sim/game';
import { createRecorder, encodeReplay, quantise } from './sim/replay';
import type { Tuning } from './sim/tuning';
import type { Ball, Game, Input, Track, TrackDef } from './sim/types';

/** One run being played: what is on screen, and how it goes on by a tick. */
export interface Run {
  readonly game: Game;
  readonly level: number; // difficulty 0..1, which picks the music
  readonly ghost?: Ball; // the record's ball, when racing it
  step(controls: Input): void;
}
/** A race also records what is played, for the server to replay, and notes the rows where the ball fell. */
export interface RaceRun extends Run { readonly falls: readonly number[]; replay(): Uint8Array }

/** The level of a player's or online track, by its tune: a difficulty in the middle of each band, which is how the music picks its tune. */
export const TUNE_LEVEL = [0.17, 0.5, 0.83];

const MOST_FALLS = 40; // as many as the server takes in a report

/** A run of the tutorial, a match (`rival` drives the second ball) or the backdrop. */
export const plainRun = (game: Game, level: number, T: Tuning, rival?: (g: Game, i: number, T: Tuning) => Input): Run =>
  ({ game, level, step: controls => stepGame(game, rival ? [controls, rival(game, 1, T)] : [controls], T) });

/** A new race on an online track, beside the ghost of `record` if there is one to follow. */
export function raceRun(o: { def: TrackDef; track: Track; level: number; record: Uint8Array | null }, T: Tuning): RaceRun {
  const game = createGame('race', o.track, 0, 1), recorder = createRecorder(), falls: number[] = [];
  const ghost = o.record && createGhost(o.def, o.record, T);
  return {
    game, level: o.level, falls, ghost: ghost?.ball,
    step(controls) {
      const played = quantise(controls); // what is recorded must be exactly what is played
      recorder.push(played);
      stepGame(game, [played], T);
      ghost?.follow(game.ticks);
      if (falls.length < MOST_FALLS && game.events.some(e => e.type === 'fall')) {
        falls.push(Math.max(0, Math.min(o.track.finishZ - o.track.startZ, Math.floor(game.balls[0].z - o.track.startZ))));
      }
    },
    replay: () => encodeReplay(recorder.spans()),
  };
}
