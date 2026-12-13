import * as THREE from 'three';
import type { Tile, Track } from '../sim/types';

export const TILE_COLOR: Record<Exclude<Tile, 'hole'>, number> = {
  normal: 0x5a45c4, fast: 0x3dff8f, slow: 0xff3b4e, jump: 0x3aa0ff, reverse: 0x2ff3ff,
  throw: 0xc44bff, warp: 0xffffff, start: 0x8a8a9a, finish: 0x8a8a9a,
};
const NORMAL_ALT = 0x4836a6;

export interface World {
  setTrack(track: Track): void;
  /** Keeps the sky around the camera and stretches the dust with speed. streak is 0..1. */
  follow(camera: THREE.Camera, streak: number): void;
  /** Brightens the tile at sim position (x, z) for a moment. */
  pulse(x: number, z: number, strength?: number): void;
}

const tileMaterial = () => new THREE.ShaderMaterial({
  uniforms: { uCamZ: { value: 0 }, uTime: { value: 0 } },
  vertexShader: /* glsl */ `
    attribute float aGlow;
    attribute float aPulse;
    varying vec3 vColor; varying vec2 vUv; varying float vGlow; varying float vDist; varying float vPulse;
    uniform float uCamZ; uniform float uTime;
    void main() {
      vColor = instanceColor; vUv = uv; vGlow = aGlow;
      vPulse = max(0.0, 1.0 - (uTime - aPulse) / 0.35);
      vec4 world = modelMatrix * instanceMatrix * vec4(position, 1.0);
      vDist = uCamZ - world.z;
      gl_Position = projectionMatrix * viewMatrix * world;
    }`,
  fragmentShader: /* glsl */ `
    varying vec3 vColor; varying vec2 vUv; varying float vGlow; varying float vDist; varying float vPulse;
    void main() {
      vec2 d = abs(vUv - 0.5) * 2.0;
      float edge = max(d.x, d.y);
      float border = smoothstep(0.86, 0.93, edge);
      float inner = 0.95 + 0.3 * pow(edge, 3.0);             // a lit floor, brighter towards the edge: a hole must read as black against it
      float fade = 1.0 - smoothstep(55.0, 130.0, vDist);      // the track dissolves into the distance
      vec3 c = vColor * (inner * vGlow + border * (0.5 + 1.1 * vGlow) + vPulse * 1.5);
      gl_FragColor = vec4(c * fade, 1.0);
    }`,
});

/** Sim x 0..5 maps to world x -2.5..2.5; sim z (forward) maps to world -z. */
export function createWorld(scene: THREE.Scene): World {
  const geo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const mat = tileMaterial();
  let tiles: THREE.InstancedMesh | null = null;
  let index = new Map<number, number>(); // z * 5 + x -> instance
  let pulses: THREE.InstancedBufferAttribute | null = null;

  // far stars: fixed on the sky
  const sky = new THREE.Group();
  const starPos = new Float32Array(1800 * 3);
  for (let i = 0; i < 1800; i++) {
    const a = Math.random() * Math.PI * 2, e = Math.random() * 1.2 - 0.25, r = 600;
    starPos.set([Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r], i * 3);
  }
  const starGeo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  sky.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0.8 })));

  // striped sun on the horizon
  const sun = new THREE.Mesh(new THREE.PlaneGeometry(150, 150), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        float r = length(vUv - 0.5) * 2.0;
        if (r > 1.0) discard;
        float gap = step(fract(vUv.y * 13.0), 0.22 + 0.5 * (1.0 - vUv.y)) * step(vUv.y, 0.62); // gaps widen towards the bottom
        if (gap > 0.5) discard;
        vec3 c = mix(vec3(1.0, 0.18, 0.58), vec3(1.0, 0.82, 0.29), smoothstep(0.15, 0.95, vUv.y));
        gl_FragColor = vec4(pow(c, vec3(2.2)) * 0.95, 1.0); // colours above are sRGB
      }`,
  }));
  sun.position.set(0, 30, -520);
  sky.add(sun);
  scene.add(sky);

  // dust rushing past: wraps around the camera, stretches with speed
  const DUST = 500, SPAN = 160;
  const dustPos = new Float32Array(DUST * 6);
  const dustBase = Array.from({ length: DUST }, () => {
    const side = Math.random() < 0.5 ? -1 : 1;
    return { x: side * (5 + Math.random() * 40), y: Math.random() * 30 - 8, z: Math.random() * SPAN };
  });
  const dustGeo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.LineSegments(dustGeo, new THREE.LineBasicMaterial({ color: 0x9fb4ff, transparent: true, opacity: 0.7 }));
  dust.frustumCulled = false;
  scene.add(dust);

  return {
    setTrack(track) {
      if (tiles) { scene.remove(tiles); tiles.dispose(); }
      const cells: { x: number; z: number; color: number; glow: number }[] = [];
      for (let z = 0; z < track.length; z++) {
        for (let x = 0; x < 5; x++) {
          const tile = track.tileAt(x + 0.5, z + 0.5);
          if (tile === 'hole') continue;
          const plain = tile === 'normal' || tile === 'start' || tile === 'finish';
          cells.push({ x, z, color: tile === 'normal' && (x + z) % 2 ? NORMAL_ALT : TILE_COLOR[tile], glow: plain ? 1 : tile === 'reverse' ? 0.4 : 0.8 }); // colours stay below the bloom, most of all the wide cyan zones: glare hid their holes
        }
      }
      tiles = new THREE.InstancedMesh(geo.clone(), mat, cells.length);
      index = new Map();
      const m = new THREE.Matrix4(), c = new THREE.Color();
      const glow = new Float32Array(cells.length);
      cells.forEach((cell, n) => {
        tiles!.setMatrixAt(n, m.makeTranslation(cell.x - 2, 0, -(cell.z + 0.5)));
        tiles!.setColorAt(n, c.setHex(cell.color));
        glow[n] = cell.glow;
        index.set(cell.z * 5 + cell.x, n);
      });
      pulses = new THREE.InstancedBufferAttribute(new Float32Array(cells.length).fill(-10), 1);
      tiles.geometry.setAttribute('aGlow', new THREE.InstancedBufferAttribute(glow, 1));
      tiles.geometry.setAttribute('aPulse', pulses);
      tiles.frustumCulled = false;
      scene.add(tiles);
    },
    follow(camera, streak) {
      sky.position.set(camera.position.x, 0, camera.position.z);
      mat.uniforms.uCamZ.value = camera.position.z;
      mat.uniforms.uTime.value = performance.now() / 1000;
      const len = 0.15 + streak * 14;
      dustBase.forEach((d, i) => {
        // wrap each mote into the SPAN ahead of the camera
        const z = camera.position.z + 20 - ((((camera.position.z + 20 + d.z) % SPAN) + SPAN) % SPAN);
        dustPos.set([d.x, d.y, z, d.x, d.y, z - len], i * 6);
      });
      dustGeo.attributes.position.needsUpdate = true;
    },
    pulse(x, z, strength = 1) {
      const n = index.get(Math.floor(z) * 5 + Math.floor(x));
      if (n === undefined || !pulses) return;
      pulses.setX(n, performance.now() / 1000 - 0.35 * (1 - strength)); // a weaker pulse is one that started a little earlier (0.35 s is its length in the shader)
      pulses.needsUpdate = true;
    },
  };
}
