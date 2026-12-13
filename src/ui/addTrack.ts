import type { Api, ApiError, Checked, Mine } from '../online/api';
import { cleanName, isReserved } from '../online/names';
import { limitText } from '../online/refusals';
import { EXAMPLE_FILE, FILE_BYTES, parseTrackFile } from '../online/trackFile';
import { BANDS, fill, h, type Child } from './tracksScreen';

type Tick = 'ok' | 'bad' | 'wait';
const CHECKS = ['File format', 'Rows and tiles', 'A way to the finish', 'Test drivers'];
const NAME_RULE = "Use letters, digits and - _ . ' ! ? : only (32 at most).";

/** The four ticks of a check: the first two from reading the file here, the last two from the server. A stage is the first check that failed. */
export function stepsFor(local: ReturnType<typeof parseTrackFile>, server?: Checked): { ticks: Tick[]; reasons: string[] } {
  const upTo = (stage: number, reasons: string[]) => ({ ticks: CHECKS.map((_, k): Tick => (k < stage ? 'ok' : k === stage ? 'bad' : 'wait')), reasons });
  if ('errors' in local) return upTo(local.stage, local.errors);
  if (!server) return { ticks: ['ok', 'ok', 'wait', 'wait'], reasons: [] };
  return server.ok ? { ticks: ['ok', 'ok', 'ok', 'ok'], reasons: [] } : upTo(server.stage, server.reasons);
}

/** What a refused request means, for the player. */
export function refusalText(e: ApiError): string {
  const text: Record<string, string> = {
    taken: 'That track name is already used.',
    unfinished: 'The test drivers could not finish this track: finish it yourself once, then publish it.',
    untested: 'Test it first: reach a quarter of the track.', nameless: 'Choose a nickname first.', bad: 'The server did not accept that.', notfound: 'That track is no longer there.',
  };
  return limitText(e) ?? text[e.message] ?? 'Could not reach the server. Try again in a moment.';
}

/** Saves a text as a file from the page. */
export function download(name: string, text: string): void {
  const a = h('a'), url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  a.href = url; a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function button(cls: string, onPress: () => void, ...children: Child[]): HTMLButtonElement {
  const b = h('button', cls, ...children);
  b.type = 'button';
  b.addEventListener('click', onPress);
  return b;
}

const STEP_NAMES = ['TRACK NAME', 'FILE', 'CHECK'];
/** The three tunes a maker can give a track. */
export const TUNE_NAMES = [['Chase', 'driving'], ['Skyline', 'bright'], ['Vanguard', 'heroic']];

export interface Box { close(): void }
/** A box over the screen that keeps every key from the game beneath it. Esc calls `esc`. */
export function box(root: HTMLElement, esc: () => void, arrows?: () => void): { veil: HTMLElement; body: HTMLElement; close(): void } {
  const body = h('div', 'namebox-box mine-box'), veil = h('div', 'namebox', body);
  body.style.setProperty('--accent', '#3dff8f');
  const keys = (e: KeyboardEvent) => {
    e.stopImmediatePropagation();
    if (e.type === 'keydown' && e.code === 'Escape') { e.preventDefault(); esc(); }
    if (e.type === 'keydown' && arrows && /^Arrow/.test(e.code)) { e.preventDefault(); arrows(); }
  };
  window.addEventListener('keydown', keys, true);
  window.addEventListener('keyup', keys, true);
  root.append(veil);
  return { veil, body, close() { window.removeEventListener('keydown', keys, true); window.removeEventListener('keyup', keys, true); veil.remove(); } };
}

/** Asks yes or no. `onYes` does the deed and may reject; the box then says why and stays. `danger` is for what cannot be undone: red, and the safe answer has the focus. */
export function confirmBox(root: HTMLElement, title: string, text: string, yes: string, onYes: () => Promise<void>, closed: () => void, danger = false): Box {
  const end = () => { b.close(); closed(); };
  const b = box(root, () => end(), () => (document.activeElement === go ? no : go).focus()), error = h('p', 'namebox-error'); // the arrows move between the two answers, as everywhere
  const no = button('namebox-go ghost', end, danger ? 'KEEP IT' : 'NOT YET');
  const go = button('namebox-go', () => {
    go.disabled = true;
    onYes().then(end, (e: ApiError) => { go.disabled = false; error.textContent = refusalText(e); });
  }, yes);
  if (danger) b.body.style.setProperty('--accent', '#ff3b4e');
  b.body.append(h('h2', '', title), h('p', '', text), error, h('div', 'mine-pair even', go, no));
  (danger ? no : go).focus(); // a deletion is never one stray Enter away
  return { close: end };
}

/**
 * Add a track, or edit one, in three steps: name and tune, the file, the check. `done` gets the track if one was saved,
 * and whether the maker wants to test it at once.
 */
export function openAddTrack(root: HTMLElement, api: Api, o: { edit?: Mine; preview(tune: number): void; done(track: Mine | null, test: boolean): void }): Box {
  let step = 1, name = o.edit?.name ?? '', tune: number = o.edit?.tune ?? 0, saved: Mine | null = null, note = '', sending = false;
  const finish = (test = false) => { o.preview(-1); b.close(); o.done(saved, test); };
  // Esc: a file on its way is waited for (leaving now would make a track arrive that nobody sees); otherwise back a step, or out
  const b = box(root, () => { if (sending) return; if (step === 1 || saved) finish(); else { step--; note = ''; show(); } });
  const error = (text: string) => { const p = h('p', 'namebox-error', text); p.setAttribute('role', 'alert'); return p; };
  const link = (cls: string, onPress: () => void, text: string) => button(`mine-link ${cls}`, onPress, text);
  /** One step of the box: the three tabs, a heading, the step's own parts, and the way back and out along the bottom. */
  function frame(heading: string, ...parts: Child[]) {
    const tabs = h('div', 'mine-steps', ...STEP_NAMES.map((n, k) => h('span', k + 1 === step ? 'on' : k + 1 < step || saved ? 'done' : '', `${k + 1 < step || saved ? '✓' : k + 1} ${n}`)));
    // the check step has no Back link: whenever going back is possible there, the CHOOSE ANOTHER FILE button already says it
    const back = step === 2 ? link('b', () => { step--; note = ''; show(); }, '◂ Back: change the name') : null;
    fill(b.body, tabs, h('h2', '', heading), ...parts, h('div', 'mine-foot', back, link('x', () => { if (!sending) finish(); }, saved ? 'Close (Esc)' : 'Cancel (Esc)')));
  }

  function show() {
    if (step === 1) return nameStep();
    return fileStep();
  }
  function nameStep() {
    const input = h('input'), err = error(note);
    input.maxLength = 32; input.value = name; input.autocomplete = 'off'; input.spellcheck = false;
    input.addEventListener('input', () => { err.textContent = ''; });
    const tunes = h('div', 'mine-tunes');
    const drawTunes = () => tunes.replaceChildren(...TUNE_NAMES.map(([title, mood], k) => {
      const t = button(k === tune ? 'on' : '', () => { tune = k; o.preview(k); drawTunes(); }, h('b', '', `♪ ${title}`), h('small', '', mood));
      t.setAttribute('aria-pressed', String(k === tune));
      return t;
    }));
    drawTunes();
    const form = h('form', 'mine-form', h('label', '', 'Track name', input), h('div', 'mine-field', 'Music (press one to hear it)', tunes), err, h('button', 'namebox-go', 'NEXT  ▶'));
    form.addEventListener('submit', e => {
      e.preventDefault();
      const clean = cleanName(input.value, 32);
      if (!clean || isReserved(clean)) { err.textContent = clean ? 'That name is taken by the game. Pick another.' : NAME_RULE; input.focus(); return; }
      name = clean; step = 2; note = ''; o.preview(-1);
      show();
    });
    frame(o.edit ? 'Edit your track' : 'Name your track', form);
    input.focus();
  }
  function fileStep() {
    step = 2;
    const pick = h('input'), err = error(note);
    pick.type = 'file'; pick.accept = '.json,.txt,application/json'; pick.hidden = true;
    pick.addEventListener('change', () => {
      const file = pick.files?.[0];
      if (!file) return;
      if (file.size > FILE_BYTES) { err.textContent = 'The file is larger than 64 KB.'; return; }
      file.text().then(checkStep, () => { err.textContent = 'The file could not be read.'; });
    });
    const keep = o.edit ? button('namebox-go', () => { step = 3; send(undefined); }, 'KEEP THE CURRENT FILE  ▶') : null;
    const choose = button(o.edit ? 'namebox-go ghost' : 'namebox-go', () => pick.click(), o.edit ? 'CHOOSE A NEW FILE…' : 'CHOOSE FILE…');
    frame('Choose the track file',
      h('p', '', 'A small text file with the rows of your track. ', link('', () => download('lightlane-track.json', EXAMPLE_FILE), 'Download an example'), ' to see the format: it explains itself, and a person or an AI assistant can write a track from it.'),
      keep, choose, o.edit ? h('p', 'dim', 'A new file must be tested again before you can publish.') : null, pick, err);
    (keep ?? choose).focus();
  }
  function checks(heading: string, ticks: Tick[], ...rest: Child[]) {
    frame(heading, h('ul', 'mine-ticks', ...ticks.map((t, k) => h('li', t, t === 'ok' ? '✓ ' : t === 'bad' ? '✗ ' : '· ', CHECKS[k]))), ...rest);
  }
  const again = () => button('namebox-go', () => { note = ''; fileStep(); }, 'CHOOSE ANOTHER FILE');
  /** `overrule` is the file, when it was the test drivers who said no: their verdict, unlike the others, is the maker's to overrule. */
  const refused = (ticks: Tick[], reasons: string[], overrule?: string) => {
    const a = again();
    checks(overrule === undefined ? 'This file needs fixing' : 'The test drivers could not finish', ticks, h('ul', 'mine-reasons', ...reasons.map(r => h('li', '', r))),
      ...(overrule === undefined ? [a] : [
        h('p', '', 'They are not always right. If you can finish it, add it anyway: it is taken as hard and gets a roomy test clock. Your first finish proves it, sets its real clock, and lets you publish it.'),
        h('div', 'mine-pair even', a, button('namebox-go ghost', () => send(overrule, true), 'ADD IT ANYWAY')),
      ]));
    a.focus();
  };
  function checkStep(text: string) {
    step = 3;
    const local = parseTrackFile(text), first = stepsFor(local);
    if ('errors' in local) return refused(first.ticks, first.reasons);
    send(text);
  }
  /** Sends the name, tune and file (or, when editing, no file: the current one stays). */
  function send(text: string | undefined, force = false) {
    sending = true;
    checks(text === undefined ? 'Saving…' : 'Checking…', text === undefined ? ['ok', 'ok', 'ok', 'ok'] : ['ok', 'ok', 'wait', 'wait'], h('p', 'dim', text === undefined ? '' : 'Our test drivers are on your track…'));
    (o.edit ? api.edit(o.edit.id, name, tune, text, force) : api.upload(name, tune, text!, force)).finally(() => { sending = false; }).then(res => {
      if (!res.ok) { const s = stepsFor({ rows: [] }, res); return refused(s.ticks, s.reasons, res.stage === 3 ? text : undefined); }
      const t = saved = res.track;
      const go = button('namebox-go', () => finish(true), 'TEST IT NOW  ▶');
      const fact = (n: string | number, unit: string) => h('span', '', h('b', '', String(n)), ` ${unit}`);
      checks(text === undefined ? 'Saved' : t.unproven ? 'Track added, on your word' : 'Track accepted', ['ok', 'ok', 'ok', t.unproven ? 'bad' : 'ok'], // overruled drivers keep their cross
        h('div', 'mine-verdict', h('span', `mine-badge d${t.band}`, BANDS[t.band]), fact(t.rows.toLocaleString('en'), 'rows'), t.unproven ? null : h('span', '', 'about ', h('b', '', `${t.predicted} s`)),
          t.checkpoints ? fact(t.checkpoints, 'checkpoints') : fact(`${t.seconds} s`, 'on the clock')),
        h('p', '', t.canPublish ? 'Your test result still stands: it can be published.' : t.unproven ? 'It is in your private tracks. The test drivers could not finish it, so the proof is yours: your first finish sets its clock and lets you publish it.'
          : 'It is in your private tracks. Test it: once you reach a quarter of it, you can publish it.'),
        h('div', 'mine-pair', go, button('namebox-go ghost', () => finish(), 'LATER')));
      go.focus();
    }, (e: ApiError) => {
      note = refusalText(e);
      step = e.message === 'taken' || e.message === 'bad' ? 1 : 2;
      show();
    });
  }
  show();
  return { close: () => finish() };
}
