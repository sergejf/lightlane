import type { ApiError, Me } from '../online/api';
import { cleanKey, loses } from '../online/keyText';
import { limitText } from '../online/refusals';
import { box, button, type Box } from './addTrack';
import { fill, h } from './tracksScreen';

export interface KeyDeps {
  /** This browser's key. */
  key(): string;
  /** Who a key is, asked of the server with that key. `player` is null when it is nobody's. */
  check(key: string): Promise<Me>;
  /** Makes this browser that player and starts the page again. False if the browser would not keep the key: nothing has changed. */
  use(key: string): boolean;
  /** Gives this player a new key. `kept` is false if the server took it but the browser would not keep it. */
  replace(): Promise<{ key: string; kept: boolean }>;
}

const DOTS = '•'.repeat(43);

/**
 * Play on another device. A player is their key, so moving is copying it: show and copy this browser's key,
 * take one pasted from another device, or replace a key that may have leaked.
 * `fresh` is a browser with nobody to lose yet: it only gets the field to paste into.
 */
export function keyBox(root: HTMLElement, me: Me | null, tracks: number, fresh: boolean, d: KeyDeps, closed: () => void): Box {
  const end = () => { b.close(); closed(); };
  const b = box(root, () => end());
  let shown = false, copied = false, note = '', said = ''; // said: what happened to the pasted key; note: what happened to this one
  let view: 'main' | 'become' | 'replace' = 'main', busy = false;
  let other: { key: string; me: Me } | null = null; // the player the pasted key is
  let pasted = '';
  const name = (m: { name: string | null } | null) => m?.name ?? 'this player';
  const alert = (text: string) => { const p = h('p', 'namebox-error', text); p.setAttribute('role', 'alert'); return p; };
  const closeLink = () => button('mine-x', end, 'Close (Esc)');

  function draw(focus?: () => HTMLElement | null) {
    if (view === 'become' && other) {
      const lost = me ? loses(me, tracks) : null;
      fill(b.body, h('h2', '', `Become ${name(other.me)}?`),
        h('p', '', `This device will play as ${name(other.me)} (player no. ${other.me.player}).`),
        lost ? h('p', 'warn', lost, ' ', button('link', () => { view = 'main'; shown = true; draw(); }, "Show this device's key first")) : null,
        said ? alert(said) : null,
        h('div', 'mine-pair even', button('namebox-go', become, `BECOME ${name(other.me).toUpperCase()}`), button('namebox-go ghost', () => { view = 'main'; draw(); }, 'NOT NOW')));
    } else if (view === 'replace') {
      fill(b.body, h('h2', '', 'Replace your key?'),
        h('p', '', 'This device gets a new key and the old one stops working. Every other device playing as you stops being you until you paste the new key there.'),
        note ? alert(note) : null,
        h('div', 'mine-pair even', Object.assign(button('namebox-go', replace, 'REPLACE MY KEY'), { disabled: busy }), button('namebox-go ghost', () => { view = 'main'; note = ''; draw(); }, 'NOT NOW')));
    } else {
      const mine = h('input'), theirs = h('input');
      mine.readOnly = true; mine.value = shown ? d.key() : DOTS; mine.setAttribute('aria-label', shown ? 'Your key' : 'Your key, hidden');
      mine.addEventListener('focus', () => { if (shown) mine.select(); });
      theirs.value = pasted; theirs.placeholder = 'Paste the key here'; theirs.autocomplete = 'off'; theirs.spellcheck = false; theirs.setAttribute('aria-label', 'Key from another device');
      theirs.addEventListener('input', () => { pasted = theirs.value; });
      theirs.addEventListener('keydown', e => { if (e.key === 'Enter') ask(); });
      fill(b.body, h('h2', '', 'Play on another device'),
        h('p', '', 'Lightlane has no passwords. Your key is you: your name, your tracks and your results. Anyone who has it can play as you, so keep it secret.'),
        ...(fresh ? [] : [
          h('div', 'cap', `TAKE ${name(me).toUpperCase()} TO ANOTHER DEVICE`),
          h('div', 'keyrow', mine, button('namebox-go ghost', () => { shown = !shown; draw(() => b.body.querySelector('.keyrow button')); }, shown ? 'Hide' : 'Show'),
            button('namebox-go', copy, copied ? '✓ Copied' : '⧉ COPY')),
          note ? h('p', 'dim', note) : null,
          h('p', 'dim', 'On the other device open My tracks, choose Play on another device, and paste it.', me?.player ? ` Player no. ${me.player}.` : ''),
        ]),
        h('div', 'cap', fresh ? 'PASTE THE KEY FROM YOUR OTHER DEVICE' : 'BRING A PLAYER FROM ANOTHER DEVICE HERE'),
        h('div', 'keyrow', theirs, Object.assign(button('namebox-go', ask, 'USE THIS KEY'), { disabled: busy })),
        said ? alert(said) : null,
        fresh ? null : h('p', 'dim last', 'Think someone else has your key? ', button('link', () => { view = 'replace'; note = ''; draw(); }, 'Replace it')),
        closeLink());
      if (shown && !focus) mine.select();
    }
    (focus?.() ?? b.body.querySelector<HTMLElement>(view === 'main' ? (fresh ? '.keyrow input' : '.keyrow button') : '.namebox-go.ghost'))?.focus();
  }

  function copy() {
    const done = (ok: boolean) => {
      copied = ok; shown = shown || !ok;
      note = ok ? 'It is on your clipboard. After pasting it on the other device, copy something else over it.' : 'This browser would not copy it. Copy it by hand.';
      draw(() => b.body.querySelectorAll<HTMLElement>('.keyrow button')[1]);
      if (ok) setTimeout(() => { if (copied) { copied = false; if (view === 'main' && b.body.isConnected) draw(() => document.activeElement as HTMLElement); } }, 2000);
    };
    // not every browser has a clipboard to write to (an insecure address has none)
    try { navigator.clipboard.writeText(d.key()).then(() => done(true), () => done(false)); } catch { done(false); }
  }

  function ask() {
    if (busy) return;
    const key = cleanKey(pasted);
    const say = (text: string) => { said = text; busy = false; draw(() => b.body.querySelectorAll<HTMLElement>('.keyrow input')[fresh ? 0 : 1]); };
    if (!key) return say('That is not a Lightlane key. Copy it again from the other device.');
    if (key === d.key()) return say('This device already plays as that player.');
    busy = true; said = ''; draw();
    d.check(key).then(who => {
      if (who.player === null) return say('That key does not belong to any player.');
      other = { key, me: who }; busy = false; view = 'become'; draw();
    }, () => say('Could not reach the server. Nothing was changed.'));
  }

  function become() {
    if (!other) return;
    if (!d.use(other.key)) { said = 'This browser would not keep the key. Nothing was changed.'; draw(); } // on success the page starts again
  }

  function replace() {
    if (busy) return;
    busy = true; draw();
    d.replace().then(({ kept }) => {
      busy = false; view = 'main'; shown = !kept; copied = false;
      note = kept ? 'Done. This device has the new key.' : 'This browser would not keep the new key. Copy it now: it is the only way back to your player.';
      draw();
    }, (e: ApiError) => {
      busy = false;
      note = limitText(e) ?? (e.message === 'notfound' ? 'This key is no longer valid: it was replaced on another device. Paste the new key here.'
        : e.message === 'unkept' ? 'This browser cannot keep a new key, so yours was not replaced.'
        : 'Could not reach the server. If your key was replaced after all, this device takes the new one by itself the next time it opens the game.');
      draw();
    });
  }

  draw();
  return { close: end };
}
