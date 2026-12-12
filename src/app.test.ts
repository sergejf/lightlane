import { initialApp, transition, type AppState } from './app';

const run = (s: AppState, ...actions: Parameters<typeof transition>[1][]) => actions.reduce(transition, s);
const done = (last = false) => ({ type: 'phase', phase: 'finished', last } as const);
const over = { type: 'phase', phase: 'over', last: false } as const;
const go = { type: 'continue' } as const;

test('starts on the title screen', () => { expect(initialApp().screen).toBe('title'); });
test('arcade: title, play, track done, next track, and the win after the last', () => {
  let s = run(initialApp(), { type: 'arcade' });
  expect([s.screen, s.mode, s.track]).toEqual(['playing', 'arcade', 0]);
  s = run(s, done());
  expect(s.screen).toBe('trackDone');
  s = run(s, go);
  expect([s.screen, s.track]).toEqual(['playing', 1]);
  s = run(s, done(true));
  expect(s.screen).toBe('win');
  expect(run(s, go).screen).toBe('title');
});
test('arcade: time out, run over, title', () => {
  const s = run(initialApp(), { type: 'arcade' }, over);
  expect(s.screen).toBe('runOver');
  expect(run(s, go).screen).toBe('title');
});
test('practice: pick a track, play it, and return to the list either way', () => {
  let s = run(initialApp(), { type: 'practice' });
  expect(s.screen).toBe('select');
  s = run(s, { type: 'pick', track: 3 });
  expect([s.screen, s.mode, s.track]).toEqual(['playing', 'practice', 3]);
  expect(run(s, done(), go).screen).toBe('select');
  expect(run(s, over, go).screen).toBe('select');
});
test('match: three picks, three rounds, then the result', () => {
  let s = run(initialApp(), { type: 'match' });
  expect(s.screen).toBe('matchPick');
  s = run(s, { type: 'pick', track: 2 }, { type: 'pick', track: 0 });
  expect([s.screen, s.picks]).toEqual(['matchPick', [2, 0]]);
  s = run(s, { type: 'pick', track: 5 });
  expect([s.screen, s.mode, s.track, s.round]).toEqual(['playing', 'match', 2, 0]);
  s = run(s, done(), go);
  expect([s.screen, s.track, s.round]).toEqual(['playing', 0, 1]);
  s = run(s, over, go); // nobody finished in 99 s: the round still counts
  expect([s.screen, s.track, s.round]).toEqual(['playing', 5, 2]);
  s = run(s, done(), go);
  expect(s.screen).toBe('matchResult');
  expect(run(s, go).screen).toBe('title');
});
test('pause and resume only between playing and paused', () => {
  const playing = run(initialApp(), { type: 'arcade' });
  const paused = run(playing, { type: 'pause' });
  expect(paused.screen).toBe('paused');
  expect(run(paused, { type: 'resume' })).toEqual(playing);
  expect(run(paused, { type: 'pause' })).toEqual(paused);
  expect(run(initialApp(), { type: 'pause' }).screen).toBe('title');
});
test('quit goes to the title from pause and from the lists', () => {
  const paused = run(initialApp(), { type: 'arcade' }, { type: 'pause' });
  expect(run(paused, { type: 'quit' }).screen).toBe('title');
  expect(run(initialApp(), { type: 'practice' }, { type: 'quit' }).screen).toBe('title');
  expect(run(initialApp(), { type: 'match' }, { type: 'pick', track: 1 }, { type: 'quit' })).toEqual(initialApp());
});
test('an action that does not fit the screen leaves the state unchanged', () => {
  const title = initialApp();
  expect(transition(title, { type: 'resume' })).toEqual(title);
  expect(transition(title, go)).toEqual(title);
  expect(transition(title, done())).toEqual(title);
  expect(transition(title, { type: 'pick', track: 1 })).toEqual(title);
  const playing = run(title, { type: 'arcade' });
  expect(transition(playing, { type: 'practice' })).toEqual(playing);
});
test('a phase report while paused is ignored', () => {
  const paused = run(initialApp(), { type: 'arcade' }, { type: 'pause' });
  expect(transition(paused, done())).toEqual(paused);
});
test('endurance: title, play, and either ending leads back to the title', () => {
  const s = run(initialApp(), { type: 'endurance' });
  expect([s.screen, s.mode]).toEqual(['playing', 'endurance']);
  expect(run(s, over).screen).toBe('runOver');
  expect(run(s, done()).screen).toBe('win');
  expect(run(s, over, go).screen).toBe('title');
});
