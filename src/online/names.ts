/**
 * A typed name made safe to store and show: NFKC (so full-width and other look-alike forms become the plain letter), line breaks and tabs become spaces, other control and invisible
 * formatting characters are dropped, spaces are collapsed. Null if nothing is left, if it is longer than `max`
 * characters, or if it holds anything but letters (any script), digits, spaces and - _ . ' ! ? :
 */
export function cleanName(raw: unknown, max: number): string | null {
  if (typeof raw !== 'string') return null;
  const s = raw.normalize('NFKC').replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, c => (/\s/.test(c) ? ' ' : '')).replace(/\s+/gu, ' ').trim();
  if (/\p{Script=Latin}/u.test(s) && /[\p{Script=Cyrillic}\p{Script=Greek}]/u.test(s)) return null; // look-alike letters slipped into a Latin name
  return s && [...s].length <= max && /^[\p{L}\p{M}\p{N} \-_.'!?:]+$/u.test(s) ? s : null;
}

/** Names no player may take: the built-in tracks' author, and what a nameless player is shown as. */
export const isReserved = (name: string): boolean =>
  ['lightlane', 'anonymous'].includes(name.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replaceAll('\u0131', 'i')); // accents and the dotless i do not make a new name
