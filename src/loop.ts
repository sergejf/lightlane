import { DT } from './sim/types';

/** Fixed-step accumulator. A long frame (hidden tab, breakpoint) is clamped so the sim never runs a burst of catch-up steps. */
export function advance(acc: number, dt: number): { steps: number; acc: number } {
  acc += dt > 0 ? Math.min(dt, 0.1) : 0; // also drops NaN
  const steps = Math.floor(acc / DT + 1e-9);
  return { steps, acc: acc - steps * DT };
}
