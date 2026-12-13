import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Pass } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { TUNING } from '../sim/tuning';
import type { Ball, Game, SimEvent, Track } from '../sim/types';
import { createBallView, type BallView } from './ballView';
import { createEffects, EVENT_COLOR, feedbackFor } from './feedback';
import { createWorld } from './world';
import { createGates, GATE_NEAR } from './gates';

/** Which ball to follow, and where on the canvas (fractions 0..1, origin bottom-left). */
export interface View { ball: number; x: number; y: number; w: number; h: number }
export interface Renderer {
  setTrack(t: Track): void;
  /** ghost: the record's ball in a race against it, drawn as a translucent shell that touches nothing. */
  draw(g: Game, alpha: number, views: View[], ghost?: Ball): void;
  handle(events: SimEvent[]): void;
  setReducedMotion(on: boolean): void;
  resize(): void;
}

const BALL_COLORS = [0x2ff3ff, 0xff2d95];
const WHITE = new THREE.Color(0xffffff);
// Camera from mockup A1: just above and behind the ball, horizon about a third of the way down.
const CAM = { height: 1.6, back: 3.2, ahead: 8, lookY: -0.2, fov: 60, fovFast: 75, pull: 1 };

export function createRenderer(canvas: HTMLCanvasElement): Renderer {
  const gl = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x03010a);
  const camera = new THREE.PerspectiveCamera(CAM.fov, 1, 0.1, 1500);
  const world = createWorld(scene);
  const balls: BallView[] = [];
  const ghostBall = new THREE.Group(); // a gold wire shell with a faint core: clearly not a ball you can hit
  ghostBall.add(
    new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffd23f, wireframe: true, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false })),
    new THREE.Mesh(new THREE.SphereGeometry(0.8, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.06, blending: THREE.AdditiveBlending, depthWrite: false })));
  ghostBall.scale.setScalar(TUNING.radius);
  ghostBall.visible = false;
  scene.add(ghostBall);
  const positions: THREE.Vector3[] = [];
  const rush: number[] = []; // smoothed 0..1 sense of speed, per ball
  const effects = createEffects(scene);
  // per ball: what its own view shows on top of the scene
  const fx: { shake: number; flash: number; tint: THREE.Color; tintA: number; held: boolean }[] = [];
  const fxOf = (i: number) => (fx[i] ??= { shake: 0, flash: 0, tint: new THREE.Color(), tintA: 0, held: false });
  // colour wash over one view: a plane just in front of the camera
  const wash = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshBasicMaterial({ transparent: true, depthTest: false, depthWrite: false }));
  wash.position.z = -0.2;
  wash.renderOrder = 999;
  camera.add(wash);
  scene.add(camera);
  const gates = createGates(scene);
  let reduced = false, views: View[] = [], last = performance.now();

  // Draws every view into one buffer, so bloom runs once over the whole picture (split screen ready).
  const scenePass = new Pass();
  scenePass.needsSwap = false;
  scenePass.render = (r, _write, read) => {
    read.scissorTest = true;
    for (const v of views) {
      read.viewport.set(v.x * read.width, v.y * read.height, v.w * read.width, v.h * read.height);
      read.scissor.copy(read.viewport);
      const p = positions[v.ball], s = rush[v.ball];
      camera.aspect = (v.w * read.width) / (v.h * read.height);
      camera.fov = CAM.fov + (CAM.fovFast - CAM.fov) * s;
      camera.updateProjectionMatrix();
      const f = fxOf(v.ball), jolt = () => (Math.random() - 0.5) * 2 * f.shake;
      camera.position.set(p.x * 0.7 + jolt(), CAM.height + jolt(), p.z + CAM.back + CAM.pull * s);
      const wm = wash.material as THREE.MeshBasicMaterial;
      const tintA = Math.max(f.tintA, f.held ? 0.03 : 0); // a faint wash while reversed: a stronger one turned the holes the colour of the floor
      wm.color.copy(f.flash > tintA ? WHITE : f.tint);
      wm.opacity = Math.max(f.flash, tintA);
      wash.visible = wm.opacity > 0.005;
      camera.lookAt(p.x * 0.5, CAM.lookY, p.z - CAM.ahead);
      world.follow(camera, s);
      r.setRenderTarget(read);
      r.render(scene, camera);
    }
    read.scissorTest = false;
    read.viewport.set(0, 0, read.width, read.height);
  };

  const composer = new EffectComposer(gl);
  composer.addPass(scenePass);
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), 0.45, 0.4, 0.75));
  composer.addPass(new OutputPass());

  const resize = () => {
    const ratio = Math.min(window.devicePixelRatio, 2);
    gl.setPixelRatio(ratio);
    gl.setSize(window.innerWidth, window.innerHeight, false);
    composer.setPixelRatio(ratio);
    composer.setSize(window.innerWidth, window.innerHeight);
  };
  resize();

  return {
    setTrack: t => world.setTrack(t),
    draw(g, alpha, v, ghost) {
      const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      views = v;
      const check = g.track.checkpoints[g.nextCheck];
      const row = check ? (GATE_NEAR ? g.track.startZ + 40 : check.row) : null;
      gates.update(row !== null && row > g.balls[0].z - 2 ? row : null, g.clock, !!check && g.clock * TUNING.cruiseMax < check.row - g.balls[0].z, now, reduced);
      g.balls.forEach((b, i) => {
        balls[i] ??= createBallView(scene, BALL_COLORS[i % BALL_COLORS.length]);
        const overHole = g.track.tileAt(b.x, b.z) === 'hole';
        positions[i] = balls[i].update(b, alpha, TUNING.radius, dt, overHole);
        const target = reduced ? 0 : Math.max(0, Math.min(1, (b.speed - TUNING.cruiseMax) / (TUNING.warpCap - TUNING.cruiseMax)));
        rush[i] = (rush[i] ?? 0) + (target - (rush[i] ?? 0)) * Math.min(1, dt * 4);
        const f = fxOf(i);
        f.shake *= Math.exp(-dt / 0.08); f.flash *= Math.exp(-dt / 0.12);
        f.held = b.reversed;
        f.tintA *= Math.exp(-dt / 0.2);
        if (f.held && f.tintA < 0.03) f.tint.setHex(0x2ff3ff);
      });
      for (let i = g.balls.length; i < balls.length; i++) balls[i].hide(); // the opponent's ball must not linger after a match
      ghostBall.visible = !!ghost && ghost.dead === 0;
      if (ghost) {
        const mix = (a: number, b: number) => a + (b - a) * alpha;
        ghostBall.position.set(mix(ghost.px, ghost.x) - 2.5, mix(ghost.py, ghost.y) + TUNING.radius, -mix(ghost.pz, ghost.z));
        if (!reduced) ghostBall.rotation.x = -mix(ghost.pz, ghost.z) / TUNING.radius; // it rolls
      }
      effects.update(dt);
      for (const ball of balls) ball.reflect(gl, scene);
      composer.render();
    },
    handle(events) {
      for (const e of events) {
        const at = positions[e.ball];
        if (!at) continue; // nothing drawn yet
        const f = feedbackFor(e, reduced), state = fxOf(e.ball);
        if (e.type === 'land') balls[e.ball].land(e.impact ?? 0);
        if (e.type === 'tick' || e.type === 'timeout' || e.type === 'nojump') continue; // the HUD shows these
        effects.spawn(f, at, EVENT_COLOR[e.type] ?? BALL_COLORS[e.ball % BALL_COLORS.length]);
        if (f.pulse) world.pulse(at.x + 2.5, -at.z, e.type === 'fast' ? 0.75 : 1); // green lit up too hard
        if (f.tint && !(e.type === 'reverse' && state.held)) { state.tint.set(f.tint); state.tintA = e.type === 'reverse' ? 0.165 : 0.22; } // one flash on entering a reverse zone, not one per tile
        state.flash = Math.max(state.flash, f.flash);
        state.shake = Math.max(state.shake, f.shake);
        if (f.streak) rush[e.ball] = Math.min(1, (rush[e.ball] ?? 0) + 0.15);
      }
    },
    setReducedMotion(on) { reduced = on; },
    resize,
  };
}
