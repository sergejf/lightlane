import * as THREE from 'three';

export interface Backdrop {
  /** Starts drawing (one still frame per change when motion is reduced). */
  start(reduced: boolean): void;
  stop(): void;
  setColor(hex: string): void;
  /** A short burst of speed, for a move of the selection. */
  kick(): void;
  /** The rush into a race. */
  warp(on: boolean): void;
}

/** Behind the online tracks: a neon grid rushing under a striped sun, in the colour of the chosen difficulty. */
export function createBackdrop(canvas: HTMLCanvasElement): Backdrop {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, 0.1, 400);
  cam.position.set(0, 2.2, 0); cam.lookAt(0, 3.5, -40);
  const U = { t: { value: 0 }, c: { value: new THREE.Color('#2ff3ff') } };
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(400, 300), new THREE.ShaderMaterial({
    uniforms: U,
    vertexShader: 'varying vec3 p; void main(){ p = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }',
    fragmentShader: `varying vec3 p; uniform float t; uniform vec3 c;
      void main(){ vec2 q = vec2(p.x, p.z + t) / 3.; vec2 g = abs(fract(q - .5) - .5) / fwidth(q);
        float line = 1. - min(min(g.x, g.y), 1.), fade = smoothstep(150., 4., -p.z);
        gl_FragColor = vec4((c * line * 1.2 + vec3(.10, .04, .22)) * fade, 1.); }`,
  }));
  floor.rotation.x = -Math.PI / 2; floor.position.z = -150;
  const sun = new THREE.Mesh(new THREE.CircleGeometry(34, 64), new THREE.ShaderMaterial({
    uniforms: U,
    vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 u; uniform float t;
      void main(){ if (u.y < .5 && fract(u.y * 16. - t * .03) < .55 - u.y) discard;
        gl_FragColor = vec4(mix(vec3(1., .18, .58), vec3(1., .82, .25), smoothstep(.2, .9, u.y)) * .8, 1.); }`,
  }));
  sun.position.set(0, 22, -260);
  const pts = new Float32Array(900).map((_, i) => (i % 3 === 0 ? (Math.random() - 0.5) * 700 : i % 3 === 1 ? 20 + Math.random() * 190 : -300));
  const stars = new THREE.BufferGeometry();
  stars.setAttribute('position', new THREE.BufferAttribute(pts, 3));
  scene.add(floor, sun, new THREE.Points(stars, new THREE.PointsMaterial({ color: 0xcfc9f5, size: 1.6, sizeAttenuation: false })));

  const target = new THREE.Color('#2ff3ff');
  let kick = 0, warp = false, last = 0, running = false, still = false, raf = 0;

  function frame(now: number) {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (w && h && (canvas.width !== w || canvas.height !== h)) { renderer.setSize(w, h, false); cam.aspect = w / h; }
    kick = Math.max(0, kick - dt * 2.5);
    U.t.value += dt * (warp ? 90 : 5 + kick * 30);
    U.c.value.lerp(target, still ? 1 : Math.min(1, dt * 6));
    cam.fov = still ? 60 : THREE.MathUtils.lerp(cam.fov, warp ? 95 : 60, Math.min(1, dt * 5));
    cam.updateProjectionMatrix();
    renderer.render(scene, cam);
    if (running && !still) raf = requestAnimationFrame(frame);
  }
  const poke = () => { if (running && !raf) raf = requestAnimationFrame(frame); };

  return {
    start(reduced) { running = true; still = reduced; last = performance.now(); poke(); },
    stop() { running = false; warp = false; if (raf) cancelAnimationFrame(raf); raf = 0; },
    setColor(hex) { target.set(hex); poke(); },
    kick() { kick = 1; poke(); },
    warp(on) { warp = on; poke(); },
  };
}
