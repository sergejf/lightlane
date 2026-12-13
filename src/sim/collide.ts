import type { Tuning } from './tuning';
import { DT, type Ball, type SimEvent } from './types';

/** Pushes touching balls apart and trades their speed along the line between them. */
export function collideBalls(balls: Ball[], T: Tuning, events: SimEvent[]): void {
  const min = 2 * T.radius;
  for (let i = 0; i < balls.length; i++) {
    for (let j = i + 1; j < balls.length; j++) {
      const a = balls[i], b = balls[j];
      if (a.dead > 0 || b.dead > 0 || a.finishTime !== null || b.finishTime !== null) continue; // a finished ball is out of the race
      const dy = b.y - a.y;
      let dx = b.x - a.x, dz = b.z - a.z;
      if (Math.sqrt(dx * dx + dy * dy + dz * dz) >= min) continue;
      const flat = Math.sqrt(dx * dx + dz * dz);
      if (flat < 1e-6) { dx = 1; dz = 0; } // exactly on top of each other: split sideways
      const nx = dx / (flat < 1e-6 ? 1 : flat), nz = dz / (flat < 1e-6 ? 1 : flat);
      const push = (Math.sqrt(Math.max(0, min * min - dy * dy)) - flat) / 2;
      // sideways they bounce off each other like equal balls: both are knocked, whoever steered into whom
      const side = Math.max(0, ((a.x - a.px) - (b.x - b.px)) / DT * nx) * (1 + T.restitution) / 2;
      const cap = (v: number) => Math.max(-8, Math.min(8, v));
      a.kx = cap(a.kx - nx * side); b.kx = cap(b.kx + nx * side);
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
