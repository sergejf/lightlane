import type { Api, Board, Me, Mine, MyTracks, Result, Stats } from '../online/api';
import { statsView } from './statsView';
import { keyBox, type KeyDeps } from './keyBox';
import { challengeText } from '../online/challenge';
import { countryFromLanguage } from '../online/countries';
import { fileName, shown, starsText } from '../online/format';
import { EXAMPLE_FILE, trackFileOf } from '../online/trackFile';
import { roadOf } from '../sim/track';
import { TILE_COLOR } from '../render/world';
import { box, confirmBox, download, openAddTrack, refusalText, TUNE_NAMES, type Box } from './addTrack';
import { createBackdrop, type Backdrop } from './backdrop';
import { button, fill, h, type Child } from './dom';
import { askName } from './nameBox';
import { BANDS, boardTable, day, flag } from './tracksScreen';
import './tracks.css';

export interface MineScreen { open(): void; close(): void; key(code: string): boolean; readonly isOpen: boolean }
export interface MineEvents {
  back(): void;
  /** Gets a race on one of the player's own tracks ready and resolves to the call that begins it. */
  test(id: number, best: Result | null): Promise<() => void>;
  move(): void;
  reduced(): boolean;
  /** Plays tune 0..2, or with -1 goes back to the menu's music. */
  preview(tune: number): void;
  /** A banner for a moment worth one. */
  cheer(text: string): void;
  /** This browser's key, and what can be done with it. */
  keys: KeyDeps;
}

/** What earns a maker one more public place (the server's rule, shown as goals). */
const EARN = { players: 25, votes: 10, stars: 3.5 };
const RULES = 'A private track not tested or given a new file for 6 months is removed. A public track stays while it is among the 100 best of its difficulty (highest rated and most played); '
  + 'one that stays outside for 6 months is removed. You are warned here first, and Download keeps a copy you can upload again.';

/** The letters of a track file, with the colours the road has in the game. */
const TILES: [string, number | null, string][] = [
  ['.', TILE_COLOR.normal, 'floor'], ['␣', null, 'hole (a space)'], ['G', TILE_COLOR.fast, 'fast'], ['R', TILE_COLOR.slow, 'slow'],
  ['B', TILE_COLOR.jump, 'bounce'], ['C', TILE_COLOR.reverse, 'swapped steering'], ['P', TILE_COLOR.throw, 'throw back'], ['W', TILE_COLOR.warp, 'warp'],
];
const STEPS = [
  ['WRITE', 'A track is a small text file: one line per row of road, five tiles wide. The example explains it all.'],
  ['TEST', 'Add it here. Our test drivers check it can be finished, then you race it in private.'],
  ['PUBLISH', 'Once you reach a quarter of it, publish it. Everyone can race it, rate it and chase your record.'],
];

/** My tracks: the maker's private and public tracks, and everything that can be done with them. */
export function createMineScreen(root: HTMLElement, api: Api, on: MineEvents): MineScreen {
  const canvas = h('canvas', 'tracks-bg');
  const who = h('div', 'who'), table = h('div', 'table'), panel = h('div', 'panel'), main = h('main'), footer = h('footer', '', RULES);
  const add = button('go add', () => addTrack(), '+ ADD A TRACK ', h('kbd', '', 'A'));
  const back = button('back', () => { if (!busy) on.back(); }, 'Esc  Back');
  const section = h('section', 'tracks mine', canvas, h('div', 'tracks-app', h('header', '', h('h1', '', 'MY TRACKS'), who, add, back), main, footer));
  section.hidden = true;
  section.style.setProperty('--accent', '#3dff8f');
  root.append(section);

  let backdrop: Backdrop | null = null;
  let data: MyTracks | null = null, me: Me | null = null, failed = false, busy = false, visit = 0;
  const boards = new Map<number, Board | 'failed'>(); // a public track's top 10, fetched when it is first looked at
  const played = new Map<number, Stats | 'loading' | 'failed'>(); // and how it is played, the same way: asked once per visit
  let shownId = 0; // the track the box was last drawn for
  let tested = 0; // the track a test was started on: selected again when the screen comes back
  let copied = 0; // the track whose link was just copied: its button says so
  let sel = 0, act = 0, note = ''; // the selected track, the selected button of its panel, and a line about the last thing done
  let modal: Box | null = null, asking = false; // a box is up: its own keys rule

  const current = (): Mine | undefined => data?.tracks[sel];

  function load(select?: number) {
    const at = ++visit;
    boards.clear(); played.clear();
    Promise.all([api.mine(), api.me()]).then(([mine, player]) => {
      if (at !== visit) return;
      data = mine; me = player; failed = false;
      const i = mine.tracks.findIndex(t => t.id === (select ?? current()?.id));
      sel = i >= 0 ? i : Math.min(sel, Math.max(0, mine.tracks.length - 1));
      render();
    }, () => { if (at === visit) { failed = true; render(); } });
  }

  /** The warning a track about to be removed carries, or nothing. */
  const warning = (t: Mine): string | null => !t.removal ? null
    : t.private ? `Not used for over 5 months: will be removed on ${day(t.removal)}. Test or edit it to keep it. Download it to keep a copy.`
      : `Outside the 100 best in ${BANDS[t.band][0]}${BANDS[t.band].slice(1).toLowerCase()} (#${t.rank}): will be removed on ${day(t.removal)} unless it climbs back. Download it to keep a copy.`;

  /** Puts a challenge (what the maker did, how few others managed, the track's link) on the clipboard and says so on the button itself; where the browser will not, the link is shown to be copied by hand. */
  function copy(t: Mine) {
    const url = `${location.origin}${location.pathname}?t=${t.id}&by=${data!.player}`;
    const text = challengeText({ track: t.name, rows: t.rows, mine: t.test, finished: t.finished, players: t.players, url });
    (navigator.clipboard?.writeText(text) ?? Promise.reject(new Error('no clipboard'))).then(
      () => { copied = t.id; note = `Copied, ready to paste in a message: ${text}`; },
      () => { note = `Copy this and send it: ${text}`; }).then(renderPanel);
  }
  function loadBoard(t: Mine) {
    const at = visit;
    boards.set(t.id, 'failed'); // until it answers: asked once per visit
    api.board(t.id).then(b => { if (at === visit) { boards.set(t.id, b); if (current()?.id === t.id) renderPanel(); } }, () => { if (at === visit && current()?.id === t.id) renderPanel(); });
  }

  function loadStats(t: Mine) {
    const at = visit, done = (s: Stats | 'failed') => { if (at === visit) { played.set(t.id, s); if (current()?.id === t.id) renderPanel(); } };
    played.set(t.id, 'loading');
    api.stats(t.id).then(done, () => done('failed'));
  }

  /** What can be done with a track: the steps of its way to the public first, in order; housekeeping (`minor`) after. */
  function actions(t: Mine): { label: string; cls?: string; off?: string; minor?: boolean; run(): void }[] {
    const dl = { label: '⬇ Download', minor: true, run: () => save(t) };
    if (t.hidden) return []; // the owner hid it: there is nothing to do with it here
    if (!t.private) return [{ label: 'RACE  ▶', cls: 'go', run: () => test(t) }, { label: copied === t.id ? '✓ CHALLENGE COPIED' : '🔗 COPY CHALLENGE', cls: copied === t.id ? 'copied' : '', run: () => copy(t) }, dl];
    return [
      { label: 'TEST  ▶', cls: 'go', run: () => test(t) },
      { label: t.canPublish ? 'PUBLISH' : '🔒 PUBLISH', cls: 'pub', off: t.canPublish ? undefined : t.unproven ? 'Finish the track first: the test drivers could not.' : 'Test it first: reach a quarter of the track.', run: () => publish(t) },
      { label: '✎ Edit', minor: true, run: () => addTrack(t) },
      ...(t.canPublish ? [{ label: '◆ Difficulty', minor: true, run: () => rate(t) }] : []), // theirs to say once they have driven it
      dl,
      { label: 'Delete', cls: 'del', minor: true, run: () => remove(t) },
    ];
  }

  function render() {
    backdrop?.setColor('#3dff8f');
    fill(who, me?.name ? h('span', 'lead', 'Racing as') : null, me?.name ? flag(me.country, 'un') : null, me?.name ? h('b', '', me.name) : null,
      button('link', () => rename(), me?.name ? '✎ Change' : 'Choose a nickname'),
      button('link', () => device(false), '⇄ Play on another device'),
      data?.player ? h('small', '', `player no. ${data.player}`) : null);
    if (failed) {
      main.replaceChildren(h('div', 'down', h('b', '', 'My tracks are unavailable right now.'), 'Match and Tutorial still work.', button('go', () => on.back(), 'BACK')));
      main.style.display = 'flex';
      return;
    }
    const empty = !!data && !data.tracks.length;
    add.hidden = empty; footer.hidden = empty; // the first visit has one big invitation instead
    if (empty) {
      const swatch = ([letter, color, name]: typeof TILES[number]) => {
        const s = h('kbd', color === null ? 'hole' : '', letter);
        if (color !== null) s.style.background = `#${color.toString(16).padStart(6, '0')}`;
        return h('span', 'tile', s, name);
      };
      main.replaceChildren(h('div', 'welcome',
        h('h2', '', 'Make your own track'),
        h('p', 'lede', 'Build a road, race it yourself, then let everyone try to beat you.'),
        h('ol', 'steps', ...STEPS.map(([title, text], k) => h('li', '', h('b', '', `${k + 1}`), h('strong', '', title), h('span', '', text)))),
        h('div', 'legend', ...TILES.map(swatch)),
        h('div', 'start', button('go', () => addTrack(), '+ ADD A TRACK ', h('kbd', '', 'A')), button('alt', () => download('lightlane-track.json', EXAMPLE_FILE), '⬇ Download an example')),
        h('p', 'dim', `You have 20 private places and ${data!.places} public ones.`),
        note ? h('div', 'you', note) : null));
      main.style.display = 'flex';
      return;
    }
    main.style.display = '';
    main.replaceChildren(h('div', 'col', table), h('div', 'col', panel));
    if (!data) { table.replaceChildren(h('div', 'dim', 'Loading your tracks…')); panel.replaceChildren(); return; }
    const all = data.tracks, priv = all.filter(t => t.private), pub = all.filter(t => !t.private);
    const row = (t: Mine) => {
      const i = all.indexOf(t);
      const b = button(`row${i === sel ? ' sel' : ''}`, () => select(i),
        h('span', '', h('div', 'name', t.name, t.removal ? h('i', 'warn', `⚠ leaves ${day(t.removal)}`) : null, t.hidden ? h('i', 'warn', 'hidden') : null),
          h('div', 'by', `${BANDS[t.band]} · ${t.rows.toLocaleString('en')} rows`)),
        h('span', t.private || !t.votes ? 'dim' : 'stars', t.private ? (t.test ? `tested: ${shown(t.test, t.rows)}` : 'not tested yet') : starsText(t.stars, t.votes)),
        h('span', 'dim', t.private ? '' : `${t.players} ${t.players === 1 ? 'player' : 'players'}`));
      b.setAttribute('aria-pressed', String(i === sel));
      return b;
    };
    fill(table,
      h('div', 'row head', h('span', '', `PRIVATE · ${priv.length} of 20`), h('span', '', priv.length ? 'YOUR TEST' : ''), h('span', '', '')),
      ...(priv.length ? priv.map(row) : [h('div', 'dim more', 'None waiting. Press A to add a track.')]),
      h('div', 'row head', h('span', '', `PUBLIC · ${pub.length} of ${data.places}`), h('span', '', pub.length ? 'RATING' : ''), h('span', '', pub.length ? 'PLAYERS' : '')),
      ...(pub.length ? pub.map(row) : [h('div', 'dim more', 'Nothing published yet. Test a private track, then press Publish.')]));
    table.querySelector('.sel')?.scrollIntoView({ block: 'nearest' });
    renderPanel();
  }

  function renderPanel() {
    const t = current();
    if (!t) { fill(panel, h('h2', '', 'Make your own track'), h('p', 'dim', 'A track is a small text file. Add one, test it, and publish it for everyone to race.'), note ? h('div', 'you', note) : null); return; }
    const acts = actions(t);
    act = Math.max(0, Math.min(act, acts.length - 1));
    const chip = (done: boolean, text: string) => h('span', done ? 'chip done' : 'chip', done ? '✓ ' : '', text);
    const stat = (label: string, value: Child, cls = '') => h('div', `stat ${cls}`, h('small', '', label), h('b', '', value));
    const btn = (a: (typeof acts)[number]) => {
      const k = acts.indexOf(a), b = button(`${a.cls ?? ''}${k === act ? ' at' : ''}`, a.run, a.label);
      b.disabled = !!a.off;
      if (a.off) b.title = a.off;
      return b;
    };
    const stats = h('div', 'stats', stat('DIFFICULTY', BANDS[t.band], `d${t.band}`),
      ...(t.private // four tiles each way: a public track's length is in the list beside it
        ? [stat('LENGTH', `${t.rows.toLocaleString('en')} rows`), stat('CLOCK', t.checkpoints ? `${t.checkpoints} checkpoints` : `${t.seconds} s`), stat('MUSIC', `♪ ${TUNE_NAMES[t.tune][0]}`)]
        : [stat('RATING', t.votes ? `${t.stars} ★ (${t.votes})` : 'none yet'), stat('PLAYERS', String(t.players)), stat('PLACE', t.rank ? `#${t.rank}` : '–')]));
    // a private track's way to the public: added, tested far enough, published
    let way: Child[] = [];
    if (t.private) {
      const need = t.unproven ? t.rows : Math.ceil(t.rows / 4), got = Math.min(t.test?.rows ?? 0, t.rows), done = t.canPublish;
      const bar = h('div', 'bar', h('i', done ? 'done' : ''), h('u', ''));
      (bar.firstChild as HTMLElement).style.width = `${(got / t.rows) * 100}%`;
      (bar.lastChild as HTMLElement).style.left = `${(need / t.rows) * 100}%`;
      bar.setAttribute('role', 'img');
      bar.setAttribute('aria-label', `Your test reached row ${got} of ${t.rows}; publishing opens at row ${need}`);
      way = [
        h('ol', 'way', h('li', 'done', '✓ Added'), h('li', done ? 'done' : 'now', `${done ? '✓' : '2'} Tested`), h('li', done ? 'now' : '', '3 Published')),
        bar,
        h('div', 'note', !t.test ? 'Not tested yet.' : `Your best test: ${shown(t.test, t.rows)}${got < t.rows ? ` of ${t.rows.toLocaleString('en')}` : ''}.`,
          t.unproven && !done ? ' The test drivers could not finish this track.' : ''),
        h('div', done ? 'next ok' : 'next', done ? 'Ready: press Publish to let everyone race it.'
          : t.unproven ? 'Next: finish it once. Your first finish sets its clock and unlocks Publish.' : 'Next: test it and reach the marker (a quarter of the track) to unlock Publish.'),
      ];
    }
    const publicFacts = (t: Mine): Child[] => {
      if (t.private || t.hidden) return [];
      if (!boards.has(t.id)) loadBoard(t);
      if (!played.has(t.id)) loadStats(t);
      const board = boards.get(t.id), hard = t.hard.reduce((a, b) => a + b, 0);
      const bar = h('div', 'hardbar', ...t.hard.map((n, k) => { const b = h('b', `d${k}`); b.style.flexGrow = String(n); return n ? b : null; }));
      bar.setAttribute('role', 'img');
      bar.setAttribute('aria-label', t.hard.map((n, k) => `${BANDS[k].toLowerCase()} ${n}`).join(', '));
      return [
        ...(hard ? [h('div', 'cap2', `HOW PLAYERS RATED ITS DIFFICULTY · ${hard} ${hard === 1 ? 'vote' : 'votes'}`), bar,
          h('div', 'hardkey', ...t.hard.map((n, k) => h('span', `d${k}`, `${BANDS[k][0]}${BANDS[k].slice(1).toLowerCase()} `, h('b', '', String(n)))))] : []),
        h('div', 'cap2', t.players ? `TOP 10 · ${t.finished} of ${t.players} ${t.players === 1 ? 'player' : 'players'} finished` : 'TOP 10'),
        board && board !== 'failed' ? boardTable(board, t.rows) : null,
        t.players ? null : h('div', 'next', 'Nobody else has raced it yet. Copy the challenge and dare someone to finish it.'),
        ...statsView(played.get(t.id) ?? 'loading', t.rows),
      ];
    };
    const warn = warning(t), main = acts.filter(a => !a.minor), minor = acts.filter(a => a.minor);
    // what there is to read scrolls; what there is to do stays in sight under it
    const body = h('div', 'facts'), was = panel.querySelector('.facts'), kept = was && shownId === t.id ? was.scrollTop : 0; // a redraw of the same track must not jump back to the top
    shownId = t.id;
    fill(body, h('div', 'cap', t.private ? 'PRIVATE · ONLY YOU CAN SEE IT' : 'PUBLIC · EVERYONE CAN RACE IT'), h('h2', '', t.name), stats,
      t.private && !t.unproven ? h('div', 'note', `An expert needs about ${t.predicted} s.`) : null,
      ...way,
      t.private ? null : h('div', 'chips', 'One more public place when it has: ', chip(t.players >= EARN.players, `${Math.min(t.players, EARN.players)} of ${EARN.players} players`),
        chip(t.votes >= EARN.votes, `${Math.min(t.votes, EARN.votes)} of ${EARN.votes} votes`), chip(t.votes > 0 && (t.stars ?? 0) >= EARN.stars, `${EARN.stars}★ or more`)),
      ...publicFacts(t),
      t.hidden ? h('div', 'you', "Hidden by the game's owner. It still takes its place.") : null, warn ? h('div', 'warnbox', warn) : null);
    fill(panel, body,
      note ? h('div', 'you', note) : null,
      main.length ? h('div', 'start acts', ...main.map(btn)) : null,
      minor.length ? h('div', 'minor', ...minor.map(btn)) : null);
    body.scrollTop = kept;
  }

  function select(i: number) {
    const n = data?.tracks.length ?? 0;
    if (!n || busy) return;
    sel = (i + n) % n; act = 0; note = ''; copied = 0;
    backdrop?.kick(); on.move();
    render();
  }
  function step(d: number) {
    const t = current();
    if (!t || busy) return;
    const n = actions(t).length;
    if (!n) return;
    act = (act + d + n) % n;
    on.move();
    renderPanel();
  }
  const say = (text: string) => { note = text; renderPanel(); };
  const opened = (b: Box) => { modal = b; };
  const closed = () => { modal = null; };

  function test(t: Mine) {
    if (busy) return;
    busy = true; tested = t.id;
    say('Loading the track…');
    on.test(t.id, t.test).then(begin => begin(), () => { busy = false; say('The track could not be loaded. Try again in a moment.'); });
  }
  function save(t: Mine) {
    api.track(t.id).then(load => { download(fileName(t.name), trackFileOf(roadOf(load.def.rows))); say('Downloaded. The file can be uploaded again as it is.'); },
      () => say('The track could not be downloaded. Try again in a moment.'));
  }
  function publish(t: Mine) {
    opened(confirmBox(root, `Publish “${t.name}”?`, 'Everyone will be able to race it. A public track cannot be changed or deleted afterwards. Publish only tracks you made yourself.', 'PUBLISH',
      async () => { await api.publish(t.id); note = 'Published. It is now under New this month.'; on.cheer('PUBLISHED'); load(t.id); }, closed));
  }
  /** The maker's own word on the difficulty, in place of the test drivers'. */
  function rate(t: Mine) {
    const end = () => { b.close(); closed(); };
    const b = box(root, end, () => picks[(picks.indexOf(document.activeElement as HTMLButtonElement) + 1) % 3].focus()), error = h('p', 'namebox-error');
    const picks = BANDS.map((name, k) => button(`namebox-go d${k}${k === t.band ? '' : ' ghost'}`, () => {
      for (const p of picks) p.disabled = true;
      api.setBand(t.id, k).then(() => { note = `“${t.name}” is now ${name}.`; end(); load(t.id); }, (e: Error) => { for (const p of picks) p.disabled = false; error.textContent = refusalText(e); });
    }, name));
    b.body.append(h('h2', '', `How hard is “${t.name}”?`),
      h('p', '', `It is listed as ${BANDS[t.band]}. You have driven it, so the call is yours. Once it is public, players vote on it too, and enough votes can change it.`),
      error, h('div', 'mine-pair even three', ...picks));
    picks[t.band].focus();
    opened({ close: end });
  }
  function remove(t: Mine) {
    opened(confirmBox(root, `Delete “${t.name}”?`, 'The track and your test result on it are deleted for good. Download it first if you want a copy.', 'DELETE',
      async () => { await api.remove(t.id); note = `“${t.name}” was deleted.`; load(); }, closed, true));
  }
  /** The key: show it, take another device's, or replace it. `fresh` is for someone with nothing here yet. */
  function device(fresh: boolean) {
    if (asking || modal || busy) return;
    opened(keyBox(root, me && data ? { ...me, player: data.player || me.player } : me, data?.tracks.length ?? 0, fresh, on.keys, closed));
  }
  /** Name and country: needed before making a track, and changeable at any time. */
  async function rename(): Promise<boolean> {
    if (asking || modal) return false;
    asking = true;
    const saved = await askName(root, me?.country ?? countryFromLanguage(navigator.language), async (name, country) => { await api.setMe(name, country); me = { player: me?.player ?? null, name, country, wish: me?.wish ?? false }; },
      { title: me?.name ? 'Name and country' : 'Who makes these tracks?', text: 'Your nickname is shown as the author of your tracks and next to your results.', name: me?.name ?? '', no: 'Cancel',
        ...(me?.name || data?.tracks.length ? {} : { other: { label: 'I already play on another device', run: () => { asking = false; device(true); } } }) });
    asking = false;
    if (!section.hidden) render();
    return saved;
  }
  async function addTrack(edit?: Mine) {
    if (busy || modal || asking || failed || !data) return;
    if (!me?.name && !await rename()) return;
    opened(openAddTrack(root, api, {
      edit, preview: on.preview,
      done(track, wantTest) {
        closed();
        if (!track) return;
        note = edit ? 'Saved.' : 'Added to your private tracks.';
        if (wantTest) test(track); else load(track.id);
      },
    }));
  }

  function key(code: string): boolean {
    if (section.hidden) return false;
    if (modal) { if (code === 'Escape') modal.close(); return true; } // only the gamepad comes this way while a box is up
    if (asking) return true;
    const keys: Record<string, () => void> = {
      ArrowUp: () => select(sel - 1), ArrowDown: () => select(sel + 1), ArrowLeft: () => step(-1), ArrowRight: () => step(1),
      Enter: () => { const t = current(); if (failed) on.back(); else if (!t) void addTrack(); else { const a = actions(t)[act]; if (a && !a.off) a.run(); } },
      KeyA: () => void addTrack(), Escape: () => { if (!busy) on.back(); },
    };
    if (!keys[code]) return false;
    keys[code]();
    return true;
  }
  function onKey(e: KeyboardEvent) {
    if (section.hidden || modal || asking) return; // a box handles its own keys, typing included
    if (e.repeat && e.code === 'Enter') return;
    if (!key(e.code)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
  }
  window.addEventListener('keydown', onKey, true);

  return {
    get isOpen() { return !section.hidden; },
    key,
    open() {
      busy = false; failed = false; note = '';
      section.hidden = false;
      try { backdrop ??= createBackdrop(canvas); } catch { /* no WebGL: plain background */ }
      backdrop?.start(on.reduced());
      render();
      load(tested || undefined); // back from a test: on the track just tested, also one tested straight from the Add a track box
      tested = 0;
    },
    close() {
      visit++;
      modal?.close();
      section.hidden = true;
      backdrop?.stop();
    },
  };
}
