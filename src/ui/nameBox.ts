import 'flag-icons/css/flag-icons.min.css';
import { COUNTRIES } from '../online/countries';
import { cleanName, isReserved } from '../online/names';
import { limitText } from '../online/refusals';

const RULE = "Use letters, digits and - _ . ' ! ? : only (16 at most).";

/**
 * Asks a player who made a top 10 for a nickname and a country. `save` posts them and rejects with 'bad' if the server
 * refuses the name. Resolves true once saved, false if the player stays anonymous (they are asked again next time).
 */
export function askName(root: HTMLElement, guess: string | null, save: (name: string, country: string) => Promise<void>,
  say: { title: string; text: string; name?: string; no: string; other?: { label: string; run(): void } } = { title: 'You made the top 10!', text: 'Put a name on it. It is shown next to your results.', no: 'Stay anonymous' }): Promise<boolean> {
  return new Promise(done => {
    const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, text = '') => {
      const e = document.createElement(tag);
      e.className = cls; e.textContent = text;
      return e;
    };
    const veil = el('div', 'namebox'), box = el('form', 'namebox-box');
    const name = el('input', ''), country = el('select', ''), flag = el('span', ''), error = el('p', 'namebox-error');
    const ok = el('button', 'namebox-go', 'SAVE'), no = el('button', 'namebox-no', say.no);
    name.value = say.name ?? '';
    name.maxLength = 16; name.autocomplete = 'off'; name.spellcheck = false;
    ok.type = 'submit'; no.type = 'button';
    error.setAttribute('role', 'alert');
    const names = new Intl.DisplayNames(undefined, { type: 'region' });
    const label = (code: string) => { try { return names.of(code.toUpperCase()) ?? code.toUpperCase(); } catch { return code.toUpperCase(); } };
    for (const code of [...COUNTRIES].sort((a, b) => label(a).localeCompare(label(b)))) {
      const o = el('option', '', label(code));
      o.value = code; o.selected = code === guess;
      country.append(o);
    }
    const showFlag = () => { flag.className = `fi fi-${country.value}`; };
    country.addEventListener('change', showFlag);
    name.addEventListener('input', () => { error.textContent = ''; });
    showFlag();
    const field = (text: string, ...inside: HTMLElement[]) => { const l = el('label', '', text); const row = el('span', 'namebox-row'); row.append(...inside); l.append(row); return l; };
    box.append(el('h2', '', say.title), el('p', '', say.text),
      field('Nickname (not your real name)', name), field('Country', flag, country), error, ok, no);
    if (say.other) { // another way out of the question: they are somebody already, elsewhere
      const link = el('button', 'namebox-no', say.other.label), run = say.other.run;
      link.type = 'button';
      link.addEventListener('click', () => { close(false); run(); });
      box.append(link);
    }
    veil.append(box);
    root.append(veil);
    name.focus();

    // while the box is up, no key reaches the game (it would swallow spaces and arrows, and Esc would pause)
    const keys = (e: KeyboardEvent) => {
      e.stopImmediatePropagation();
      if (e.type === 'keydown' && e.code === 'Escape') close(false);
    };
    window.addEventListener('keydown', keys, true);
    window.addEventListener('keyup', keys, true);
    function close(saved: boolean) {
      window.removeEventListener('keydown', keys, true);
      window.removeEventListener('keyup', keys, true);
      veil.remove();
      done(saved);
    }
    no.addEventListener('click', () => close(false));
    box.addEventListener('submit', e => {
      e.preventDefault();
      const clean = cleanName(name.value, 16);
      if (!clean || isReserved(clean)) { error.textContent = clean ? 'That name is taken by the game. Pick another.' : RULE; name.focus(); return; }
      ok.disabled = true;
      error.textContent = '';
      save(clean, country.value).then(() => close(true), (e: Error) => {
        ok.disabled = false;
        error.textContent = e.message === 'bad' ? RULE : limitText(e) ?? 'Could not save right now. Try again in a moment.';
      });
    });
  });
}
