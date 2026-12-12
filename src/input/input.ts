import type { Input } from '../sim/types';

export interface PadLike { axes: readonly number[]; buttons: readonly { pressed: boolean }[] }

const clamp = (v: number) => Math.max(-1, Math.min(1, v));
const dead = (v = 0) => (Math.abs(v) < 0.2 ? 0 : v);
const any = (keys: ReadonlySet<string>, ...codes: string[]) => (codes.some(c => keys.has(c)) ? 1 : 0);

/** Keys are KeyboardEvent.code values. */
export function readInput(keys: ReadonlySet<string>, pad: PadLike | null): Input {
  return {
    throttle: clamp(any(keys, 'ArrowUp', 'KeyW') - any(keys, 'ArrowDown', 'KeyS') - dead(pad?.axes[1])),
    steer: clamp(any(keys, 'ArrowRight', 'KeyD') - any(keys, 'ArrowLeft', 'KeyA') + dead(pad?.axes[0])),
    jump: keys.has('Space') || (pad?.buttons[0]?.pressed ?? false),
  };
}

export function releaseAll(keys: Set<string>): void {
  keys.clear();
}

const firstPad = (): PadLike | null => {
  for (const p of navigator.getGamepads?.() ?? []) if (p) return p;
  return null;
};

export interface GameInput {
  read(): Input;
  /** True once per press of a key (KeyboardEvent.code) or gamepad button ('Pad9'). */
  pressed(code: string): boolean;
}

export function createInput(target: Window): GameInput {
  const keys = new Set<string>();
  const fresh = new Set<string>();
  const padDown = new Set<number>();
  target.addEventListener('keydown', e => {
    if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault(); // no page scrolling
    if (!e.repeat) fresh.add(e.code);
    keys.add(e.code);
  });
  target.addEventListener('keyup', e => keys.delete(e.code));
  target.addEventListener('blur', () => { releaseAll(keys); fresh.clear(); });
  return {
    read: () => readInput(keys, firstPad()),
    pressed(code) {
      if (code.startsWith('Pad')) {
        const n = Number(code.slice(3)), down = firstPad()?.buttons[n]?.pressed ?? false;
        const was = padDown.has(n);
        if (down) padDown.add(n); else padDown.delete(n);
        return down && !was;
      }
      return fresh.delete(code);
    },
  };
}
