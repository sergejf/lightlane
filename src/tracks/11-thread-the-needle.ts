import { course, r } from './build';

export const threadTheNeedle = course('Thread the Needle',
  r('.....', 15), ['PPPP.'], r('.....', 6), ['.PPPP'], r('.....', 6), ['PPPP.'], r('.....', 6), ['.PPPP'], r('.....', 8),
  r('  .  ', 14), r('.....', 6),
  r('GP.PG', 30), r('.....', 24), r('     ', 3), r('.....', 8),
  r('. . .', 10), ['.P.P.'], r('.....', 8), r('RRRRR', 4), r('.....', 6),
  ['BBBBB'], r('     ', 5), r('.....', 6), ['BBBBB'], r('     ', 5), r('.....', 14),
  r('CCCCC', 2), ['PP.PP'], r('.....', 8), ['.PPP.'], r('.....', 8), r('CCCCC', 2),
  r('..G..', 20), r('.....', 15),
);
