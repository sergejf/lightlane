import * as THREE from 'three';

// The checkpoint gate. ?gatenear puts it 40 rows from the start so it can be judged up close.
export const GATE_NEAR = new URLSearchParams(location.search).has('gatenear');

const RED = new THREE.Color(0xff3b4e);

/** A hologram across the track showing the time left, between two spinning wire pyramids, with searchlights crossing above. */
export function createGates(scene: THREE.Scene) {
  const lit: { m: THREE.MeshBasicMaterial; base: THREE.Color }[] = [];
  const mat = (hex: number, extra: THREE.MeshBasicMaterialParameters = {}) => {
    const m = new THREE.MeshBasicMaterial({ color: hex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, ...extra });
    lit.push({ m, base: new THREE.Color(hex) });
    return m;
  };
  const gate = new THREE.Group();
  scene.add(gate);
  const canvas = document.createElement('canvas');
  canvas.width = 512; canvas.height = 256;
  const texture = new THREE.CanvasTexture(canvas);
  const board = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 3.3), mat(0xffffff, { map: texture }));
  board.position.y = 3.6;
  gate.add(board);
  const pyramids = [-3.9, 3.9].map(x => {
    const p = new THREE.Mesh(new THREE.ConeGeometry(0.9, 1.7, 4), mat(0xff2d95, { wireframe: true }));
    p.position.set(x, 1.1, 0);
    gate.add(p);
    return p;
  });
  const lights = [-3.9, 3.9].map(x => {
    const pivot = new THREE.Group(), beam = new THREE.Mesh(new THREE.BoxGeometry(0.4, 90, 0.4), mat(0x2ff3ff));
    beam.position.y = 45;
    pivot.position.set(x, 2, 0);
    pivot.add(beam);
    gate.add(pivot);
    return pivot;
  });
  let drawn = '';
  const draw = (text: string, late: boolean) => {
    if (text + late === drawn) return;
    drawn = text + late;
    const c = canvas.getContext('2d')!, colour = late ? '#ff3b4e' : '#2ff3ff';
    c.clearRect(0, 0, 512, 256);
    c.fillStyle = late ? '#ff3b4e33' : '#2ff3ff26';
    c.fillRect(0, 0, 512, 256);
    c.strokeStyle = colour; c.lineWidth = 6; c.strokeRect(6, 6, 500, 244);
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '900 150px Orbitron, sans-serif';
    c.fillText(text, 256, 165);
    c.fillStyle = colour; c.font = '700 34px Orbitron, sans-serif';
    c.fillText(late ? 'HURRY' : 'SECONDS LEFT', 256, 218);
    c.fillStyle = '#03010a66';
    for (let y = 0; y < 256; y += 6) c.fillRect(0, y, 512, 2); // scan lines
    texture.needsUpdate = true;
  };

  return {
    /** Places the gate at a row (null hides it), shows the clock on it and animates it. */
    update(row: number | null, clock: number, late: boolean, now: number, reduced: boolean): void {
      gate.visible = row !== null;
      if (row === null) return;
      gate.position.z = -row;
      for (const l of lit) {
        if (!l.m.map) l.m.color.copy(late ? RED : l.base);
        l.m.opacity = reduced ? 0.9 : 0.7 + 0.3 * Math.sin(now / (late ? 70 : 210));
      }
      draw(clock < 10 ? clock.toFixed(1) : String(Math.floor(clock)), late); // tenths only when it is tight
      pyramids.forEach((p, i) => { p.rotation.y = reduced ? 0 : (now / 700) * (i ? -1 : 1); });
      lights.forEach((p, i) => { p.rotation.z = (i ? 1 : -1) * (0.42 + (reduced ? 0 : 0.2 * Math.sin(now / 900))); });
    },
  };
}
