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
  /** A mixtape beside the buttons that suggests turning the sound on; 'played' shows it spinning away, after the player did. */
  tape?: { play: () => void; skip: () => void } | 'played';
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
      const menu = view.tape ? add('screen-menu', panel, '', 'div') : panel; // the tape hangs beside the buttons, outside their scrolling box
      const list = add('screen-buttons', menu, '', 'div'), chips = add('screen-chips', panel, '', 'div');
      const extra: HTMLButtonElement[] = [];
      if (view.tape) {
        const played = view.tape === 'played';
        const tape = add(`screen-tape${played ? ' played' : ''}`, menu, '', 'aside');
        if (played) tape.setAttribute('aria-hidden', 'true'); else tape.setAttribute('aria-label', 'Sound');
        const shell = add('tape', tape, '', 'div');
        add('tape-stripes', shell); add('tape-name', shell, 'LIGHTLANE · SIDE A'); add('tape-what', shell, 'MUSIC + SOUND EFFECTS');
        add('tape-window', shell); add('tape-reel', shell, '', 'i'); add('tape-reel', shell, '', 'i');
        if (view.tape !== 'played') {
          const { play, skip } = view.tape;
          for (const [cls, text, run] of [['tape-play', '▶ PRESS PLAY', play], ['tape-skip', 'No thanks, I like it quiet', skip]] as const) {
            const b = add(cls, tape, text, 'button') as HTMLButtonElement;
            b.type = 'button';
            b.addEventListener('click', run);
            if (cls === 'tape-play') add('tape-note', tape, 'the game is silent until you do');
            extra.push(b);
          }
        }
      }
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
      buttons = asGiven.filter(b => b.parentElement === list).concat(asGiven.filter(b => b.parentElement === chips), extra); // arrows follow what is seen: the main buttons, the chips, then the tape
      asGiven[Math.min(view.focus ?? 0, asGiven.length - 1)]?.focus();
    },
    move,
    press() { (document.activeElement as HTMLElement | null)?.click?.(); },
  };
}
