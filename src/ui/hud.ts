import type { Tuning } from '../sim/tuning';
import type { Game } from '../sim/types';

export interface Hud {
  show(on: boolean): void;
  update(g: Game, T: Tuning, trackLabel: string): void;
  /** A short prompt in the middle of the screen; fades by itself. */
  hint(text: string): void;
  /** Jump was pressed with none left: the jump counter shakes and says so. */
  noJump(): void;
}

/** What to tell the player when their jumps drop to `left`; null when there is nothing worth interrupting for. */
export const jumpWarning = (left: number, checkpointAhead: boolean): string | null =>
  left === 2 ? '2 jumps left' : left === 1 ? 'Last jump!' : left === 0 ? `No jumps left${checkpointAhead ? ': 2 more at the next checkpoint' : ''}` : null;

const el = (cls: string, parent: HTMLElement, text = '') => {
  const e = document.createElement('div');
  e.className = cls;
  e.textContent = text;
  parent.append(e);
  return e;
};

export function createHud(root: HTMLElement): Hud {
  const hud = el('hud', root);
  hud.hidden = true;
  const time = el('hud-time', hud);
  el('hud-label', time, 'TIME');
  const timeValue = el('hud-value', time);
  const gate = el('hud-gate', hud); // rows to the next checkpoint; the clock above it is the time left to get there
  el('hud-label', gate, 'NEXT GATE IN');
  const gateValue = el('hud-value', gate);
  const mid = el('hud-mid', hud);
  const track = el('hud-label', mid);
  const score = el('hud-score', mid);
  const jumps = el('hud-jumps', hud);
  const jumpsLabel = el('hud-label', jumps, 'JUMPS');
  const jumpsValue = el('hud-value', jumps);
  const pips = el('hud-pips', jumps); // one per jump: the count is readable from the corner of the eye
  const pip = Array.from({ length: 9 }, () => el('hud-pip', pips));
  let jumpsShown = -1;
  /** Restarts a one-shot animation on the jump counter. */
  const nudge = (cls: string) => { jumps.classList.remove('spent', 'gain', 'deny'); void jumps.offsetWidth; jumps.classList.add(cls); };
  const speed = el('hud-speed', hud);
  el('hud-label', speed, 'SPEED');
  const speedFill = el('hud-fill', el('hud-bar', speed));
  const progress = el('hud-progress', hud);
  const dots = [el('hud-dot', progress), el('hud-dot rival', progress)];
  const hint = el('hud-hint', hud);
  hint.setAttribute('role', 'status');
  let hintTimer: ReturnType<typeof setTimeout> | undefined;

  return {
    show(on) { hud.hidden = !on; },
    update(g, T, trackLabel) {
      const b = g.balls[0];
      timeValue.textContent = g.clock.toFixed(2);
      time.classList.toggle('low', g.rules.countdown && g.clock < 5);
      const check = g.track.checkpoints[g.nextCheck];
      gate.hidden = !check;
      if (check) {
        const rows = Math.max(0, Math.ceil(check.row - b.z));
        gateValue.textContent = `${rows} rows`;
        gate.classList.toggle('low', g.clock * T.cruiseMax < rows);
      }
      track.textContent = trackLabel;
      score.textContent = g.mode === 'arcade' ? String(Math.round(g.score)).padStart(6, '0') : g.mode === 'race' ? `row ${g.score}` : '';
      jumps.hidden = !g.rules.limitedJumps;
      if (g.rules.limitedJumps && b.jumpsLeft !== jumpsShown) {
        const left = b.jumpsLeft;
        jumpsValue.textContent = String(left);
        jumpsLabel.textContent = left === 0 ? 'NO JUMPS' : 'JUMPS';
        pip.forEach((p, k) => p.classList.toggle('on', k < left));
        jumps.classList.toggle('low', left > 0 && left <= 2);
        jumps.classList.toggle('none', left === 0);
        if (jumpsShown >= 0 && g.phase === 'running') { // not at the start of a track, where the count is simply set
          nudge(left < jumpsShown ? 'spent' : 'gain');
          const warning = left < jumpsShown ? jumpWarning(left, !!check) : null;
          if (warning) this.hint(warning);
        }
        jumpsShown = left;
      }
      speedFill.style.width = `${Math.max(0, Math.min(1, b.speed / T.warpCap)) * 100}%`;
      speedFill.className = `hud-fill${b.warp ? ' warp' : b.speed > T.cruiseMax + 0.5 ? ' boost' : ''}`;
      const course = g.track.finishZ - g.track.startZ;
      dots.forEach((dot, i) => {
        const ball = g.balls[i];
        dot.hidden = !ball;
        if (ball) dot.style.left = `${Math.max(0, Math.min(1, (ball.z - g.track.startZ) / course)) * 100}%`;
      });
    },
    noJump() { nudge('deny'); this.hint('No jumps left'); },
    hint(text) {
      hint.textContent = text;
      hint.classList.add('on');
      clearTimeout(hintTimer);
      hintTimer = setTimeout(() => hint.classList.remove('on'), 3000);
    },
  };
}
