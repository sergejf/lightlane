import './ui/ui.css';
import { createAudio } from './audio/audio';
import { createInput } from './input/input';
import { advance } from './loop';
import { createRenderer } from './render/renderer';
import { createGame, stepGame } from './sim/game';
import { parseTrack } from './sim/track';
import { TUNING } from './sim/tuning';
import { DT } from './sim/types';
import { slice } from './tracks/slice';
import { mountTuningPanel } from './ui/tuningPanel';

const canvas = document.getElementById('game') as HTMLCanvasElement;
const ui = document.getElementById('ui') as HTMLElement;
const input = createInput(window);
const renderer = createRenderer(canvas);
const audio = createAudio();
audio.setMenu(false);
window.addEventListener('keydown', () => audio.start(), { once: true });
let muted = false;
const track = parseTrack(slice);
renderer.setTrack(track);
window.addEventListener('resize', () => renderer.resize());

const readout = document.createElement('div');
readout.className = 'readout';
ui.append(readout);
if (new URLSearchParams(location.search).has('tune')) mountTuningPanel(ui, TUNING);

let game = createGame('arcade', track, 0, 1);
let acc = 0, last = performance.now();

function frame(now: number) {
  const r = advance(acc, (now - last) / 1000);
  acc = r.acc; last = now;
  if (input.pressed('KeyR')) game = createGame('arcade', track, 0, 1);
  const controls = input.read();
  for (let n = 0; n < r.steps; n++) {
    stepGame(game, [controls], TUNING);
    renderer.handle(game.events);
    audio.handle(game.events, game);
  }
  audio.frame(game, TUNING);
  if (input.pressed('KeyM')) audio.setMuted((muted = !muted));
  renderer.draw(game, acc / DT, [{ ball: 0, x: 0, y: 0, w: 1, h: 1 }]);
  const b = game.balls[0];
  readout.textContent = `speed ${b.speed.toFixed(1)}  time ${game.clock.toFixed(2)}  jumps ${b.jumpsLeft}  score ${Math.round(game.score)}  ${game.phase}  (R restarts)`;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
