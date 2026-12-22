import { effects, initialApp, transition, type Action, type AppState, type Effect, type Screen } from './app';
import { createAudio } from './audio/audio';
import { createInput } from './input/input';
import { createRenderer } from './render/renderer';
import { postable, type Params } from './params';
import { track } from './online/analytics';
import { createApi } from './online/api';
import { holdKey, loadKey, newKey, settleKey, storeKey } from './online/identity';
import { createMatch } from './modes/match';
import type { ModePlay } from './modes/mode';
import { createRace } from './modes/race';
import { createTutorial } from './modes/tutorial';
import { loadSave, storeSave } from './save';
import { parseTrack } from './sim/track';
import { playsSmall } from './smallScreen';
import { TUNING } from './sim/tuning';
import type { Game } from './sim/types';
import { createStage } from './stage';
import { TRACKS } from './tracks/index';
import { celebrate } from './ui/celebrate';
import { createHud } from './ui/hud';
import { createScreens, type ScreenView } from './ui/screens';
import { createMatchScreen } from './ui/matchScreen';
import { createMineScreen } from './ui/mineScreen';
import { createMenus } from './ui/menus';
import { createTracksScreen } from './ui/tracksScreen';
import { mountTuningPanel } from './ui/tuningPanel';

const storage = (): Storage | null => {
  try { return window.localStorage; } catch { return null; } // blocked in some privacy modes
};

/** The game proper: menus, modes, HUD and saving around the sim. */
export function startApp(canvas: HTMLCanvasElement, ui: HTMLElement, params: Params): void {
  track('$pageview', { $current_url: location.pathname, challenge: params.by > 0, small: playsSmall(window) });
  const T = TUNING;
  const tracks = TRACKS.map(parseTrack);
  const input = createInput(window);
  const renderer = createRenderer(canvas);
  const audio = createAudio();
  const hud = createHud(ui);
  const screens = createScreens(ui, () => audio.blip('move'));
  const save = loadSave(storage());
  const persist = () => storeSave(storage(), save);
  const random = (n: number) => crypto.getRandomValues(new Uint8Array(n));
  let key = loadKey(storage(), random);
  const api = createApi((input, init) => fetch(input, init), () => key);
  const whoIs = (other: string) => createApi((input, init) => fetch(input, init), () => other).me();
  // a key replacement whose answer was lost: learn which key the server knows, and start again as that player if it is the new one
  void settleKey(storage(), key, async held => (await whoIs(held)).player !== null).then(k => { if (k !== key) location.reload(); });

  const menus = createMenus({ save, persist, renderer, audio, dispatch, redraw });
  const tracksScreen = createTracksScreen(ui, api, {
    prepare: (t, ghost, best) => race.prepare(t.id, ghost, best),
    back: () => dispatch({ type: 'quit' }),
    move: () => audio.blip('move'),
    reduced: menus.reduced,
    mine: () => dispatch({ type: 'mine' }),
  });
  const mineScreen = createMineScreen(ui, api, {
    back: () => dispatch({ type: 'quit' }),
    test: (id, best) => race.prepare(id, false, best),
    move: () => audio.blip('move'),
    reduced: menus.reduced,
    preview: tune => audio.preview(tune),
    cheer: text => cheer('record', text),
    keys: {
      key: () => key,
      check: whoIs,
      // another player on this browser: everything the page knows belongs to the old one, so it starts again
      use: other => storeKey(storage(), other) && (location.reload(), true),
      async replace() {
        const next = newKey(random);
        // kept aside before it is sent: if the answer is lost on the way back, the next visit finds out which key the server knows
        if (!holdKey(storage(), next)) throw new Error('unkept');
        try { await api.replaceKey(next); } catch (e) {
          if ((e as Error).message !== 'down') holdKey(storage(), null); // the server said no: the old key stands
          throw e;
        }
        key = next; // the server knows only the new one now
        const kept = storeKey(storage(), next);
        if (kept) holdKey(storage(), null);
        return { key: next, kept };
      },
    },
  });

  let state: AppState = initialApp();
  const readout = params.fps ? document.createElement('div') : null; // frame times
  const stage = createStage({ renderer, hud, audio, input, T, backdropTrack: tracks[0], autopilot: params.autopilot, readout, ended: trackEnded });

  window.addEventListener('resize', () => renderer.resize());
  window.addEventListener('keydown', () => audio.start(), { once: true });
  window.addEventListener('pointerdown', () => audio.start(), { once: true });
  // a hidden or unfocused game must not keep running
  window.addEventListener('blur', () => dispatch({ type: 'pause' }));
  document.addEventListener('visibilitychange', () => { if (document.hidden) dispatch({ type: 'pause' }); });

  const cheer = (kind: 'best' | 'top10' | 'record', text?: string) => { celebrate(ui, kind, menus.reduced(), text); audio.blip(kind); };
  const tutorial = createTutorial({ tracks, T, save, persist, dispatch, recordSound: () => audio.blip('record') });
  const match = createMatch({ tracks, T, api, save, persist, dispatch, cheerWin: () => cheer('record', 'YOU WIN'), roundWonSound: () => audio.blip('best') });
  const race = createRace({
    ui, T, api, posting: postable(params, import.meta.env.DEV), link: { t: params.t, by: params.by }, dispatch, redraw,
    onResult: () => state.screen === 'raceDone', ghostShown: stage.ghostShown, hint: text => hud.hint(text), cheer, dared: d => tracksScreen.dare(d),
  });
  const modes: Record<AppState['mode'], ModePlay> = { arcade: tutorial, match, race };
  const matchScreen = createMatchScreen(ui, tracks.map(t => ({ name: t.name, rows: t.finishZ - t.startZ })), {
    start: async picks => { await match.load(picks); dispatch({ type: 'picks', tracks: picks }); },
    online: (band, list) => api.tracks(band, list, 0),
    back: () => dispatch({ type: 'quit' }),
    move: () => audio.blip('move'),
    reduced: menus.reduced,
    rival: match.rival,
    setRival: match.setRival,
    record: match.record,
    wished: () => api.me().then(m => m.wish),
    wish: () => api.wish(),
  });

  /** The screens that cover the game: they draw themselves and take their own keys. */
  interface Page { screen: { close(): void; key(code: string): boolean; readonly isOpen: boolean }; open(): void }
  const pages = {
    // opened on the track just raced, or on the one the link names
    online: { screen: tracksScreen, open: () => tracksScreen.open(race.publicTrack() ?? (params.t || undefined)) },
    mine: { screen: mineScreen, open: () => mineScreen.open() },
    matchPick: { screen: matchScreen, open: () => matchScreen.open() },
  } satisfies Partial<Record<Screen, Page>>;
  const isPage = (s: Screen): s is keyof typeof pages => s in pages;

  const mode = () => modes[state.mode];
  const label = () => mode().label(state);
  const act: Record<Effect, () => void> = {
    screenView: () => track('screen', { screen: state.screen, mode: state.mode }),
    newMatch() {}, // the match sees it by itself, from the round
    newRun: () => stage.start(mode().newRun(state), label),
    nextTrack: () => stage.start(tutorial.next(), label),
    matchOver: match.over,
    menuBackdrop: stage.backdrop,
  };

  function dispatch(a: Action) {
    const prev = state;
    state = transition(state, a);
    if (state === prev) return;
    if (a.type !== 'pause' && a.type !== 'phase') audio.blip('confirm');
    for (const e of effects(prev, state)) act[e]();
    const playing = state.screen === 'playing';
    if (playing && prev.screen === 'paused') stage.resume();
    audio.setMenu(!playing && state.screen !== 'paused');
    hud.show(playing || state.screen === 'paused');
    screens.show(viewFor());
    if (state.screen !== 'raceDone') race.closeVote();
    for (const [name, page] of Object.entries(pages)) if (name === state.screen) page.open(); else page.screen.close();
  }

  /** The track just ended: remember what there is to remember, then let the flow move on. */
  function trackEnded(game: Game) {
    mode().ended();
    persist();
    dispatch({ type: 'phase', phase: game.phase, last: game.trackIndex === tracks.length - 1 });
  }

  /** Draws the menu again, if there is one, with these changes to it. */
  function redraw(change?: Partial<ScreenView>) { const view = viewFor(); if (view) screens.show({ ...view, ...change }); }

  function viewFor(): ScreenView | null {
    const { screen } = state;
    if (screen === 'playing' || isPage(screen)) return null;
    if (screen === 'title') return menus.title();
    return screen === 'paused' ? menus.paused(state) : mode().view(state);
  }

  const PAD_KEYS = [['Pad12', 'ArrowUp'], ['Pad13', 'ArrowDown'], ['Pad14', 'ArrowLeft'], ['Pad15', 'ArrowRight'], ['Pad0', 'Enter'], ['Pad2', 'KeyG', 'Space'], ['Pad3', 'Tab'], ['Pad4', 'Backspace'], ['Pad1', 'Escape'], ['Pad9', 'Escape']]; // each screen takes the keys it knows
  /** The keys that work outside a run, and what is on after them. */
  function look() {
    const page = Object.values(pages).find(p => p.screen.isOpen)?.screen;
    if (page) { // only the gamepad to pass on
      for (const [pad, ...codes] of PAD_KEYS) if (input.pressed(pad)) codes.forEach(code => page.key(code));
      return 'covered';
    }
    if (input.pressed('Escape') || input.pressed('Pad9')) dispatch({ type: state.screen === 'paused' ? 'resume' : 'pause' });
    if (input.pressed('KeyM')) menus.toggle('muted');
    if (input.pressed('KeyN')) menus.toggle('music');
    const restart = input.pressed('KeyR'); // asked every time: a press in a menu must not wait for the next race
    if (screens.open) { // gamepad in menus
      if (input.pressed('Pad12') || input.pressed('Pad14')) screens.move(-1);
      if (input.pressed('Pad13') || input.pressed('Pad15')) screens.move(1);
      if (input.pressed('Pad0')) screens.press();
    }
    if (state.screen !== 'playing') return 'menu';
    if (restart && mode().canRestart) { stage.restart(mode().newRun(state)); audio.setMenu(false); } // setMenu also lifts the muffling a fall left on the music
    return 'playing';
  }
  function frame(now: number) {
    stage.frame(now, look);
    requestAnimationFrame(frame);
  }

  // review and tuning switches (see README)
  if (readout) { readout.className = 'readout'; ui.append(readout); } // after the pages, or they would cover it
  if (params.tune) mountTuningPanel(ui, T);

  menus.apply();
  screens.show(viewFor());
  if (params.mode === 'race' || params.t) {
    dispatch({ type: 'race' });
    if (params.mode === 'race' && params.t) race.prepare(params.t, false, null).then(begin => begin(), () => {}); // on failure the tracks screen is already there, saying so
  }
  else if (params.mode === 'arcade') {
    dispatch({ type: 'arcade' });
    if (params.track > 0) { // jump straight to a later track with a fresh clock
      state = { ...state, track: params.track };
      stage.start(tutorial.startAt(params.track), label);
    }
  } else if (params.mode === 'match') {
    dispatch({ type: 'match' });
    dispatch({ type: 'picks', tracks: [0, 1, 2].map(k => (params.track + k) % tracks.length) });
  }
  requestAnimationFrame(frame);
}
