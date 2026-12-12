import type { Tuning } from '../sim/tuning';

/** Live sliders for every tuning number. Shown only with ?tune=1. */
export function mountTuningPanel(root: HTMLElement, T: Tuning): void {
  const panel = document.createElement('div');
  panel.className = 'tuning';
  for (const key of Object.keys(T) as (keyof Tuning)[]) {
    const start = T[key];
    const row = document.createElement('label');
    const value = document.createElement('output');
    const slider = document.createElement('input');
    slider.type = 'range';
    slider.min = '0';
    slider.max = String(start * 3);
    slider.step = String(start / 100);
    slider.value = String(start);
    value.textContent = String(start);
    slider.addEventListener('input', () => {
      T[key] = Number(slider.value);
      value.textContent = slider.value;
    });
    // keep arrow keys for driving, not for the slider that was last clicked
    slider.addEventListener('pointerup', () => slider.blur());
    row.append(key, slider, value);
    panel.append(row);
  }
  const copy = document.createElement('button');
  copy.textContent = 'Copy values';
  copy.addEventListener('click', async () => {
    const json = JSON.stringify(T, null, 2);
    try {
      await navigator.clipboard.writeText(json);
      copy.textContent = 'Copied';
    } catch {
      prompt('Copy these values', json); // clipboard blocked: let the player copy by hand
    }
    copy.blur();
  });
  panel.append(copy);
  root.append(panel);
}
