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
  start(picks: number[]): void;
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

/** Setting a match up: three tracks and a rival. Looks and drives like the online tracks screen. */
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
  let picks: number[] = [];
  const inBand = () => tracks.map((t, id) => ({ ...t, id })).filter(t => Math.min(2, Math.floor(t.id / 4)) === band);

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
      h('div', 'row head', h('span', '', '#'), h('span', '', 'TRACK'), h('span', '', 'LENGTH'), h('span', '', 'ROUND')),
      ...inBand().map((t, i) => {
        const rounds = picks.flatMap((p, k) => (p === t.id ? [k + 1] : []));
        const row = button(`row${i === index ? ' sel' : ''}`, () => { select(i); add(); },
          h('span', 'dim', String(t.id + 1)), h('span', 'name', t.name), h('span', '', `${t.rows.toLocaleString('en')} rows`),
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
          h('b', '', String(k + 1)), picks[k] === undefined ? (k === picks.length ? 'Pick a track' : '') : tracks[picks[k]].name, picks[k] === undefined ? null : h('i', '', '✕'));
        slot.disabled = picks[k] === undefined;
        if (picks[k] !== undefined) slot.setAttribute('aria-label', `Round ${k + 1}: ${tracks[picks[k]].name}. Remove`);
        return slot;
      }),
      h('div', 'cap rival-cap', 'YOUR RIVAL'),
      h('div', 'rival',
        button('step', () => setRival(n - 1), '◂'),
        h('div', '', h('h2', '', rival.name), h('div', 'level', ...RIVALS.map((_, k) => h('b', k < n ? 'on' : ''))), h('div', 'note', rival.line),
          h('div', 'you', won + lost ? `You ${won} – ${lost} ${rival.name}` : `You have not played ${rival.name} yet`)),
        button('step', () => setRival(n + 1), '▸')),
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
    picks.push(inBand()[index].id);
    on.move(); render();
  }
  function quick() {
    if (busy) return;
    const pool = inBand().map(t => t.id);
    picks = [];
    while (picks.length < 3) picks.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    render(); go();
  }
  function go() {
    if (busy || picks.length < 3) return;
    busy = true;
    goName.textContent = tracks[picks[0]].name;
    goSub.textContent = `Round 1 of 3 · against ${RIVALS[on.rival() - 1].name}`;
    section.classList.add('warp');
    backdrop?.warp(true);
    setTimeout(() => { if (busy) on.start(picks); }, on.reduced() ? 0 : 1100); // long enough to read it as the grid rushes by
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
      busy = false; picks = [];
      section.hidden = false;
      section.classList.remove('warp');
      try { backdrop ??= createBackdrop(canvas); } catch { /* no WebGL: the screen works on its plain background */ }
      backdrop?.start(on.reduced());
      render();
    },
    close() {
      busy = false;
      section.hidden = true;
      backdrop?.stop();
    },
  };
}
