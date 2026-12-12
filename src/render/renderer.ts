import * as THREE from 'three';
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
// Camera from mockup A1: just above and behind the ball, horizon a third of the way down.
const CAM = { height: 1.6, back: 3.2, ahead: 8, fov: 60 };

export function createRenderer(canvas: HTMLCanvasElement): Renderer {
  const gl = new THREE.WebGLRenderer({ canvas, antialias: true });
  gl.setScissorTest(true);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x03010a);
  const camera = new THREE.PerspectiveCamera(CAM.fov, 1, 0.1, 400);
  const world = createWorld(scene);
  const balls: BallView[] = [];
  const positions: THREE.Vector3[] = [];

  const resize = () => {
    gl.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    gl.setSize(window.innerWidth, window.innerHeight, false);
  };
  resize();

  return {
    setTrack: t => world.setTrack(t),
    draw(g, alpha, views) {
      g.balls.forEach((b, i) => {
        balls[i] ??= createBallView(scene, BALL_COLORS[i % BALL_COLORS.length]);
        positions[i] = balls[i].update(b, alpha, TUNING.radius).clone();
      });
      const size = gl.getSize(new THREE.Vector2());
      for (const v of views) {
        const p = positions[v.ball];
        camera.aspect = (v.w * size.x) / (v.h * size.y);
        camera.updateProjectionMatrix();
        camera.position.set(p.x * 0.7, CAM.height, p.z + CAM.back);
        camera.lookAt(p.x * 0.5, 0.2, p.z - CAM.ahead);
        gl.setViewport(v.x * size.x, v.y * size.y, v.w * size.x, v.h * size.y);
        gl.setScissor(v.x * size.x, v.y * size.y, v.w * size.x, v.h * size.y);
        gl.render(scene, camera);
      }
    },
    handle() {},
    setReducedMotion() {},
    resize,
  };
}
