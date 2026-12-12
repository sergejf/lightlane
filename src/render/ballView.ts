import * as THREE from 'three';
import type { Ball } from '../sim/types';

export interface BallView { update(b: Ball, alpha: number, radius: number): THREE.Vector3 }

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export function createBallView(scene: THREE.Scene, color: number): BallView {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), new THREE.MeshBasicMaterial({ color }));
  scene.add(mesh);
  const pos = new THREE.Vector3();
  return {
    /** Places the ball between its previous and current tick; returns its world position. */
    update(b, alpha, radius) {
      pos.set(lerp(b.px, b.x, alpha) - 2.5, lerp(b.py, b.y, alpha) + radius, -lerp(b.pz, b.z, alpha));
      mesh.position.copy(pos);
      mesh.scale.setScalar(radius);
      mesh.visible = b.dead === 0;
      return pos;
    },
  };
}
