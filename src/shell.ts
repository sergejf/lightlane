import { initialApp, transition, type Action, type AppState } from './app';
import { createAudio } from './audio/audio';
import { createInput } from './input/input';
import { advance } from './loop';
import { createRenderer } from './render/renderer';
import type { Params } from './params';
import { loadSave, nextOpponent, storeSave } from './save';
import { createBot, driverInput, LEVELS } from './sim/driver';
import { createGame, matchWinner, nextArcade, stepGame } from './sim/game';
import { parseTrack } from './sim/track';
import { TUNING } from './sim/tuning';
import { DT, type Game, type SimEvent } from './sim/types';
import { ENDURANCE } from './tracks/endurance';
import { studyTrack } from './tracks/study';
import { difficultyNow, TRACKS } from './tracks/index';
import { createHud } from './ui/hud';
import { createScreens, type ScreenView } from './ui/screens';
import { mountTuningPanel } from './ui/tuningPanel';

const storage = (): Storage | null => {
  try { return window.localStorage; } catch { return null; } // blocked in some privacy modes
};

/** The game proper: menus, modes, HUD and saving around the sim. */
export function startApp(canvas: HTMLCanvasElement, ui: HTMLElement, params: Params): void {
  const T = TUNING;
  const tracks = TRACKS.map(parseTrack);
  if (params.study) tracks[0] = parseTrack(studyTrack(params.study, params.seed)); // a study session: nothing is saved
  const endurance = parseTrack(ENDURANCE);
  const input = createInput(window);
  const renderer = createRenderer(canvas);
  const audio = createAudio();
  const hud = createHud(ui);
  const screens = createScreens(ui, () => audio.blip('move'));
  const save = loadSave(storage());
  const persist = () => { if (!params.study) storeSave(storage(), save); };

  let state: AppState = initialApp();
  let game: Game = attract(); // what is on screen: the run in progress, or the backdrop behind a menu
  let shownTrack = game.track;
  let totals: [number, number] = [0, 0];
  let matchLevel = 3, opponent = driverInput; // match: the computer's level for this match, and its driver for this round
  let newRecord = false;
  let hintsShown = 0;
  let bestAtStart = 0, bestBefore = 0; // endurance: the distance to beat in this run (bestAtStart is cleared once beaten)
  let acc = 0, last = performance.now(), lastContact = 0;
  let jumpLocked = false; // the press that closed a menu (pad A) must not also spend a jump

  renderer.setTrack(game.track);
  window.addEventListener('resize', () => renderer.resize());
  window.addEventListener('keydown', () => audio.start(), { once: true });
  window.addEventListener('pointerdown', () => audio.start(), { once: true });
  // a hidden or unfocused game must not keep running
  window.addEventListener('blur', () => dispatch({ type: 'pause' }));
  document.addEventListener('visibilitychange', () => { if (document.hidden) dispatch({ type: 'pause' }); });
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  motion.addEventListener('change', applySettings);

  /** Behind the menus: the first track, driven by the computer. */
  function attract(): Game {
    return createGame('practice', tracks[0], 0, 1);
  }

  function applySettings() {
    const reduced = save.reducedMotion ?? motion.matches;
    renderer.setReducedMotion(reduced);
    document.body.classList.toggle('reduced', reduced);
    audio.setVolume(save.volume);
    audio.setMuted(save.muted);
    audio.setMusic(save.music);
  }

  const seconds = (t: number) => `${t.toFixed(2)} s`;
  const trackLabel = (i: number) => `${i + 1}. ${tracks[i].name}`;
  const hudLabel = () => (game.mode === 'endurance' ? `Endurance  ·  best ${save.bestDistance} m` : trackLabel(game.trackIndex));

  /** Endurance: a best distance counts even if the run is abandoned from the pause menu. */
  function keepDistance() {
    if (game.mode === 'endurance' && game.score > save.bestDistance) { save.bestDistance = game.score; persist(); }
  }

  function dispatch(a: Action) {
    const prev = state;
    if (a.type === 'quit') keepDistance();
    state = transition(state, a);
    if (state === prev) return;
    if (a.type !== 'pause' && a.type !== 'phase') audio.blip('confirm');

    if (state.screen === 'playing' && prev.screen !== 'paused') {
      if (state.mode === 'endurance') {
        game = createGame('endurance', endurance, 0, 1);
        bestAtStart = bestBefore = save.bestDistance;
      } else if (state.mode === 'arcade') {
        game = (prev.screen === 'trackDone' && nextArcade(game, tracks)) || createGame('arcade', tracks[0], 0, 1);
        save.reached = Math.max(save.reached, game.trackIndex);
        persist();
      } else {
        if (state.mode === 'match' && state.round === 0) { totals = [0, 0]; matchLevel = save.opponent; }
        opponent = createBot(LEVELS[matchLevel - 1], state.track * 3 + state.round + 1); // seeded: its slips differ per round but repeat
        game = createGame(state.mode, tracks[state.track], state.track, state.mode === 'match' ? 2 : 1);
      }
      hintsShown = 0;
      acc = 0;
    }
    if (state.screen === 'matchResult' && prev.screen !== 'matchResult') { save.opponent = nextOpponent(matchLevel, matchWinner(totals)); persist(); }
    if (state.screen === 'title' && prev.screen !== 'title') game = attract();
    const playing = state.screen === 'playing';
    if (playing) jumpLocked = true;
    audio.setMenu(!playing && state.screen !== 'paused');
    hud.show(playing || state.screen === 'paused');
    screens.show(viewFor());
  }

  /** The track just ended: remember what there is to remember, then let the flow move on. */
  function trackEnded() {
    const b = game.balls[0];
    newRecord = false;
    if (game.mode === 'endurance') {
      if (game.score > bestBefore) { save.bestDistance = Math.max(save.bestDistance, game.score); newRecord = true; }
    } else if (game.mode === 'arcade') {
      if (game.score > save.bestScore) { save.bestScore = Math.round(game.score); newRecord = true; }
    } else if (game.mode === 'practice') {
      const best = save.bestTimes[game.trackIndex];
      if (game.phase === 'finished' && (best === undefined || b.finishTime! < best)) { save.bestTimes[game.trackIndex] = b.finishTime!; newRecord = true; }
    } else {
      totals = [totals[0] + (b.finishTime ?? 99), totals[1] + (game.balls[1].finishTime ?? 99)];
    }
    persist();
    if (newRecord) audio.blip('record');
    dispatch({ type: 'phase', phase: game.phase, last: game.trackIndex === tracks.length - 1 });
  }

  const cycle = <V>(values: V[], current: V): V => values[(values.indexOf(current) + 1) % values.length];
  /** Settings shown on the title and pause screens. Each button changes one thing and redraws the menu. */
  function settings(first: number): ScreenView['buttons'] {
    const again = (focus: number, change: () => void) => () => {
      change(); persist(); applySettings();
      const view = viewFor();
      if (view) screens.show({ ...view, focus });
    };
    return [
      { label: `Music: ${save.music ? 'on' : 'off'}`, onPress: again(first, () => { save.music = !save.music; }) },
      { label: `Volume: ${Math.round(save.volume * 100)}%`, onPress: again(first + 1, () => { save.volume = cycle([0, 0.2, 0.4, 0.6, 0.8, 1], Math.round(save.volume * 5) / 5); }) },
      { label: `Reduced motion: ${save.reducedMotion === null ? 'system' : save.reducedMotion ? 'on' : 'off'}`, onPress: again(first + 2, () => { save.reducedMotion = cycle([null, true, false], save.reducedMotion); }) },
    ];
  }

  function trackButtons(): ScreenView['buttons'] {
    const open = tracks.slice(0, save.reached + 1).map((_, i) => {
      const best = save.bestTimes[i];
      return { label: `${trackLabel(i)}${best ? `  ·  ${seconds(best)}` : ''}`, onPress: () => dispatch({ type: 'pick', track: i }) };
    });
    return [...open, { label: 'Back', onPress: () => dispatch({ type: 'quit' }) }];
  }

  function viewFor(): ScreenView | null {
    const go = { label: 'Continue', onPress: () => dispatch({ type: 'continue' }) };
    const b = game.balls[0];
    switch (state.screen) {
      case 'playing': return null;
      case 'title': return {
        title: 'LIGHTLANE', big: true,
        lines: [
          save.bestScore || save.bestDistance ? `Best score ${save.bestScore}  ·  Best endurance ${save.bestDistance} m` : 'Race the clock down a track of light',
          '↑ ↓ speed   ← → steer   Space jump   Esc pause',
        ],
        buttons: [
          { label: 'Arcade', onPress: () => dispatch({ type: 'arcade' }) },
          { label: 'Endurance', onPress: () => dispatch({ type: 'endurance' }) },
          { label: 'Practice', onPress: () => dispatch({ type: 'practice' }) },
          { label: 'Match against the computer', onPress: () => dispatch({ type: 'match' }) },
          ...settings(4),
        ],
      };
      case 'select': return { title: 'PRACTICE', lines: ['Tracks you have reached in arcade. R restarts a track.'], buttons: trackButtons() };
      case 'matchPick': return {
        title: 'MATCH',
        buttons: [...trackButtons(), {
          label: `Computer level: ${save.opponent} of 5 (press to change)`,
          onPress: () => {
            save.opponent = save.opponent % 5 + 1; persist();
            const view = viewFor();
            if (view) screens.show({ ...view, focus: view.buttons.length - 1 });
          },
        }],
        lines: [`Pick track ${state.picks.length + 1} of 3`, 'The computer gets a level harder when you win a match and a level easier when you lose.', ...(state.picks.length ? [`Chosen: ${state.picks.map(trackLabel).join(', ')}`] : [])],
      };
      case 'paused': return {
        title: 'PAUSED',
        buttons: [{ label: 'Resume', onPress: () => dispatch({ type: 'resume' }) }, ...settings(1), { label: 'Quit to title', onPress: () => dispatch({ type: 'quit' }) }],
      };
      case 'trackDone': {
        const record = newRecord ? ['New record!'] : [];
        if (game.mode === 'arcade') return {
          title: 'TRACK COMPLETE',
          lines: [trackLabel(game.trackIndex), `Time left ${seconds(game.clock)}  ·  Jumps left ${b.jumpsLeft}`, `Score ${Math.round(game.score)}`],
          buttons: [go],
        };
        if (game.mode === 'practice') return {
          title: game.phase === 'finished' ? 'TRACK COMPLETE' : "TIME'S UP",
          lines: [trackLabel(game.trackIndex), ...(game.phase === 'finished' ? [`Your time ${seconds(b.finishTime!)}`] : []), ...record],
          buttons: [go],
        };
        return {
          title: `ROUND ${state.round + 1} OF 3`,
          lines: [trackLabel(game.trackIndex), `You ${seconds(b.finishTime ?? 99)}  ·  Computer ${seconds(game.balls[1].finishTime ?? 99)}`, `Totals: you ${seconds(totals[0])}  ·  computer ${seconds(totals[1])}`],
          buttons: [go],
        };
      }
      case 'runOver': if (game.mode === 'endurance') return {
        title: game.clock <= 0 ? 'OUT OF TIME' : 'FALLEN',
        lines: [`You got ${game.score} m`, newRecord ? 'New best distance!' : `Best ${save.bestDistance} m`, 'One fall ends an endurance run. Each checkpoint adds time.'],
        buttons: [go],
      }; else return {
        title: 'OUT OF TIME',
        lines: [`You reached ${trackLabel(game.trackIndex)}`, `Score ${Math.round(game.score)}`, newRecord ? 'New best score!' : `Best ${save.bestScore}`],
        buttons: [go],
      };
      case 'win': if (game.mode === 'endurance') return {
        title: 'END OF THE LINE',
        lines: [`All ${game.score} m in ${seconds(game.elapsed)}`, 'Nobody gets further than this.'],
        buttons: [go],
      }; else return {
        title: 'ALL TRACKS COMPLETE',
        lines: [`Final score ${Math.round(game.score)}`, newRecord ? 'New best score!' : `Best ${save.bestScore}`],
        buttons: [go],
      };
      case 'matchResult': {
        const w = matchWinner(totals);
        return {
          title: w === 0 ? 'YOU WIN' : w === 1 ? 'THE COMPUTER WINS' : 'A TIE',
          lines: [`You ${seconds(totals[0])}  ·  Computer ${seconds(totals[1])}`, `Computer level ${matchLevel} of 5. Next match: level ${save.opponent}.`],
          buttons: [go],
        };
      }
    }
  }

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

  function frame(now: number) {
    const r = advance(acc, (now - last) / 1000);
    acc = r.acc; last = now;
    let stepped = false; // a scene that is not being stepped is drawn at its last tick, or it jitters

    // keys that work outside the sim
    if (input.pressed('Escape') || input.pressed('Pad9')) dispatch({ type: state.screen === 'paused' ? 'resume' : 'pause' });
    if (input.pressed('KeyM')) { save.muted = !save.muted; persist(); applySettings(); }
    if (input.pressed('KeyN')) { save.music = !save.music; persist(); applySettings(); }
    const restart = input.pressed('KeyR');
    if (screens.open) { // gamepad in menus
      if (input.pressed('Pad12') || input.pressed('Pad14')) screens.move(-1);
      if (input.pressed('Pad13') || input.pressed('Pad15')) screens.move(1);
      if (input.pressed('Pad0')) screens.press();
    }

    if (state.screen === 'playing') {
      if (restart && game.mode === 'practice') { game = createGame('practice', game.track, game.trackIndex, 1); hintsShown = 0; audio.setMenu(false); } // setMenu also lifts the muffling a fall left on the music
      const controls = params.autopilot ? driverInput(game, 0, T) : input.read();
      if (!controls.jump) jumpLocked = false;
      if (jumpLocked) controls.jump = false;
      stepped = true;
      for (let n = 0; n < r.steps && state.screen === 'playing'; n++) {
        stepGame(game, game.balls.length > 1 ? [controls, opponent(game, 1, T)] : [controls], T);
        const events = calm(game.events);
        renderer.handle(events);
        audio.handle(events, game);
        if (events.some(e => e.type === 'checkpoint')) keepDistance(); // closing the tab mid-run loses at most 250 m
        if (events.some(e => e.type === 'checkpoint')) hud.hint(`Checkpoint  +${game.track.checkpoints[game.nextCheck - 1].seconds} s  +2 jumps`);
        if (game.mode === 'endurance' && bestAtStart > 0 && game.score > bestAtStart) { hud.hint('New best distance'); bestAtStart = 0; }
        const hints = game.track.hints;
        while (hintsShown < hints.length && game.balls[0].z >= hints[hintsShown].row) hud.hint(hints[hintsShown++].text);
        if (game.phase === 'finished' || game.phase === 'over') trackEnded();
      }
      audio.frame(game, T, difficultyNow(game));
    } else if (state.screen !== 'paused' && game.mode === 'practice' && state.screen !== 'trackDone') {
      // backdrop: the computer drives the first track round and round
      stepped = true;
      for (let n = 0; n < r.steps; n++) {
        stepGame(game, [driverInput(game, 0, T)], T);
        renderer.handle(game.events.filter(e => e.type === 'land'));
        if (game.phase !== 'ready' && game.phase !== 'running') game = attract();
      }
    }

    if (game.track !== shownTrack) { shownTrack = game.track; renderer.setTrack(shownTrack); }
    renderer.draw(game, stepped ? acc / DT : 1, [{ ball: 0, x: 0, y: 0, w: 1, h: 1 }]);
    hud.update(game, T, hudLabel());
    if (fps) {
      times.push(now - lastFrame);
      if (times.length > 600) times.shift();
      if (times.length % 30 === 0) {
        const sorted = [...times].sort((a, b) => a - b);
        fps.textContent = `frame ms: median ${sorted[sorted.length >> 1].toFixed(1)}  worst ${sorted[sorted.length - 1].toFixed(1)}  (last ${times.length})`;
      }
    }
    lastFrame = now;
    requestAnimationFrame(frame);
  }

  // review and tuning switches (see README)
  const times: number[] = [];
  let lastFrame = performance.now();
  let fps: HTMLElement | null = null;
  if (params.fps) {
    fps = document.createElement('div');
    fps.className = 'readout';
    ui.append(fps);
  }
  if (params.tune) mountTuningPanel(ui, T);

  applySettings();
  screens.show(viewFor());
  if (params.mode === 'endurance') dispatch({ type: 'endurance' });
  else if (params.mode === 'arcade') {
    dispatch({ type: 'arcade' });
    if (params.track > 0) { // jump straight to a later track with a fresh clock
      state = { ...state, track: params.track };
      game = createGame('arcade', tracks[params.track], params.track, 1);
    }
  } else if (params.mode === 'practice') {
    dispatch({ type: 'practice' });
    dispatch({ type: 'pick', track: params.track });
  } else if (params.mode === 'match') {
    dispatch({ type: 'match' });
    for (let k = 0; k < 3; k++) dispatch({ type: 'pick', track: (params.track + k) % tracks.length });
  }
  requestAnimationFrame(frame);
}
