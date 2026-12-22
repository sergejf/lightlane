# Tsubo: 1 problem to fix before this goes on, 1 smaller note

**Verdict: revise** (this change needs more work before it goes on).
**Your part:** nothing. Every open item has an owner.
Reviewed 1 file in design mode.
Still open from earlier runs, not checked again in this one: 10 architecture concerns, 182 smaller notes, listed further down.

## What happens next

| Problem | Who | When |
|---|---|---|
| 1. Only one design was considered for `Stage` | design agent | Blocks this change |
| 2. `ModePlay` would let callers use it wrongly | design agent | Next change to `docs/design/shell.md` |

## What was found

### 1. Only one design was considered for `Stage` (blocks this change)

`Stage` in `docs/design/shell.md`

The stage has grown from two calls to five, one taking a function that reads keys and may start a run in the middle of a frame (lines 258-275), and only this form is shown. Designs A and B share the stage, so comparing them does not compare it. The chosen form asks the shell for three calls in the right combination for one new run (`play`, `fromNow`, `holdJump`, line 272), and `fromNow` hands out the leftover time that line 132 says is hidden.

**What it costs:** The shell, and every later mode with an effect of its own (line 199), must repeat the right combination; a forgotten call shows only as a jump spent by itself or a run that starts part of a tick late.

**For callers:** `stage.fromNow(); stage.play(run, label); stage.holdJump();` becomes `stage.start(run, label);  // for example, beside restart(run), resume() and backdrop()`

**Suggested fix:** Sketch a second, materially different interface and record why the chosen one is better for callers.

<sub>aposd/design-twice · A Philosophy of Software Design (1st ed.), ch. 11</sub>

### 2. `ModePlay` would let callers use it wrongly (note)

`ModePlay` in `docs/design/shell.md`

Line 231 now states the two conditions, but the interface still permits breaking them: `newRun(s)` must return a run although a race has none until the start call from `prepare` was used, and a match keeps the old rounds and rival unless `newMatch` came first. `view(s)` still accepts every screen, with a comment that it is called only on the mode's own. The document says why the wrong order should not occur today, not why the calls cannot rule it out; a match could, for example, reset itself when `newRun` sees round 0.

**What it costs:** Whoever adds a mode or changes the shell's flow has to find the order by reading all three modes; a missed 'new match' silently carries rounds and totals into the next match.

**For callers:** `match.newMatch(); stage.play(modes[state.mode].newRun(state));` becomes `stage.play(modes[state.mode].newRun(state));  // match resets itself on round 0; race gets its loaded track with the start`

**Suggested fix:** Change the interface so the invalid use cannot be expressed: required constructor arguments, distinct types, one call instead of a sequence.

<sub>ctfiyh/design-poka-yoke · Code That Fits in Your Head, §8.1.1 and §8.1.2</sub>

## Still open elsewhere

Left open by earlier runs and not checked again in this one. They do not affect the verdict above.

In full in [report-full.md](report-full.md):

- `src/shell.ts`: 17 notes
- The architecture as a whole: 10 notes
- `src/sim/game.ts`: 10 notes
- `src/ui/mineScreen.ts`: 9 notes
- `src/tracks/playable.ts`: 6 notes
- `src/ui/matchScreen.ts`: 6 notes
- `src/render/renderer.ts`: 6 notes
- `src/gen/generate.ts`: 5 notes
- `src/tracks/judge.ts`: 5 notes
- `src/server/mine.ts`: 5 notes
- `src/server/tracks.ts`: 5 notes
- `src/sim/ball.ts`: 5 notes
- `src/sim/driver.ts`: 5 notes
- `src/sim/types.ts`: 4 notes
- `src/online/analytics.ts`: 4 notes
- `src/app.ts`: 3 notes
- `src/ui/addTrack.ts`: 3 notes
- `src/gen/check.ts`: 3 notes
- `src/online/api.ts`: 3 notes
- `src/server/app.ts`: 3 notes
- `src/server/cleanup.ts`: 3 notes
- `src/ui/hud.ts`: 3 notes
- `src/ui/tracksScreen.ts`: 3 notes
- `src/sim/replay.ts`: 3 notes
- `src/render/feedback.ts`: 3 notes
- `src/server/testkit.ts`: 3 notes
- `src/sim/testkit.ts`: 3 notes
- `src/ui/keyBox.ts`: 3 notes
- `src/audio/audio.ts`: 2 notes
- `src/server/results.ts`: 2 notes
- `src/online/identity.ts`: 2 notes
- `src/ui/nameBox.ts`: 2 notes
- `src/server/limits.ts`: 2 notes
- `src/save.ts`: 2 notes
- `src/server/snapshot.ts`: 2 notes
- `src/server/stats.ts`: 2 notes
- `src/gen/levels.ts`: 2 notes
- `src/sim/collide.ts`: 2 notes
- `src/audio/music.ts`: 2 notes
- `src/input/input.ts`: 2 notes
- 1 note each: `src/online/trackFile.ts`, `src/tracks/generated.ts`, `src/online/names.ts`, `src/online/stats.ts`, `src/server/db.ts`, `src/server/worker.ts`, `src/server/main.ts`, `src/server/votes.ts`, `src/ui/trackLists.ts`, `src/tracks/builtin.ts`, `src/render/gates.ts`, `src/sim/track.ts`, `src/sim/tuning.ts`, `src/tracks/proof.ts`, `src/audio/tunes.ts`, `src/audio/sfx.ts`, `src/tracks/index.ts`, `src/gen/pieces.ts`, `src/online/challenge.ts`, `src/params.ts`, `src/run.ts`, `src/tracks/slice.ts`, `src/ui/celebrate.ts`, `src/ui/screens.ts`, `src/render/world.ts`, `src/server/players.ts`, `src/tracks/endurance.ts`

## No longer a problem

- Whether the result of this race is still the screen being shown would be known to `src/modes/race.ts` and `src/shell.ts` (`src/modes/race.ts` and `src/shell.ts`): The race is now given `onResult`, `redraw` and `dispatch` (line 248), offers `closeVote` for when the result is left (line 239), and line 254 keeps late answers inside it. The shell alone decides which screen is on.
- When the run on screen moves, waits or gives way to the backdrop would be known to `src/shell.ts` and `src/stage.ts` (`src/shell.ts` and `src/stage.ts`): The shell now tells the stage through `look` whether it is playing, behind a menu or covered, and the stage has `backdrop` and `holdJump` (lines 258-275). The shell alone knows the flow and the stage only time.
- How a sound setting is changed, kept and applied would be known to `src/shell.ts` and `src/ui/menus.ts` (`src/shell.ts` and `src/ui/menus.ts`): `menus.ts` now offers `toggle('muted' | 'music')`, and lines 71 and 277 say the shell only reads the key while the menus change the setting, store it and apply it.
- The product's own rules would depend on technical details in `src/modes/race.ts` (`src/modes/race.ts`): Line 281 now writes what a server answer means (which line, which banner) as plain functions without side effects, apart from the calls. Whether to post rests on `better` and `postable`, which already are plain functions in other files.

<sub>tsubo 3.1.1 · rule packs: aposd 1.4.1+afc83b75, cleanarch 1.0.0+fd6a2a7d, ctfiyh 1.2.1+303d5e51, slips 0.1.1+84fa46af · model: claude-opus-5-6 · 2026-12-22T17:21:54Z</sub>
