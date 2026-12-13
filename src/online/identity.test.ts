import { loadKey } from './identity';

const box = (start: Record<string, string> = {}) => {
  const m = new Map(Object.entries(start));
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, m };
};
const bytes = (n: number) => Uint8Array.from({ length: n }, (_, i) => (i * 37 + 11) & 255);

test('a key is 32 random bytes as 43 url-safe characters, made once and kept', () => {
  const s = box();
  const key = loadKey(s, bytes);
  expect(key).toMatch(/^[A-Za-z0-9_-]{43}$/);
  expect(s.m.get('lightlane.key')).toBe(key);
  expect(loadKey(s, () => new Uint8Array(32))).toBe(key);
});
test('different random bytes give different keys', () => {
  expect(loadKey(box(), bytes)).not.toBe(loadKey(box(), n => new Uint8Array(n).fill(200)));
});
test('a stored value that is not a key is replaced', () => {
  const s = box({ 'lightlane.key': '<script>' });
  expect(loadKey(s, bytes)).toMatch(/^[A-Za-z0-9_-]{43}$/);
  expect(s.m.get('lightlane.key')).not.toBe('<script>');
});
test('without storage, or with storage that throws, there is still a key for this visit', () => {
  expect(loadKey(null, bytes)).toMatch(/^[A-Za-z0-9_-]{43}$/);
  expect(loadKey({ getItem: () => { throw new Error('denied'); }, setItem: () => { throw new Error('denied'); } }, bytes)).toMatch(/^[A-Za-z0-9_-]{43}$/);
});
