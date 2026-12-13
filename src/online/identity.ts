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
  const key = btoa(String.fromCharCode(...random(32))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  try { storage?.setItem(NAME, key); } catch { /* same */ }
  return key;
}
