import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Pass } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { TUNING } from '../sim/tuning';
import type { Game, SimEvent, Track } from '../sim/types';
import { createBallView, type BallView } from './ballView';
import { createWorld } from './world';

/** Which ball to follow, and where on the canvas (fractions 0..1, origin bottom-left). */
export interface View { ball: number; x: number; y: number; w: number; h: number }
export interface Renderer {
  setTrack(t: Track): void;
  draw(g: Game, alpha: number, views: View[]): void;
  handle(events: SimEvent[]): void;
  setReducedMotion(on: boolean): void;
  resize(): void;
}

const BALL_COLORS = [0x2ff3ff, 0xff2d95];
// Camera from mockup A1: just above and behind the ball, horizon about a third of the way down.
const CAM = { height: 1.6, back: 3.2, ahead: 8, lookY: -0.2, fov: 60, fovFast: 75, pull: 1 };

export function createRenderer(canvas: HTMLCanvasElement): Renderer {
  const gl = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x03010a);
  const camera = new THREE.PerspectiveCamera(CAM.fov, 1, 0.1, 1500);
  const world = createWorld(scene);
  const balls: BallView[] = [];
  const positions: THREE.Vector3[] = [];
  const rush: number[] = []; // smoothed 0..1 sense of speed, per ball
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
      camera.position.set(p.x * 0.7, CAM.height, p.z + CAM.back + CAM.pull * s);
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
    draw(g, alpha, v) {
      const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      views = v;
      g.balls.forEach((b, i) => {
        balls[i] ??= createBallView(scene, BALL_COLORS[i % BALL_COLORS.length]);
        const overHole = g.track.tileAt(b.x, b.z) === 'hole';
        positions[i] = balls[i].update(b, alpha, TUNING.radius, dt, overHole);
        const target = reduced ? 0 : Math.max(0, Math.min(1, (b.speed - TUNING.cruiseMax) / (TUNING.warpCap - TUNING.cruiseMax)));
        rush[i] = (rush[i] ?? 0) + (target - (rush[i] ?? 0)) * Math.min(1, dt * 4);
      });
      for (const ball of balls) ball.reflect(gl, scene);
      composer.render();
    },
    handle(events) {
      for (const e of events) if (e.type === 'land') balls[e.ball]?.land(e.impact ?? 0);
    },
    setReducedMotion(on) { reduced = on; },
    resize,
  };
}
