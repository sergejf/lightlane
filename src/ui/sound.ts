import { button, h } from './dom';
import type { ScreenView } from './screens';

// What the title screen shows about its sound: the mixtape that suggests turning it on, and the little pictures on the sound chips.

type Beside = NonNullable<ScreenView['beside']>;

const cassette = () => h('div', 'tape', h('span', 'tape-stripes'), h('span', 'tape-name', 'LIGHTLANE · SIDE A'), h('span', 'tape-what', 'MUSIC + SOUND EFFECTS'),
  h('span', 'tape-window'), h('i', 'tape-reel'), h('i', 'tape-reel'));

/** A mixtape that suggests turning the sound on. */
export function soundTape(play: () => void, skip: () => void): Beside {
  const buttons = [button('tape-play', play, '▶ PRESS PLAY'), button('tape-skip', skip, 'No thanks, I like it quiet')];
  const el = h('aside', 'screen-tape', cassette(), buttons[0], h('span', 'tape-note', 'the game is silent until you do'), buttons[1]);
  el.setAttribute('aria-label', 'Sound');
  return { el, buttons };
}
/** The same tape once the player pressed play: it spins away. */
export function playedTape(): Beside {
  const el = h('aside', 'screen-tape played', cassette());
  el.setAttribute('aria-hidden', 'true');
  return { el, buttons: [] };
}

const bars = (n: number, cls: (k: number) => string) => Array.from({ length: n }, (_, k) => h('i', cls(k)));
/** Bars that dance while the music is on and rest while it is off. */
export const beat = (on: boolean): HTMLElement => h('span', `screen-beat${on ? ' on' : ''}`, ...bars(4, () => ''));
/** A loudspeaker: sending out waves while the sound effects are on, crossed out while they are off. */
export const speaker = (on: boolean): HTMLElement => h('span', `screen-speaker${on ? ' on' : ''}`, h('i', 'cone'), h('i', 'a'), h('i', 'b'));
/** The volume, 0..1, as five bars. */
export const meter = (share: number): HTMLElement => h('span', 'screen-meter', ...bars(5, k => (k < Math.round(share * 5) ? 'on' : '')));
