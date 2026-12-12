export interface Rng {
  /** 0 <= n < 1 */
  next(): number;
  /** Whole number from min to max, both included. */
  int(min: number, max: number): number;
  pick<V>(items: V[]): V;
}

/** Seeded random numbers (mulberry32): the same seed always gives the same sequence. */
export function rng(seed: number): Rng {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (min: number, max: number) => min + Math.floor(next() * (max - min + 1));
  return { next, int, pick: items => items[int(0, items.length - 1)] };
}
