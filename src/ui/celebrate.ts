const TEXT = { best: 'PERSONAL BEST', top10: 'TOP 10', record: 'NEW RECORD' };
const COLORS = ['#2ff3ff', '#ff2d95', '#ffd23f', '#3dff8f', '#ffffff'];

/** The arcade moment after a posted result: a banner, and fireworks for a track record. With reduced motion, the banner alone. */
export function celebrate(root: HTMLElement, kind: 'best' | 'top10' | 'record', reduced: boolean, text = TEXT[kind]): void {
  root.querySelector('.celebrate')?.remove();
  const el = document.createElement('div');
  el.className = `celebrate ${kind}${reduced ? ' still' : ''}`;
  const banner = document.createElement('b');
  banner.textContent = text;
  el.append(banner);
  root.append(el);
  const life = kind === 'record' ? 4200 : kind === 'top10' ? 3000 : 2000;
  setTimeout(() => el.remove(), life);
  if (kind !== 'record' || reduced) return;

  const canvas = document.createElement('canvas'), c = canvas.getContext('2d');
  if (!c) return;
  el.prepend(canvas);
  const w = canvas.width = root.clientWidth, h = canvas.height = root.clientHeight;
  const sparks: { x: number; y: number; vx: number; vy: number; age: number; color: string }[] = [];
  const start = performance.now();
  let last = start, bursts = 0;
  (function frame(now: number) {
    if (!el.isConnected) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (now - start > bursts * 260 && now - start < life - 1400) { // a new burst about four times a second
      bursts++;
      const x = w * (0.15 + 0.7 * Math.random()), y = h * (0.12 + 0.4 * Math.random()), color = COLORS[bursts % COLORS.length];
      for (let n = 0; n < 70; n++) {
        const a = Math.random() * Math.PI * 2, v = 60 + Math.random() * 260;
        sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0, color });
      }
    }
    c.clearRect(0, 0, w, h);
    c.globalCompositeOperation = 'lighter';
    for (const s of sparks) {
      s.age += dt; s.vy += 160 * dt; s.vx *= 1 - 1.2 * dt; s.vy *= 1 - 1.2 * dt;
      s.x += s.vx * dt; s.y += s.vy * dt;
      c.globalAlpha = Math.max(0, 1 - s.age / 1.3);
      c.fillStyle = s.color;
      c.fillRect(s.x - 1.5, s.y - 1.5, 3, 3);
    }
    while (sparks.length && sparks[0].age > 1.3) sparks.shift();
    requestAnimationFrame(frame);
  })(start);
}
