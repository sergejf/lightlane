// Replays must give the same result in every browser and on the server, so the files they depend on
// may only use maths whose results are exactly defined (design section 8).
const files = import.meta.glob(['./ball.ts', './collide.ts', './game.ts', './track.ts', './replay.ts'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
test.each(Object.entries(files))('%s uses only exactly defined maths', (_name, src) => {
  expect(src).not.toMatch(/[\w)\]]\s*\*\*\s*[\w(]|Math\.(hypot|pow|sin|cos|tan|atan2?|exp|log\w*|cbrt)\b/);
});
