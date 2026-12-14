import type { TrackList, TrackRow } from '../online/api';
import { starsText } from '../online/format';
import { RIVALS } from '../rivals';
import { createBackdrop, type Backdrop } from './backdrop';
import { flag } from './tracksScreen';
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
  /** One of the two lists of a difficulty as the Online tracks screen shows it: built-in and players' tracks together, in the server's order. Fails when the server cannot be reached. */
  online(band: number, list: 'top' | 'new'): Promise<TrackList>;
  back(): void;
  move(): void;
  reduced(): boolean;
  /** The rival chosen, 1 to 5. */
  rival(): number;
  setRival(n: number): void;
  /** Wins and losses against a rival. */
  record(n: number): [number, number];
  /** Whether this player has already said they would play a friend; false when the server cannot say. */
  wished(): Promise<boolean>;
  /** Says it. Fails with a server refusal. */
  wish(): Promise<void>;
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
interface Entry { id: number; name: string; rows: number; stars: number | null; votes: number; author: string; country: string | null; isNew: boolean }

/**
 * Setting a match up: three tracks and a rival. Looks and drives like the online tracks screen, and lists what it lists (Top rated, New this month)
 * when the server answers; without the server, the built-in tracks.
 */
export function createMatchScreen(root: HTMLElement, tracks: { name: string; rows: number }[], on: MatchEvents): MatchScreen {
  const canvas = h('canvas', 'tracks-bg');
  const tabs = h('div', 'tabs'), lists = h('div', 'lists'), table = h('div', 'table'), panel = h('div', 'panel'), footer = h('footer');
  const goName = h('b'), goSub = h('span');
  const section = h('section', 'tracks match', canvas,
    h('div', 'tracks-app', h('header', '', h('h1', '', 'MATCH'), tabs, button('back', () => { if (!busy) on.back(); }, 'Esc  Back')), h('main', '', h('div', 'col', lists, table), h('div', 'col', panel)), footer),
    h('div', 'tracks-go', goName, goSub));
  section.hidden = true;
  root.append(section);

  let backdrop: Backdrop | null = null;
  let band = 0, index = 0, busy = false;
  let picks: number[] = [], visit = 0, note = '', list: 'top' | 'new' = 'top';
  // the other kind of rival: a friend over the internet. Planned, so it can be looked at and asked for, not started
  let friend = false, wished = false, wishing = false;
  // shortcut: only the 50 best player tracks of each difficulty are offered, no paging; add it when a difficulty holds more worth playing
  const online = new Map<string, TrackList>(); // by list and difficulty, as they arrive
  const built = new Map(tracks.map((t, id) => [t.name, id]));
  // over 1000 rows a round cannot be finished inside a match's time limit: those stay out
  const inBand = (): Entry[] => {
    const got = online.get(`${list}${band}`);
    if (got) return got.tracks.filter((o: TrackRow) => o.checkpoints === 0).map(o => ({ ...o, id: built.get(o.name) ?? ONLINE + o.id }));
    // no server (yet): the built-in tracks of this difficulty, none of them new
    return list === 'new' ? [] : tracks.map((t, id) => ({ ...t, id, stars: null, votes: 0, author: 'Lightlane', country: null, isNew: false })).filter(t => Math.min(2, Math.floor(t.id / 4)) === band);
  };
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
    footer.replaceChildren(...['← →', ' difficulty   ', '↑ ↓', ' track   ', 'T', ' top or new   ', 'Enter', ' add, then start   ', 'Backspace', ' remove   ', 'Tab', ' rival   ', 'F', ' computer or friend   ', 'Space', ' quick match   ', 'Esc', ' back   ', 'Pad', ' A add, LB remove, Y rival, X quick, B back']
      .map((t, k) => (k % 2 ? t : h('b', '', t))));
    const fresh = online.get(`new${band}`)?.counts.new;
    lists.replaceChildren(...(['top', 'new'] as const).map(l => {
      const b = button(l === list ? 'on' : '', () => setList(l), h('kbd', '', 'T'),
        h('b', '', l === 'top' ? '★ TOP RATED' : `✦ NEW THIS MONTH${fresh === undefined ? '' : ` (${fresh})`}`),
        h('small', '', l === 'top' ? "The players' favourites, best first" : 'Published in the last 30 days, newest first'));
      b.setAttribute('aria-pressed', String(l === list));
      return b;
    }));
    const shownRows = inBand();
    index = Math.max(0, Math.min(index, shownRows.length - 1));
    table.replaceChildren(
      h('div', 'row head', h('span', '', '#'), h('span', '', 'TRACK'), h('span', '', 'RATING'), h('span', '', 'LENGTH'), h('span', '', 'ROUND')),
      ...(shownRows.length ? [] : [h('div', 'dim', list === 'new' ? 'No new tracks this month in this difficulty.' : 'No tracks here.')]),
      ...shownRows.map((t, i) => {
        const rounds = picks.flatMap((p, k) => (p === t.id ? [k + 1] : []));
        const row = button(`row${i === index ? ' sel' : ''}`, () => { select(i); add(); },
          h('span', 'dim', String(i + 1)), h('span', '', h('div', 'name', t.name, t.isNew && list === 'top' ? h('i', 'new', 'NEW') : null), h('div', 'by', 'by ', flag(t.country), t.author)),
          h('span', t.votes ? 'stars' : 'dim', starsText(t.stars, t.votes)), h('span', '', `${t.rows.toLocaleString('en')} rows`),
          h('span', 'time', rounds.length ? rounds.join(' + ') : ''));
        row.setAttribute('aria-pressed', String(i === index));
        return row;
      }));
    table.querySelector('.sel')?.scrollIntoView({ block: 'nearest' });

    const n = on.rival(), rival = RIVALS[n - 1], [won, lost] = on.record(n);
    const few = shownRows.length < 3;
    const start = button('go', go, 'START MATCH  ▶', h('small', '', h('kbd', '', 'Enter'), friend ? ' not ready yet' : picks.length < 3 ? ` pick ${3 - picks.length} more` : ` against ${rival.name}`));
    start.disabled = friend || picks.length < 3;
    const want = button(wished ? 'wish done' : 'wish', wish, wished ? '✓ Thanks, counted' : "👍 I'd play this");
    want.disabled = wished || wishing;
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
      // the kind of rival is its own choice, always in sight; the strength of the computer comes under it
      h('div', 'kinds', ...([[false, '🤖 COMPUTER', 'Five rivals, Rookie to Machine'], [true, '👥 A FRIEND', '🔒 Over the internet · planned']] as const).map(([f, title, sub]) => {
        const b = button(f === friend ? 'on' : '', () => setFriend(f), h('b', '', title), h('small', '', sub));
        b.setAttribute('aria-pressed', String(f === friend));
        return b;
      })),
      friend
        ? h('div', 'rival alone', h('div', '', h('h2', '', 'A friend'), h('div', 'note', 'Race another player over the internet, best of three.'),
          h('div', 'you planned', h('b', '', '🔒 Planned. Not ready yet.'), want)))
        : h('div', 'rival',
          button('step', () => setRival(n - 1), '◂'),
          h('div', '', h('h2', '', rival.name), h('div', 'level', ...RIVALS.map((_, k) => h('b', k < n ? 'on' : ''))), h('div', 'note', rival.line),
            h('div', 'you', won + lost ? `You ${won} – ${lost} ${rival.name}` : `You have not played ${rival.name} yet`)),
          button('step', () => setRival(n + 1), '▸')),
      ...(note ? [h('div', 'you', note)] : []),
      h('div', 'start', start, Object.assign(button('go ghost', quick, 'QUICK MATCH  ▶', h('small', '', h('kbd', '', 'Space'), few ? ' needs three tracks in this list' : ` three ${list === 'new' ? 'new ' : ''}${BANDS[band].toLowerCase()} tracks`)), { disabled: few || friend })));
  }

  function select(i: number) {
    const n = inBand().length;
    if (busy) return;
    index = (i + n) % n;
    backdrop?.kick(); on.move(); render();
  }
  function setList(l: 'top' | 'new') {
    if (busy) return;
    list = l; index = 0;
    on.move(); render();
  }
  function setBand(k: number) {
    if (busy) return;
    band = (k + 3) % 3; index = 0;
    backdrop?.kick(); on.move(); render();
  }
  function setRival(n: number) {
    if (busy) return;
    friend = false; // stepping through the computer rivals is choosing the computer
    on.setRival((n + 4) % 5 + 1);
    on.move(); render();
  }
  function setFriend(f: boolean) {
    if (busy || f === friend) return;
    friend = f;
    on.move(); render();
  }
  function wish() {
    if (wished || wishing) return;
    wishing = true; note = '';
    on.wish().then(() => { wished = true; }, () => { note = 'That could not be counted just now. Try again later.'; }).then(() => { wishing = false; if (!section.hidden) render(); });
  }
  function add() {
    const t = inBand()[index];
    if (busy || picks.length >= 3 || !t) return;
    names.set(t.id, t.name);
    picks.push(t.id);
    on.move(); render();
  }
  function quick() {
    if (busy || friend || inBand().length < 3) return;
    const pool = inBand().map(t => { names.set(t.id, t.name); return t.id; });
    picks = [];
    while (picks.length < 3) picks.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    render(); go();
  }
  function go() {
    if (busy || friend || picks.length < 3) return;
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
      Tab: () => setRival(on.rival() + 1), KeyF: () => setFriend(!friend), KeyT: () => setList(list === 'top' ? 'new' : 'top'), Space: quick, Escape: () => { if (!busy) on.back(); },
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
      busy = false; picks = []; note = ''; friend = false;
      const at = ++visit;
      on.wished().then(w => { if (at === visit) { wished = w; if (!busy) render(); } }, () => {});
      // the players' tracks arrive when they arrive; without them the built-in tracks are all there is, as before
      for (const l of ['top', 'new'] as const) for (const k of [0, 1, 2]) on.online(k, l).then(got => { if (at === visit) { online.set(`${l}${k}`, got); if (!busy) render(); } }, () => {});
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
