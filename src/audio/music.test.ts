import { musicLayers } from './music';

test('layers follow speed', () => {
  expect(musicLayers(0.2, false, false)).toMatchObject({ drums: true, bass: true, arp: false, lead: false });
  expect(musicLayers(0.4, false, false)).toMatchObject({ arp: true, lead: false });
  expect(musicLayers(0.7, false, false)).toMatchObject({ arp: true, lead: true });
});
test('the filter opens with speed', () => {
  expect(musicLayers(1, false, false).cutoff).toBeGreaterThan(musicLayers(0, false, false).cutoff);
});
test('warp brings everything in and opens the filter', () => {
  const l = musicLayers(0, true, false);
  expect([l.drums, l.arp, l.lead, l.cutoff]).toEqual([true, true, true, 12000]);
});
test('menu version has no drums and no lead, whatever the speed', () => {
  expect(musicLayers(1, false, true)).toEqual({ drums: false, bass: true, arp: true, lead: false, cutoff: 1800 });
  expect(musicLayers(1, true, true).drums).toBe(false);
});
