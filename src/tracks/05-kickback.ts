import { course, r } from './build';

export const kickback = course('Kickback',
  r('.....', 20), ['PP.PP'], r('.....', 12), ['.PPP.'], r('.....', 12), ['P.P.P'], r('.....', 10),
  r('..G..', 30), r('.....', 30),
  ['PPPP.'], r('.....', 8), ['.PPPP'], r('.....', 8), ['PPPP.'], r('.....', 10),
  // a purple wall: the blue row right in front of it throws you over, at any speed
  ['BBBBB'], ['PPPPP'], r('.....', 18),
  r('GP...', 24), r('.....', 24),
  r('RR.RR', 6), r('.....', 8), ['P.P.P'], r('.....', 12), ['.P.P.'], r('.....', 10), r('     ', 2), r('.....', 12),
  r('.G.G.', 25), r('.....', 15),
);
