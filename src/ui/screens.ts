/** One menu screen: a heading, some lines of text, and buttons. */
export interface ScreenView {
  title: string;
  lines?: string[];
  buttons: { label: string; onPress: () => void }[];
  /** Index of the button to focus first (default 0). */
  focus?: number;
  big?: boolean; // the title screen uses the large logo style
}

export interface Screens {
  /** Replaces what is shown; null hides the menu. */
  show(view: ScreenView | null): void;
  /** Moves the focus to the next or previous button (gamepad; arrow keys are handled here too). */
  move(dir: 1 | -1): void;
  /** Presses the focused button (gamepad). */
  press(): void;
  readonly open: boolean;
}

export function createScreens(root: HTMLElement, onMove: () => void): Screens {
  const panel = document.createElement('section');
  panel.className = 'screen';
  panel.hidden = true;
  root.append(panel);
  let buttons: HTMLButtonElement[] = [];

  const move = (dir: 1 | -1) => {
    if (!buttons.length) return;
    const at = buttons.indexOf(document.activeElement as HTMLButtonElement);
    buttons[(at + dir + buttons.length) % buttons.length].focus();
    onMove();
  };
  panel.addEventListener('keydown', e => {
    if (e.code === 'ArrowDown' || e.code === 'ArrowRight') { move(1); e.preventDefault(); }
    if (e.code === 'ArrowUp' || e.code === 'ArrowLeft') { move(-1); e.preventDefault(); }
  });

  return {
    get open() { return !panel.hidden; },
    show(view) {
      panel.hidden = !view;
      panel.replaceChildren();
      buttons = [];
      if (!view) return;
      panel.classList.toggle('big', !!view.big);
      const h = document.createElement('h1');
      h.textContent = view.title;
      panel.append(h);
      for (const line of view.lines ?? []) {
        const p = document.createElement('p');
        p.textContent = line;
        panel.append(p);
      }
      const list = document.createElement('div');
      list.className = 'screen-buttons';
      for (const b of view.buttons) {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = b.label;
        button.addEventListener('click', b.onPress);
        list.append(button);
        buttons.push(button);
      }
      panel.append(list);
      // restart the fade-in
      panel.classList.remove('in');
      void panel.offsetWidth;
      panel.classList.add('in');
      buttons[Math.min(view.focus ?? 0, buttons.length - 1)]?.focus();
    },
    move,
    press() { (document.activeElement as HTMLElement | null)?.click?.(); },
  };
}
