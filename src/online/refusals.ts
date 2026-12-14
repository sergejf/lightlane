/**
 * The words for every limit the server can answer with. The server sends a code of two letters and a digit (the `ref` of a Refuse in src/server);
 * the letters choose the words, and the whole code is shown so a player's report leads to the one line that said no.
 * No message gives the size of a limit away.
 */
const WORDS: Record<string, string> = {
  RQ: 'Too many requests in a short time. Wait a minute, then try again.',
  BZ: 'The server is busy checking other runs and tracks. Try again in a minute.',
  UP1: "You have reached today's limit for checking track files. Try again tomorrow.",
  UP2: "Your network has reached today's limit for checking track files. Try again tomorrow.",
  UP3: "The game has reached today's limit for checking track files. Try again tomorrow.",
  ST: "The game's storage is full for now, so nothing new can be saved. Try again another day.",
  SH: 'Your private places are all taken. Publish or delete a track to free one.',
  TT: 'The game holds as many private tracks as it can for now. Try again another day.',
  PL: 'Your public places are all taken. A track that many players race and rate well earns you another.',
  PB1: "You have reached today's limit for publishing tracks. Try again tomorrow.",
  PB2: "Your network has reached today's limit for publishing tracks. Try again tomorrow.",
  PB3: 'The game cannot take another public track today. Try again tomorrow.',
  NP1: 'Too many new players joined from your network today. Try again tomorrow.',
  NP: 'The game cannot take a new player right now. Try again another day.',
  RN: 'You have changed your name too often today. Try again tomorrow.',
  RP1: 'Your previous run is still being checked. Wait for it, then race again.',
  RP2: 'You have posted a lot of runs in the last hour. Take a break, then try again.',
  RS: 'The leaderboards cannot take another result right now. Try again another day.',
  VT: 'You have rated a lot of tracks in the last hour. Try again later.',
  KY: 'You have replaced your key too often today. Try again tomorrow.',
  // race reports: the page sends them unseen and shows nothing when one is refused; the words are here for whoever reads a code in a log
  RR: 'Your races are not being counted for a while: there were a lot of them. Your results are not affected.',
  SR: "The game's storage is full for now, so races are not being counted. Your results are not affected.",
};
const PLAIN: Record<string, string> = {
  slow: 'A limit was reached. Wait a while, then try again.',
  full: 'The game cannot save anything new right now. Try again another day.',
  busy: 'The server is busy. Try again in a minute.',
};

/** What to tell the player when a limit said no, or null if the failure is not a limit. */
export function limitText(e: Error & { ref?: string }): string | null {
  if (!(e.message in PLAIN)) return null;
  const words = (e.ref && (WORDS[e.ref] ?? WORDS[e.ref.slice(0, 2)])) || PLAIN[e.message];
  return e.ref ? `${words} (code ${e.ref})` : words;
}
