/** The layouts are made for 1000 by 680 and up, and the game for a keyboard: below this a phone or a sliver of a window is told so. */
export const tooSmall = (width: number, height: number): boolean => width < 900 || height < 500;

const PASSED = 'lightlane.small'; // "try it here anyway", for as long as the tab lives
/** Whether the visitor chose to play on a small screen in this tab. Blocked storage counts as no: they are asked again after a reload. */
export const playsSmall = (win: Window): boolean => { try { return win.sessionStorage.getItem(PASSED) === '1'; } catch { return false; } };

/**
 * Starts the game once the window is big enough, or the visitor insists. Until then, and whenever the window
 * shrinks below the line again, a page says the screen is too small and offers the link to take elsewhere.
 */
export function guardSmallScreen(win: Window, root: HTMLElement, start: () => void): void {
  const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, text = '') => { const e = win.document.createElement(tag); e.className = cls; e.textContent = text; return e; };
  let started = false, page: HTMLElement | null = null;
  let passed = playsSmall(win);

  // while the page is up no key reaches the game under it; Tab, Enter and Space still work its two buttons
  const keys = (e: KeyboardEvent) => { e.stopImmediatePropagation(); };

  function show() {
    if (page) return;
    const copy = el('button', 'small-go', '🔗 COPY THE LINK'), on = el('button', 'small-on', 'Try it here anyway'), link = el('p', 'small-link');
    copy.type = on.type = 'button';
    copy.addEventListener('click', () => {
      const failed = () => { link.textContent = win.location.href; }; // no clipboard here: the address, to copy by hand
      try { win.navigator.clipboard.writeText(win.location.href).then(() => { copy.textContent = '✓ Link copied'; }, failed); } catch { failed(); }
    });
    on.addEventListener('click', () => {
      passed = true;
      try { win.sessionStorage.setItem(PASSED, '1'); } catch { /* this visit only */ }
      update();
    });
    const face = el('div', 'small-face');
    face.append(el('i', 'eye'), el('i', 'eye'), el('i', 'tear'), el('i', 'mouth'));
    face.setAttribute('aria-hidden', 'true');
    const monitor = el('div', 'small-monitor');
    monitor.append(face, el('i', 'neck'), el('i', 'foot'));
    monitor.setAttribute('aria-hidden', 'true');
    page = el('main', 'small-screen');
    page.append(monitor, el('h1', '', 'THIS SCREEN IS TOO SMALL'), el('p', '', 'Lightlane is played with a keyboard, on a laptop or a bigger screen.'),
      copy, el('small', '', 'to open it there'), link, on);
    root.append(page);
    win.addEventListener('keydown', keys, true);
    win.addEventListener('keyup', keys, true);
    if (started) win.dispatchEvent(new Event('blur')); // the game pauses when its window loses the focus: the same here, so a race is kept
  }
  function hide() {
    if (!page) return;
    page.remove(); page = null;
    win.removeEventListener('keydown', keys, true);
    win.removeEventListener('keyup', keys, true);
  }
  function update() {
    if (tooSmall(win.innerWidth, win.innerHeight) && !passed) return show();
    hide();
    if (!started) { started = true; start(); }
  }
  win.addEventListener('resize', update);
  update();
}
