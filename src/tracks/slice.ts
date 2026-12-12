import type { TrackDef } from '../sim/types';

const rep = (row: string, n: number): string[] => Array<string>(n).fill(row);

/** Tuning track for the feel gate: every tile type once, with room to feel each. */
export const slice: TrackDef = {
  name: 'Slice',
  seconds: 40,
  rows: [
    ...rep('SSSSS', 3),
    ...rep('.....', 20),
    ...rep('..G..', 30),
    ...rep('.....', 8),
    ...rep('RR.RR', 6),
    ...rep('.....', 6),
    'BBBBB', '     ', ...rep('.....', 12),
    'BBBBB', ...rep('     ', 2), ...rep('.....', 12),
    'BBBBB', ...rep('     ', 3), ...rep('.....', 12),
    ...rep('CCCCC', 5), ...rep('CC CC', 2), ...rep('CCCCC', 5),
    ...rep('.....', 8),
    'PP.PP',
    ...rep('.....', 10),
    '..W..',
    ...rep('.....', 60),
    ...rep('FFFFF', 3),
  ],
};
