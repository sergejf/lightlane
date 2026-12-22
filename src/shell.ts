import { effects, initialApp, raceHome, transition, type Action, type AppState, type Effect, type Screen } from './app';
import { createAudio } from './audio/audio';
import { createInput } from './input/input';
import { advance } from './loop';
import { createRenderer } from './render/renderer';
import { postable, type Params } from './params';
import { track } from './online/analytics';
import { createApi, type Posted, type Result, type TrackLoad } from './online/api';
import { bragLine, challengeText, dareOutcome, type Dare } from './online/challenge';
import { better, shown, testLine } from './online/format';
import { countryFromLanguage } from './online/countries';
import { createGhost, type Ghost } from './online/ghost';
import { holdKey, loadKey, newKey, settleKey, storeKey } from './online/identity';
import { RIVALS } from './rivals';
import { loadSave, storeSave, soundHint } from './save';
import { createBot, driverInput, LEVELS } from './sim/driver';
import { createGame, ended, matchWinner, nextArcade, raceResult, roundWinner, stepGame } from './sim/game';
import { createRecorder, encodeReplay, quantise } from './sim/replay';
import { parseTrack } from './sim/track';
import { playsSmall } from './smallScreen';
import { TUNING } from './sim/tuning';
import { DT, type Game, type SimEvent, type Track } from './sim/types';
import { difficultyNow, TRACKS } from './tracks/index';
import { celebrate } from './ui/celebrate';
import { createHud } from './ui/hud';
import { askName } from './ui/nameBox';
import { createScreens, type ScreenView } from './ui/screens';
import { createMatchScreen, ONLINE } from './ui/matchScreen';
import { createMineScreen } from './ui/mineScreen';
import { voteBox } from './ui/voteBox';
import { limitText } from './online/refusals';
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

  /** The online race in hand: its track, the inputs being recorded, and what the server said about the run. */
  interface Race {
    load: TrackLoad; track: Track; rows: number; // rows = the track's length
    best: Result | null; // this player's best on the track, as far as this browser knows
    recorder: ReturnType<typeof createRecorder>;
    falls: number[]; // the rows where the ball fell in this run, for the track's statistics
    record: Uint8Array | null; ghost: Ghost | null; // the record's replay, when racing against it, and the ball it drives
    mine: Result | null; posted: Posted | null; status: string; // after the run: its result, the server's answer, and the line that says how posting went
  }
  let race: Race | null = null;
  let dare: (Dare & { track: number }) | null = null; // the challenge the link came with, once the server has named its sender's result
  let copiedFor: Race | null = null; // the race whose challenge was just copied: its button says so
  let voting: { close(): void } | null = null; // the two questions under a race result
  const reducedNow = () => save.reducedMotion ?? motion.matches;
  const tracksScreen = createTracksScreen(ui, api, {
    prepare: (t, ghost, best) => prepareRace(t.id, ghost, best),
    back: () => dispatch({ type: 'quit' }),
    move: () => audio.blip('move'),
    reduced: reducedNow,
    mine: () => dispatch({ type: 'mine' }),
  });
  const mineScreen = createMineScreen(ui, api, {
    back: () => dispatch({ type: 'quit' }),
    test: (id, best) => prepareRace(id, false, best),
    move: () => audio.blip('move'),
    reduced: reducedNow,
    preview: tune => audio.preview(tune),
    cheer: text => { celebrate(ui, 'record', reducedNow(), text); audio.blip('record'); },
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
  const TUNE_LEVEL = [0.17, 0.5, 0.83]; // a difficulty in the middle of each band, which is how the music picks its tune

  let state: AppState = initialApp();
  let game: Game = attract(); // what is on screen: the run in progress, or the backdrop behind a menu
  let shownTrack = game.track;
  let totals: [number, number] = [0, 0];
  let rounds: (0 | 1 | -1)[] = []; // match: who took each round so far
  let matchLevel = 3, opponent = driverInput; // match: the computer's level for this match, and its driver for this round
  let newRecord = false;
  let hintsShown = 0;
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
    const reduced = reducedNow();
    renderer.setReducedMotion(reduced);
    document.body.classList.toggle('reduced', reduced);
    audio.setVolume(save.volume);
    audio.setMuted(save.muted);
    audio.setMusic(save.music);
    audio.setSounds(save.sounds);
  }

  const seconds = (t: number) => `${t.toFixed(2)} s`;
  // a match may be played on players' tracks: fetched when the match starts, and kept under the number the match screen picked them by
  const fetched = new Map<number, { track: Track; tune: number }>();
  const trackAt = (i: number): Track => tracks[i] ?? fetched.get(i)!.track;
  const trackLabel = (i: number) => (i < tracks.length ? `${i + 1}. ${tracks[i].name}` : trackAt(i).name);
  const wins = (who: 0 | 1) => rounds.filter(r => r === who).length;
  const rivalName = () => RIVALS[matchLevel - 1].name;
  const hudLabel = () => (game.mode === 'race' ? game.track.name
    : state.mode === 'match' && game.mode === 'match' ? `Round ${state.round + 1} of 3 · You ${wins(0)} – ${wins(1)} ${rivalName()}` : trackLabel(game.trackIndex));
  const matchScreen = createMatchScreen(ui, tracks.map(t => ({ name: t.name, rows: t.finishZ - t.startZ })), {
    start: async picks => {
      for (const p of picks) {
        if (p < ONLINE || fetched.has(p)) continue;
        const load = await api.track(p - ONLINE);
        fetched.set(p, { track: parseTrack(load.def), tune: load.tune });
      }
      dispatch({ type: 'picks', tracks: picks });
    },
    online: (band, list) => api.tracks(band, list, 0),
    back: () => dispatch({ type: 'quit' }),
    move: () => audio.blip('move'),
    reduced: reducedNow,
    rival: () => save.opponent,
    setRival: n => { save.opponent = n; persist(); },
    record: n => save.vs[n - 1],
    wished: () => api.me().then(m => m.wish),
    wish: () => api.wish(),
  });

  /** The screens that cover the game: they draw themselves and take their own keys. */
  interface Page { screen: { close(): void; key(code: string): boolean; readonly isOpen: boolean }; open(): void }
  const pages = {
    // opened on the track just raced, or on the one the link names; never on a private test track, which has no place in the public lists
    online: { screen: tracksScreen, open: () => tracksScreen.open((race && !race.load.private ? race.load.id : undefined) ?? (params.t || undefined)) },
    mine: { screen: mineScreen, open: () => mineScreen.open() },
    matchPick: { screen: matchScreen, open: () => matchScreen.open() },
  } satisfies Partial<Record<Screen, Page>>;
  const isPage = (s: Screen): s is keyof typeof pages => s in pages;

  function begin(next: Game) { game = next; hintsShown = 0; acc = 0; }
  function beginArcade(next: Game) { begin(next); save.reached = Math.max(save.reached, next.trackIndex); persist(); }
  const act: Record<Effect, () => void> = {
    screenView: () => track('screen', { screen: state.screen, mode: state.mode }),
    newMatch() { totals = [0, 0]; rounds = []; matchLevel = save.opponent; },
    newRun() {
      if (state.mode === 'race') { restartRace(); begin(game); return; }
      if (state.mode === 'arcade') { beginArcade(createGame('arcade', tracks[0], 0, 1)); return; }
      opponent = createBot(LEVELS[matchLevel - 1], state.track * 3 + state.round + 1); // seeded: its slips differ per round but repeat
      begin(createGame('match', trackAt(state.track), state.track, 2));
    },
    nextTrack: () => beginArcade(nextArcade(game, tracks)!), // there is one: after the last track comes the win
    matchOver() {
      const w = matchWinner(rounds, totals);
      if (w !== -1) { save.vs[matchLevel - 1][w]++; persist(); }
      if (w === 0) { celebrate(ui, 'record', reducedNow(), 'YOU WIN'); audio.blip('record'); }
    },
    menuBackdrop() { game = attract(); },
  };

  function dispatch(a: Action) {
    const prev = state;
    state = transition(state, a);
    if (state === prev) return;
    if (a.type !== 'pause' && a.type !== 'phase') audio.blip('confirm');
    for (const e of effects(prev, state)) act[e]();
    const playing = state.screen === 'playing';
    if (playing) jumpLocked = true;
    audio.setMenu(!playing && state.screen !== 'paused');
    hud.show(playing || state.screen === 'paused');
    screens.show(viewFor());
    if (state.screen !== 'raceDone') { voting?.close(); voting = null; }
    for (const [name, page] of Object.entries(pages)) if (name === state.screen) page.open(); else page.screen.close();
  }

  /** Loads an online track and resolves to the call that starts racing it. `best` is the player's best there, if the tracks screen knows it. */
  // a public track, a posted result: something to brag about and to send
  const shareable = (r: Race): r is Race & { posted: Posted; best: Result } => !!r.posted?.rank && !!r.best && !r.load.private;
  const brag = (r: Race) => shareable(r) ? bragLine({ finished: r.best.rows >= r.rows, rank: r.posted.rank, players: r.posted.players, finishers: r.posted.finishers }) : null;
  function copyChallenge(r: Race) {
    if (!shareable(r)) return;
    const done = r.best.rows >= r.rows ? 1 : 0, url = `${location.origin}${location.pathname}?t=${r.load.id}&by=${r.posted.player}`;
    const text = challengeText({ track: r.load.name, rows: r.rows, mine: r.best, finished: r.posted.finishers - done, players: r.posted.players - 1, url });
    (navigator.clipboard?.writeText(text) ?? Promise.reject(new Error('no clipboard'))).then(() => { copiedFor = r; }, () => { r.status = `Copy this link and send it: ${url}`; })
      .then(() => { if (race === r && state.screen === 'raceDone') screens.show(viewFor()); });
  }
  // the link was a challenge: ask whose, and show it on the track (no ghost of their run: that would give the way through away)
  if (params.t && params.by) api.challenger(params.t, params.by).then(d => { dare = { name: d.name, rows: d.rows, ticks: d.ticks, track: params.t }; tracksScreen.dare(dare); }, () => {});

  async function prepareRace(id: number, ghost: boolean, best: Result | null): Promise<() => void> {
    const [load, record] = await Promise.all([api.track(id), ghost ? api.ghost(id).catch(() => null) : null]); // no ghost is no reason not to race
    let track: Track;
    try { track = parseTrack(load.def); } catch { throw new Error('down'); } // never trust a payload to be a track
    return () => {
      race = { load, track, rows: track.finishZ - track.startZ, best, recorder: createRecorder(), falls: [], record, ghost: null, mine: null, posted: null, status: '' };
      dispatch({ type: 'start', ghost });
      if (ghost && !race.ghost) hud.hint('No ghost for this track yet');
    };
  }

  function restartRace() {
    if (!race) return;
    race.recorder = createRecorder();
    race.falls = [];
    race.mine = race.posted = null;
    race.status = '';
    race.ghost = race.record && state.ghost ? createGhost(race.load.def, race.record, T) : null;
    game = createGame('race', race.track, 0, 1);
  }

  /** The race ended: post the run if it beats what this browser knows of the player's best. The server replays it and answers with its own result. */
  function finishRace() {
    const r = race;
    if (!r) return;
    const mine = r.mine = raceResult(game);
    // every race on a public track is told to the server for the track's statistics, posted as a result or not. Not a private test, not a tuning session
    const told = { rows: Math.max(0, Math.min(r.rows, Math.floor(mine.rows))), finished: mine.finished, falls: r.falls };
    const tell = () => { if (postable(params, import.meta.env.DEV) && !r.load.private) api.report(r.load.id, told); };
    if (postable(params, import.meta.env.DEV)) track('race_end', { track: r.load.id, finished: told.finished, falls: told.falls.length, private: !!r.load.private, ghost: !!r.ghost });
    if (!postable(params, import.meta.env.DEV) || mine.rows < 1 || !better(mine, r.best)) { r.status = r.best ? `Your best: ${shown(r.best, r.rows)}` : ''; tell(); return; }
    r.status = 'Checking your run…';
    api.submit(r.load.id, encodeReplay(r.recorder.spans())).then(posted => {
      r.posted = posted;
      if (posted.improved) r.best = { rows: posted.rows, ticks: posted.ticks };
      r.status = posted.rank ? (posted.improved ? `Rank ${posted.rank}` : `Your best stays at rank ${posted.rank}`) : '';
      if (r.load.private) { // a private test: nobody to beat, and what matters is whether it opens publishing
        r.status = !posted.rank ? '' : testLine(r.best?.rows ?? 0, r.rows, !!r.load.unproven);
        return;
      }
      const kind = posted.record ? 'record' : posted.top10 ? 'top10' : posted.improved ? 'best' : null;
      if (kind && race === r) { celebrate(ui, kind, reducedNow()); audio.blip(kind); }
      // a top 10 deserves a name on it: ask, unless they already have one; declining leaves them Anonymous until the next top 10
      // then, if they drove enough of it to judge: how hard, how good. After the banner and the name box have had their moment; not if they already raced on.
      const still = () => race === r && r.posted === posted && state.screen === 'raceDone';
      const ask = () => { if (posted.canVote && still()) { voting?.close(); voting = voteBox(ui, posted.vote, (stars, hard) => api.vote(r.load.id, stars, hard)); } };
      if (posted.top10 && !posted.named) setTimeout(() => {
        if (still()) void askName(ui, countryFromLanguage(navigator.language), (name, country) => api.setMe(name, country)).then(ask);
      }, 2400);
      else setTimeout(ask, kind ? 2400 : 0);
    }, (e: Error) => {
      const limit = limitText(e);
      r.status = limit ? `Your result was not posted. ${limit}`
        : e.message === 'bad' ? 'The server could not confirm this run: it was not posted.'
        : 'Could not reach the server: your result was not posted.';
    }).finally(() => {
      tell(); // after the result, so that a player's first ever race is from someone the server knows
      if (race === r && r.mine === mine && state.screen === 'raceDone') screens.show(viewFor());
    });
  }

  /** The track just ended: remember what there is to remember, then let the flow move on. */
  function trackEnded() {
    const b = game.balls[0];
    newRecord = false;
    if (game.mode === 'race') finishRace();
    if (game.mode === 'arcade') {
      if (game.score > save.bestScore) { save.bestScore = Math.round(game.score); newRecord = true; }
    } else if (game.mode === 'match') {
      const times: [number, number] = [b.finishTime ?? 99, game.balls[1].finishTime ?? 99];
      totals = [totals[0] + times[0], totals[1] + times[1]];
      rounds.push(roundWinner(times));
      if (rounds.at(-1) === 0) audio.blip('best');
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
      { chip: true, label: 'Music', beat: save.music, sub: save.music ? 'on' : 'off', onPress: again(first, () => { save.music = !save.music; save.soundAsked = true; }) },
      { chip: true, label: 'Sounds', speaker: save.sounds, sub: save.sounds ? 'on' : 'off', onPress: again(first + 1, () => { save.sounds = !save.sounds; save.soundAsked = true; }) },
      { chip: true, label: 'Volume', meter: save.volume, sub: save.volume ? `${Math.round(save.volume * 100)}%` : 'silent', onPress: again(first + 2, () => { save.volume = cycle([0, 0.2, 0.4, 0.6, 0.8, 1], Math.round(save.volume * 5) / 5); }) },
      { // reduced motion, in plain words: for players whom shake and flashes make queasy; auto follows the device's own setting
        chip: true, label: `Effects: ${save.reducedMotion === null ? 'auto' : save.reducedMotion ? 'calm' : 'full'}`,
        sub: save.reducedMotion === false ? 'shake, flashes and streaks' : save.reducedMotion ? 'no shake or flashes' : `follows your device: ${motion.matches ? 'calm' : 'full'}`,
        onPress: again(first + 3, () => { save.reducedMotion = cycle([null, true, false], save.reducedMotion); }),
      },
    ];
  }

  let credits = false; // the title screen is showing its credits
  function showCredits(on: boolean) { credits = on; audio.blip('confirm'); const view = viewFor(); if (view) screens.show(on ? view : { ...view, focus: 8 }); }

  const homeLabel = () => (raceHome(state) === 'mine' ? 'Back to My tracks' : 'Back to the tracks');
  function viewFor(): ScreenView | null {
    const { screen } = state;
    if (isPage(screen)) return null;
    const go = { label: 'Continue', onPress: () => dispatch({ type: 'continue' }) };
    const b = game.balls[0];
    switch (screen) {
      case 'playing': return null;
      case 'title': return credits ? {
        title: 'CREDITS',
        lines: [
          'Lightlane is an original game, inspired by Trailblazer (1986).',
          'Designed and made by Serge Kruppa, with code written by Claude Fable 5.2 (Anthropic).',
          'Built with three.js. Typeface: Orbitron. Flags: flag-icons.',
          'Feedback and ideas: serge@kruppa.app',
        ],
        buttons: [
          { label: 'Trailblazer on MobyGames  ↗', sub: 'opens in a new tab', onPress: () => window.open('https://www.mobygames.com/game/14296/trailblazer/', '_blank', 'noopener,noreferrer') },
          { label: 'Back', onPress: () => showCredits(false) },
        ],
        focus: 1,
      } : {
        title: 'LIGHTLANE', big: true,
        lines: ['Race the clock down a track of light'],
        keys: [['↑ ↓', 'speed'], ['← →', 'steer'], ['Space', 'jump'], ['Esc', 'pause']],
        buttons: [
          { label: 'Race', sub: 'Online tracks, top 10s and ghosts', onPress: () => dispatch({ type: 'race' }) },
          { label: 'Match', sub: 'Best of three against a rival', onPress: () => dispatch({ type: 'match' }) },
          { label: 'Tutorial', sub: 'Twelve tracks to learn the tiles', onPress: () => dispatch({ type: 'arcade' }) },
          { label: 'My tracks', sub: 'Upload, test and publish your own', onPress: () => dispatch({ type: 'mine' }) },
          ...settings(4),
          { chip: true, label: 'Credits', sub: 'and inspiration', onPress: () => showCredits(true) },
        ],
        tape: soundHint(save) ? {
          play: () => { // both at once; the tape spins away while the chips show the change
            save.music = save.sounds = save.soundAsked = true; persist(); applySettings();
            track('sound_on');
            const view = viewFor();
            if (view) screens.show({ ...view, tape: 'played' });
          },
          skip: () => { save.soundAsked = true; persist(); const view = viewFor(); if (view) screens.show(view); },
        } : undefined,
      };
      case 'raceDone': return {
        title: game.phase === 'finished' ? 'FINISHED' : game.stranded ? 'OUT OF JUMPS' : 'OUT OF TIME',
        lines: race ? [race.load.name, ...(game.stranded ? ['No jumps left to cross the gap'] : []), ...(race.mine ? [`Your result: ${shown(race.mine, race.rows)}`] : []), ...(race.status ? [race.status] : []),
          ...(dare?.track === race.load.id && race.mine ? [dareOutcome(dare, race.best ?? race.mine, race.rows)] : []), ...[brag(race)].filter(l => l !== null)] : [],
        buttons: [{ label: 'Race again', onPress: () => dispatch({ type: 'start', ghost: state.ghost }) }, { label: homeLabel(), onPress: () => dispatch({ type: 'continue' }) },
          ...(race && shareable(race) ? [{ label: copiedFor === race ? '✓ Challenge copied' : 'Copy challenge', sub: copiedFor === race ? 'Paste it in a message' : 'Dare a friend to beat you', onPress: () => copyChallenge(race!) }] : [])],
        focus: copiedFor === race && race ? 2 : 0,
      };
      case 'paused': return {
        title: 'PAUSED',
        buttons: [{ label: 'Resume', onPress: () => dispatch({ type: 'resume' }) }, ...settings(1), { label: state.mode !== 'race' ? 'Back to the title' : homeLabel(), onPress: () => dispatch({ type: 'quit' }) }],
      };
      case 'trackDone': {
        if (game.mode === 'arcade') return {
          title: 'TRACK COMPLETE',
          lines: [trackLabel(game.trackIndex), `Time left ${seconds(game.clock)}  ·  Jumps left ${b.jumpsLeft}`, `Score ${Math.round(game.score)}`],
          buttons: [go],
        };
        const times: [number, number] = [b.finishTime ?? 99, game.balls[1].finishTime ?? 99], took = rounds.at(-1) ?? -1;
        const time = (t: number) => (t >= 99 ? 'did not finish' : seconds(t));
        return {
          title: took === 0 ? 'ROUND WON' : took === 1 ? 'ROUND LOST' : 'ROUND TIED',
          lines: [
            `Round ${state.round + 1} of 3 · ${trackLabel(game.trackIndex)}`,
            `You ${time(times[0])}  ·  ${rivalName()} ${time(times[1])}`,
            ...(took !== -1 && times[0] < 99 && times[1] < 99 ? [`${took === 0 ? 'You were' : `${rivalName()} was`} ${seconds(Math.abs(times[0] - times[1]))} faster`] : []),
            `Rounds: you ${wins(0)} – ${wins(1)} ${rivalName()}`,
          ],
          buttons: [{ ...go, label: state.round < 2 ? `Round ${state.round + 2}: ${trackLabel(state.picks[state.round + 1])}` : 'See the result' }],
        };
      }
      case 'runOver': return {
        title: game.stranded ? 'OUT OF JUMPS' : 'OUT OF TIME',
        lines: [...(game.stranded ? ['No jumps left to cross the gap'] : []), `You reached ${trackLabel(game.trackIndex)}`, `Score ${Math.round(game.score)}`, newRecord ? 'New best score!' : `Best ${save.bestScore}`],
        buttons: [go],
      };
      case 'win': return {
        title: 'ALL TRACKS COMPLETE',
        lines: [`Final score ${Math.round(game.score)}`, newRecord ? 'New best score!' : `Best ${save.bestScore}`],
        buttons: [go],
      };
      case 'matchResult': {
        const w = matchWinner(rounds, totals), [won, lost] = save.vs[matchLevel - 1], next = RIVALS[matchLevel];
        const again = (label: string, level: number) => ({ label, onPress: () => { save.opponent = level; persist(); dispatch({ type: 'rematch' }); } });
        return {
          title: w === 0 ? 'YOU WIN' : w === 1 ? `${rivalName().toUpperCase()} WINS` : 'A TIE',
          lines: [
            `Rounds: you ${wins(0)} – ${wins(1)} ${rivalName()}${wins(0) === wins(1) && w !== -1 ? ' (decided on total time)' : ''}`,
            `Total time: you ${seconds(totals[0])}  ·  ${rivalName()} ${seconds(totals[1])}`,
            `Your record against ${rivalName()}: ${won} won, ${lost} lost`,
          ],
          buttons: [
            ...(w === 0 && next ? [again(`Next rival: ${next.name}  ▶`, matchLevel + 1)] : []),
            again('Rematch', matchLevel),
            { label: 'Change tracks or rival', onPress: () => dispatch({ type: 'match' }) },
            { ...go, label: 'Back to the title' },
          ],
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

  const PAD_KEYS = [['Pad12', 'ArrowUp'], ['Pad13', 'ArrowDown'], ['Pad14', 'ArrowLeft'], ['Pad15', 'ArrowRight'], ['Pad0', 'Enter'], ['Pad2', 'KeyG', 'Space'], ['Pad3', 'Tab'], ['Pad4', 'Backspace'], ['Pad1', 'Escape'], ['Pad9', 'Escape']]; // each screen takes the keys it knows
  function frame(now: number) {
    const r = advance(acc, (now - last) / 1000);
    acc = r.acc; last = now;
    let stepped = false; // a scene that is not being stepped is drawn at its last tick, or it jitters
    const menu = Object.values(pages).find(p => p.screen.isOpen)?.screen;
    if (menu) { // it covers the game and has its own backdrop: nothing to step or draw, only the gamepad to pass on
      for (const [pad, ...codes] of PAD_KEYS) if (input.pressed(pad)) codes.forEach(code => menu.key(code));
      requestAnimationFrame(frame);
      return;
    }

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
      if (restart && game.mode === 'race') { restartRace(); hintsShown = 0; audio.setMenu(false); } // setMenu also lifts the muffling a fall left on the music
      let controls = params.autopilot ? driverInput(game, 0, T) : input.read();
      if (!controls.jump) jumpLocked = false;
      if (jumpLocked) controls.jump = false;
      if (game.mode === 'race') controls = quantise(controls); // what is recorded must be exactly what is played
      stepped = true;
      for (let n = 0; n < r.steps && state.screen === 'playing'; n++) {
        if (game.mode === 'race') race?.recorder.push(controls);
        stepGame(game, game.balls.length > 1 ? [controls, opponent(game, 1, T)] : [controls], T);
        if (game.mode === 'race') race?.ghost?.follow(game.ticks);
        if (game.mode === 'race' && race && race.falls.length < 40 && game.events.some(e => e.type === 'fall' && e.ball === 0)) race.falls.push(Math.max(0, Math.min(race.rows, Math.floor(game.balls[0].z - race.track.startZ))));
        const events = calm(game.events);
        renderer.handle(events);
        audio.handle(events, game);
        if (events.some(e => e.type === 'nojump' && e.ball === 0)) hud.noJump();
        if (events.some(e => e.type === 'checkpoint')) hud.hint(`Checkpoint  +${game.track.checkpoints[game.nextCheck - 1].seconds} s  +2 jumps`);
        const hints = game.track.hints;
        while (hintsShown < hints.length && game.balls[0].z >= hints[hintsShown].row) hud.hint(hints[hintsShown++].text);
        if (ended(game.phase)) trackEnded();
      }
      audio.frame(game, T, game.mode === 'race' ? TUNE_LEVEL[race?.load.tune ?? 0] : fetched.has(game.trackIndex) ? TUNE_LEVEL[fetched.get(game.trackIndex)!.tune] : difficultyNow(game));
    } else if (state.screen !== 'paused' && game.mode === 'practice' && state.screen !== 'trackDone') {
      // backdrop: the computer drives the first track round and round
      stepped = true;
      for (let n = 0; n < r.steps; n++) {
        stepGame(game, [driverInput(game, 0, T)], T);
        renderer.handle(game.events.filter(e => e.type === 'land'));
        if (ended(game.phase)) game = attract();
      }
    }

    if (game.track !== shownTrack) { shownTrack = game.track; renderer.setTrack(shownTrack); }
    renderer.draw(game, stepped ? acc / DT : 1, [{ ball: 0, x: 0, y: 0, w: 1, h: 1 }], game.mode === 'race' ? race?.ghost?.ball : undefined);
    hud.update(game, T, hudLabel(), game.mode === 'race' ? race?.ghost?.ball.z : undefined);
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
  if (params.mode === 'race' || params.t) {
    dispatch({ type: 'race' });
    if (params.mode === 'race' && params.t) prepareRace(params.t, false, null).then(begin => begin(), () => {}); // on failure the tracks screen is already there, saying so
  }
  else if (params.mode === 'arcade') {
    dispatch({ type: 'arcade' });
    if (params.track > 0) { // jump straight to a later track with a fresh clock
      state = { ...state, track: params.track };
      game = createGame('arcade', tracks[params.track], params.track, 1);
    }
  } else if (params.mode === 'match') {
    dispatch({ type: 'match' });
    dispatch({ type: 'picks', tracks: [0, 1, 2].map(k => (params.track + k) % tracks.length) });
  }
  requestAnimationFrame(frame);
}
