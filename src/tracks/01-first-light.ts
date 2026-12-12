import { course, hint, r } from './build';

export const firstLight = course('First Light',
  hint('Hold ↑ to speed up'), r('.....', 25),
  hint('← → to steer'), r('  ...', 8), r('.....', 10), r('...  ', 8), r('.....', 15),
  hint('Stay on green to keep accelerating'), r('..G..', 40), r('.....', 30),
  hint('Space to jump the gap'), r('.....', 14), r('     ', 2), r('.....', 20),
  r('G ...', 30), r('.....', 30), r('     ', 2), r('.....', 15),
  r('.G.G.', 30), r('.....', 30), r('     ', 3), r('.....', 20),
  r('G  ..', 24), r('.....', 20),
);
