// The game listens for keys on the window. What lies over it listens there too, but earlier (in the capture phase), and stops what it takes.

/** A full-page screen sees keys before the game: the ones `key` knows go no further. `once`: codes that do nothing while held down. */
export function takeKeys(target: EventTarget, o: { key(code: string): boolean; once: string[]; when?(): boolean }): void {
  target.addEventListener('keydown', event => {
    const e = event as KeyboardEvent;
    if (o.when && !o.when()) return;
    if (e.repeat && o.once.includes(e.code)) return;
    if (!o.key(e.code)) return;
    e.preventDefault();
    e.stopImmediatePropagation(); // Esc pauses and arrows steer in the game: it must not also see them
  }, true);
}

/** A box keeps every key from what lies beneath, typing included, until the returned function is called. */
export function holdKeys(target: EventTarget, on: { escape(): void; arrows?(): void }): () => void {
  const keys = (event: Event) => {
    const e = event as KeyboardEvent;
    e.stopImmediatePropagation();
    if (e.type !== 'keydown') return;
    if (e.code === 'Escape') { e.preventDefault(); on.escape(); }
    if (on.arrows && e.code.startsWith('Arrow')) { e.preventDefault(); on.arrows(); }
  };
  const first = { capture: true }; // written out: Node, where the tests run, does not remove a listener by the short form "true"
  for (const type of ['keydown', 'keyup']) target.addEventListener(type, keys, first);
  return () => { for (const type of ['keydown', 'keyup']) target.removeEventListener(type, keys, first); };
}
