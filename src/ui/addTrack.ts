import type { Api, ApiError, Checked, Mine } from '../online/api';
import { cleanName, isReserved } from '../online/names';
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
    taken: 'That track name is already used.', 'slow/shelf': 'Your 20 private places are full: publish or delete one.',
    'slow/day': 'That is enough for today: try again tomorrow.', 'slow/places': 'All your public places are taken.', slow: 'Too many requests: wait a minute and try again.',
    busy: 'The server is busy checking other tracks: try again in a minute.', full: 'The game is not taking new tracks right now.',
    untested: 'Test it first: reach a quarter of the track.', nameless: 'Choose a nickname first.', bad: 'The server did not accept that.', notfound: 'That track is no longer there.',
  };
  return text[`${e.message}/${e.why}`] ?? text[e.message] ?? 'Could not reach the server. Try again in a moment.';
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

export interface Box { close(): void }
/** A box over the screen that keeps every key from the game beneath it. Esc calls `esc`. */
function box(root: HTMLElement, esc: () => void): { veil: HTMLElement; body: HTMLElement; close(): void } {
  const body = h('div', 'namebox-box mine-box'), veil = h('div', 'namebox', body);
  const keys = (e: KeyboardEvent) => {
    e.stopImmediatePropagation();
    if (e.type === 'keydown' && e.code === 'Escape') { e.preventDefault(); esc(); }
  };
  window.addEventListener('keydown', keys, true);
  window.addEventListener('keyup', keys, true);
  root.append(veil);
  return { veil, body, close() { window.removeEventListener('keydown', keys, true); window.removeEventListener('keyup', keys, true); veil.remove(); } };
}

/** Asks yes or no. `onYes` does the deed and may reject; the box then says why and stays. */
export function confirmBox(root: HTMLElement, title: string, text: string, yes: string, onYes: () => Promise<void>, closed: () => void): Box {
  const end = () => { b.close(); closed(); };
  const b = box(root, () => end()), error = h('p', 'namebox-error');
  const go = button('namebox-go', () => {
    go.disabled = true;
    onYes().then(end, (e: ApiError) => { go.disabled = false; error.textContent = refusalText(e); });
  }, yes);
  b.body.append(h('h2', '', title), h('p', '', text), error, go, button('namebox-no', end, 'Cancel'));
  go.focus();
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
  const title = () => h('h2', '', o.edit ? `Edit “${o.edit.name}”` : 'Add a track', h('small', '', `  step ${step} of 3`));
  const error = (text: string) => { const p = h('p', 'namebox-error', text); p.setAttribute('role', 'alert'); return p; };

  function show() {
    if (step === 1) return nameStep();
    if (step === 2) return fileStep();
  }
  function nameStep() {
    const input = h('input'), err = error(note);
    input.maxLength = 32; input.value = name; input.autocomplete = 'off'; input.spellcheck = false;
    input.addEventListener('input', () => { err.textContent = ''; });
    const tunes = h('span', 'namebox-row');
    const drawTunes = () => tunes.replaceChildren(...[0, 1, 2].map(k => {
      const t = button(k === tune ? 'mine-tune on' : 'mine-tune', () => { tune = k; o.preview(k); drawTunes(); }, `♪ Tune ${k + 1}`);
      t.setAttribute('aria-pressed', String(k === tune));
      return t;
    }));
    drawTunes();
    const form = h('form', 'mine-form', h('label', '', 'Track name', h('span', 'namebox-row', input)), h('div', 'mine-field', 'Music (press one to hear it)', tunes), err);
    const next = h('button', 'namebox-go', 'NEXT  ▶');
    form.append(next, button('namebox-no', () => finish(), 'Cancel'));
    form.addEventListener('submit', e => {
      e.preventDefault();
      const clean = cleanName(input.value, 32);
      if (!clean || isReserved(clean)) { err.textContent = clean ? 'That name is taken by the game. Pick another.' : NAME_RULE; input.focus(); return; }
      name = clean; step = 2; note = ''; o.preview(-1);
      show();
    });
    b.body.replaceChildren(title(), form);
    input.focus();
  }
  function fileStep() {
    const pick = h('input'), err = error(note);
    pick.type = 'file'; pick.accept = '.json,.txt,application/json';
    pick.addEventListener('change', () => {
      const file = pick.files?.[0];
      if (!file) return;
      if (file.size > FILE_BYTES) { err.textContent = 'The file is larger than 64 KB.'; return; }
      file.text().then(checkStep, () => { err.textContent = 'The file could not be read.'; });
    });
    const keep = o.edit ? button('namebox-go', () => { step = 3; send(undefined); }, 'KEEP THE CURRENT FILE') : null;
    fill(b.body, title(), h('p', '', 'Choose your track file. It is a small text file: the example explains itself, and a person or an AI assistant can write a track from it.'),
      h('label', '', 'Track file', h('span', 'namebox-row', pick)), err, keep,
      button('namebox-no', () => download('lightlane-track.json', EXAMPLE_FILE), '⬇ Download an example'),
      button('namebox-no', () => { step = 1; note = ''; show(); }, '◂ Back'));
    pick.focus();
  }
  function checks(ticks: Tick[], ...rest: Child[]) {
    b.body.replaceChildren(title(), h('ul', 'mine-ticks', ...ticks.map((t, k) => h('li', t, t === 'ok' ? '✓ ' : t === 'bad' ? '✗ ' : '… ', CHECKS[k]))), ...rest.filter((n): n is Node | string => n !== null));
  }
  const again = () => button('namebox-go', () => { step = 2; note = ''; show(); }, 'CHOOSE ANOTHER FILE');
  function checkStep(text: string) {
    step = 3;
    const local = parseTrackFile(text), first = stepsFor(local);
    if ('errors' in local) { checks(first.ticks, h('ul', 'mine-reasons', ...first.reasons.map(r => h('li', '', r))), again(), button('namebox-no', () => finish(), 'Cancel')); return; }
    send(text);
  }
  /** Sends the name, tune and file (or, when editing, no file: the current one stays). */
  function send(text: string | undefined) {
    checks(text === undefined ? ['ok', 'ok', 'ok', 'ok'] : ['ok', 'ok', 'wait', 'wait'], h('p', '', text === undefined ? 'Saving…' : 'Our test drivers are on your track…'));
    sending = true;
    (o.edit ? api.edit(o.edit.id, name, tune, text) : api.upload(name, tune, text!)).finally(() => { sending = false; }).then(res => {
      if (!res.ok) { const s = stepsFor({ rows: [] }, res); checks(s.ticks, h('ul', 'mine-reasons', ...s.reasons.map(r => h('li', '', r))), again(), button('namebox-no', () => finish(), 'Cancel')); return; }
      const t = saved = res.track;
      const go = button('namebox-go', () => finish(true), 'TEST IT NOW  ▶');
      checks(['ok', 'ok', 'ok', 'ok'], h('p', 'mine-ok', text === undefined ? 'SAVED' : 'ACCEPTED'),
        h('p', '', `${BANDS[t.band]} · ${t.rows.toLocaleString('en')} rows · about ${t.predicted} s for an expert · ${t.checkpoints ? `${t.checkpoints} checkpoints` : `${t.seconds} s on the clock`}`),
        h('p', '', t.canPublish ? 'Your test result still stands: it can be published.' : 'It is private. Test it: once you reach a quarter of it, you can publish it.'),
        go, button('namebox-no', () => finish(), 'Later'));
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
