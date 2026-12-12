import * as THREE from 'three';
import type { Tile, Track } from '../sim/types';

export const TILE_COLOR: Record<Exclude<Tile, 'hole'>, number> = {
  normal: 0x3d2c85, fast: 0x3dff8f, slow: 0xff3b4e, jump: 0x3aa0ff, reverse: 0x2ff3ff,
  throw: 0xc44bff, warp: 0xffffff, start: 0x8a8a9a, finish: 0x8a8a9a,
};
const NORMAL_ALT = 0x2a1e60;

export interface World { setTrack(track: Track): void }

/** Sim x 0..5 maps to world x -2.5..2.5; sim z (forward) maps to world -z. */
export function createWorld(scene: THREE.Scene): World {
  let tiles: THREE.InstancedMesh | null = null;
  const geo = new THREE.PlaneGeometry(0.96, 0.96).rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial();
  return {
    setTrack(track) {
      if (tiles) { scene.remove(tiles); tiles.dispose(); }
      const cells: { x: number; z: number; color: number }[] = [];
      for (let z = 0; z < track.length; z++) {
        for (let x = 0; x < 5; x++) {
          const tile = track.tileAt(x + 0.5, z + 0.5);
          if (tile === 'hole') continue;
          cells.push({ x, z, color: tile === 'normal' && (x + z) % 2 ? NORMAL_ALT : TILE_COLOR[tile] });
        }
      }
      tiles = new THREE.InstancedMesh(geo, mat, cells.length);
      const m = new THREE.Matrix4(), c = new THREE.Color();
      cells.forEach((cell, n) => {
        tiles!.setMatrixAt(n, m.makeTranslation(cell.x - 2, 0, -(cell.z + 0.5)));
        tiles!.setColorAt(n, c.setHex(cell.color));
      });
      tiles.frustumCulled = false;
      scene.add(tiles);
    },
  };
}
