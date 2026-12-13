// The track file: one JSON object, read strictly. Shared by the page (instant feedback) and the server (the authority).
// Nothing in a file is executed, shown as markup or kept beyond its rows.

export const FILE_BYTES = 64_000;
const TILES = '.GRBCPW ';

export const GUIDE = [
  'LIGHTLANE TRACK FILE. This "comment" list is optional and is ignored by the game; everything else is strict.',
  'The file is one JSON object with "lightlane": 1 and "rows": a list of 50 to 6000 rows. No other entries are allowed.',
  'Each row is a text of exactly 5 characters: the 5 lanes of the track from left to right.',
  'The first row in the list is the one nearest the start; the ball rolls down the list. Start and finish zones are added by the game.',
  'Tiles: "." floor. " " (a space) hole: the ball falls. "G" green: speeds the ball up. "R" red: slows it down.',
  'Tiles: "B" blue: bounces the ball into a long jump. "C" cyan: left and right are swapped while the ball is on it.',
  'Tiles: "P" purple: throws the ball backwards. "W" white: warp, a huge burst of speed.',
  'A normal jump clears a gap of up to 3 rows. A bounce from blue clears up to 5 rows. Jumps are limited, so do not require one too often.',
  'Changing lane takes about 2 rows. There must always be a way from the start to the finish, or the track is rejected.',
  'The game works out the difficulty, the length and the predicted time itself. The track name and the music are chosen on screen, not here.',
  'Tracks longer than 1000 rows get a checkpoint every 250 rows that tops up the clock.',
];

/** The file text for these rows, one row per line. */
export const trackFileOf = (rows: string[], comment?: string[]): string =>
  JSON.stringify({ lightlane: 1, ...(comment ? { comment } : {}), rows }).replace(/","/g, '",\n"').replace(/:\["/g, ':[\n"');

const rep = (row: string, n: number) => Array<string>(n).fill(row);
/** A small valid track that explains the format in its comment. */
export const EXAMPLE_FILE = trackFileOf([
  ...rep('.....', 10), ...rep('..G..', 4), ...rep('.....', 6), ...rep('.. ..', 4), ...rep('.....', 6),
  ...rep('     ', 2), ...rep('.....', 8), ...rep('.R.R.', 4), ...rep('.....', 6), ...rep('B...B', 1), ...rep('.   .', 3), ...rep('.....', 6),
], GUIDE);

/** The rows of a file, or the problems found, in plain words. Stage 0: not a track file. Stage 1: bad rows. */
export function parseTrackFile(text: string): { rows: string[] } | { stage: 0 | 1; errors: string[] } {
  const no = (...errors: string[]) => ({ stage: 0 as const, errors });
  if (new TextEncoder().encode(text).length > FILE_BYTES) return no('The file is larger than 64 KB.');
  let d: unknown;
  try { d = JSON.parse(text); } catch { return no('This is not a valid JSON text file.'); }
  if (typeof d !== 'object' || d === null || Array.isArray(d)) return no('The file must hold one object: { "lightlane": 1, "rows": [...] }.');
  const f = d as Record<string, unknown>;
  const extra = Object.keys(f).find(k => k !== 'lightlane' && k !== 'rows' && k !== 'comment');
  if (extra !== undefined) return no(`Unknown entry "${extra.slice(0, 20)}": only "lightlane", "rows" and "comment" are allowed.`);
  if (f.lightlane !== 1) return no('"lightlane" must be 1.');
  const c = f.comment; // read past, never kept or shown
  if (c !== undefined && typeof c !== 'string' && !(Array.isArray(c) && c.every(line => typeof line === 'string'))) return no('"comment" must be a text or a list of texts.');
  const rows = f.rows;
  if (!Array.isArray(rows)) return no('"rows" must be a list of rows.');
  const errors: string[] = [];
  if (rows.length < 50 || rows.length > 6000) errors.push(`A track has 50 to 6,000 rows; this one has ${rows.length.toLocaleString('en-US')}.`);
  for (let i = 0; i < Math.min(rows.length, 6000) && errors.length < 8; i++) {
    const row: unknown = rows[i];
    if (typeof row !== 'string' || row.length !== 5) errors.push(`Row ${i + 1}: must be exactly 5 tiles wide.`);
    else if ([...row].some(ch => !TILES.includes(ch))) errors.push(`Row ${i + 1}: "${row}" has a tile that does not exist.`);
  }
  return errors.length ? { stage: 1, errors } : { rows: rows as string[] };
}
