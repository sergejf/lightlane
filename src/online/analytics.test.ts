import { createTracker, type Props } from './analytics';

const setup = (key: string | undefined, quiet = false) => {
  const sent: { url: string; body: any }[] = [];
  const track = createTracker(key, (url, body) => { sent.push({ url, body: JSON.parse(body) }); }, 'visit-1', quiet);
  return { sent, track };
};

test('an event goes to PostHog in the EU as an anonymous one, with no location lookup', () => {
  const { sent, track } = setup('phc_x');
  track('race_end', { track: 311, finished: true, falls: 2 });
  expect(sent).toEqual([{ url: 'https://eu.i.posthog.com/i/v0/e/', body: {
    api_key: 'phc_x', event: 'race_end', distinct_id: 'visit-1',
    properties: { track: 311, finished: true, falls: 2, $process_person_profile: false, $geoip_disable: true, $session_id: 'visit-1' },
  } }]);
});
test('nothing is sent without a project key (the laptop, tests) or when the browser asks not to be tracked', () => {
  const none = setup(undefined), quiet = setup('phc_x', true);
  none.track('screen', { screen: 'title' }); quiet.track('screen', { screen: 'title' });
  expect([none.sent.length, quiet.sent.length]).toEqual([0, 0]);
});
test('an event that could carry who the player is, or free text, is dropped whole', () => {
  const { sent, track } = setup('phc_x');
  for (const bad of [{ key: 'abc' }, { name: 'Ada' }, { player: 7 }, { nickname: 'Ada' }, { note: 'x'.repeat(41) }, { nested: { a: 1 } }] as unknown as Props[]) track('screen', bad);
  expect(sent).toEqual([]);
});
test('a failing send never reaches the game', () => {
  const track = createTracker('phc_x', () => { throw new Error('offline'); }, 'v', false);
  expect(() => track('screen', {})).not.toThrow();
});
