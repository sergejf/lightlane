import { vi } from 'vitest';
import type { Ball, Game, SimEvent, Track, TrackDef } from './sim/types';
import { withZones } from './sim/track';

// The whole game on a simulated page, for the tests of startApp. Only what a browser alone can do is replaced: the 3D scene and the sound
// write down what they are told, the server answers what the test says, and time moves only when the test says so.

const bench = vi.hoisted(() => ({ log: [] as string[], drawn: null as null | { game: Game; alpha: number; ghost?: Ball }, level: -1 }));

vi.mock('./audio/audio', () => {
  const say = (what: string) => (value: unknown) => { bench.log.push(`audio ${what} ${value}`); };
  return { createAudio: () => ({
    start: () => { bench.log.push('audio start'); },
    handle: (events: SimEvent[]) => { for (const e of events) bench.log.push(`heard ${e.type} ${e.ball}`); },
    frame: (_g: Game, _t: unknown, level: number) => { bench.level = level; },
    ...Object.fromEntries(['setMenu', 'setVolume', 'setMuted', 'setMusic', 'setSounds', 'blip', 'preview'].map(k => [k, say(k)])),
  }) };
});
vi.mock('./render/renderer', () => ({ createRenderer: () => ({
  setTrack: (t: Track) => { bench.log.push(`scene track ${t.name}`); },
  handle: (events: SimEvent[]) => { for (const e of events) bench.log.push(`seen ${e.type} ${e.ball}`); },
  resize: () => { bench.log.push('scene resize'); },
  setReducedMotion: (on: boolean) => { bench.log.push(`scene calm ${on}`); },
  draw: (game: Game, alpha: number, _views: unknown, ghost?: Ball) => { bench.drawn = { game, alpha, ghost }; },
}) }));
vi.mock('./ui/backdrop', () => ({ createBackdrop: () => ({ start() {}, stop() {}, setColor() {}, kick() {}, warp() {} }) }));
vi.mock('./online/analytics', () => ({ track: (event: string, props: object = {}) => { bench.log.push(`count ${event} ${JSON.stringify(props)}`); } }));
vi.mock('./tracks/index', () => ({ TRACKS: SHORT, difficultyNow: (g: Game) => g.trackIndex / 12 }));

const flat = (n: number) => Array<string>(n).fill('.....');
const def = (name: string, seconds: number, road: string[], more: Partial<TrackDef> = {}): TrackDef => ({ name, seconds, rows: withZones(road), ...more });
/** Three short tracks in place of the twelve. */
export const SHORT: TrackDef[] = [
  def('One', 6, flat(30), { hints: [{ row: 6, text: 'First hint' }, { row: 12, text: 'Second hint' }] }),
  def('Two', 6, flat(24)),
  def('Three', 6, flat(20)),
];
/** An online track, its checkpoint a third of the way. */
export const ONLINE_TRACK = def('Neon', 6, flat(40), { checkpoints: [{ row: 15, seconds: 3 }] });
/** With no jumps left, there is no way over its gap. */
export const GAP_TRACK = def('Gap', 30, [...flat(60), ...Array<string>(3).fill('     '), ...flat(10)]);

type Answer = { status?: number; body: unknown } | 'lost';
export type Routes = Record<string, Answer | ((body: unknown) => Answer | Promise<Answer>)>;

const row = (id: number, name: string) => ({ id, name, author: 'Maker', country: null, band: 0, rows: 40, checkpoints: 0, record: { rows: 40, ticks: 300 }, stars: null, votes: 0, isNew: false });
export const POSTED = { rows: 40, ticks: 400, finished: true, improved: true, rank: 12, record: false, top10: false, named: true, canVote: false, vote: null, player: 5, players: 20, finishers: 15 };
const ROUTES: Routes = {
  'GET /api/tracks/7': { body: { id: 7, name: 'Neon', band: 0, tune: 1, def: ONLINE_TRACK } },
  'GET /api/tracks/7/summary': { body: row(7, 'Neon') },
  'GET /api/tracks/7/board': { body: { top: [], you: null } },
  'GET /api/tracks/7/ghost': { status: 404, body: null },
  'POST /api/tracks/7/results': { body: POSTED },
  'POST /api/tracks/7/report': { body: {} },
  'GET /api/me': { body: { player: 5, name: 'Me', country: 'fr', wish: false } },
  'GET /api/mine': { body: { player: 5, places: 20, tracks: [] } },
};

let unlisten: (() => void)[] = [];
/** Notes what the game listens to on the window and the document, so that closeGame can take it off again. */
function noteListeners(target: Window | Document): void {
  const add = target.addEventListener;
  target.addEventListener = (type: string, listener: EventListenerOrEventListenerObject, options?: AddEventListenerOptions | boolean) => {
    unlisten.push(() => target.removeEventListener(type, listener, options));
    add.call(target, type, listener, options);
  };
  unlisten.push(() => { target.addEventListener = add; });
}

export interface Bench {
  log: string[];
  /** What was asked of the server, in order: "POST /api/…", with what was sent. */
  calls: { what: string; body: unknown }[];
  /** Lets time pass, a frame at a time, and the server answer. */
  pass(ms: number, frame?: number): Promise<void>;
  /** Lets time pass until this is true; fails after `limit` ms of game time. */
  until(done: () => boolean, limit?: number): Promise<void>;
  tap(code: string): Promise<void>;
  hold(code: string): void;
  release(code: string): void;
  pad(...down: number[]): void;
  click(label: string): Promise<void>;
  /** The menu on screen as a player reads it, or null while there is none. The focused button has a ">". */
  menu(): string[] | null;
  /** Which full-page screen is open. */
  page(): string | null;
  $(selector: string): HTMLElement | null;
  game(): Game;
  alpha(): number;
  ghost(): Ball | undefined;
  /** The difficulty the music was last told, which picks its tune. */
  level(): number;
  save(): Record<string, unknown>;
  copied: string[];
  /** The device's own wish for calm effects changes. */
  setCalm(on: boolean): void;
}

export interface Setup { search?: string; save?: object; routes?: Routes; clipboard?: boolean; calm?: boolean; dev?: boolean }

export async function openGame({ search = '', save, routes = {}, clipboard = true, calm = false, dev = true }: Setup = {}): Promise<Bench> {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance', 'Date'] });
  vi.stubEnv('DEV', dev);
  document.body.replaceChildren();
  document.body.className = '';
  localStorage.clear();
  if (save) localStorage.setItem('lightlane.save', JSON.stringify({ v: 2, ...save }));
  bench.log.length = 0; bench.drawn = null;
  noteListeners(window); noteListeners(document);

  let frames = new Map<number, FrameRequestCallback>(), frameId = 0;
  vi.stubGlobal('requestAnimationFrame', (f: FrameRequestCallback) => { frames.set(++frameId, f); return frameId; });
  vi.stubGlobal('cancelAnimationFrame', (id: number) => { frames.delete(id); });
  const motion = Object.assign(new EventTarget(), { matches: calm });
  vi.stubGlobal('matchMedia', () => motion);
  let padDown: number[] = [];
  const copied: string[] = [];
  Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [{ axes: [0, 0], buttons: Array.from({ length: 16 }, (_, k) => ({ pressed: padDown.includes(k) })) }] });
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: clipboard ? { writeText: async (t: string) => { copied.push(t); } } : undefined });

  const calls: Bench['calls'] = [], table: Routes = { ...ROUTES, ...routes };
  vi.stubGlobal('fetch', async (path: string, init: RequestInit = {}) => {
    const what = `${init.method ?? 'GET'} ${path}`, body = typeof init.body === 'string' ? JSON.parse(init.body) : init.body;
    calls.push({ what, body });
    const list = /^GET \/api\/tracks\/in\/0\/top\/0$/.test(what) ? { body: { tracks: [row(7, 'Neon')], more: false, counts: { top: 1, new: 0 } } }
      : /^GET \/api\/tracks\/in\//.test(what) ? { body: { tracks: [], more: false, counts: { top: 0, new: 0 } } } : undefined;
    const route = table[what] ?? list ?? { status: 404, body: { error: 'notfound' } };
    const answer = typeof route === 'function' ? await route(body) : route;
    if (answer === 'lost') throw new TypeError('network');
    const { status = 200, body: out } = answer;
    return out instanceof Uint8Array ? new Response(out as BodyInit, { status }) : new Response(JSON.stringify(out), { status });
  });

  const canvas = document.createElement('canvas'), ui = document.createElement('div');
  document.body.append(canvas, ui);
  const settle = async () => { for (let k = 0; k < 30; k++) await Promise.resolve(); await new Promise<void>(r => setImmediate(r)); };
  const { startApp } = await import('./shell'), { parseParams } = await import('./params');
  startApp(canvas, ui, parseParams(search, SHORT.length));

  const send = (type: string, code: string) => window.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true, cancelable: true }));
  const step = (ms: number) => {
    vi.advanceTimersByTime(ms);
    const due = frames;
    frames = new Map();
    for (const f of due.values()) f(performance.now());
  };
  const menuEl = () => ui.querySelector<HTMLElement>('.screen')!;
  const self: Bench = {
    log: bench.log, calls, copied,
    async pass(ms, frame = 50) { for (let t = 0; t < ms; t += frame) step(Math.min(frame, ms - t)); await settle(); },
    async until(done, limit = 150_000) {
      for (let t = 0; !done(); t += 50) { if (t > limit) throw new Error(`still waiting after ${limit} ms; menu: ${self.menu()}`); step(50); if (t % 1000 === 0) await settle(); }
      await settle();
    },
    async tap(code) { send('keydown', code); step(10); send('keyup', code); await settle(); },
    hold: code => { send('keydown', code); },
    release: code => { send('keyup', code); },
    pad: (...down) => { padDown = down; },
    async click(label) {
      const b = [...ui.querySelectorAll('button')].find(b => !b.closest('[hidden]') && b.textContent!.startsWith(label));
      if (!b) throw new Error(`no button "${label}"; menu: ${self.menu()}`);
      b.click();
      await settle();
    },
    menu() {
      const el = menuEl();
      if (el.hidden) return null;
      return [el.querySelector('h1')!.textContent!, ...[...el.querySelectorAll('p')].map(p => p.textContent!),
        ...[...el.querySelectorAll<HTMLElement>('.screen-buttons button, .screen-chips button')].map(b => `${b === document.activeElement ? '>' : ' '} [${[...b.childNodes].map(n => n.textContent).filter(Boolean).join(' | ')}]`)];
    },
    page: () => { const open = [...ui.querySelectorAll<HTMLElement>('section.tracks')].filter(s => !s.hidden); return open.length ? open.map(s => s.querySelector('h1')!.textContent).join('+') : null; },
    $: selector => ui.querySelector<HTMLElement>(selector),
    game: () => bench.drawn!.game,
    alpha: () => bench.drawn!.alpha,
    ghost: () => bench.drawn!.ghost,
    level: () => bench.level,
    save: () => JSON.parse(localStorage.getItem('lightlane.save') ?? 'null'),
    setCalm(on) { motion.matches = on; motion.dispatchEvent(new Event('change')); },
  };
  await settle();
  return self;
}

/** Takes the game off the page: the next test starts a new one. */
export function closeGame(): void {
  for (const undo of unlisten.splice(0)) undo();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
}
