import type { Api, Me, Mine, MyTracks, Result } from '../online/api';
import { countryFromLanguage } from '../online/countries';
import { fileName, shown, starsText } from '../online/format';
import { EXAMPLE_FILE, trackFileOf } from '../online/trackFile';
import { TILE_COLOR } from '../render/world';
import { button, confirmBox, download, openAddTrack, refusalText, type Box } from './addTrack';
import { createBackdrop, type Backdrop } from './backdrop';
import { askName } from './nameBox';
import { BANDS, day, fill, flag, h, type Child } from './tracksScreen';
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
  let sel = 0, act = 0, note = ''; // the selected track, the selected button of its panel, and a line about the last thing done
  let modal: Box | null = null, asking = false; // a box is up: its own keys rule

  const current = (): Mine | undefined => data?.tracks[sel];

  function load(select?: number) {
    const at = ++visit;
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

  function actions(t: Mine): { label: string; cls?: string; off?: string; run(): void }[] {
    const dl = { label: '⬇ DOWNLOAD', run: () => save(t) };
    if (t.hidden) return []; // the owner hid it: there is nothing to do with it here
    if (!t.private) return [{ label: 'RACE  ▶', cls: 'go', run: () => test(t) }, dl];
    return [
      { label: 'TEST  ▶', cls: 'go', run: () => test(t) },
      { label: 'EDIT', run: () => addTrack(t) },
      { label: 'PUBLISH', cls: 'pub', off: t.canPublish ? undefined : t.unproven ? 'Finish the track first: the test drivers could not.' : 'Test it first: reach a quarter of the track.', run: () => publish(t) },
      dl,
      { label: 'DELETE', cls: 'del', run: () => remove(t) },
    ];
  }

  function render() {
    backdrop?.setColor('#3dff8f');
    fill(who, me?.name ? h('span', 'lead', 'Racing as') : null, me?.name ? flag(me.country, 'un') : null, me?.name ? h('b', '', me.name) : null,
      button('link', () => rename(), me?.name ? '✎ Change' : 'Choose a nickname'),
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
    const facts: Child[] = t.private
      ? [h('div', 'note', `${t.unproven ? 'The test drivers could not finish it' : `About ${t.predicted} s for an expert`} · ${t.checkpoints ? `${t.checkpoints} checkpoints` : `${t.seconds} s on the clock`}`),
        h('div', 'note', t.test ? `Your test: ${shown(t.test, t.rows)}${t.canPublish ? ' · ready to publish' : t.unproven ? ' · finish the track to publish' : ' · reach a quarter of the track to publish'}`
          : t.unproven ? 'Not tested yet. Your first finish sets its clock and opens publishing.' : 'Not tested yet. Test it: reaching a quarter of it opens publishing.')]
      : [h('div', 'note', `${starsText(t.stars, t.votes)} · ${t.players} ${t.players === 1 ? 'player' : 'players'}${t.rank ? ` · #${t.rank} in ${BANDS[t.band]}` : ''}`),
        h('div', 'chips', 'One more public place when it has: ', chip(t.players >= EARN.players, `${Math.min(t.players, EARN.players)} of ${EARN.players} players`),
          chip(t.votes >= EARN.votes, `${Math.min(t.votes, EARN.votes)} of ${EARN.votes} votes`), chip(t.votes > 0 && (t.stars ?? 0) >= EARN.stars, `${EARN.stars}★ or more`))];
    const warn = warning(t);
    fill(panel, h('div', 'cap', t.private ? 'PRIVATE · ONLY YOU CAN SEE IT' : 'PUBLIC · EVERYONE CAN RACE IT'), h('h2', '', t.name),
      h('div', 'by', `${BANDS[t.band]} · ${t.rows.toLocaleString('en')} rows · tune ${t.tune + 1}`),
      ...facts, t.hidden ? h('div', 'you', "Hidden by the game's owner. It still takes its place.") : null, warn ? h('div', 'warnbox', warn) : null,
      h('div', 'start acts', ...acts.map((a, k) => {
        const b = button(`${a.cls ?? ''}${k === act ? ' at' : ''}`, a.run, a.label);
        b.disabled = !!a.off;
        if (a.off) b.title = a.off;
        return b;
      })),
      acts[act]?.off ? h('div', 'dim', acts[act].off!) : null, note ? h('div', 'you', note) : null);
  }

  function select(i: number) {
    const n = data?.tracks.length ?? 0;
    if (!n || busy) return;
    sel = (i + n) % n; act = 0; note = '';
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
    busy = true;
    say('Loading the track…');
    on.test(t.id, t.test).then(begin => begin(), () => { busy = false; say('The track could not be loaded. Try again in a moment.'); });
  }
  function save(t: Mine) {
    api.track(t.id).then(load => { download(fileName(t.name), trackFileOf(load.def.rows.slice(3, -3))); say('Downloaded. The file can be uploaded again as it is.'); }, // the game added 3 start and 3 finish rows
      () => say('The track could not be downloaded. Try again in a moment.'));
  }
  function publish(t: Mine) {
    opened(confirmBox(root, `Publish “${t.name}”?`, 'Everyone will be able to race it. A public track cannot be changed or deleted afterwards. Publish only tracks you made yourself.', 'PUBLISH',
      async () => { await api.publish(t.id); note = 'Published. It is now under New this month.'; on.cheer('PUBLISHED'); load(t.id); }, closed));
  }
  function remove(t: Mine) {
    opened(confirmBox(root, `Delete “${t.name}”?`, 'The track and your test result on it are deleted for good. Download it first if you want a copy.', 'DELETE',
      async () => { await api.remove(t.id); note = `“${t.name}” was deleted.`; load(); }, closed, true));
  }
  /** Name and country: needed before making a track, and changeable at any time. */
  async function rename(): Promise<boolean> {
    if (asking || modal) return false;
    asking = true;
    const saved = await askName(root, me?.country ?? countryFromLanguage(navigator.language), async (name, country) => { await api.setMe(name, country); me = { name, country }; },
      { title: me?.name ? 'Name and country' : 'Who makes these tracks?', text: 'Your nickname is shown as the author of your tracks and next to your results.', name: me?.name ?? '', no: 'Cancel' });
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
      load();
    },
    close() {
      visit++;
      modal?.close();
      section.hidden = true;
      backdrop?.stop();
    },
  };
}
