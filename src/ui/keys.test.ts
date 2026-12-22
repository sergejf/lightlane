import { holdKeys, takeKeys } from './keys';

/** A keyboard, and what reaches the game beneath. The game listens last, as whatever took the keys before it did. */
function board(take: (t: EventTarget) => void) {
  const target = new EventTarget(), below: string[] = [];
  take(target);
  for (const type of ['keydown', 'keyup']) target.addEventListener(type, e => below.push(`${type} ${(e as KeyboardEvent).code}`));
  const press = (code: string, { repeat = false, type = 'keydown' } = {}) => {
    const e = Object.assign(new Event(type, { cancelable: true }), { code, repeat });
    target.dispatchEvent(e);
    return e;
  };
  return { press, below };
}

test('a page takes the keys it knows and lets the others through', () => {
  const { press, below } = board(t => takeKeys(t, { key: code => code === 'Enter', once: [] }));
  expect([press('Enter').defaultPrevented, press('KeyM').defaultPrevented]).toEqual([true, false]);
  expect(below).toEqual(['keydown KeyM']);
});
test('a key held down acts once, unless it may repeat', () => {
  const seen: string[] = [];
  const { press } = board(t => takeKeys(t, { key: code => { seen.push(code); return true; }, once: ['Enter'] }));
  press('Enter'); press('Enter', { repeat: true }); press('ArrowDown'); press('ArrowDown', { repeat: true });
  expect(seen).toEqual(['Enter', 'ArrowDown', 'ArrowDown']);
});
test('a page under a box leaves the keys alone', () => {
  const seen: string[] = [];
  let box = true;
  const { press } = board(t => takeKeys(t, { key: code => { seen.push(code); return true; }, once: [], when: () => !box }));
  expect(press('Enter').defaultPrevented).toBe(false);
  box = false;
  press('Enter');
  expect(seen).toEqual(['Enter']);
});
test('a box keeps every key, up and down, until it is released', () => {
  let escapes = 0, arrows = 0, release = () => {};
  const { press, below } = board(t => { release = holdKeys(t, { escape: () => { escapes++; }, arrows: () => { arrows++; } }); });
  expect(press('Escape').defaultPrevented).toBe(true);
  press('Escape', { type: 'keyup' }); press('ArrowLeft'); press('ArrowLeft', { type: 'keyup' });
  expect(press('Space').defaultPrevented).toBe(false); // it still types a space into the box's own field
  expect([escapes, arrows, below]).toEqual([1, 1, []]);
  release();
  press('Escape');
  expect([escapes, below]).toEqual([1, ['keydown Escape']]);
});
test('a box without arrows of its own leaves them to the field in it', () => {
  const { press, below } = board(t => { holdKeys(t, { escape: () => {} }); });
  expect([press('ArrowLeft').defaultPrevented, below]).toEqual([false, []]);
});
