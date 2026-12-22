import { effects, initialApp, runHome, transition, type AppState, type Effect } from './app';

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
test('match: three picks, three rounds, then the result', () => {
  let s = run(initialApp(), { type: 'match' });
  expect(s.screen).toBe('matchPick');
  expect(run(s, { type: 'picks', tracks: [2, 0] })).toEqual(s); // a match is three tracks, no fewer
  s = run(s, { type: 'picks', tracks: [2, 0, 5] });
  expect([s.screen, s.mode, s.track, s.round]).toEqual(['playing', 'match', 2, 0]);
  s = run(s, done(), go);
  expect([s.screen, s.track, s.round]).toEqual(['playing', 0, 1]);
  s = run(s, over, go); // nobody finished in 99 s: the round still counts
  expect([s.screen, s.track, s.round]).toEqual(['playing', 5, 2]);
  s = run(s, done(), go);
  expect(s.screen).toBe('matchResult');
  expect(run(s, go).screen).toBe('title');
  const again = run(s, { type: 'rematch' });
  expect([again.screen, again.mode, again.track, again.round, again.picks]).toEqual(['playing', 'match', 2, 0, [2, 0, 5]]);
  expect(run(s, { type: 'match' })).toEqual(run(initialApp(), { type: 'match' })); // other tracks: back to the match set-up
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
  expect(run(initialApp(), { type: 'race' }, { type: 'quit' }).screen).toBe('title');
  expect(run(initialApp(), { type: 'match' }, { type: 'quit' })).toEqual(initialApp());
});
test('an action that does not fit the screen leaves the state unchanged', () => {
  const title = initialApp();
  expect(transition(title, { type: 'resume' })).toEqual(title);
  expect(transition(title, go)).toEqual(title);
  expect(transition(title, done())).toEqual(title);
  expect(transition(title, { type: 'picks', tracks: [1, 2, 3] })).toEqual(title);
  expect(transition(title, { type: 'rematch' })).toEqual(title);
  const playing = run(title, { type: 'arcade' });
  expect(transition(playing, { type: 'race' })).toEqual(playing);
});
test('a phase report while paused is ignored', () => {
  const paused = run(initialApp(), { type: 'arcade' }, { type: 'pause' });
  expect(transition(paused, done())).toEqual(paused);
});
test('a phase report that does not end the track is ignored', () => {
  const playing = run(initialApp(), { type: 'arcade' });
  expect(transition(playing, { type: 'phase', phase: 'running', last: false })).toEqual(playing);
});
test('race: title, the online tracks screen, a race, its result, and back to the tracks', () => {
  let s = run(initialApp(), { type: 'race' });
  expect([s.screen, s.mode]).toEqual(['online', 'race']);
  s = run(s, { type: 'start', ghost: true });
  expect([s.screen, s.mode, s.ghost]).toEqual(['playing', 'race', true]);
  expect(run(s, done()).screen).toBe('raceDone');
  expect(run(s, over).screen).toBe('raceDone');
  expect(run(s, over, go).screen).toBe('online');
  expect(run(s, over, { type: 'start', ghost: false })).toMatchObject({ screen: 'playing', ghost: false }); // race again
});
test('race: quitting from pause goes back to the tracks, and from the tracks to the title', () => {
  const paused = run(initialApp(), { type: 'race' }, { type: 'start', ghost: false }, { type: 'pause' });
  expect(run(paused, { type: 'quit' })).toMatchObject({ screen: 'online', mode: 'race' });
  expect(run(paused, { type: 'quit' }, { type: 'quit' })).toEqual(initialApp());
});
test('start only works from the tracks screen or a race result', () => {
  expect(run(initialApp(), { type: 'start', ghost: false })).toEqual(initialApp());
  const arcade = run(initialApp(), { type: 'arcade' });
  expect(run(arcade, { type: 'start', ghost: false })).toEqual(arcade);
});
test('my tracks: from the title or the tracks screen; a test race comes back to it, by result, by pause, and again', () => {
  const mine = run(initialApp(), { type: 'mine' });
  expect([mine.screen, mine.mode]).toEqual(['mine', 'race']);
  expect(run(initialApp(), { type: 'race' }, { type: 'mine' }).screen).toBe('mine');
  const racing = run(mine, { type: 'start', ghost: false });
  expect(racing).toMatchObject({ screen: 'playing', mode: 'race', testing: true });
  expect(run(racing, over, go).screen).toBe('mine');
  expect(run(racing, over, { type: 'start', ghost: false }, over, go).screen).toBe('mine');
  expect(run(racing, { type: 'pause' }, { type: 'quit' }).screen).toBe('mine');
  expect(run(mine, { type: 'quit' })).toEqual(initialApp());
  expect(run(mine, { type: 'race' }).screen).toBe('online'); // on to the public tracks
  expect(run(initialApp(), { type: 'race' }, { type: 'start', ghost: false }, over, go).screen).toBe('online'); // an ordinary race still returns to the tracks
});

const start = { type: 'start', ghost: false } as const;
const title = initialApp(), tut = run(title, { type: 'arcade' }), race = run(title, { type: 'race' }, start), pick = run(title, { type: 'match' });
const m1 = run(pick, { type: 'picks', tracks: [2, 0, 5] }), m3 = run(m1, done(), go, done(), go);
test.each<[string, AppState, Parameters<typeof transition>[1], Effect[]]>([
  ['the tutorial starts', title, { type: 'arcade' }, ['screenView', 'newRun']],
  ['its next track', run(tut, done()), go, ['screenView', 'nextTrack']],
  ['pause', tut, { type: 'pause' }, []],
  ['resume goes on with the same run', run(race, { type: 'pause' }), { type: 'resume' }, []],
  ['a match starts', pick, { type: 'picks', tracks: [2, 0, 5] }, ['screenView', 'newMatch', 'newRun']],
  ['its second round', run(m1, done()), go, ['screenView', 'newRun']],
  ['its end', run(m3, done()), go, ['screenView', 'matchOver']],
  ['a rematch', run(m3, done(), go), { type: 'rematch' }, ['screenView', 'newMatch', 'newRun']],
  ['race again', run(race, over), start, ['screenView', 'newRun']],
  ['back to the tracks', run(race, over), go, ['screenView', 'menuBackdrop']],
  ['quit from pause is not counted as a screen seen', run(race, { type: 'pause' }), { type: 'quit' }, ['menuBackdrop']],
  ['my tracks keeps the backdrop it has', title, { type: 'mine' }, ['screenView']],
  ['nothing happened', title, go, []],
])('effects: %s', (_, prev, action, want) => { expect(effects(prev, transition(prev, action))).toEqual(want); });
test('leaving a run leads to the title, or from a race to the list it was started from', () => {
  const arcade = run(initialApp(), { type: 'arcade' }), match = run(initialApp(), { type: 'match' }, { type: 'picks', tracks: [0, 4, 8] });
  const race = run(initialApp(), { type: 'race' }, { type: 'start', ghost: false }), testing = run(initialApp(), { type: 'mine' }, { type: 'start', ghost: false });
  expect([arcade, match, race, testing].map(runHome)).toEqual(['title', 'title', 'online', 'mine']);
  for (const s of [arcade, match, race, testing]) expect(run(s, { type: 'pause' }, { type: 'quit' }).screen).toBe(runHome(s));
});
