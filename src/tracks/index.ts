import type { TrackDef } from '../sim/types';
import { firstLight } from './01-first-light';
import { springboard } from './02-springboard';
import { redTape } from './03-red-tape';
import { mirrorMile } from './04-mirror-mile';
import { kickback } from './05-kickback';
import { overdrive } from './06-overdrive';
import { steppingStones } from './07-stepping-stones';
import { narrowMargin } from './08-narrow-margin';
import { slingshotAlley } from './09-slingshot-alley';
import { hallOfMirrors } from './10-hall-of-mirrors';
import { threadTheNeedle } from './11-thread-the-needle';
import { eventHorizon } from './12-event-horizon';

/** The twelve tracks, in play order. */
export const TRACKS: TrackDef[] = [firstLight, springboard, redTape, mirrorMile, kickback, overdrive,
  steppingStones, narrowMargin, slingshotAlley, hallOfMirrors, threadTheNeedle, eventHorizon];
