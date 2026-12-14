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
