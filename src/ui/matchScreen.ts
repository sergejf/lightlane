import type { TrackRow } from '../online/api';
import { starsText } from '../online/format';
import { RIVALS } from '../rivals';
import { createBackdrop, type Backdrop } from './backdrop';
import './tracks.css';

export interface MatchScreen {
  open(): void;
  close(): void;
  /** Does what the key with this code does here, for the gamepad. False if the key means nothing. */
  key(code: string): boolean;
  readonly isOpen: boolean;
}
export interface MatchEvents {
  /** Starts the match; fails if a player's track could not be fetched. */
  start(picks: number[]): Promise<void>;
  /** The players' tracks of a difficulty, best first, with the built-in ones among them (for their ratings). Fails when the server cannot be reached. */
  online(band: number): Promise<TrackRow[]>;
  back(): void;
  move(): void;
  reduced(): boolean;
  /** The rival chosen, 1 to 5. */
  rival(): number;
  setRival(n: number): void;
  /** Wins and losses against a rival. */
  record(n: number): [number, number];
}

const BANDS = ['EASY', 'MEDIUM', 'HARD'], ACCENT = ['#2ff3ff', '#ffd23f', '#ff2d95'];
type Child = Node | string | null;
function h<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...children: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  el.append(...children.filter((c): c is Node | string => c !== null));
  return el;
}

/** A player's track is picked by this much plus its id on the server; below it, a pick is a built-in track's number. */
export const ONLINE = 10000;
interface Entry { id: number; name: string; rows: number; stars: number | null; votes: number; author: string | null }

/**
 * Setting a match up: three tracks and a rival. Looks and drives like the online tracks screen. The built-in tracks are always listed;
 * the players' tracks join them, with everyone's ratings, when the server answers.
 */
export function createMatchScreen(root: HTMLElement, tracks: { name: string; rows: number }[], on: MatchEvents): MatchScreen {
  const canvas = h('canvas', 'tracks-bg');
  const tabs = h('div', 'tabs'), table = h('div', 'table'), panel = h('div', 'panel'), footer = h('footer');
  const goName = h('b'), goSub = h('span');
  const section = h('section', 'tracks match', canvas,
    h('div', 'tracks-app', h('header', '', h('h1', '', 'MATCH'), tabs, button('back', () => { if (!busy) on.back(); }, 'Esc  Back')), h('main', '', h('div', 'col', table), h('div', 'col', panel)), footer),
    h('div', 'tracks-go', goName, goSub));
  section.hidden = true;
  root.append(section);

  let backdrop: Backdrop | null = null;
  let band = 0, index = 0, busy = false;
  let picks: number[] = [], visit = 0, note = '';
  // shortcut: only the 50 best player tracks of each difficulty are offered, no paging; add it when a difficulty holds more worth playing
  const online: TrackRow[][] = [[], [], []];
  const built = new Set(tracks.map(t => t.name));
  // over 1000 rows a round cannot be finished inside a match's time limit: those stay out
  const inBand = (): Entry[] => [
    ...tracks.map((t, id) => ({ ...t, id })).filter(t => Math.min(2, Math.floor(t.id / 4)) === band)
      .map(t => { const r = online.flat().find(o => o.name === t.name); return { ...t, stars: r?.stars ?? null, votes: r?.votes ?? 0, author: null }; }),
    ...online[band].filter(o => !built.has(o.name) && o.checkpoints === 0).map(o => ({ id: ONLINE + o.id, name: o.name, rows: o.rows, stars: o.stars, votes: o.votes, author: o.author })),
  ];
  const names = new Map<number, string>(tracks.map((t, id) => [id, t.name]));
  const nameOf = (id: number) => names.get(id) ?? '';

  function button(cls: string, onPress: () => void, ...children: Child[]): HTMLButtonElement {
    const b = h('button', cls, ...children);
    b.type = 'button';
    b.addEventListener('click', onPress);
    return b;
  }

  function render() {
    section.style.setProperty('--accent', ACCENT[band]);
    backdrop?.setColor(ACCENT[band]);
    tabs.replaceChildren(h('span', '', '◂'), ...BANDS.map((name, k) => {
      const b = button(k === band ? 'on' : '', () => setBand(k), name);
      b.setAttribute('aria-pressed', String(k === band));
      return b;
    }), h('span', '', '▸'));
    footer.replaceChildren(...['← →', ' difficulty   ', '↑ ↓', ' track   ', 'Enter', ' add, then start   ', 'Backspace', ' remove   ', 'Tab', ' rival   ', 'Space', ' quick match   ', 'Esc', ' back   ', 'Pad', ' A add, LB remove, Y rival, X quick, B back']
      .map((t, k) => (k % 2 ? t : h('b', '', t))));
    table.replaceChildren(
      h('div', 'row head', h('span', '', '#'), h('span', '', 'TRACK'), h('span', '', 'RATING'), h('span', '', 'LENGTH'), h('span', '', 'ROUND')),
      ...inBand().map((t, i) => {
        const rounds = picks.flatMap((p, k) => (p === t.id ? [k + 1] : []));
        const row = button(`row${i === index ? ' sel' : ''}`, () => { select(i); add(); },
          h('span', 'dim', t.id < ONLINE ? String(t.id + 1) : '·'), h('span', 'name', t.name, t.author ? h('small', 'by', ` by ${t.author}`) : null),
          h('span', t.votes ? 'stars' : 'dim', starsText(t.stars, t.votes)), h('span', '', `${t.rows.toLocaleString('en')} rows`),
          h('span', 'time', rounds.length ? rounds.join(' + ') : ''));
        row.setAttribute('aria-pressed', String(i === index));
        return row;
      }));
    table.querySelector('.sel')?.scrollIntoView({ block: 'nearest' });

    const n = on.rival(), rival = RIVALS[n - 1], [won, lost] = on.record(n);
    const start = button('go', go, 'START MATCH  ▶', h('small', '', h('kbd', '', 'Enter'), picks.length < 3 ? ` pick ${3 - picks.length} more` : ` against ${rival.name}`));
    start.disabled = picks.length < 3;
    panel.replaceChildren(
      h('div', 'cap', 'YOUR MATCH · BEST OF THREE ROUNDS'),
      ...[0, 1, 2].map(k => {
        const slot = button(`slot${picks[k] === undefined ? ' empty' : ''}`, () => { if (picks[k] !== undefined && !busy) { picks.splice(k, 1); on.move(); render(); } },
          h('b', '', String(k + 1)), picks[k] === undefined ? (k === picks.length ? 'Pick a track' : '') : nameOf(picks[k]), picks[k] === undefined ? null : h('i', '', '✕'));
        slot.disabled = picks[k] === undefined;
        if (picks[k] !== undefined) slot.setAttribute('aria-label', `Round ${k + 1}: ${nameOf(picks[k])}. Remove`);
        return slot;
      }),
      h('div', 'cap rival-cap', 'YOUR RIVAL'),
      h('div', 'rival',
        button('step', () => setRival(n - 1), '◂'),
        h('div', '', h('h2', '', rival.name), h('div', 'level', ...RIVALS.map((_, k) => h('b', k < n ? 'on' : ''))), h('div', 'note', rival.line),
          h('div', 'you', won + lost ? `You ${won} – ${lost} ${rival.name}` : `You have not played ${rival.name} yet`)),
        button('step', () => setRival(n + 1), '▸')),
      ...(note ? [h('div', 'you', note)] : []),
      h('div', 'start', start, button('go ghost', quick, 'QUICK MATCH  ▶', h('small', '', h('kbd', '', 'Space'), ` three ${BANDS[band].toLowerCase()} tracks`))));
  }

  function select(i: number) {
    const n = inBand().length;
    if (busy) return;
    index = (i + n) % n;
    backdrop?.kick(); on.move(); render();
  }
  function setBand(k: number) {
    if (busy) return;
    band = (k + 3) % 3; index = 0;
    backdrop?.kick(); on.move(); render();
  }
  function setRival(n: number) {
    if (busy) return;
    on.setRival((n + 4) % 5 + 1);
    on.move(); render();
  }
  function add() {
    if (busy || picks.length >= 3) return;
    const t = inBand()[index];
    names.set(t.id, t.name);
    picks.push(t.id);
    on.move(); render();
  }
  function quick() {
    if (busy) return;
    const pool = inBand().map(t => { names.set(t.id, t.name); return t.id; });
    picks = [];
    while (picks.length < 3) picks.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    render(); go();
  }
  function go() {
    if (busy || picks.length < 3) return;
    busy = true; note = '';
    const at = visit;
    goName.textContent = nameOf(picks[0]);
    goSub.textContent = `Round 1 of 3 · against ${RIVALS[on.rival() - 1].name}`;
    section.classList.add('warp');
    backdrop?.warp(true);
    setTimeout(() => { // long enough to read it as the grid rushes by
      if (!busy || at !== visit) return;
      on.start(picks).catch(() => {
        if (at !== visit) return;
        busy = false; note = 'A track could not be loaded. Try again in a moment, or pick another.';
        section.classList.remove('warp'); backdrop?.warp(false);
        render();
      });
    }, on.reduced() ? 0 : 1100);
  }

  function key(code: string): boolean {
    const act: Record<string, () => void> = {
      ArrowLeft: () => setBand(band - 1), ArrowRight: () => setBand(band + 1), ArrowUp: () => select(index - 1), ArrowDown: () => select(index + 1),
      Enter: () => (picks.length < 3 ? add() : go()), Backspace: () => { if (!busy && picks.pop() !== undefined) { on.move(); render(); } },
      Tab: () => setRival(on.rival() + 1), Space: quick, Escape: () => { if (!busy) on.back(); },
    };
    if (section.hidden || !act[code]) return false;
    act[code]();
    return true;
  }
  window.addEventListener('keydown', e => {
    if (e.repeat && (e.code === 'Enter' || e.code === 'Space')) return;
    if (!key(e.code)) return;
    e.preventDefault();
    e.stopImmediatePropagation(); // the game's own keys must not also see it
  }, true);

  return {
    get isOpen() { return !section.hidden; },
    key,
    open() {
      if (!section.hidden) return;
      busy = false; picks = []; note = '';
      const at = ++visit;
      // the players' tracks arrive when they arrive; without them the built-in tracks are all there is, as before
      for (const k of [0, 1, 2]) on.online(k).then(rows => { if (at === visit) { online[k] = rows; if (!busy) render(); } }, () => {});
      section.hidden = false;
      section.classList.remove('warp');
      try { backdrop ??= createBackdrop(canvas); } catch { /* no WebGL: the screen works on its plain background */ }
      backdrop?.start(on.reduced());
      render();
    },
    close() {
      busy = false; visit++;
      section.hidden = true;
      backdrop?.stop();
    },
  };
}
