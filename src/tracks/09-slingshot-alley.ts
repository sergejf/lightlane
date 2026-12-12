import { course, r } from './build';

export const slingshotAlley = course('Slingshot Alley',
  r('.....', 15),
  // stay on the green and fly the long gap, or go round through the red
  r('G....', 30), r('   RR', 8), r('.....', 15),
  r('....G', 30), r('RR   ', 8), r('.....', 24),
  ['BBBBB'], r('     ', 5), r('.....', 14), ['P.P.P'], r('.....', 10),
  r('.G.G.', 30), r('.....', 10), r('     ', 3), r('.....', 15),
  r('..G..', 30), r('R   R', 8), r('.....', 20),
  ['..W..'], r('.....', 40), r('.. ..', 8), r('.....', 20),
);
