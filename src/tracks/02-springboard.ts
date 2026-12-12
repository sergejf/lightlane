import { course, r } from './build';

export const springboard = course('Springboard',
  r('.....', 20), ['BBBBB'], r('     ', 4), r('.....', 16),
  // islands: each blue row throws you to the next
  ['BBBBB'], r('     ', 5), r('.....', 6), ['BBBBB'], r('     ', 5), r('.....', 6), ['BBBBB'], r('     ', 5), r('.....', 20),
  ['.B.B.'], r('.   .', 5), r('.....', 15),
  r('..G..', 30), r('.....', 40),
  ['BBBBB'], r('     ', 5), r('.....', 20),
  r('G. ..', 30), r('.....', 12), r('     ', 2), r('.....', 14),
  r('.G.G.', 24), r('.....', 20),
);
