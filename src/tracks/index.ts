import type { Game, TrackDef } from '../sim/types';
import { enduranceDifficulty } from './endurance';
import { difficultyOf, generated } from './generated';

/** The twelve tracks, in play order. */
export const TRACKS: TrackDef[] = generated;

/** Difficulty 0..1 where the player is right now: fixed per track, rising with distance in endurance. */
export const difficultyNow = (g: Game): number =>
  g.mode === 'endurance' ? enduranceDifficulty(Math.max(0, g.balls[0].z) / g.track.length) : difficultyOf(g.trackIndex);
