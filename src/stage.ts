import type { GameAudio } from './audio/audio';
import type { GameInput } from './input/input';
import { advance } from './loop';
import type { Renderer } from './render/renderer';
import { plainRun, type Run } from './run';
import { driverInput } from './sim/driver';
import { createGame, ended } from './sim/game';
import type { Tuning } from './sim/tuning';
import { DT, type Game, type SimEvent, type Track } from './sim/types';
import { difficultyNow } from './tracks/index';
import type { Hud } from './ui/hud';

/** The run on screen, moving in time: seen, heard and steered. It knows nothing of modes and menus. */
export interface Stage {
  /** A new run. `label` gives the text above the track. */
  start(run: Run, label: () => string): void;
  /** The same race over again, under the same label. */
  restart(run: Run): void;
  /** The run goes on after a pause. */
  resume(): void;
  /** Behind a menu: the computer on the first track, round and round. */
  backdrop(): void;
  /** Whether the run on screen has a ghost beside it. */
  ghostShown(): boolean;
  /** One frame of the browser. `look` is called once, after time is taken: it handles the keys outside a run, may start a run, and says what is on. */
  frame(now: number, look: () => 'playing' | 'menu' | 'covered'): void;
}
export interface StageDeps {
  renderer: Renderer;
  hud: Hud;
  audio: GameAudio;
  input: GameInput;
  T: Tuning;
  backdropTrack: Track;
  autopilot: boolean; // the computer steers the player's ball
  readout: HTMLElement | null; // where to show frame times
  /** The run on screen reached its end. */
  ended(game: Game): void;
}

export function createStage({ renderer, hud, audio, input, T, backdropTrack, autopilot, readout, ended: onEnd }: StageDeps): Stage {
  let run: Run, label: () => string, idle: boolean; // idle: the run is the backdrop
  let hintsShown = 0;
  let acc = 0, last = performance.now(), lastContact = 0;
  let jumpLocked = false; // the press that closed a menu (pad A) must not also spend a jump
  const times: number[] = [];
  let lastFrame = performance.now();

  function show(next: Run) { run = next; idle = false; hintsShown = 0; }
  function backdrop() {
    const game = createGame('practice', backdropTrack, 0, 1);
    show(plainRun(game, difficultyNow(game), T));
    idle = true;
    label = () => ''; // the dashboard is hidden behind a menu
  }
  backdrop();
  let shownTrack = backdropTrack;
  renderer.setTrack(shownTrack);

  /** Two balls pressed together report contact every tick: let one through at a time. */
  function calm(events: SimEvent[]): SimEvent[] {
    return events.filter(e => {
      if (e.type !== 'contact') return true;
      const now = performance.now();
      if (now - lastContact < 150) return false;
      lastContact = now;
      return true;
    });
  }

  function play(steps: number) {
    const { game } = run, { hints, checkpoints } = game.track;
    const controls = autopilot ? driverInput(game, 0, T) : input.read();
    if (!controls.jump) jumpLocked = false;
    if (jumpLocked) controls.jump = false;
    for (let n = 0; n < steps && !ended(game.phase); n++) {
      run.step(controls);
      const events = calm(game.events);
      renderer.handle(events);
      audio.handle(events, game);
      if (events.some(e => e.type === 'nojump' && e.ball === 0)) hud.noJump();
      if (events.some(e => e.type === 'checkpoint')) hud.hint(`Checkpoint  +${checkpoints[game.nextCheck - 1].seconds} s  +2 jumps`);
      while (hintsShown < hints.length && game.balls[0].z >= hints[hintsShown].row) hud.hint(hints[hintsShown++].text);
      if (ended(game.phase)) onEnd(game);
    }
    audio.frame(game, T, run.level);
  }
  function drive(steps: number) {
    for (let n = 0; n < steps; n++) {
      run.step(driverInput(run.game, 0, T));
      renderer.handle(run.game.events.filter(e => e.type === 'land'));
      if (ended(run.game.phase)) backdrop();
    }
  }
  function time(now: number) {
    if (readout) {
      times.push(now - lastFrame);
      if (times.length > 600) times.shift();
      if (times.length % 30 === 0) {
        const sorted = [...times].sort((a, b) => a - b);
        readout.textContent = `frame ms: median ${sorted[sorted.length >> 1].toFixed(1)}  worst ${sorted[sorted.length - 1].toFixed(1)}  (last ${times.length})`;
      }
    }
    lastFrame = now;
  }

  return {
    start(next, text) { show(next); label = text; acc = 0; jumpLocked = true; }, // on a whole tick
    restart: show,
    resume() { jumpLocked = true; },
    backdrop,
    ghostShown: () => !!run.ghost,
    frame(now, look) {
      const r = advance(acc, (now - last) / 1000);
      acc = r.acc; last = now;
      const on = look();
      if (on === 'covered') return; // a page covers the game and has its own backdrop: nothing to step or draw
      const moving = on === 'playing' || idle;
      if (on === 'playing') play(r.steps); else if (idle) drive(r.steps);

      const { game, ghost } = run;
      if (game.track !== shownTrack) { shownTrack = game.track; renderer.setTrack(shownTrack); }
      renderer.draw(game, moving ? acc / DT : 1, [{ ball: 0, x: 0, y: 0, w: 1, h: 1 }], ghost); // a scene that is not being stepped is drawn at its last tick, or it jitters
      hud.update(game, T, label(), ghost?.z);
      time(now);
    },
  };
}
