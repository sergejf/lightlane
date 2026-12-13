import { existsSync } from 'node:fs';
import { COUNTRIES } from './countries';
import { cleanName, isReserved } from './names';

test.each([['  Ada   Lovelace ', 'Ada Lovelace'], ['Zoë_99!', 'Zoë_99!'], ['Ünï-cødé', 'Ünï-cødé'], ['a\u202Eb', 'ab'], ['a\nb', 'a b'], ['日本の走者', '日本の走者'], ["O'Neil: go?", "O'Neil: go?"]])(
  'cleanName(%j) is %j', (raw, want) => { expect(cleanName(raw, 16)).toBe(want); });
test.each(['', '   ', '<b>x</b>', 'a/b', 'a&b', 'x'.repeat(17), '\u202E', 42, null, undefined, ['Ada']])('cleanName refuses %j', raw => { expect(cleanName(raw, 16)).toBeNull(); });
test('the length is counted in characters, not bytes', () => { expect(cleanName('é'.repeat(16), 16)).toBe('é'.repeat(16)); expect(cleanName('😀', 16)).toBeNull(); });
test('Lightlane and Anonymous are reserved, whatever the case', () => {
  expect(['Lightlane', 'ANONYMOUS', 'anonymous', 'Ada'].map(isReserved)).toEqual([true, true, true, false]);
});
test('every country code has a flag file', () => {
  expect(COUNTRIES.length).toBe(249);
  expect(COUNTRIES.filter(c => !existsSync(`node_modules/flag-icons/flags/4x3/${c}.svg`))).toEqual([]);
  expect(existsSync('node_modules/flag-icons/flags/4x3/un.svg')).toBe(true); // shown for players without a country
});

import { countryFromLanguage } from './countries';
test.each([['fr-CA', 'ca'], ['en', 'us'], ['pt-BR', 'br'], ['ja', 'jp'], ['xx-ZZ', null], ['', null], ['not a language tag!', null]])('a browser set to %j suggests country %j', (language, want) => {
  expect(countryFromLanguage(language)).toBe(want);
});
