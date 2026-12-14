import type { Tuning } from '../sim/tuning';
import type { Game, SimEvent } from '../sim/types';
import { createMusic, type Music } from './music';
import { EASY, HARD, MEDIUM, echoTime, tuneFor, type Tune } from './tunes';
import { createVoices, fanfare, SOUNDS, type SfxContext } from './sfx';

export interface GameAudio {
  /** Call on the first key press: browsers only allow sound after a user gesture. */
  start(): void;
  handle(events: SimEvent[], g: Game): void;
  /** Once per frame while playing: speed and warp drive the music and the held sounds. */
  /** `difficulty` 0..1 picks the tune. */
  frame(g: Game, T: Tuning, difficulty: number): void;
  setMenu(on: boolean): void;
  setMusic(on: boolean): void;
  setMuted(on: boolean): void;
  /** Sound effects on or off; the music is not touched. */
  setSounds(on: boolean): void;
  setVolume(v: number): void;
  blip(kind: 'move' | 'confirm' | 'best' | 'top10' | 'record'): void;
  /** Plays tune 0, 1 or 2 as it sounds in a race, for a maker choosing one; -1 goes back to the menu's music. */
  preview(tune: number): void;
}

export function createAudio(): GameAudio {
  let volume = 0.8, muted = false, musicOn = true, soundsOn = true, menu = true, tune: Tune = EASY;
  let live: {
    ac: AudioContext; master: GainNode; sfxOut: GainNode; sfxSend: GainNode; sfx: SfxContext; music: Music; echo: DelayNode;
    thrust: GainNode; wobble: GainNode; lastFast: number;
  } | null = null;

  /** Menus keep the first theme; in play the tune follows the level. */
  function setTune(next: Tune) {
    if (next === tune || !live) return;
    tune = next;
    live.music.setTune(tune);
    live.echo.delayTime.setTargetAtTime(echoTime(tune), live.ac.currentTime, 0.3);
  }

  const applyVolume = () => live?.master.gain.setTargetAtTime(muted ? 0 : volume, live.ac.currentTime, 0.02);

  /** A sound that stays on while a condition holds: built once, faded in and out by its gain. */
  function held(ac: AudioContext, out: AudioNode, build: (g: GainNode) => void): GainNode {
    const g = ac.createGain();
    g.gain.value = 0;
    g.connect(out);
    build(g);
    return g;
  }

  return {
    start() {
      if (live) { void live.ac.resume(); return; }
      const ac = new AudioContext();
      const comp = ac.createDynamicsCompressor();
      comp.connect(ac.destination);
      const master = ac.createGain();
      master.connect(comp);
      const sfxOut = ac.createGain();
      sfxOut.connect(master);
      sfxOut.gain.value = soundsOn ? 1 : 0;
      const filter = ac.createBiquadFilter();
      filter.type = 'lowpass';
      filter.connect(master);
      const musicOut = ac.createGain();
      musicOut.gain.value = 0.55;
      musicOut.connect(filter);
      const echo = ac.createDelay(1), feedback = ac.createGain();
      echo.delayTime.value = echoTime(EASY);
      feedback.gain.value = 0.35;
      echo.connect(feedback).connect(echo);
      echo.connect(musicOut);

      const sfxSend = ac.createGain(); // the effects' share of the echo, so that switching them off silences their echoes too
      sfxSend.connect(echo);
      sfxSend.gain.value = soundsOn ? 1 : 0;
      const sfx: SfxContext = { ac, ...createVoices(ac, sfxOut, sfxSend), clock: 0 };
      const music = createMusic({ ac, ...createVoices(ac, musicOut, echo) }, filter);

      const thrust = held(ac, sfxOut, g => { // warp: a low roar for as long as it lasts
        const o = ac.createOscillator(), f = ac.createBiquadFilter();
        o.type = 'sawtooth'; o.frequency.value = 70; f.frequency.value = 500;
        o.connect(f).connect(g);
        o.start();
      });
      const wobble = held(ac, sfxOut, g => { // cyan: detuned and wavering while steering is reversed
        const f = ac.createBiquadFilter(), lfo = ac.createOscillator(), depth = ac.createGain();
        f.frequency.value = 1500; lfo.frequency.value = 6; depth.gain.value = 28;
        lfo.connect(depth);
        for (const freq of [440, 452]) {
          const o = ac.createOscillator();
          o.type = 'sawtooth'; o.frequency.value = freq;
          depth.connect(o.frequency);
          o.connect(f);
          o.start();
        }
        f.connect(g);
        lfo.start();
      });

      live = { ac, master, sfxOut, sfxSend, sfx, music, echo, thrust, wobble, lastFast: -1 };
      master.gain.value = muted ? 0 : volume;
      music.set(0, false, menu);
      music.setPlaying(musicOn);
    },
    handle(events, g) {
      if (!live) return;
      const { sfx, ac } = live;
      sfx.clock = g.clock;
      for (const e of events) {
        if (e.ball !== 0 && e.type !== 'contact') continue; // only the player's own ball is heard
        SOUNDS[e.type](sfx, e);
        if (e.type === 'fast') { // one whoosh per lane, not per tile
          if (ac.currentTime - live.lastFast > 0.4) sfx.noise({ f0: 400, f1: 4500, q: 2, dur: 1.2, vol: 0.2, a: 0.25 });
          live.lastFast = ac.currentTime;
        }
        if (e.type === 'fall') live.music.duck(true);
        if (e.type === 'respawn') live.music.duck(false);
      }
    },
    frame(g, T, difficulty) {
      if (!live) return;
      if (!menu) setTune(tuneFor(difficulty));
      const b = g.balls[0], t = live.ac.currentTime, playing = g.phase === 'running' && b.dead === 0;
      const speed01 = Math.max(0, Math.min(1, (b.speed - T.cruiseMin) / (T.boostCap - T.cruiseMin)));
      live.music.set(speed01, b.warp, menu);
      live.thrust.gain.setTargetAtTime(playing && b.warp ? 0.14 : 0, t, 0.15);
      live.wobble.gain.setTargetAtTime(playing && b.reversed ? 0.07 : 0, t, 0.03);
    },
    setMenu(on) {
      menu = on;
      if (!live) return;
      if (on) setTune(EASY);
      live.music.set(0, false, on);
      live.music.duck(false);
      live.thrust.gain.setTargetAtTime(0, live.ac.currentTime, 0.05);
      live.wobble.gain.setTargetAtTime(0, live.ac.currentTime, 0.05);
    },
    preview(k) {
      if (!live) return;
      setTune([EASY, MEDIUM, HARD][k] ?? EASY);
      live.music.set(k < 0 ? 0 : 0.7, false, k < 0);
    },
    setMusic(on) { musicOn = on; live?.music.setPlaying(on); },
    setMuted(on) { muted = on; applyVolume(); },
    setSounds(on) { soundsOn = on; for (const g of live ? [live.sfxOut, live.sfxSend] : []) g.gain.setTargetAtTime(on ? 1 : 0, live!.ac.currentTime, 0.02); },
    setVolume(v) { volume = Math.max(0, Math.min(1, v)); applyVolume(); },
    blip(kind) {
      if (!live) return;
      if (kind === 'move') live.sfx.tone({ f0: 660, dur: 0.04, vol: 0.15 });
      else if (kind === 'confirm') live.sfx.tone({ type: 'triangle', f0: 660, f1: 990, dur: 0.09, vol: 0.2 });
      else if (kind === 'best') fanfare(live.sfx, [72, 76, 79]);
      else if (kind === 'top10') fanfare(live.sfx, [72, 76, 79, 84, 88]);
      else fanfare(live.sfx, [72, 76, 79, 84, 79, 84, 88, 91]);
    },
  };
}
