import type { Game, TrackDef } from '../sim/types';
import { difficultyOf, generated } from './generated';

/** The twelve tracks, in play order. */
export const TRACKS: TrackDef[] = generated;

/** Difficulty 0..1 of the built-in track being played (tutorial, match and the backdrop). A race takes it from its track's band instead. */
export const difficultyNow = (g: Game): number => difficultyOf(g.trackIndex);
