import type { AppState } from '../app';
import type { Run } from '../run';
import type { Track } from '../sim/types';
import type { ScreenView } from '../ui/screens';

/** What the shell asks of a game mode. A mode keeps the run it handed out, so it is never told which one ended. */
export interface ModePlay {
  /** The run this state asks for. */
  newRun(s: AppState): Run;
  /** The text above the track during a run. */
  label(s: AppState): string;
  /** The track ended: remember what there is to remember. The shell stores the save afterwards. */
  ended(): void;
  /** The screen after a track. Asked only for this mode's own screens. */
  view(s: AppState): ScreenView;
  /** Whether the R key starts the run over. */
  readonly canRestart: boolean;
}

export const seconds = (t: number): string => `${t.toFixed(2)} s`;
/** A built-in track as players know it, by its place in the list. */
export const numbered = (track: Track, index: number): string => `${index + 1}. ${track.name}`;
