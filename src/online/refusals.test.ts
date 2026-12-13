import { limitText } from './refusals';
import { readFileSync, readdirSync } from 'node:fs';

const say = (message: string, ref?: string) => limitText(Object.assign(new Error(message), { ref }));

test('a limit is said in plain words, with its code and without its number', () => {
  expect(say('slow', 'UP1')).toBe("You have reached today's limit for checking track files. Try again tomorrow. (code UP1)");
  expect(say('slow', 'SH1')).toBe('Your private places are all taken. Publish or delete a track to free one. (code SH1)');
  expect(say('full', 'ST4')).toBe("The game's storage is full for now, so nothing new can be saved. Try again another day. (code ST4)");
  expect(say('busy', 'BZ1')).toBe('The server is busy checking other runs and tracks. Try again in a minute. (code BZ1)');
});
test('without a code, or with one it does not know, it still says something true', () => {
  expect(say('slow')).toBe('A limit was reached. Wait a while, then try again.');
  expect(say('full', 'ZZ9')).toBe('The game cannot save anything new right now. Try again another day. (code ZZ9)');
  expect(say('down')).toBeNull(); // not a limit
});
test('every code the server can send is a different one, the page has words for each, and no message gives a number away', () => {
  const server = readdirSync('src/server').filter(f => f.endsWith('.ts') && !f.includes('.test.')).map(f => readFileSync(`src/server/${f}`, 'utf8')).join('\n');
  const limits = [...server.matchAll(/new Refuse\((429|503), '(slow|full|busy)'([^)]*)\)/g)];
  const refs = limits.map(m => /^, '([A-Z]{2}\d)'/.exec(m[3])?.[1]);
  expect(limits.length).toBeGreaterThan(25);
  expect(refs.filter(r => !r)).toEqual([]); // every limit refusal has its code
  expect(new Set(refs).size).toBe(refs.length); // and it points at one line only
  for (const r of refs) {
    const text = say('slow', r)!;
    expect(text.startsWith('A limit was reached') || text.startsWith('The game cannot save anything new'), r).toBe(false);
    expect(/\d/.test(text.replace(`(code ${r})`, '')), text).toBe(false);
  }
});
