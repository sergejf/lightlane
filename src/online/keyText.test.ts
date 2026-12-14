import { cleanKey, loses } from './keyText';

const KEY = 'aB3_-'.repeat(8) + 'xyz';

test('a pasted key is trimmed of spaces and line breaks and accepted', () => {
  expect(KEY).toHaveLength(43);
  expect(cleanKey(`  ${KEY}\r\n`)).toBe(KEY);
  expect(cleanKey(KEY)).toBe(KEY);
});
test.each(['', 'abc', KEY.slice(1), KEY + 'a', KEY.slice(1) + '!', KEY.slice(0, 20) + ' ' + KEY.slice(21), `https://example.test/?k=${KEY}`])('%j is not a key', text => {
  expect(cleanKey(text)).toBeNull();
});
test('what this device loses is named with the player and the number of tracks', () => {
  expect(loses({ name: 'Serge' }, 3)).toBe('This device stops being Serge, with 3 tracks. Only its key brings it back.');
  expect(loses({ name: 'Serge' }, 1)).toBe('This device stops being Serge, with 1 track. Only its key brings it back.');
  expect(loses({ name: 'Serge' }, 0)).toBe('This device stops being Serge. Only its key brings it back.');
  expect(loses({ name: null }, 2)).toBe('This device stops being its current player, with 2 tracks. Only its key brings it back.');
});
test('a player with no name and no tracks loses nothing worth a warning', () => expect(loses({ name: null }, 0)).toBeNull());
