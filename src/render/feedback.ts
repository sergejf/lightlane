import * as THREE from 'three';
import type { SimEvent, SimEventType } from '../sim/types';

/** What the player sees for one sim event. ring, pulse, tintStrength and flash are 0..1, sparks a particle count, shake in tiles. */
export interface Feedback {
  ring: number; sparks: number; pulse: number;
  tint: string | null; tintStrength: number;
  tintOnce: boolean; // one flash on entering a zone, not one per tile
  flash: number; shake: number; shatter: boolean; streak: boolean;
  hudOnly: boolean; // the HUD shows it, the scene does not
}

const NONE: Feedback = { ring: 0, sparks: 0, pulse: 0, tint: null, tintStrength: 0.22, tintOnce: false, flash: 0, shake: 0, shatter: false, streak: false, hudOnly: false };
const RED = '#ff3b4e', CYAN = '#2ff3ff';

const MAP: Record<SimEventType, (impact: number) => Partial<Feedback>> = {
  jump: () => ({ sparks: 6 }),
  land: i => ({ ring: i, sparks: Math.round(20 * i), shake: 0.05 * i }),
  fast: () => ({ pulse: 0.75, streak: true }), // green lit up too hard at full strength
  slow: () => ({ pulse: 1, tint: RED }),
  bounce: () => ({ ring: 0.6, pulse: 1 }),
  reverse: () => ({ tint: CYAN, tintStrength: 0.165, tintOnce: true }),
  throw: () => ({ flash: 0.5, shake: 0.15, sparks: 30 }),
  warp: () => ({ flash: 0.4, streak: true, pulse: 1, ring: 0.5 }),
  warpEnd: () => ({}),
  fall: () => ({ shatter: true }),
  respawn: () => ({ ring: 0.8 }),
  contact: () => ({ sparks: 12, shake: 0.05 }),
  finish: () => ({ sparks: 80, flash: 0.3 }),
  tick: () => ({ tint: RED, hudOnly: true }),
  timeout: () => ({ tint: RED, hudOnly: true }),
  nojump: () => ({ hudOnly: true }),
  stranded: () => ({ tint: RED }),
  checkpoint: () => ({ ring: 0.6, flash: 0.15 }),
};

export function feedbackFor(e: SimEvent, reduced: boolean): Feedback {
  const f = { ...NONE, ...MAP[e.type](e.impact ?? 0.3) };
  if (reduced) { f.flash = 0; f.shake = 0; f.streak = false; }
  return f;
}

export const EVENT_COLOR: Partial<Record<SimEventType, number>> = {
  fast: 0x3dff8f, slow: 0xff3b4e, bounce: 0x3aa0ff, reverse: 0x2ff3ff, throw: 0xc44bff,
  warp: 0xffffff, contact: 0xffd24a, finish: 0xffd24a,
};

export interface Effects {
  /** Shows the ring, sparks and shatter of a feedback at a world position. */
  spawn(f: Feedback, at: THREE.Vector3, color: number): void;
  update(dt: number): void;
}

const RINGS = 12, SPARKS = 700;

export function createEffects(scene: THREE.Scene): Effects {
  const ringGeo = new THREE.RingGeometry(0.82, 1, 48).rotateX(-Math.PI / 2);
  const rings = Array.from({ length: RINGS }, () => {
    const mesh = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    mesh.visible = false;
    scene.add(mesh);
    return { mesh, age: 1, size: 1 };
  });
  let nextRing = 0;

  const pos = new Float32Array(SPARKS * 3).fill(-9999), col = new Float32Array(SPARKS * 3);
  const vel = new Float32Array(SPARKS * 3), life = new Float32Array(SPARKS);
  const geo = new THREE.BufferGeometry()
    .setAttribute('position', new THREE.BufferAttribute(pos, 3))
    .setAttribute('color', new THREE.BufferAttribute(col, 3));
  const points = new THREE.Points(geo, new THREE.PointsMaterial({
    size: 0.09, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  points.frustumCulled = false;
  scene.add(points);
  let nextSpark = 0;
  const c = new THREE.Color();

  const burst = (count: number, at: THREE.Vector3, color: number, speed: number) => {
    c.setHex(color).multiplyScalar(2); // bright enough to bloom
    for (let n = 0; n < count; n++) {
      const i = nextSpark; nextSpark = (nextSpark + 1) % SPARKS;
      const a = Math.random() * Math.PI * 2, up = Math.random();
      pos.set([at.x, at.y, at.z], i * 3);
      vel.set([Math.cos(a) * speed * (0.4 + Math.random()), speed * (0.5 + up), Math.sin(a) * speed * (0.4 + Math.random())], i * 3);
      col.set([c.r, c.g, c.b], i * 3);
      life[i] = 0.35 + Math.random() * 0.4;
    }
  };

  return {
    spawn(f, at, color) {
      if (f.ring > 0) {
        const r = rings[nextRing]; nextRing = (nextRing + 1) % RINGS;
        r.age = 0; r.size = 0.5 + 2 * f.ring;
        r.mesh.position.set(at.x, 0.02, at.z);
        (r.mesh.material as THREE.MeshBasicMaterial).color.setHex(color);
        r.mesh.visible = true;
      }
      if (f.sparks > 0) burst(f.sparks, at, color, 3);
      if (f.shatter) burst(90, at, color, 6);
    },
    update(dt) {
      for (const r of rings) {
        if (!r.mesh.visible) continue;
        r.age += dt / 0.4;
        r.mesh.scale.setScalar(0.3 + (r.size - 0.3) * Math.sqrt(Math.min(1, r.age)));
        (r.mesh.material as THREE.MeshBasicMaterial).opacity = 1 - r.age;
        r.mesh.visible = r.age < 1;
      }
      for (let i = 0; i < SPARKS; i++) {
        if (life[i] <= 0) continue;
        life[i] -= dt;
        if (life[i] <= 0) { pos[i * 3 + 1] = -9999; continue; }
        vel[i * 3 + 1] -= 14 * dt;
        for (let k = 0; k < 3; k++) pos[i * 3 + k] += vel[i * 3 + k] * dt;
      }
      geo.attributes.position.needsUpdate = true;
      geo.attributes.color.needsUpdate = true;
    },
  };
}
