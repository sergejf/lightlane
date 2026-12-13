import { EXAMPLE_FILE, parseTrackFile, trackFileOf } from './trackFile';

const ok = (rows: unknown, extra = {}) => JSON.stringify({ lightlane: 1, rows, ...extra });
const flat = Array<string>(50).fill('.....');
test('a valid file gives back its rows and nothing else', () => {
  expect(parseTrackFile(ok(flat, { comment: ['hello'] }))).toEqual({ rows: flat });
  expect(parseTrackFile(EXAMPLE_FILE)).toHaveProperty('rows');
});
test.each([
  ['not json', 'This is not a valid JSON text file.'],
  ['[1]', 'The file must hold one object: { "lightlane": 1, "rows": [...] }.'],
  [ok(flat, { script: 'x' }), 'Unknown entry "script": only "lightlane", "rows" and "comment" are allowed.'],
  ['{"lightlane":1,"rows":' + JSON.stringify(flat) + ',"__proto__":{}}', 'Unknown entry "__proto__": only "lightlane", "rows" and "comment" are allowed.'],
  [JSON.stringify({ lightlane: '1', rows: flat }), '"lightlane" must be 1.'],
  [ok('.....'), '"rows" must be a list of rows.'],
  [ok(flat, { comment: { a: 1 } }), '"comment" must be a text or a list of texts.'],
  [ok(flat, { comment: [['deep']] }), '"comment" must be a text or a list of texts.'],
])('refuses %s', (text, reason) => expect(parseTrackFile(text)).toEqual({ stage: 0, errors: [reason] }));
test('rows: count, width and tiles, with row numbers, at most 8 reasons', () => {
  expect(parseTrackFile(ok(flat.slice(1)))).toEqual({ stage: 1, errors: ['A track has 50 to 6,000 rows; this one has 49.'] });
  expect(parseTrackFile(ok(Array(6001).fill('.....')))).toMatchObject({ stage: 1 });
  expect(parseTrackFile(ok([...flat.slice(2), '....', '..X..']))).toEqual({ stage: 1, errors: ['Row 49: must be exactly 5 tiles wide.', 'Row 50: "..X.." has a tile that does not exist.'] });
  expect(parseTrackFile(ok([...flat.slice(1), ['.....']]))).toMatchObject({ stage: 1 });
  expect(parseTrackFile(ok([...flat.slice(1), '😀😀😀😀😀']))).toMatchObject({ stage: 1 }); // 5 symbols, 10 units
  expect((parseTrackFile(ok(Array(60).fill('x'))) as { errors: string[] }).errors).toHaveLength(8);
});
test('a file written by the game reads back as the same rows', () => {
  const rows = [...flat.slice(2), '. G .', 'RBCPW'];
  expect(parseTrackFile(trackFileOf(rows))).toEqual({ rows });
  expect(trackFileOf(rows).split('\n').length).toBeGreaterThan(50);
});
test('a file over 64,000 bytes is refused unread', () => {
  expect(parseTrackFile(ok(flat, { comment: 'é'.repeat(32_000) }))).toEqual({ stage: 0, errors: ['The file is larger than 64 KB.'] });
});
