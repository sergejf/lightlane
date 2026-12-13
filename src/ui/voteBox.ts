import type { Vote } from '../online/api';

/**
 * The two questions after a race: how hard, and how many stars. One tap each; sent once both are chosen, and again on a change.
 * It never takes the focus and never has to be answered. A refused vote says nothing and goes away.
 */
export function voteBox(root: HTMLElement, current: Vote | null, send: (stars: number, hard: number) => Promise<void>): { close(): void } {
  let stars = current?.stars ?? 0, hard = current?.hard ?? -1;
  const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, text = '') => { const e = document.createElement(tag); e.className = cls; e.textContent = text; return e; };
  const box = el('div', 'votebox'), hardRow = el('div', 'votebox-row'), starRow = el('div', 'votebox-row'), status = el('span', 'votebox-status', current ? 'Your vote' : '');
  status.setAttribute('role', 'status');
  // the buttons are made once and only repainted, so a tap does not throw the focus away
  const row = (into: HTMLElement, n: number, name: (k: number) => string, choose: (k: number) => void) => Array.from({ length: n }, (_, k) => {
    const b = el('button', '');
    b.type = 'button'; b.setAttribute('aria-label', name(k));
    b.addEventListener('click', () => { choose(k); draw(); submit(); });
    into.append(b);
    return b;
  });
  const LEVELS = ['Easy', 'Medium', 'Hard'];
  const hards = row(hardRow, 3, k => `${LEVELS[k]} track`, k => { hard = k; }), starBtns = row(starRow, 5, k => `${k + 1} ${k ? 'stars' : 'star'}`, k => { stars = k + 1; });
  function draw() {
    hards.forEach((b, k) => { b.textContent = LEVELS[k]; b.className = k === hard ? 'on' : ''; b.setAttribute('aria-pressed', String(k === hard)); });
    starBtns.forEach((b, k) => { b.textContent = k < stars ? '★' : '☆'; b.className = k < stars ? 'on' : ''; b.setAttribute('aria-pressed', String(k < stars)); });
  }
  function submit() {
    if (!stars || hard < 0) { status.textContent = stars ? 'And how hard was it?' : 'And how many stars?'; return; }
    status.textContent = '';
    send(stars, hard).then(() => { status.textContent = 'Thanks!'; }, () => box.remove());
  }
  draw();
  box.append(el('b', '', 'How hard?'), hardRow, el('b', '', 'Rate it'), starRow, status);
  root.append(box);
  return { close: () => box.remove() };
}
