import { refusalText, stepsFor } from './addTrack';

const rows = { rows: ['.....'] };
test('the four ticks follow the reader, then the server', () => {
  expect(stepsFor({ stage: 0, errors: ['x'] })).toEqual({ ticks: ['bad', 'wait', 'wait', 'wait'], reasons: ['x'] });
  expect(stepsFor({ stage: 1, errors: ['Row 3: must be exactly 5 tiles wide.'] })).toEqual({ ticks: ['ok', 'bad', 'wait', 'wait'], reasons: ['Row 3: must be exactly 5 tiles wide.'] });
  expect(stepsFor(rows)).toEqual({ ticks: ['ok', 'ok', 'wait', 'wait'], reasons: [] });
  expect(stepsFor(rows, { ok: false, stage: 2, reasons: ['no way'] })).toEqual({ ticks: ['ok', 'ok', 'bad', 'wait'], reasons: ['no way'] });
  expect(stepsFor(rows, { ok: false, stage: 3, reasons: ['expert'] })).toEqual({ ticks: ['ok', 'ok', 'ok', 'bad'], reasons: ['expert'] });
  expect(stepsFor(rows, { ok: false, stage: 1, reasons: ['server disagrees'] })).toEqual({ ticks: ['ok', 'bad', 'wait', 'wait'], reasons: ['server disagrees'] });
  expect(stepsFor(rows, { ok: true, track: {} as never })).toEqual({ ticks: ['ok', 'ok', 'ok', 'ok'], reasons: [] });
});
test('every refusal is said in plain words', () => {
  const say = (message: string, why?: string) => refusalText(Object.assign(new Error(message), { why }));
  expect(say('taken')).toBe('That track name is already used.');
  expect(refusalText(Object.assign(new Error('slow'), { ref: 'SH1' }))).toBe('Your private places are all taken. Publish or delete a track to free one. (code SH1)');
  expect(say('busy')).toBe('The server is busy. Try again in a minute.');
  expect(say('untested')).toBe('Test it first: reach a quarter of the track.');
  expect(say('down')).toBe('Could not reach the server. Try again in a moment.');
  expect(say('slow')).toBe('A limit was reached. Wait a while, then try again.');
});
