import type { Tuning } from '../sim/tuning';
import type { Game } from '../sim/types';

export interface Hud {
  show(on: boolean): void;
  /** ghostZ: where the record's ghost is, when racing one. */
  update(g: Game, T: Tuning, trackLabel: string, ghostZ?: number): void;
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

  // top: the whole track as a rail, with the checkpoints, the finish, and who is where
  const rail = el('hud-rail', hud);
  const done = el('hud-done', rail);
  const gates = el('hud-gates', rail);
  const ghostDot = el('hud-dot ghost', rail), rivalDot = el('hud-dot rival', rail), meDot = el('hud-dot me', rail);
  el('hud-end', rail, '🏁');
  const mid = el('hud-mid', hud);
  const track = el('hud-label', mid);
  const info = el('hud-info', mid); // race: the row reached and the rows to the next gate

  // bottom: the dashboard. Speed dial in the middle, jumps on its left, the clock on its right
  const dash = el('hud-dash', hud);
  const dial = el('hud-dial', dash);
  dial.innerHTML = `<svg viewBox="-180 -180 360 190" aria-hidden="true">
    <circle r="150" fill="none" stroke="#07030fcc" stroke-width="34" pathLength="200" stroke-dasharray="100 100" transform="rotate(180)"/>
    <circle r="150" fill="none" stroke="#2ff3ff33" stroke-width="18" pathLength="200" stroke-dasharray="100 100" transform="rotate(180)"/>
    <circle class="hud-arc" r="150" fill="none" stroke-width="18" pathLength="200" stroke-dasharray="0 200" transform="rotate(180)"/>
    <g stroke="#07030f" stroke-width="3">${Array.from({ length: 13 }, (_, k) => `<line x1="-162" x2="-138" transform="rotate(${k * 15})"/>`).join('')}</g></svg>`; // fixed markup, no data in it
  const arc = dial.querySelector<SVGCircleElement>('.hud-arc')!;
  const num = el('hud-num', dash);
  const speedValue = el('hud-value', num);
  const speedLabel = el('hud-label', num, 'SPEED');
  const jumps = el('hud-wing hud-jumps', dash);
  const jumpsLabel = el('hud-label', jumps, 'JUMPS');
  const jumpsValue = el('hud-value', jumps);
  const pip = Array.from({ length: 9 }, () => el('hud-pip', jumps)); // one per jump: the count is readable from the corner of the eye
  const time = el('hud-wing hud-time', dash);
  el('hud-label', time, 'TIME');
  const timeValue = el('hud-value', time);
  const score = el('hud-label', time);

  const hint = el('hud-hint', hud);
  hint.setAttribute('role', 'status');
  let hintTimer: ReturnType<typeof setTimeout> | undefined;
  let jumpsShown = -1, railOf: Game['track'] | null = null;
  /** Restarts a one-shot animation on the jump counter. */
  const nudge = (cls: string) => { jumps.classList.remove('spent', 'gain', 'deny'); void jumps.offsetWidth; jumps.classList.add(cls); };

  return {
    show(on) { hud.hidden = !on; },
    update(g, T, trackLabel, ghostZ) {
      const b = g.balls[0];
      const course = g.track.finishZ - g.track.startZ;
      const at = (z: number) => `${Math.max(0, Math.min(1, (z - g.track.startZ) / course)) * 100}%`;
      if (railOf !== g.track) { // a new track: its checkpoints go on the rail
        railOf = g.track;
        gates.replaceChildren();
        for (const c of g.track.checkpoints) el('hud-gate', gates).style.left = at(c.row);
      }
      [...gates.children].forEach((gate, k) => gate.classList.toggle('past', k < g.nextCheck));
      done.style.width = meDot.style.left = at(b.z);
      rivalDot.hidden = !g.balls[1];
      if (g.balls[1]) rivalDot.style.left = at(g.balls[1].z);
      ghostDot.hidden = ghostZ === undefined;
      if (ghostZ !== undefined) ghostDot.style.left = at(ghostZ);

      track.textContent = trackLabel;
      const check = g.track.checkpoints[g.nextCheck];
      const toGate = check ? Math.max(0, Math.ceil(check.row - b.z)) : 0;
      info.textContent = g.goal.score !== 'rows' ? '' : check ? `ROW ${g.score} · ${toGate} TO GATE` : `ROW ${g.score} / ${course}`;
      info.classList.toggle('low', !!check && g.clock * T.cruiseMax < toGate); // the gate cannot be reached in the time left at cruising speed

      timeValue.textContent = g.clock.toFixed(2);
      time.classList.toggle('low', g.rules.countdown && g.clock < 5);
      score.textContent = g.goal.score === 'points' ? `SCORE ${String(Math.round(g.score)).padStart(6, '0')}` : '';

      const mode = b.warp ? 'warp' : b.speed > T.cruiseMax + 0.5 ? 'boost' : '';
      arc.setAttribute('stroke-dasharray', `${Math.max(0, Math.min(1, b.speed / T.warpCap)) * 100} 200`);
      dash.classList.toggle('boost', mode === 'boost');
      dash.classList.toggle('warp', mode === 'warp');
      speedValue.textContent = String(Math.max(0, Math.round(b.speed * 10)));
      speedLabel.textContent = mode ? mode.toUpperCase() : 'SPEED';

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
