const KEY = /^[A-Za-z0-9_-]{43}$/;

/** What was pasted, if it is a key: spaces and line breaks around it are forgiven, nothing else. */
export const cleanKey = (text: string): string | null => (KEY.test(text.trim()) ? text.trim() : null);

/** What this device gives up by becoming another player, or null when its player has nothing to lose. */
export function loses(me: { name: string | null }, tracks: number): string | null {
  if (!me.name && !tracks) return null;
  return `This device stops being ${me.name ?? 'its current player'}${tracks ? `, with ${tracks} ${tracks === 1 ? 'track' : 'tracks'}` : ''}. Only its key brings it back.`;
}
