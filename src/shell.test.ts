// @vitest-environment happy-dom
import { afterEach, expect, test } from 'vitest';
import { closeGame, openGame, type Bench } from './shell.testkit';

afterEach(closeGame);
const since = (g: Bench, act: string) => g.log.splice(0).filter(l => l.startsWith(act));

test('the title, and the scene behind it', async () => {
  const g = await openGame();
  expect(g.menu()).toMatchInlineSnapshot(`
    [
      "LIGHTLANE",
      "Race the clock down a track of light",
      "> [Race | Online tracks, top 10s and ghosts]",
      "  [Match | Best of three against a rival]",
      "  [Tutorial | Twelve tracks to learn the tiles]",
      "  [My tracks | Upload, test and publish your own]",
      "  [Music | off]",
      "  [Sounds | off]",
      "  [Volume | 80%]",
      "  [Effects: auto | follows your device: full]",
      "  [Credits | and inspiration]",
    ]
  `);
  expect(g.log).toMatchInlineSnapshot(`
    [
      "count $pageview {"$current_url":"/","challenge":false,"small":false}",
      "scene track One",
      "scene calm false",
      "audio setVolume 0.8",
      "audio setMuted false",
      "audio setMusic false",
      "audio setSounds false",
    ]
  `);
  await g.pass(500);
  expect(g.game().mode).toBe('practice');
  const before = g.game();
  await g.until(() => g.game() !== before); // the computer finished the track, and starts over
  expect(g.game().mode).toBe('practice');
  expect(g.$('.hud')!.hidden).toBe(true);
  expect(g.log.some(l => l.startsWith('heard'))).toBe(false); // silent
});

test('the credits and back', async () => {
  const g = await openGame();
  await g.click('Credits');
  expect(g.menu()).toMatchInlineSnapshot(`
    [
      "CREDITS",
      "Lightlane is an original game, inspired by Trailblazer (1986).",
      "Designed and made by Serge Kruppa, with code written by Claude Fable 5.2 (Anthropic).",
      "Built with three.js. Typeface: Orbitron. Flags: flag-icons.",
      "Feedback and ideas: serge@kruppa.app",
      "  [Trailblazer on MobyGames  ↗ | opens in a new tab]",
      "> [Back]",
    ]
  `);
  await g.click('Back');
  expect(g.menu()!.at(-1)).toBe('> [Credits | and inspiration]');
  expect(since(g, 'audio blip')).toEqual(['audio blip confirm', 'audio blip confirm']);
});

test('each setting changes, is applied, is remembered and keeps the focus', async () => {
  const g = await openGame();
  const seen: string[] = [];
  for (const chip of ['Music', 'Sounds', 'Volume', 'Volume', 'Effects', 'Effects', 'Effects', 'Music']) {
    g.log.length = 0;
    await g.click(chip);
    seen.push(`${g.menu()!.find(l => l.startsWith('>'))} ${g.log.join(', ')}`);
  }
  expect(seen).toMatchInlineSnapshot(`
    [
      "> [Music | on] scene calm false, audio setVolume 0.8, audio setMuted false, audio setMusic true, audio setSounds false",
      "> [Sounds | on] scene calm false, audio setVolume 0.8, audio setMuted false, audio setMusic true, audio setSounds true",
      "> [Volume | 100%] scene calm false, audio setVolume 1, audio setMuted false, audio setMusic true, audio setSounds true",
      "> [Volume | silent] scene calm false, audio setVolume 0, audio setMuted false, audio setMusic true, audio setSounds true",
      "> [Effects: calm | no shake or flashes] scene calm true, audio setVolume 0, audio setMuted false, audio setMusic true, audio setSounds true",
      "> [Effects: full | shake, flashes and streaks] scene calm false, audio setVolume 0, audio setMuted false, audio setMusic true, audio setSounds true",
      "> [Effects: auto | follows your device: full] scene calm false, audio setVolume 0, audio setMuted false, audio setMusic true, audio setSounds true",
      "> [Music | off] scene calm false, audio setVolume 0, audio setMuted false, audio setMusic false, audio setSounds true",
    ]
  `);
  expect(g.save()).toMatchInlineSnapshot(`
    {
      "bestScore": 0,
      "music": false,
      "muted": false,
      "opponent": 3,
      "reached": 0,
      "reducedMotion": null,
      "soundAsked": true,
      "sounds": true,
      "v": 2,
      "volume": 0,
      "vs": [
        [
          0,
          0,
        ],
        [
          0,
          0,
        ],
        [
          0,
          0,
        ],
        [
          0,
          0,
        ],
        [
          0,
          0,
        ],
      ],
    }
  `);
});

test('calm effects follow the device until the player chooses', async () => {
  const g = await openGame({ calm: true });
  expect(g.menu()).toContain('  [Effects: auto | follows your device: calm]');
  expect(document.body.className).toBe('reduced');
  g.setCalm(false);
  expect(document.body.className).toBe('');
  await g.click('Effects'); // calm
  g.setCalm(false);
  expect(document.body.className).toBe('reduced');
});

test('the tape turns the sound on, once', async () => {
  const g = await openGame();
  g.log.length = 0;
  await g.click('▶ PRESS PLAY');
  expect(g.log).toEqual(['scene calm false', 'audio setVolume 0.8', 'audio setMuted false', 'audio setMusic true', 'audio setSounds true', 'count sound_on {}']);
  expect(g.$('.screen-tape')!.className).toBe('screen-tape played');
  expect(g.save()).toMatchObject({ music: true, sounds: true, soundAsked: true });
  closeGame();
  const again = await openGame({ save: { soundAsked: true } });
  expect(again.$('.screen-tape')).toBeNull();
});

test('the tape can be refused', async () => {
  const g = await openGame();
  await g.click('No thanks');
  expect(g.$('.screen-tape')).toBeNull();
  expect(g.save()).toMatchObject({ music: false, sounds: false, soundAsked: true });
});

test('pause: Escape, start button, a lost window, a hidden page; the game stands still', async () => {
  const g = await openGame({ search: '?mode=arcade' });
  g.hold('ArrowUp');
  await g.pass(1000);
  g.log.length = 0;
  await g.tap('Escape');
  expect(g.menu()).toMatchInlineSnapshot(`
    [
      "PAUSED",
      "> [Resume]",
      "  [Back to the title]",
      "  [Music | off]",
      "  [Sounds | off]",
      "  [Volume | 80%]",
      "  [Effects: auto | follows your device: full]",
    ]
  `);
  expect(since(g, '')).toEqual(['audio setMenu false']); // no sound, no count, and the music goes on as in the run
  const z = g.game().balls[0].z;
  await g.pass(1000);
  expect(g.game().balls[0].z).toBe(z);
  expect(g.alpha()).toBe(1);
  expect(g.$('.hud')!.hidden).toBe(false);
  await g.tap('Escape');
  expect(g.menu()).toBeNull();
  expect(since(g, '')).toEqual(['audio blip confirm', 'audio setMenu false']);
  g.pad(9); await g.pass(50); g.pad(); await g.pass(50);
  expect(g.menu()![0]).toBe('PAUSED');
  await g.click('Resume');
  window.dispatchEvent(new Event('blur'));
  expect(g.menu()![0]).toBe('PAUSED');
  await g.click('Resume');
  Object.defineProperty(document, 'hidden', { configurable: true, value: true });
  document.dispatchEvent(new Event('visibilitychange'));
  delete (document as any).hidden;
  expect(g.menu()![0]).toBe('PAUSED');
  await g.click('Volume'); // settings work here too, and the pause stays
  expect(g.menu()!.find(l => l.startsWith('>'))).toBe('> [Volume | 100%]');
  await g.click('Back to the title');
  expect(g.menu()![0]).toBe('LIGHTLANE');
  await g.pass(50);
  expect(g.game().mode).toBe('practice');
});

test('M and N switch all sound and the music, in a run and in a menu', async () => {
  const g = await openGame();
  await g.tap('KeyM');
  expect(g.save()).toMatchObject({ muted: true, music: false });
  await g.click('Tutorial');
  g.log.length = 0;
  await g.tap('KeyN');
  expect(g.log).toEqual(['scene calm false', 'audio setVolume 0.8', 'audio setMuted true', 'audio setMusic true', 'audio setSounds false']);
  expect(g.save()).toMatchObject({ muted: true, music: true, soundAsked: false });
});

test('a gamepad walks the menus and presses', async () => {
  const g = await openGame();
  const push = async (n: number) => { g.pad(n); await g.pass(50); g.pad(); await g.pass(50); };
  await push(13); await push(15); await push(12);
  expect(g.menu()!.find(l => l.startsWith('>'))).toContain('Match');
  await push(14); await push(14);
  expect(g.menu()!.find(l => l.startsWith('>'))).toBeUndefined(); // round to the tape's own buttons
  await push(13); await push(13); await push(13);
  await push(0);
  expect(g.menu()).toBeNull();
  expect(g.game().mode).toBe('arcade');
});

test('a gamepad drives a full-page screen: A, B and the rest are passed on as keys', async () => {
  const g = await openGame({ search: '?t=7' });
  expect(g.page()).toBe('ONLINE TRACKS');
  await g.pass(100);
  g.pad(1); await g.pass(50); g.pad();
  expect(g.page()).toBeNull();
  expect(g.menu()![0]).toBe('LIGHTLANE');
});

test('the press that closed a menu does not spend a jump, a new press does', async () => {
  const g = await openGame({ search: '?mode=arcade' });
  g.hold('ArrowUp'); await g.pass(600); await g.tap('Escape');
  g.pad(0); await g.pass(300);
  expect(g.menu()).toBeNull();
  expect(g.game().balls[0].jumpsLeft).toBe(7);
  g.pad(); await g.pass(50); g.pad(0); await g.pass(50);
  expect(g.game().balls[0].jumpsLeft).toBe(6);
});

test('a new run starts on a whole tick; a frame longer than a tenth of a second counts as one', async () => {
  const g = await openGame();
  await g.pass(13, 13);
  g.pad(12); // no press yet
  const at = () => Math.round(g.alpha() * 1000) / 1000;
  const alphas = [at()];
  g.pad(); await g.click('Tutorial'); await g.pass(10, 10); alphas.push(at());
  await g.pass(10, 10); alphas.push(at());
  expect(alphas).toMatchInlineSnapshot(`
    [
      0.56,
      0.2,
      0.4,
    ]
  `);
  g.hold('ArrowUp'); await g.pass(1000);
  const { elapsed } = g.game();
  await g.pass(5000, 5000);
  expect(g.game().elapsed - elapsed).toBeCloseTo(0.1);
});

test('the scene hears of a new track, the size of the window, and the first key wakes the sound', async () => {
  const g = await openGame({ search: '?mode=arcade&track=2' });
  g.log.length = 0;
  await g.pass(50);
  expect(g.log).toEqual(['scene track Two']);
  window.dispatchEvent(new Event('resize'));
  await g.tap('KeyX'); await g.tap('KeyX');
  expect(g.log.slice(1)).toEqual(['scene resize', 'audio start']);
});

test('the address switches', async () => {
  const where = async (search: string) => {
    const g = await openGame({ search });
    await g.pass(50);
    const at = { page: g.page(), menu: g.menu()?.[0], run: g.page() ? null : `${g.game().mode} ${g.game().track.name}`, label: g.$('.hud-mid .hud-label')!.textContent, reached: g.save()?.reached };
    closeGame();
    return at;
  };
  expect(await where('?mode=arcade&track=3')).toMatchInlineSnapshot(`
    {
      "label": "3. Three",
      "menu": undefined,
      "page": null,
      "reached": 0,
      "run": "arcade Three",
    }
  `);
  expect(await where('?mode=match&track=2')).toMatchInlineSnapshot(`
    {
      "label": "Round 1 of 3 · You 0 – 0 Comet",
      "menu": undefined,
      "page": null,
      "reached": undefined,
      "run": "match Two",
    }
  `);
  expect(await where('?mode=race')).toMatchInlineSnapshot(`
    {
      "label": "",
      "menu": undefined,
      "page": "ONLINE TRACKS",
      "reached": undefined,
      "run": null,
    }
  `);
  expect(await where('?mode=race&t=7')).toMatchInlineSnapshot(`
    {
      "label": "Neon",
      "menu": undefined,
      "page": null,
      "reached": undefined,
      "run": "race Neon",
    }
  `);
  expect(await where('?mode=race&t=99')).toMatchInlineSnapshot(`
    {
      "label": "",
      "menu": undefined,
      "page": "ONLINE TRACKS",
      "reached": undefined,
      "run": null,
    }
  `); // no such track: the list, which says so
  expect(await where('?t=7&mode=arcade')).toMatchInlineSnapshot(`
    {
      "label": "",
      "menu": undefined,
      "page": "ONLINE TRACKS",
      "reached": undefined,
      "run": null,
    }
  `); // t wins
  const g = await openGame({ search: '?fps=1&tune=1&autopilot=1&mode=arcade' });
  await g.pass(1500);
  expect(g.$('.readout')!.textContent).toBe('frame ms: median 50.0  worst 50.0  (last 30)');
  expect(g.$('input[type=range]')).not.toBeNull();
  await g.until(() => g.menu() !== null); // nobody touches a key
  expect(g.menu()![0]).toBe('TRACK COMPLETE');
});

test('each screen is counted once, not a pause', async () => {
  const g = await openGame({ search: '?t=7&by=3' });
  await g.tap('KeyM'); await g.tap('Escape');
  await g.click('Match'); await g.tap('Escape');
  expect(since(g, 'count')).toMatchInlineSnapshot(`
    [
      "count $pageview {"$current_url":"/","challenge":true,"small":false}",
      "count screen {"screen":"online","mode":"race"}",
      "count screen {"screen":"mine","mode":"race"}",
      "count screen {"screen":"title","mode":"arcade"}",
      "count screen {"screen":"matchPick","mode":"match"}",
      "count screen {"screen":"title","mode":"arcade"}",
    ]
  `);
});
