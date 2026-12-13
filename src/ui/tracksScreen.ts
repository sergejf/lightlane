import 'flag-icons/css/flag-icons.min.css';
import type { Api, Board, BoardRow, Result, TrackList, TrackRow } from '../online/api';
import { COUNTRIES } from '../online/countries';
import { dareLine, type Dare } from '../online/challenge';
import { gap, shown, starsText } from '../online/format';
import { createBackdrop, type Backdrop } from './backdrop';
import './tracks.css';

export interface TracksScreen {
  /** Shows the screen and loads the tracks; `select` is the id of the track to start on. */
  open(select?: number): void;
  /** A challenge that came with the link: shown on its track. */
  dare(d: (Dare & { track: number }) | null): void;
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
  /** Opens My tracks. */
  mine(): void;
}

export const BANDS = ['EASY', 'MEDIUM', 'HARD'];
const ACCENT = ['#2ff3ff', '#ffd23f', '#ff2d95'];

export type Child = Node | string | null;
/** An element with a class and children. Text only ever goes in as text nodes: server strings are never parsed as markup. */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...children: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  el.append(...children.filter((c): c is Node | string => c !== null));
  return el;
}
export const fill = (el: HTMLElement, ...children: Child[]) => el.replaceChildren(...children.filter((c): c is Node | string => c !== null));
/** A small flag: the country's, or the United Nations' for a player who gave none. */
export const flag = (country: string | null, fallback: string | null = null): HTMLElement | null => {
  const code = country && COUNTRIES.includes(country) ? country : fallback;
  return code ? h('span', `fi fi-${code}`) : null;
};
export const day = (iso: string): string => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
};

/** A track's top 10 as a table, the viewer's own row marked (and added below when it is outside the ten); null when nobody has raced it. */
export function boardTable(board: Board, trackRows: number): HTMLElement | null {
  if (!board.top.length) return null;
  const line = (r: BoardRow, place: string, who: Child[], cls: string, k: number) => {
    const tr = h('tr', cls,
      h('td', '', place), h('td', 'who', ...who), h('td', 'time', shown(r, trackRows)),
      h('td', 'dim', k === 0 ? 'RECORD' : gap(r, board.top[0])), h('td', 'dim', day(r.at)));
    tr.style.animationDelay = `${k * 28}ms`;
    return tr;
  };
  const mineInTop = board.you && board.you.rank <= board.top.length ? board.you.rank - 1 : -1;
  const rows = board.top.map((r, k) => line(r, k ? String(k + 1) : '♛', [flag(r.country, 'un'), r.name ?? (k === mineInTop ? 'You' : 'Anonymous'), k === mineInTop ? h('small', 'youtag', 'YOU') : null], `m${k + 1}${k === mineInTop ? ' me' : ''}`, k));
  if (board.you && mineInTop < 0) rows.push(line(board.you, String(board.you.rank), ['YOU'], 'me', 10));
  return h('table', 'board', h('thead', '', h('tr', '', ...['#', 'PLAYER', 'RESULT', 'BEHIND', 'SET ON'].map(c => h('th', '', c)))), h('tbody', '', ...rows));
}

export function createTracksScreen(root: HTMLElement, api: Api, on: TracksEvents): TracksScreen {
  const canvas = h('canvas', 'tracks-bg');
  const tabs = h('div', 'tabs'), table = h('div', 'table'), panel = h('div', 'panel'), main = h('main');
  const goName = h('b'), goSub = h('span'), footer = h('footer');
  const back = h('button', 'back', 'Esc  Back');
  back.type = 'button';
  back.addEventListener('click', () => on.back());
  const mineBtn = h('button', 'back mine', 'M  My tracks');
  mineBtn.type = 'button';
  mineBtn.addEventListener('click', () => { if (!busy) on.mine(); });
  const lists = h('div', 'lists');
  const section = h('section', 'tracks',
    canvas,
    h('div', 'tracks-app', h('header', '', h('h1', '', 'ONLINE TRACKS'), tabs, mineBtn, back), main, footer),
    h('div', 'tracks-go', goName, goSub));
  section.hidden = true;
  root.append(section);

  let backdrop: Backdrop | null = null;
  let failed = false, busy = false;
  let band = 0, list: 'top' | 'new' = 'top', visit = 0; // visit: which opening of the screen an answer belongs to
  const boards = new Map<number, Board | 'failed'>();
  // each difficulty has two lists, loaded 50 tracks at a time as the player reaches their end; `at` is the selected row
  const pages = new Map<string, TrackList & { at: number; loading: boolean }>();
  const first = new Set<string>(); // lists whose first tracks are on their way
  const here = () => pages.get(`${band}/${list}`);
  const inBand = () => here()?.tracks ?? [];
  const current = (): TrackRow | undefined => inBand()[here()?.at ?? 0];

  /** Loads the first tracks of the list on screen, or its next 50. `pin` is a track to put first if the page does not hold it (a shared link). */
  function load(pin?: TrackRow) {
    const key = `${band}/${list}`, page = pages.get(key), at = visit;
    if (page ? page.loading || !page.more : first.has(key)) return; // one request per list at a time, its first included
    if (page) page.loading = true; else first.add(key);
    api.tracks(band, list, page?.tracks.length ?? 0).then(next => {
      first.delete(key);
      if (at !== visit) return;
      const seen = new Set(page?.tracks.map(t => t.id)), tracks = [...(page?.tracks ?? []), ...next.tracks.filter(t => !seen.has(t.id))]; // a track published meanwhile can come twice
      if (pin && !tracks.some(t => t.id === pin.id)) tracks.unshift(pin);
      pages.set(key, { ...next, tracks, at: pin ? tracks.findIndex(t => t.id === pin.id) : page?.at ?? 0, loading: false });
      if (key === `${band}/${list}`) { render(); loadBoard(); }
    }, () => { first.delete(key); if (at !== visit) return; if (page) page.loading = false; else if (key === `${band}/${list}`) { failed = true; render(); } });
  }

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
    footer.replaceChildren(...['← →', ' difficulty   ', '↑ ↓', ' track   ', 'T', ' top or new   ', 'Enter', ' race   ', 'G', ' ghost   ', 'M', ' my tracks   ', 'Esc', ' back   ', 'Pad', ' d-pad, A race, X ghost, B back'].map((t, k) => (k % 2 ? t : h('b', '', t))));
    if (failed) {
      main.replaceChildren(h('div', 'down', h('b', '', 'Online tracks are unavailable right now.'), 'Match and Tutorial still work.', button('go', () => on.back(), 'BACK')));
      main.style.display = 'flex';
      return;
    }
    main.style.display = '';
    main.replaceChildren(h('div', 'col', lists, table), h('div', 'col', panel));
    const page = here(), index = page?.at ?? 0;
    lists.replaceChildren(...(['top', 'new'] as const).map(l => {
      const b = button(l === list ? 'on' : '', () => setList(l), h('kbd', '', 'T'),
        h('b', '', l === 'top' ? '★ TOP RATED' : `✦ NEW THIS MONTH${page ? ` (${page.counts.new})` : ''}`),
        h('small', '', l === 'top' ? "The players' favourites, best first" : 'Published in the last 30 days, newest first'));
      b.setAttribute('aria-pressed', String(l === list));
      return b;
    }));
    if (!page) { table.replaceChildren(h('div', 'dim', 'Loading the tracks…')); panel.replaceChildren(); return; }
    const shownRows = page.tracks;
    const body: (HTMLElement | null)[] = [
      h('div', 'row head', h('span', '', '#'), h('span', '', 'TRACK'), h('span', '', 'RATING'), h('span', '', 'LENGTH'), h('span', '', 'RECORD')),
      ...shownRows.map((t, i) => {
        const row = button(`row${i === index ? ' sel' : ''}`, () => select(i),
          h('span', 'dim', String(i + 1)),
          h('span', '', h('div', 'name', t.name, t.isNew && list === 'top' ? h('i', 'new', 'NEW') : null), h('div', 'by', 'by ', flag(t.country), t.author)),
          h('span', t.votes ? 'stars' : 'dim', starsText(t.stars, t.votes)),
          h('span', '', `${t.rows.toLocaleString('en')} rows`),
          h('span', 'time', t.record ? shown(t.record, t.rows) : '—'));
        row.setAttribute('aria-pressed', String(i === index));
        return row;
      }),
      page.more ? h('div', 'dim more', 'Loading more…') : null];
    table.replaceChildren(...body.filter((n): n is HTMLElement => n !== null));
    table.querySelector('.sel')?.scrollIntoView({ block: 'nearest' });
    renderPanel();
  }

  let dared: (Dare & { track: number }) | null = null;
  function renderPanel() {
    const t = current();
    if (!t) { panel.replaceChildren(h('div', 'dim', list === 'new' ? 'No new tracks this month. Yours could be the first: press M.' : 'No tracks here yet.')); return; }
    const board = boards.get(t.id);
    const head = [h('div', 'cap', !t.record ? 'NO RESULTS YET' : t.record.rows >= t.rows ? 'TOP 10 · FASTEST FINISH' : 'TOP 10 · NOBODY HAS FINISHED YET'), h('h2', '', t.name),
      dared?.track === t.id ? h('div', 'dare', '⚔ ', dareLine(dared, t.rows)) : null];
    const note = t.checkpoints > 0 ? h('div', 'note', `⚑ Long track. The clock is topped up at a checkpoint every 250 rows (${t.checkpoints} checkpoints).`) : null;
    const holder = board && board !== 'failed' ? board.top[0] : undefined;
    const race = button('go', () => start(false), 'RACE  ▶', h('small', '', h('kbd', '', 'Enter'), t.record && t.record.rows >= t.rows ? ' on your own' : ' be the first to finish'));
    const ghost = button('go ghost', () => start(true), 'VS GHOST  ▶',
      h('small', '', h('kbd', '', 'G'), t.record ? ` ${holder?.name ?? (holder ? 'Anonymous' : 'the record')}, ${shown(t.record, t.rows)}` : ' No record yet'));
    ghost.disabled = !t.record;
    const startRow = h('div', 'start', race, ghost);

    if (!board) { fill(panel, ...head, h('div', 'dim', 'Loading the leaderboard…'), note, startRow); return; }
    if (board === 'failed') { fill(panel, ...head, h('div', 'you', 'The leaderboard could not be loaded.'), note, startRow); return; }
    const hint = board.you ? null
      : h('div', 'you', board.top.length === 0 ? 'Nobody has raced this track yet: be the first.'
        : board.top.length < 10 ? `Only ${board.top.length} ${board.top.length === 1 ? 'result' : 'results'} so far: any run puts you on the board.` : 'You have not raced this track yet.');
    fill(panel, ...head,
      boardTable(board, t.rows),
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
    const page = here(), n = page?.tracks.length ?? 0;
    if (!page || !n || busy) return;
    if (i >= n && page.more) { load(); return; } // past the last loaded row: fetch the next ones rather than wrap round
    page.at = (i + n) % n;
    if (page.at >= n - 5) load();
    backdrop?.kick(); on.move();
    render(); loadBoard();
  }
  function show() { backdrop?.kick(); on.move(); render(); if (here()) loadBoard(); else load(); }
  function setBand(k: number) { if (!busy) { band = (k + 3) % 3; show(); } }
  function setList(l: 'top' | 'new') { if (!busy) { list = l; show(); } }
  table.addEventListener('scroll', () => { if (table.scrollTop + table.clientHeight >= table.scrollHeight - 80) load(); });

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
      ArrowLeft: () => setBand(band - 1), ArrowRight: () => setBand(band + 1), ArrowUp: () => select((here()?.at ?? 0) - 1), ArrowDown: () => select((here()?.at ?? 0) + 1),
      KeyT: () => setList(list === 'top' ? 'new' : 'top'), KeyM: () => { if (!busy) on.mine(); },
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
    dare(d) { dared = d; if (!section.hidden) renderPanel(); },
    open(select) {
      visit++;
      busy = false; failed = false; boards.clear();
      section.hidden = false;
      section.classList.remove('warp');
      try { backdrop ??= createBackdrop(canvas); } catch { /* no WebGL: the screen works on its plain background */ }
      backdrop?.start(on.reduced());
      const at = visit, want = select ?? current()?.id;
      pages.clear(); first.clear();
      render();
      if (want === undefined) { load(); return; }
      // come back to the track just raced, or open on a shared one: found by its id, then shown in its own difficulty
      api.summary(want).then(t => {
        if (at !== visit) return;
        band = t.band; if (list === 'new' && !t.isNew) list = 'top';
        load(t);
      }, () => { if (at === visit) load(); });
    },
    close() {
      visit++;
      section.hidden = true;
      backdrop?.stop();
    },
  };
}
