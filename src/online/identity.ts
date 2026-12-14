const NAME = 'lightlane.key';
const KEY = /^[A-Za-z0-9_-]{43}$/;

/**
 * This browser's secret key: who the player is, with no account. 32 random bytes in base64url, made on first need
 * and kept in localStorage. It is only ever sent in a request header.
 */
export function loadKey(storage: Pick<Storage, 'getItem' | 'setItem'> | null, random: (n: number) => Uint8Array): string {
  try {
    const kept = storage?.getItem(NAME);
    if (kept && KEY.test(kept)) return kept;
  } catch { /* blocked storage: a key for this visit only */ }
  const key = newKey(random);
  try { storage?.setItem(NAME, key); } catch { /* same */ }
  return key;
}

/** A fresh key: 32 random bytes in base64url. */
export const newKey = (random: (n: number) => Uint8Array): string =>
  btoa(String.fromCharCode(...random(32))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

/** Makes this browser another player (a key from another device, or a replaced one). False if the browser would not keep it: then nothing has changed. */
export function storeKey(storage: Pick<Storage, 'getItem' | 'setItem'> | null, key: string): boolean {
  try {
    storage?.setItem(NAME, key);
    return storage?.getItem(NAME) === key;
  } catch { return false; }
}

const NEXT = 'lightlane.key.next';
type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

/**
 * Keeps a new key aside before the server is asked to move the player to it (null lets go of it). If the answer
 * never comes back, the key is not lost with the page: settleKey finds out later which one the server knows.
 * False if the browser would not keep it: then the server must not be asked.
 */
export function holdKey(storage: Store | null, key: string | null): boolean {
  try {
    if (!storage) return false;
    if (key === null) { storage.removeItem(NEXT); return true; }
    storage.setItem(NEXT, key);
    return storage.getItem(NEXT) === key;
  } catch { return false; }
}

/**
 * Settles a key left aside by a replacement whose outcome was never learnt: if the server knows it, it is this
 * browser's key from now on; if not, it is dropped; if the server cannot say, it waits. Returns the key to use.
 */
export async function settleKey(storage: Store | null, current: string, isPlayer: (key: string) => Promise<boolean>): Promise<string> {
  let held: string | null = null;
  try { held = storage?.getItem(NEXT) ?? null; } catch { /* blocked storage: nothing was ever held */ }
  if (held === null) return current;
  if (!KEY.test(held)) { holdKey(storage, null); return current; }
  let known: boolean;
  try { known = await isPlayer(held); } catch { return current; }
  if (known && !storeKey(storage, held)) return current; // still held: tried again next time
  holdKey(storage, null);
  return known ? held : current;
}
