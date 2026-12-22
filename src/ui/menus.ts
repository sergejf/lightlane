import { runHome, type Action, type AppState } from '../app';
import type { GameAudio } from '../audio/audio';
import { track } from '../online/analytics';
import type { Renderer } from '../render/renderer';
import { soundHint, type Save } from '../save';
import type { ScreenView } from './screens';
import { beat, meter, playedTape, soundTape, speaker } from './sound';

/** The title and pause menus, and the sound and motion settings on both. */
export interface Menus {
  title(): ScreenView;
  paused(s: AppState): ScreenView;
  /** Makes the scene, the page and the sound follow the settings. */
  apply(): void;
  /** Whether effects are to be calm: the player's choice, or else the device's. */
  reduced(): boolean;
  /** Switches all sound, or the music alone. */
  toggle(what: 'muted' | 'music'): void;
}
export interface MenuDeps {
  save: Pick<Save, 'volume' | 'music' | 'sounds' | 'muted' | 'soundAsked' | 'reducedMotion'>;
  persist(): void;
  renderer: Renderer;
  audio: GameAudio;
  dispatch(a: Action): void;
  /** Draws the menu on screen again, with these changes. */
  redraw(change?: Partial<ScreenView>): void;
}

/** The button that leaves a run, from the pause menu or a race's result. */
export const homeLabel = (s: AppState): string => ({ title: 'Back to the title', online: 'Back to the tracks', mine: 'Back to My tracks' })[runHome(s)];

const cycle = <V>(values: V[], current: V): V => values[(values.indexOf(current) + 1) % values.length];

export function createMenus({ save, persist, renderer, audio, dispatch, redraw }: MenuDeps): Menus {
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  motion.addEventListener('change', apply);
  let credits = false; // the title screen is showing its credits

  const reduced = () => save.reducedMotion ?? motion.matches;
  function apply() {
    const calm = reduced();
    renderer.setReducedMotion(calm);
    document.body.classList.toggle('reduced', calm);
    audio.setVolume(save.volume);
    audio.setMuted(save.muted);
    audio.setMusic(save.music);
    audio.setSounds(save.sounds);
  }
  function change(edit: () => void) { edit(); persist(); apply(); }

  /** Settings shown on the title and pause screens, from button number `first` on. Each button changes one thing and redraws the menu. */
  function settings(first: number): ScreenView['buttons'] {
    const again = (focus: number, edit: () => void) => () => { change(edit); redraw({ focus }); };
    return [
      { chip: true, label: 'Music', icon: beat(save.music), sub: save.music ? 'on' : 'off', onPress: again(first, () => { save.music = !save.music; save.soundAsked = true; }) },
      { chip: true, label: 'Sounds', icon: speaker(save.sounds), sub: save.sounds ? 'on' : 'off', onPress: again(first + 1, () => { save.sounds = !save.sounds; save.soundAsked = true; }) },
      { chip: true, label: 'Volume', icon: meter(save.volume), sub: save.volume ? `${Math.round(save.volume * 100)}%` : 'silent', onPress: again(first + 2, () => { save.volume = cycle([0, 0.2, 0.4, 0.6, 0.8, 1], Math.round(save.volume * 5) / 5); }) },
      { // reduced motion, in plain words: for players whom shake and flashes make queasy; auto follows the device's own setting
        chip: true, label: `Effects: ${save.reducedMotion === null ? 'auto' : save.reducedMotion ? 'calm' : 'full'}`,
        sub: save.reducedMotion === false ? 'shake, flashes and streaks' : save.reducedMotion ? 'no shake or flashes' : `follows your device: ${motion.matches ? 'calm' : 'full'}`,
        onPress: again(first + 3, () => { save.reducedMotion = cycle([null, true, false], save.reducedMotion); }),
      },
    ];
  }

  function showCredits(on: boolean) { credits = on; audio.blip('confirm'); redraw(on ? {} : { focus: 8 }); }
  const creditsView = (): ScreenView => ({
    title: 'CREDITS',
    lines: [
      'Lightlane is an original game, inspired by Trailblazer (1986).',
      'Designed and made by Serge Kruppa, with code written by Claude Fable 5.2 (Anthropic).',
      'Built with three.js. Typeface: Orbitron. Flags: flag-icons.',
      'Feedback and ideas: serge@kruppa.app',
    ],
    buttons: [
      { label: 'Trailblazer on MobyGames  ↗', sub: 'opens in a new tab', onPress: () => window.open('https://www.mobygames.com/game/14296/trailblazer/', '_blank', 'noopener,noreferrer') },
      { label: 'Back', onPress: () => showCredits(false) },
    ],
    focus: 1,
  });

  return {
    apply, reduced,
    toggle: what => change(() => { save[what] = !save[what]; }),
    title: () => credits ? creditsView() : {
      title: 'LIGHTLANE', big: true,
      lines: ['Race the clock down a track of light'],
      keys: [['↑ ↓', 'speed'], ['← →', 'steer'], ['Space', 'jump'], ['Esc', 'pause']],
      buttons: [
        { label: 'Race', sub: 'Online tracks, top 10s and ghosts', onPress: () => dispatch({ type: 'race' }) },
        { label: 'Match', sub: 'Best of three against a rival', onPress: () => dispatch({ type: 'match' }) },
        { label: 'Tutorial', sub: 'Twelve tracks to learn the tiles', onPress: () => dispatch({ type: 'arcade' }) },
        { label: 'My tracks', sub: 'Upload, test and publish your own', onPress: () => dispatch({ type: 'mine' }) },
        ...settings(4),
        { chip: true, label: 'Credits', sub: 'and inspiration', onPress: () => showCredits(true) },
      ],
      beside: soundHint(save) ? soundTape(() => { // music and sounds at once; the tape spins away while the chips show the change
        change(() => { save.music = save.sounds = save.soundAsked = true; });
        track('sound_on');
        redraw({ beside: playedTape() });
      }, () => { save.soundAsked = true; persist(); redraw(); }) : undefined,
    },
    paused: s => ({
      title: 'PAUSED',
      buttons: [{ label: 'Resume', onPress: () => dispatch({ type: 'resume' }) }, ...settings(1), { label: homeLabel(s), onPress: () => dispatch({ type: 'quit' }) }],
    }),
  };
}
