import type { TrackDef } from '../sim/types';
import { ENDURANCE } from './endurance';
import { generated } from './generated';

// The expert driver's race time on each track, in ticks (120 per second), pinned by generated.slow.ts.
// The server flags results this fast as probably machine-driven.
const EXPERT_TICKS = [3038, 3381, 3758, 3942, 4464, 4309, 4529, 4695, 5427, 5764, 6493, 7229, 42968];

/** The built-in race tracks: the twelve (four easy, four medium, four hard), then Endurance, which sits with the hard ones. */
export const BUILTINS: { def: TrackDef; band: 0 | 1 | 2; tune: 0 | 1 | 2; expertTicks: number }[] =
  [...generated, ENDURANCE].map((def, i) => {
    const band = Math.min(2, Math.floor(i / 4)) as 0 | 1 | 2;
    return { def, band, tune: band, expertTicks: EXPERT_TICKS[i] };
  });
