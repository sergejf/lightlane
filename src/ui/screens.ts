/** One menu screen: a heading, some lines of text, and buttons. */
export interface ScreenView {
  title: string;
  lines?: string[];
  /** The controls, as key caps with what each does. */
  keys?: [string, string][];
  buttons: {
    label: string; onPress: () => void;
    sub?: string; // a second, smaller line: what the button leads to
    chip?: boolean; // a small setting, shown in a row under the main buttons
    meter?: number; // 0..1, drawn as five bars (the volume)
    beat?: boolean; // bars that dance while true and rest while false (the music)
    speaker?: boolean; // a little loudspeaker: sending out waves while true, crossed out while false (the sound effects)
  }[];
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
      const add = (cls: string, parent: HTMLElement, text = '', tag = 'span') => {
        const e = document.createElement(tag);
        e.className = cls; e.textContent = text;
        parent.append(e);
        return e;
      };
      if (view.keys) {
        const keys = add('screen-keys', panel, '', 'div');
        for (const [cap, does] of view.keys) { const k = add('', keys); for (const c of cap.split(' ')) add('', k, c, 'kbd'); k.append(does); }
      }
      const list = add('screen-buttons', panel, '', 'div'), chips = add('screen-chips', panel, '', 'div');
      const asGiven: HTMLButtonElement[] = [];
      for (const b of view.buttons) {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = b.label;
        if (b.beat !== undefined) { const bars = add(`screen-beat${b.beat ? ' on' : ''}`, button); for (let k = 0; k < 4; k++) add('', bars, '', 'i'); }
        if (b.speaker !== undefined) { const s = add(`screen-speaker${b.speaker ? ' on' : ''}`, button); for (const part of ['cone', 'a', 'b']) add(part, s, '', 'i'); }
        if (b.meter !== undefined) { const bars = add('screen-meter', button); for (let k = 0; k < 5; k++) add(k < Math.round(b.meter * 5) ? 'on' : '', bars, '', 'i'); }
        if (b.sub) add('', button, b.sub, 'small');
        button.addEventListener('click', b.onPress);
        (b.chip ? chips : list).append(button);
        asGiven.push(button);
      }
      // restart the fade-in
      panel.classList.remove('in');
      void panel.offsetWidth;
      panel.classList.add('in');
      buttons = asGiven.filter(b => b.parentElement === list).concat(asGiven.filter(b => b.parentElement === chips)); // arrows follow what is seen: the main buttons, then the chips
      asGiven[Math.min(view.focus ?? 0, asGiven.length - 1)]?.focus();
    },
    move,
    press() { (document.activeElement as HTMLElement | null)?.click?.(); },
  };
}
