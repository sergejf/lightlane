import { holdKey, loadKey, newKey, settleKey, storeKey } from './identity';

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

test('a new key is 43 characters of the key alphabet and differs with the random bytes', () => {
  expect(newKey(bytes)).toMatch(/^[A-Za-z0-9_-]{43}$/);
  expect(newKey(bytes)).not.toBe(newKey(n => new Uint8Array(n).fill(200)));
});
test('storing a key reports true when it reads back, and false when the storage refuses or is not there', () => {
  const s = box();
  expect(storeKey(s, 'K'.repeat(43))).toBe(true);
  expect(loadKey(s, bytes)).toBe('K'.repeat(43));
  expect(storeKey({ getItem: () => null, setItem: () => { throw new Error('denied'); } }, 'K'.repeat(43))).toBe(false);
  expect(storeKey({ getItem: () => null, setItem: () => {} }, 'K'.repeat(43))).toBe(false); // took it and forgot it
  expect(storeKey(null, 'K'.repeat(43))).toBe(false);
});

// a replacement whose answer never arrives must not leave the player with a key nobody holds (security review of 2026-12-14)
const full = (start: Record<string, string> = {}) => { const b = box(start); return { ...b, removeItem: (k: string) => { b.m.delete(k); } }; };
const OLD = 'O'.repeat(43), NEXT = 'N'.repeat(43);
test('a key on its way to the server is kept aside first, and holding reports whether the browser kept it', () => {
  const s = full({ 'lightlane.key': OLD });
  expect(holdKey(s, NEXT)).toBe(true);
  expect(s.m.get('lightlane.key')).toBe(OLD); // not this browser's key yet
  expect(holdKey(s, null)).toBe(true);
  expect([...s.m.keys()]).toEqual(['lightlane.key']);
  expect(holdKey({ ...s, setItem: () => { throw new Error('denied'); } }, NEXT)).toBe(false);
  expect(holdKey(null, NEXT)).toBe(false);
});
test('a held key the server knows becomes this browser key; one it does not know is dropped; no answer changes nothing', async () => {
  const known = full({ 'lightlane.key': OLD }); holdKey(known, NEXT);
  expect(await settleKey(known, OLD, async k => k === NEXT)).toBe(NEXT);
  expect(Object.fromEntries(known.m)).toEqual({ 'lightlane.key': NEXT });

  const unknown = full({ 'lightlane.key': OLD }); holdKey(unknown, NEXT);
  expect(await settleKey(unknown, OLD, async () => false)).toBe(OLD);
  expect(Object.fromEntries(unknown.m)).toEqual({ 'lightlane.key': OLD });

  const silent = full({ 'lightlane.key': OLD }); holdKey(silent, NEXT);
  expect(await settleKey(silent, OLD, async () => { throw new Error('down'); })).toBe(OLD);
  expect(silent.m.size).toBe(2); // still held, for the next visit
});
test('with nothing held, or something held that is not a key, the server is not asked', async () => {
  let asked = 0;
  const ask = async () => { asked++; return true; };
  expect(await settleKey(full({ 'lightlane.key': OLD }), OLD, ask)).toBe(OLD);
  const junk = full({ 'lightlane.key': OLD, 'lightlane.key.next': '<script>' });
  expect(await settleKey(junk, OLD, ask)).toBe(OLD);
  expect([asked, junk.m.size]).toEqual([0, 1]);
});
