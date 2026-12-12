// Starting values; the feel gate (plan Task 5) replaces them with Serge's.
// Units: tiles and seconds.
export const TUNING = {
  radius: 0.3,
  cruiseMin: 4, cruiseMax: 14, accel: 10, brake: 14, steerSpeed: 7,
  gravity: 40, jumpV: 9, jumpCut: 0.5,
  respawnDelay: 1.5, respawnBack: 6, // rows behind the fall, so there is a run-up
  boostCap: 26, fastAccel: 12, slowDecel: 20, boostDecay: 4,
  warpAccel: 6, warpCap: 45,
  blueV: 12, throwSpeed: 8, throwHop: 5,
  chainWindow: 0.12, chainGain: 1.15, chainMax: 1.6,
  restitution: 0.8,
  knockDecay: 14, knockGrip: 4, // a side hit: how fast the knock fades (tiles/s²), and the knock speed above which steering has no grip
};
export type Tuning = typeof TUNING;
