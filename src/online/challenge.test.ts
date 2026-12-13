import { bragLine, challengeText, dareLine, dareOutcome } from './challenge';

const url = 'https://x/?t=4&by=1';
test('the copied challenge says what its sender did, how few others managed, and ends with the link', () => {
  expect(challengeText({ track: 'Tough Cookie', rows: 162, mine: { rows: 162, ticks: 3478 }, finished: 5, players: 14, url }))
    .toBe('I finished “Tough Cookie” on Lightlane in 28.98 s. Only 5 of 14 other players have finished it. Can you beat me?\nhttps://x/?t=4&by=1');
  expect(challengeText({ track: 'T', rows: 162, mine: { rows: 140, ticks: 5000 }, finished: 0, players: 3, url }))
    .toBe('I got to row 140 of 162 on “T” on Lightlane. None of the 3 other players has finished it. Can you get further?\n' + url);
  expect(challengeText({ track: 'T', rows: 162, mine: { rows: 162, ticks: 3478 }, finished: 0, players: 0, url })).toContain('Nobody else has tried it yet. Can you beat me?');
  expect(challengeText({ track: 'T', rows: 162, mine: { rows: 162, ticks: 3478 }, finished: 9, players: 10, url })).toContain('s. 9 of 10 other players have finished it. Can'); // not "only" when most did
  expect(challengeText({ track: 'T', rows: 162, mine: { rows: 162, ticks: 3478 }, finished: 0, players: 1, url })).toContain('s. The only other player has not finished it. Can');
  expect(challengeText({ track: 'T', rows: 162, mine: null, finished: 1, players: 1, url })).toBe('Try “T” on Lightlane. 1 of 1 other player has finished it. Can you finish it?\n' + url);
});
test('the line worth bragging about after a race: a rare finish first, else how many players were beaten, else nothing', () => {
  expect(bragLine({ finished: true, rank: 1, players: 1, finishers: 1 })).toBe('You are the first player to finish this track!');
  expect(bragLine({ finished: true, rank: 4, players: 15, finishers: 6 })).toBe('Only 6 of 15 players have finished this track.');
  expect(bragLine({ finished: true, rank: 3, players: 11, finishers: 9 })).toBe('You beat 80% of players.');
  expect(bragLine({ finished: false, rank: 3, players: 11, finishers: 0 })).toBe('You got further than 80% of players.');
  expect(bragLine({ finished: false, rank: 9, players: 11, finishers: 2 })).toBeNull();
  expect(bragLine({ finished: false, rank: 1, players: 1, finishers: 0 })).toBeNull();
});
test('a challenge as its receiver reads it, before and after racing', () => {
  expect(dareLine({ name: 'Serge', rows: 162, ticks: 3478 }, 162)).toBe('Serge challenges you: beat 28.98 s');
  expect(dareLine({ name: null, rows: 140, ticks: 5000 }, 162)).toBe('A player challenges you: get past row 140');
  expect(dareOutcome({ name: 'Serge', rows: 162, ticks: 3478 }, { rows: 162, ticks: 3000 }, 162)).toBe('You beat Serge’s challenge!');
  expect(dareOutcome({ name: 'Serge', rows: 162, ticks: 3478 }, { rows: 100, ticks: 3000 }, 162)).toBe('Serge is still ahead: 28.98 s');
});
