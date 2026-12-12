import type { Tuning } from './tuning';
import type { Ball, SimEvent } from './types';

/** Pushes touching balls apart and trades their speed along the line between them. */
export function collideBalls(balls: Ball[], T: Tuning, events: SimEvent[]): void {
  const min = 2 * T.radius;
  for (let i = 0; i < balls.length; i++) {
    for (let j = i + 1; j < balls.length; j++) {
      const a = balls[i], b = balls[j];
      if (a.dead > 0 || b.dead > 0) continue;
      const dy = b.y - a.y;
      let dx = b.x - a.x, dz = b.z - a.z;
      if (Math.hypot(dx, dy, dz) >= min) continue;
      const flat = Math.hypot(dx, dz);
      if (flat < 1e-6) { dx = 1; dz = 0; } // exactly on top of each other: split sideways
      const nx = dx / (flat < 1e-6 ? 1 : flat), nz = dz / (flat < 1e-6 ? 1 : flat);
      const push = (Math.sqrt(Math.max(0, min * min - dy * dy)) - flat) / 2;
      a.x -= nx * push; a.z = Math.max(0, a.z - nz * push);
      b.x += nx * push; b.z = Math.max(0, b.z + nz * push);
      const closing = Math.max(0, (a.speed - b.speed) * nz); // the one behind catching the one in front
      const impulse = closing * (1 + T.restitution) / 2;
      a.speed -= impulse * nz; b.speed += impulse * nz;
      a.x -= nx * impulse * 0.02; b.x += nx * impulse * 0.02; // a glancing hit also knocks sideways
      events.push({ type: 'contact', ball: i, impact: Math.min(1.5, closing / T.cruiseMax + push * 2) });
    }
  }
}
