import 'flag-icons/css/flag-icons.min.css';
import type { Api, Board, BoardRow, Result, TrackRow } from '../online/api';
import { COUNTRIES } from '../online/countries';
import { gap, shown } from '../online/format';
import { createBackdrop, type Backdrop } from './backdrop';
import './tracks.css';

export interface TracksScreen {
  /** Shows the screen and loads the tracks; `select` is the id of the track to start on. */
  open(select?: number): void;
  close(): void;
  /** Does what the key with this code does here (ArrowUp, Enter, KeyG, Escape...), for the gamepad. False if the key means nothing. */
  key(code: string): boolean;
  readonly isOpen: boolean;
}
export interface TracksEvents {
  /** Gets a race ready (loads the track, and the ghost if asked) and resolves to the call that begins it. */
  prepare(track: TrackRow, ghost: boolean, best: Result | null): Promise<() => void>;
  back(): void;
  /** A move of the selection, for the menu sound. */
  move(): void;
  reduced(): boolean;
}

const BANDS = ['EASY', 'MEDIUM', 'HARD'], ACCENT = ['#2ff3ff', '#ffd23f', '#ff2d95'];

type Child = Node | string | null;
/** An element with a class and children. Text only ever goes in as text nodes: server strings are never parsed as markup. */
function h<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...children: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  el.append(...children.filter((c): c is Node | string => c !== null));
  return el;
}
const fill = (el: HTMLElement, ...children: Child[]) => el.replaceChildren(...children.filter((c): c is Node | string => c !== null));
/** A small flag: the country's, or the United Nations' for a player who gave none. */
const flag = (country: string | null, fallback: string | null = null): HTMLElement | null => {
  const code = country && COUNTRIES.includes(country) ? country : fallback;
  return code ? h('span', `fi fi-${code}`) : null;
};
const day = (iso: string): string => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
};

export function createTracksScreen(root: HTMLElement, api: Api, on: TracksEvents): TracksScreen {
  const canvas = h('canvas', 'tracks-bg');
  const tabs = h('div', 'tabs'), table = h('div', 'table'), panel = h('div', 'panel'), main = h('main');
  const goName = h('b'), goSub = h('span'), footer = h('footer');
  const back = h('button', 'back', 'Esc  Back');
  back.type = 'button';
  back.addEventListener('click', () => on.back());
  const section = h('section', 'tracks',
    canvas,
    h('div', 'tracks-app', h('header', '', h('h1', '', 'ONLINE TRACKS'), tabs, back), main, footer),
    h('div', 'tracks-go', goName, goSub));
  section.hidden = true;
  root.append(section);

  let backdrop: Backdrop | null = null;
  let tracks: TrackRow[] | null = null, failed = false, busy = false;
  let band = 0, index = 0, visit = 0; // visit: which opening of the screen an answer belongs to
  const boards = new Map<number, Board | 'failed'>();

  const inBand = () => (tracks ?? []).filter(t => t.band === band);
  const current = (): TrackRow | undefined => inBand()[index];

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
    footer.replaceChildren(...['← →', ' difficulty   ', '↑ ↓', ' track   ', 'Enter', ' race   ', 'G', ' against the record\'s ghost   ', 'Esc', ' back   ', 'Pad', ' d-pad, A race, X ghost, B back'].map((t, k) => (k % 2 ? t : h('b', '', t))));
    if (failed) {
      main.replaceChildren(h('div', 'down', h('b', '', 'Online tracks are unavailable right now.'), 'Match and Tutorial still work.', button('go', () => on.back(), 'BACK')));
      main.style.display = 'flex';
      return;
    }
    main.style.display = '';
    main.replaceChildren(h('div', 'col', table), h('div', 'col', panel));
    if (!tracks) { table.replaceChildren(h('div', 'dim', 'Loading the tracks…')); panel.replaceChildren(); return; }
    const list = inBand();
    table.replaceChildren(
      h('div', 'row head', h('span', '', '#'), h('span', '', 'TRACK'), h('span', '', 'RATING'), h('span', '', 'LENGTH'), h('span', '', 'RECORD')),
      ...list.map((t, i) => {
        const row = button(`row${i === index ? ' sel' : ''}`, () => select(i),
          h('span', 'dim', String(i + 1)),
          h('span', '', h('div', 'name', t.name), h('div', 'by', 'by ', flag(t.country), t.author)),
          h('span', 'dim', 'not rated yet'),
          h('span', '', `${t.rows.toLocaleString('en')} rows`),
          h('span', 'time', t.record ? shown(t.record, t.rows) : '—'));
        row.setAttribute('aria-pressed', String(i === index));
        return row;
      }));
    table.querySelector('.sel')?.scrollIntoView({ block: 'nearest' });
    renderPanel();
  }

  function renderPanel() {
    const t = current();
    if (!t) { panel.replaceChildren(h('div', 'dim', 'No tracks here yet.')); return; }
    const board = boards.get(t.id);
    const head = [h('div', 'cap', !t.record ? 'NO RESULTS YET' : t.record.rows >= t.rows ? 'TOP 10 · FASTEST FINISH' : 'TOP 10 · NOBODY HAS FINISHED YET'), h('h2', '', t.name)];
    const note = t.checkpoints > 0 ? h('div', 'note', `⚑ Long track. The clock is topped up at a checkpoint every 250 rows (${t.checkpoints} checkpoints).`) : null;
    const holder = board && board !== 'failed' ? board.top[0] : undefined;
    const race = button('go', () => start(false), 'RACE  ▶', h('small', '', h('kbd', '', 'Enter'), t.record && t.record.rows >= t.rows ? ' on your own' : ' be the first to finish'));
    const ghost = button('go ghost', () => start(true), 'VS GHOST  ▶',
      h('small', '', h('kbd', '', 'G'), t.record ? ` ${holder?.name ?? (holder ? 'Anonymous' : 'the record')}, ${shown(t.record, t.rows)}` : ' No record yet'));
    ghost.disabled = !t.record;
    const startRow = h('div', 'start', race, ghost);

    if (!board) { fill(panel, ...head, h('div', 'dim', 'Loading the leaderboard…'), note, startRow); return; }
    if (board === 'failed') { fill(panel, ...head, h('div', 'you', 'The leaderboard could not be loaded.'), note, startRow); return; }
    const line = (r: BoardRow, place: string, who: Child[], cls: string, k: number) => {
      const tr = h('tr', cls,
        h('td', '', place), h('td', 'who', ...who), h('td', 'time', shown(r, t.rows)),
        h('td', 'dim', k === 0 ? 'RECORD' : gap(r, board.top[0])), h('td', 'dim', day(r.at)));
      tr.style.animationDelay = `${k * 28}ms`;
      return tr;
    };
    const mineInTop = board.you && board.you.rank <= board.top.length ? board.you.rank - 1 : -1;
    const rows = board.top.map((r, k) => line(r, k ? String(k + 1) : '♛', k === mineInTop ? ['YOU'] : [flag(r.country, 'un'), r.name ?? 'Anonymous'], `m${k + 1}${k === mineInTop ? ' me' : ''}`, k));
    if (board.you && mineInTop < 0) rows.push(line(board.you, String(board.you.rank), ['YOU'], 'me', 10));
    const hint = board.you ? null
      : h('div', 'you', board.top.length === 0 ? 'Nobody has raced this track yet: be the first.'
        : board.top.length < 10 ? `Only ${board.top.length} ${board.top.length === 1 ? 'result' : 'results'} so far: any run puts you on the board.` : 'You have not raced this track yet.');
    fill(panel, ...head,
      board.top.length ? h('table', 'board', h('thead', '', h('tr', '', ...['#', 'PLAYER', 'RESULT', 'BEHIND', 'SET ON'].map(c => h('th', '', c)))), h('tbody', '', ...rows)) : null,
      hint, note, startRow);
  }

  function loadBoard() {
    const t = current(), at = visit;
    if (!t || boards.has(t.id)) return;
    api.board(t.id).then(b => b, () => 'failed' as const).then(b => {
      if (at !== visit) return;
      boards.set(t.id, b);
      if (current()?.id === t.id) renderPanel();
    });
  }
  function select(i: number) {
    const n = inBand().length;
    if (!n || busy) return;
    index = (i + n) % n;
    backdrop?.kick(); on.move();
    render(); loadBoard();
  }
  function setBand(k: number) {
    if (busy) return;
    band = (k + 3) % 3; index = 0;
    backdrop?.kick(); on.move();
    render(); loadBoard();
  }

  function start(ghost: boolean) {
    const t = current();
    if (!t || busy || (ghost && !t.record)) return;
    const board = boards.get(t.id);
    busy = true;
    goName.textContent = t.name;
    goSub.textContent = ghost ? 'against the record' : `${t.rows.toLocaleString('en')} rows`;
    section.classList.add('warp');
    backdrop?.warp(true);
    const pause = new Promise(r => setTimeout(r, on.reduced() ? 0 : 1100)); // long enough to read the name as the grid rushes by
    Promise.all([on.prepare(t, ghost, board && board !== 'failed' ? board.you : null), pause]).then(([begin]) => begin(), () => {
      busy = false;
      section.classList.remove('warp');
      backdrop?.warp(false);
      footer.replaceChildren(h('b', '', 'The track could not be loaded. Try again in a moment.'));
    });
  }

  function key(code: string): boolean {
    const act: Record<string, () => void> = {
      ArrowLeft: () => setBand(band - 1), ArrowRight: () => setBand(band + 1), ArrowUp: () => select(index - 1), ArrowDown: () => select(index + 1),
      Enter: () => (failed ? on.back() : start(false)), KeyG: () => start(true), Escape: () => { if (!busy) on.back(); },
    };
    if (section.hidden || !act[code]) return false;
    act[code]();
    return true;
  }
  function onKey(e: KeyboardEvent) {
    if (e.repeat && (e.code === 'Enter' || e.code === 'KeyG')) return;
    if (!key(e.code)) return;
    e.preventDefault();
    e.stopImmediatePropagation(); // the game's own keys (Esc pauses, arrows steer) must not also see it
  }
  window.addEventListener('keydown', onKey, true);

  return {
    get isOpen() { return !section.hidden; },
    key,
    open(select) {
      visit++;
      busy = false; failed = false; boards.clear();
      section.hidden = false;
      section.classList.remove('warp');
      try { backdrop ??= createBackdrop(canvas); } catch { /* no WebGL: the screen works on its plain background */ }
      backdrop?.start(on.reduced());
      const at = visit, keep = current()?.id;
      render();
      api.tracks().then(list => {
        if (at !== visit) return;
        tracks = list;
        const want = list.find(t => t.id === (select ?? keep));
        if (want) { band = want.band; index = inBand().indexOf(want); } else index = Math.min(index, Math.max(0, inBand().length - 1));
        render(); loadBoard();
      }, () => { if (at === visit) { failed = true; render(); } });
    },
    close() {
      visit++;
      section.hidden = true;
      backdrop?.stop();
    },
  };
}
