import * as THREE from 'three';
import type { Ball } from '../sim/types';

export interface BallView {
  /** Places the ball between its previous and current tick; returns its world position. */
  update(b: Ball, alpha: number, radius: number, dt: number, overHole: boolean): THREE.Vector3;
  /** Flatten on landing; impact is 0..1.5. */
  land(impact: number): void;
  /** Refreshes the reflection of the scene on the ball. */
  reflect(gl: THREE.WebGLRenderer, scene: THREE.Scene): void;
  /** Removes the ball and its shadow from view until the next update. */
  hide(): void;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Glowing bands, so the eye can see the ball roll. */
function bandTexture(): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = '#000';
  g.fillRect(0, 0, 256, 128);
  g.fillStyle = '#fff';
  for (const y of [40, 62, 84]) g.fillRect(0, y, 256, 3);
  for (let x = 0; x < 256; x += 64) g.fillRect(x, 40, 3, 47);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createBallView(scene: THREE.Scene, color: number): BallView {
  const target = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType });
  const cube = new THREE.CubeCamera(0.05, 500, target);
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(1, 48, 24),
    new THREE.MeshStandardMaterial({
      color: 0xdfe8ff, metalness: 1, roughness: 0.08, envMap: target.texture, envMapIntensity: 1.6,
      emissive: color, emissiveMap: bandTexture(), emissiveIntensity: 1.1,
    }),
  );
  const body = new THREE.Group().add(mesh); // carries position and deformation; the mesh inside only spins
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(1, 32).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, depthWrite: false }),
  );
  shadow.renderOrder = 1;
  scene.add(body, shadow, cube);

  const pos = new THREE.Vector3(), last = new THREE.Vector3(), axis = new THREE.Vector3(), spin = new THREE.Quaternion();
  let squash = 0, first = true;

  return {
    update(b, alpha, radius, dt, overHole) {
      const y = lerp(b.py, b.y, alpha);
      pos.set(lerp(b.px, b.x, alpha) - 2.5, y, -lerp(b.pz, b.z, alpha));
      if (first) { last.copy(pos); first = false; }

      // roll: rotate about the axis perpendicular to the ground movement
      const dx = pos.x - last.x, dz = pos.z - last.z, dist = Math.hypot(dx, dz);
      if (dist > 1e-6 && dist < 2) mesh.quaternion.premultiply(spin.setFromAxisAngle(axis.set(dz / dist, 0, -dx / dist), dist / radius));
      last.copy(pos);

      // flatten after a landing, stretch while moving fast vertically; volume stays the same
      squash *= Math.exp(-dt / 0.05);
      const stretch = b.grounded ? 0 : Math.min(0.12, Math.abs(b.vy) * 0.012);
      const sy = 1 - squash + stretch, sxz = 1 / Math.sqrt(sy);
      body.scale.set(radius * sxz, radius * sy, radius * sxz);
      body.position.set(pos.x, y + radius * sy, pos.z);
      body.visible = b.dead === 0;

      // shadow: on the track right under the ball, smaller and fainter with height
      const h = Math.min(1, y / 2.5);
      shadow.position.set(pos.x, 0.012, pos.z);
      shadow.scale.setScalar(radius * (1.1 - 0.5 * h));
      (shadow.material as THREE.MeshBasicMaterial).opacity = 0.85 - 0.55 * h;
      shadow.visible = body.visible && !overHole;
      return body.position;
    },
    land(impact) { squash = Math.max(squash, Math.min(0.3, 0.2 * impact)); },
    hide() { body.visible = false; shadow.visible = false; },
    reflect(gl, scene) {
      if (!body.visible) return;
      body.visible = false;
      cube.position.copy(body.position);
      cube.update(gl, scene);
      body.visible = true;
    },
  };
}
