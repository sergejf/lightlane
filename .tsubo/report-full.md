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

### The architecture as a whole

- `src/online/identity.ts` asks its users to know nearly as much as it hides. Move the work its users repeat into the module, so that the common use is one short call. ([details](findings/902212d16072.json), last checked 2026-12-22)
- Almost everything runs through `src/shell.ts`. Move each feature's decisions into the module that owns the feature, and leave only the wiring here. ([details](findings/dc5428e65e22.json), last checked 2026-12-22)
- Several parts each have to know the letters of a track and which of them are floor: `src/gen/check.ts`, `src/online/trackFile.ts`, `src/sim`, `src/tracks/playable.ts` and 1 more. Give the decision one owner. Divide modules by what each one knows, not by the order in which things happen. ([details](findings/552999aa32af.json), last checked 2026-12-22)
- Several parts each have to know how far the ball can jump and where it comes back: `src/gen/check.ts` and `src/sim`. Give the decision one owner. Divide modules by what each one knows, not by the order in which things happen. ([details](findings/020d116e65a8.json), last checked 2026-12-22)
- Several parts each have to know what the page and the server send each other: `src/online/api.ts` and `src/server`. Give the decision one owner. Divide modules by what each one knows, not by the order in which things happen. ([details](findings/007bc06259eb.json), last checked 2026-12-22)
- Several parts each have to know how many rivals there are and in which order: `src/rivals.ts`, `src/save.ts` and `src/sim/driver.ts`. Give the decision one owner. Divide modules by what each one knows, not by the order in which things happen. ([details](findings/10eba32535b9.json), last checked 2026-12-22)
- Several parts each have to know the rules for publishing a track and keeping it: `src/server`, `src/shell.ts` and `src/ui/mineScreen.ts`. Give the decision one owner. Divide modules by what each one knows, not by the order in which things happen. ([details](findings/23743bb89d85.json), last checked 2026-12-22)
- Several parts each have to know how a track gets its clock and checkpoints: `src/server`, `src/tracks/endurance.ts`, `src/tracks/judge.ts` and `src/tracks/proof.ts`. Give the decision one owner. Divide modules by what each one knows, not by the order in which things happen. ([details](findings/fb21c957ca2f.json), last checked 2026-12-22)
- Several parts each have to know which results and votes count: `src/server/mine.ts`, `src/server/stats.ts`, `src/server/tracks.ts` and `src/server/votes.ts`. Give the decision one owner. Divide modules by what each one knows, not by the order in which things happen. ([details](findings/6e6c815f7b8b.json), last checked 2026-12-22)
- Which phases mean that a run is still going is worked out separately in many modules. Let the module that owns the decision answer the question its users are really asking, such as is_open(order) instead of comparing states, and use that everywhere. ([details](findings/d38fe769fd31.json), last checked 2026-12-22)

### `src/app.ts`

- Several places each have to know a match is three rounds, and nothing says so: `createMatchScreen`, `startApp.hudLabel`, `startApp.viewFor` and `transition`. Give the decision one owner, whose interface does not mention it, used by all of them. ([details](findings/d7f4bc1d6f85.json), last checked 2026-12-22)
- A quick reading is not enough to understand `AppState.picks`, `AppState.track` and `startApp.trackAt`. Make it obvious: a named type, an explicit call, a rename. ([details](findings/31e262909f72.json), last checked 2026-12-22)
- A comment on `AppState.mode` says what a name or a type could say. Express it in the type or the name, then remove the comment. ([details](findings/dd85dbfe1341.json), last checked 2026-12-22)

### `src/shell.ts`

- Several places each have to know where the match result screen leads, and nothing says so: `startApp.viewFor` and `transition`. Give the decision one owner, whose interface does not mention it, used by all of them. ([details](findings/07c8d930dd72.json), last checked 2026-12-22)
- Several places each have to know what a race report may contain, and nothing says so: `LIMITS.reportFalls`, `startApp.finishRace`, `startApp.frame` and `statsRoutes`. Give the decision one owner, whose interface does not mention it, used by all of them. ([details](findings/5673d68a2882.json), last checked 2026-12-22)
- Several places each have to know how long the celebration banner stays, and nothing says so: `celebrate` and `startApp.finishRace`. Give the decision one owner, whose interface does not mention it, used by all of them. ([details](findings/695e587ad5c9.json), last checked 2026-12-22)
- Several places each have to know the order of the buttons on the title and pause screens, and nothing says so: `startApp.settings`, `startApp.showCredits` and `startApp.viewFor`. Give the decision one owner, whose interface does not mention it, used by all of them. ([details](findings/07b3a64adb70.json), last checked 2026-12-22)
- Done differently from the rest of the repo: two ways to work a menu with the gamepad, in `startApp.PAD_KEYS` and `startApp.frame`. Follow the existing convention. ([details](findings/12f99d0bae34.json), last checked 2026-12-22)
- `startApp.finishRace`, `startApp.prepareRace` and `startApp.replace` does something a reader cannot see. Make it obvious: a named type, an explicit call, a rename. ([details](findings/6ef2d5e21910.json), last checked 2026-12-22)
- `startApp.shareable` does something a reader cannot see. Make it obvious: a named type, an explicit call, a rename. ([details](findings/51554f20606f.json), last checked 2026-12-22)
- `startApp.dispatch`, `startApp.finishRace` and `startApp.shareable` was extended by bolting on, not by redesign. Refactor first, so the design is what it would have been with this feature known from the start, then add the feature. ([details](findings/1bdcd419f232.json), last checked 2026-12-21)
- `startApp.dispatch`, `startApp.trackEnded` and `startApp.viewFor` are split by order of execution, not by what each one knows. Reorganise around knowledge: one module owns each decision and offers every operation that depends on it. ([details](findings/5a47eb4aeaf5.json), last checked 2026-12-22)
- `startApp` juggles more things at once than a reader can track. Group values that belong together into one named type. ([details](findings/9edfed514925.json), last checked 2026-12-22)
- `startApp.frame` has more paths through it than fit in your head. Extract the cohesive parts into well-named functions that can each be understood alone. ([details](findings/afbd6f834f80.json), last checked 2026-12-22)
- `startApp.viewFor` has more paths through it than fit in your head. Extract the cohesive parts into well-named functions that can each be understood alone. ([details](findings/7fe6a8c5c9b3.json), last checked 2026-12-22)
- `startApp` does not fit on one screen. Extract the parts that have a clear description of their own. ([details](findings/d06171a86045.json), last checked 2026-12-22)
- `startApp.finishRace` does not fit on one screen. Extract the parts that have a clear description of their own. ([details](findings/be083d05c547.json), last checked 2026-12-22)
- `startApp.frame` does not fit on one screen. Extract the parts that have a clear description of their own. ([details](findings/c009fc18aa3c.json), last checked 2026-12-22)
- A comment on `Race.rows` says what a name or a type could say. Express it in the type or the name, then remove the comment. ([details](findings/11ed52a5757c.json), last checked 2026-12-22)
- `startApp.finishRace`, `startApp.hudLabel` and `startApp.viewFor` makes decisions in a place that is hard to test. Move the decision into a function that takes values and returns what to show or do, and leave only the drawing or sending behind. ([details](findings/8c2237b9aab3.json), last checked 2026-12-22)

### `src/audio/audio.ts`

- Several places each have to know which tune a tune number means, and nothing says so: `D`, `TUNE_NAMES`, `createAudio.preview`, `startApp.TUNE_LEVEL` and 1 more. Give the decision one owner, whose interface does not mention it, used by all of them. ([details](findings/4d9306cab9e5.json), last checked 2026-12-22)
- `createAudio` does not say what it promises. Write the interface comment a caller needs: what it does, what each argument and result means, side effects and errors. ([details](findings/4f66e48883d9.json), last checked 2026-12-22)

### `src/ui/addTrack.ts`

- Several places each have to know the names and order of the three tunes, and nothing says so: `EASY`, `HARD`, `MEDIUM` and `TUNE_NAMES`. Give the decision one owner, whose interface does not mention it, used by all of them. ([details](findings/87e9ddf7c925.json), last checked 2026-12-22)
- The name does not say what it stands for: `src/ui/addTrack.ts`. Rename it to say what it is, precisely enough to form a picture. ([details](findings/a44322f0e302.json), last checked 2026-12-22)
- `BANDS`, `openAddTrack`, `statsView` and `stepsFor`: far more is brought in than is used. Move the value or function to a file about the subject it belongs to. ([details](findings/91ac2ee2b623.json), last checked 2026-12-22)

### `src/gen/check.ts`

- Several places each have to know the fixed track rules that are not in levels.ts, and nothing says so: `PIECES.bridge`, `build`, `checkTrack` and `sincePass`. Give the decision one owner, whose interface does not mention it, used by all of them. ([details](findings/ec8dc81c5330.json), last checked 2026-12-22)
- Several places each have to know where a fallen ball comes back, and nothing says so: `RESTS`, `TUNING.respawnBack`, `reachable` and `respawnSpot`. Give the decision one owner, whose interface does not mention it, used by all of them. ([details](findings/b5bd0179b255.json), last checked 2026-12-22)
- A quick reading is not enough to understand `reachable`. Make it obvious: a named type, an explicit call, a rename. ([details](findings/7fd356b13786.json), last checked 2026-12-22)

### `src/gen/generate.ts`

- Several places each have to know which rows count as a hazard, and nothing says so: `hazard` and `hazardous`. Give the decision one owner, whose interface does not mention it, used by all of them. ([details](findings/d617fb04e1a4.json), last checked 2026-12-22)
- Summing the gap and reverse-zone budgets is written out in more than one place. Extract it once, provided the extracted piece has a simple signature. ([details](findings/d360600c62c8.json), last checked 2026-12-22)
- `build` juggles more things at once than a reader can track. Group values that belong together into one named type. ([details](findings/ef2b6ff57b8f.json), last checked 2026-12-22)
- `build` has more paths through it than fit in your head. Extract the cohesive parts into well-named functions that can each be understood alone. ([details](findings/df35c7b09916.json), last checked 2026-12-22)
- `build` does not fit on one screen. Extract the parts that have a clear description of their own. ([details](findings/ad21cbef056e.json), last checked 2026-12-22)

### `src/tracks/playable.ts`

- Several places each have to know the moves a careful ball can make, and nothing says so: `open`, `reachable` and `solid`. Give the decision one owner, whose interface does not mention it, used by all of them. ([details](findings/8697618a0e6d.json), last checked 2026-12-22)
- `playable` does not say what it promises. Write the interface comment a caller needs: what it does, what each argument and result means, side effects and errors. ([details](findings/0daec5623c20.json), last checked 2026-12-22)
- Every caller has to deal with options nobody sets to use `PLAYABLE` and `PlayableOptions`. Remove the options nobody sets. ([details](findings/a2367fc17013.json), last checked 2026-12-22)
- `open` juggles more things at once than a reader can track. Extract a stretch that uses its own few variables. ([details](findings/d9209830399a.json), last checked 2026-12-22)
- `open` has more paths through it than fit in your head. Extract the cohesive parts into well-named functions that can each be understood alone. ([details](findings/bb4246543167.json), last checked 2026-12-22)
- `playable` has more paths through it than fit in your head. Extract the cohesive parts into well-named functions that can each be understood alone. ([details](findings/b345bf9930c4.json), last checked 2026-12-22)

### `src/sim/types.ts`

- Several places each have to know the shape of a hint, and nothing says so: `GenOptions.hints`, `Track.hints`, `TrackDef.hints` and `controlHints`. Give the decision one owner, whose interface does not mention it, used by all of them. ([details](findings/27c9fb12f6e1.json), last checked 2026-12-22)
- A quick reading is not enough to understand `Ball.chain`, `Ball.sinceLand`, `SimEvent.chain` and `SimEvent.impact`. Where it cannot be made obvious, add the one comment that tells the reader what they cannot see. ([details](findings/a329b25e0b0e.json), last checked 2026-12-22)
- `Rules.limit` does something a reader cannot see. Make it obvious: a named type, an explicit call, a rename. ([details](findings/ae4493822514.json), last checked 2026-12-22)
- Every caller has to deal with a rule that no mode turns off to use `Rules.warp`, `launches` and `rulesFor`. Remove the options nobody sets. ([details](findings/124b3beeb343.json), last checked 2026-12-22)

### `src/online/trackFile.ts`

- Several places each have to know which tile letters exist, and nothing says so: `build.has`, `generated`, `src/online/trackFile.ts::TILES` and `src/sim/track.ts::TILES`. Give the decision one owner, whose interface does not mention it, used by all of them. ([details](findings/a09984f9d393.json), last checked 2026-12-22)

### `src/tracks/generated.ts`

- Several places each have to know how long a standard track is, and nothing says so: `generated` and `unitRows`. Give the decision one owner, whose interface does not mention it, used by all of them. ([details](findings/887a8670cca2.json), last checked 2026-12-22)

### `src/online/analytics.ts`

- Several places each have to know the address usage counts are sent to, and nothing says so: `SECURITY` and `URL`. Give the decision one owner, whose interface does not mention it, used by all of them. ([details](findings/7e0a0df413c0.json), last checked 2026-12-22)
- `createTracker` does not say what it promises. Write the interface comment a caller needs: what it does, what each argument and result means, side effects and errors. ([details](findings/6c4c3425afa0.json), last checked 2026-12-22)
- `Track` and `track` does something a reader cannot see. Make it obvious: a named type, an explicit call, a rename. ([details](findings/c99f2b7510e5.json), last checked 2026-12-22)
- The signature of `track` says nothing once the name is covered. Give parameters and the return value precise types (a domain type, not a string, dict or any). ([details](findings/abe9eab22fdd.json), last checked 2026-12-22)

### `src/online/api.ts`

- Several places each have to know the shapes and failure codes of the server's answers, and nothing says so: `Code`, `FAILS`, `Fail`, `Posted` and 7 more. Give the decision one owner, whose interface does not mention it, used by all of them. ([details](findings/af07d1282c08.json), last checked 2026-12-22)
- A quick reading is not enough to understand `createApi.replaceKey` and `createApi.wish`. Where it cannot be made obvious, add the one comment that tells the reader what they cannot see. ([details](findings/2fc7c7fa94e9.json), last checked 2026-12-22)
- Every caller has to deal with the `why` of a refused call to use `ApiError`, `Refuse` and `WHYS`. Remove the options nobody sets. ([details](findings/ab44e65a6f94.json), last checked 2026-12-22)

### `src/server/results.ts`

- Several places each have to know the rule for which of two results is better, and nothing says so: `ORDER`, `better`, `rankOf` and `resultRoutes`. Give the decision one owner, whose interface does not mention it, used by all of them. ([details](findings/d3408e880d00.json), last checked 2026-12-22)
- `resultRoutes` does not fit on one screen. Extract the parts that have a clear description of their own. ([details](findings/2f8ee6953b65.json), last checked 2026-12-22)

### `src/ui/mineScreen.ts`

- Several places each have to know how far a test must get before a track can be published, and nothing says so: `createMineScreen.renderPanel`, `mineOf`, `mineRoutes` and `testLine`. Give the decision one owner, whose interface does not mention it, used by all of them. ([details](findings/ee23fccdcb08.json), last checked 2026-12-22)
- Several places each have to know the address of a challenge link, and nothing says so: `createMineScreen.copy`, `parseParams` and `startApp.copyChallenge`. Give the decision one owner, whose interface does not mention it, used by all of them. ([details](findings/05074297b02c.json), last checked 2026-12-22)
- Several places each have to know the server's rules for makers, written again on the page, and nothing says so: `LIMITS`, `RULES`, `createMineScreen.render`, `createMineScreen.renderPanel` and 5 more. Give the decision one owner, whose interface does not mention it, used by all of them. ([details](findings/bbcd7e3e1e2e.json), last checked 2026-12-22)
- Several places each have to know the server's limits on a maker's tracks, and nothing says so: `LIMITS`, `RULES`, `createMineScreen.render`, `createMineScreen.warning` and 2 more. Give the decision one owner, whose interface does not mention it, used by all of them. ([details](findings/1b4431d81130.json), last checked 2026-12-22)
- Done differently from the rest of the repo: how a request under way is told from one that failed, in `createMineScreen.loadBoard`, `createMineScreen.loadStats` and `createTracksScreen.loadBoard`. Follow the existing convention. ([details](findings/c9520da9e187.json), last checked 2026-12-22)
- `createMineScreen` juggles more things at once than a reader can track. Group values that belong together into one named type. ([details](findings/d091336805b3.json), last checked 2026-12-22)
- `createMineScreen.renderPanel` has more paths through it than fit in your head. Extract the cohesive parts into well-named functions that can each be understood alone. ([details](findings/df469cc6b900.json), last checked 2026-12-22)
- `createMineScreen` does not fit on one screen. Extract the parts that have a clear description of their own. ([details](findings/a838920273b2.json), last checked 2026-12-22)
- `createMineScreen.renderPanel` does not fit on one screen. Extract the parts that have a clear description of their own. ([details](findings/9dae7c06b7bf.json), last checked 2026-12-22)

### `src/online/identity.ts`

- Several places each have to know what a player's key looks like, and nothing says so: `src/online/identity.ts::KEY`, `src/online/keyText.ts::KEY` and `src/server/players.ts::KEY`. Give the decision one owner, whose interface does not mention it, used by all of them. ([details](findings/9c2df95f9215.json), last checked 2026-12-22)
- Easy to call wrongly without noticing: `holdKey`, `settleKey`, `startApp` and `storeKey`. Change the interface so that the wrong call cannot be written: named or required arguments, distinct types, one call instead of a sequence. ([details](findings/84c850eeee64.json), last checked 2026-12-22)

### `src/online/names.ts`

- Several places each have to know how long a nickname and a track name may be, and nothing says so: `NAME_RULE`, `RULE`, `askName`, `cleanName` and 5 more. Give the decision one owner, whose interface does not mention it, used by all of them. ([details](findings/231161b506b7.json), last checked 2026-12-22)

### `src/ui/nameBox.ts`

- Several places each have to know which names are allowed, and how long, and nothing says so: `NAME_RULE`, `RULE`, `askName`, `cleanName` and 3 more. Give the decision one owner, whose interface does not mention it, used by all of them. ([details](findings/b154c9c8fb64.json), last checked 2026-12-22)
- Code for the top 10 words as the default of a general name box is built into a general module: `askName`. Move it to the module that owns that use, written with the general operations. ([details](findings/e48fdd2cd712.json), last checked 2026-12-22)

### `src/online/stats.ts`

- Several places each have to know how a track is cut into stretches, and nothing says so: `stretchOf` and `summary`. Give the decision one owner, whose interface does not mention it, used by all of them. ([details](findings/88945920c2ba.json), last checked 2026-12-22)

### `src/server/limits.ts`

- Several places each have to know The largest track file, and nothing says so: `FILE_BYTES` and `LIMITS`. Give the decision one owner, whose interface does not mention it, used by all of them. ([details](findings/6e6b9a7d43c5.json), last checked 2026-12-22)
- `createLimiter.take` has more paths through it than fit in your head. Extract the cohesive parts into well-named functions that can each be understood alone. ([details](findings/6df709c6d768.json), last checked 2026-12-22)

### `src/tracks/judge.ts`

- Several places each have to know when a track is long and gets checkpoints, and nothing says so: `GUIDE`, `LONG`, `createTracksScreen` and `resultRoutes`. Give the decision one owner, whose interface does not mention it, used by all of them. ([details](findings/e3bc68fb8ba0.json), last checked 2026-12-22)
- Several places each have to know the predicted time of a track, and nothing says so: `judged` and `mineOf`. Give the decision one owner, whose interface does not mention it, used by all of them. ([details](findings/4dbf3c3e04a0.json), last checked 2026-12-22)
- `drive` cannot be explained both simply and completely. Split it into things that can each be described in a sentence. ([details](findings/15e83a2497ce.json), last checked 2026-12-22)
- Every caller has to deal with made-up arguments for uploadDef to use `uploadDef`. Move the rare capability behind a separate, optional path. ([details](findings/6d9a3d95484d.json), last checked 2026-12-22)
- How a long track gets its checkpoints and their time is written out in more than one place. Extract it once, provided the extracted piece has a simple signature. ([details](findings/a7211dbdba96.json), last checked 2026-12-22)

### `src/save.ts`

- Several places each have to know how many rivals and tracks there are, and nothing says so: `DEFAULTS`, `LEVELS`, `RIVALS`, `TRACK_COUNT` and 2 more. Give the decision one owner, whose interface does not mention it, used by all of them. ([details](findings/1a355f483182.json), last checked 2026-12-22)
- Every caller has to deal with the saved field reached to use `Save.reached`, `TRACK_COUNT` and `startApp.beginArcade`. Remove the options nobody sets. ([details](findings/eda7acca1e83.json), last checked 2026-12-22)

### `src/sim/game.ts`

- Several places each have to know the shape of a race result, and nothing says so: `drive`, `expertRace`, `raceResult`, `runReplay` and 1 more. Give the decision one owner, whose interface does not mention it, used by all of them. ([details](findings/c0b78322743b.json), last checked 2026-12-22)
- `createGame` does not say what it promises. Write the interface comment a caller needs: what it does, what each argument and result means, side effects and errors. ([details](findings/a9a5bcce3a8a.json), last checked 2026-12-22)
- `stepGame` does not say what it promises. Write the interface comment a caller needs: what it does, what each argument and result means, side effects and errors. ([details](findings/1d0c4dfc080e.json), last checked 2026-12-22)
- `Ball.finishTime`, `roundWinner`, `rulesFor` and `stepGame` does something a reader cannot see. Make it obvious: a named type, an explicit call, a rename. ([details](findings/fc6d1dca0460.json), last checked 2026-12-22)
- A quick reading is not enough to understand `MAX_CLOCK`. Make it obvious: a named type, an explicit call, a rename. ([details](findings/e49dc3b92a58.json), last checked 2026-12-22)
- The cap of nine jumps is written out in more than one place. Extract it once, provided the extracted piece has a simple signature. ([details](findings/a59bd1ebfc6a.json), last checked 2026-12-22)
- `createGame` juggles more things at once than a reader can track. Group values that belong together into one named type. ([details](findings/095a44bd8d9c.json), last checked 2026-12-22)
- `isStranded` has more paths through it than fit in your head. Extract the cohesive parts into well-named functions that can each be understood alone. ([details](findings/cccc246daed7.json), last checked 2026-12-22)
- `stepGame` has more paths through it than fit in your head. Extract the cohesive parts into well-named functions that can each be understood alone. ([details](findings/35156135cd1f.json), last checked 2026-12-22)
- `stepGame` does not fit on one screen. Extract the parts that have a clear description of their own. ([details](findings/afbc74bb3907.json), last checked 2026-12-22)

### `src/server/db.ts`

- Several places each have to know Which storage level stops which kind of write, and nothing says so: `Level`, `SIZE`, `mineRoutes`, `needPlayer` and 5 more. Give the decision one owner, whose interface does not mention it, used by all of them. ([details](findings/b88a29decac7.json), last checked 2026-12-22)

### `src/server/app.ts`

- Several places each have to know the address of the health check, and nothing says so: `createApp` and `serve`. Give the decision one owner, whose interface does not mention it, used by all of them. ([details](findings/e0b5cd7a048d.json), last checked 2026-12-22)
- `createApp` does not say what it promises. Write the interface comment a caller needs: what it does, what each argument and result means, side effects and errors. ([details](findings/ccfbd5c6b24b.json), last checked 2026-12-22)
- Every caller has to deal with the HTTP status passed beside every refusal code to use `Refuse`. Give it a sensible default or work it out, so that the common call does not mention it. ([details](findings/54c375d4dec6.json), last checked 2026-12-22)

### `src/server/cleanup.ts`

- Several places each have to know When an unused track is removed, and nothing says so: `cleanup` and `mineOf`. Give the decision one owner, whose interface does not mention it, used by all of them. ([details](findings/660c5b90c070.json), last checked 2026-12-22)
- Several places each have to know the 30 days of races kept and shown per track, and nothing says so: `cleanup`, `statsRoutes` and `statsView`. Give the decision one owner, whose interface does not mention it, used by all of them. ([details](findings/9c7738acd6d9.json), last checked 2026-12-22)
- Removing a track with everything that hangs on it is written out in more than one place. Extract it once, provided the extracted piece has a simple signature. ([details](findings/49dcdff484f8.json), last checked 2026-12-22)

### `src/server/snapshot.ts`

- Several places each have to know Which tables the database has, and nothing says so: `SCHEMA`, `TABLES`, `exportData` and `testApp`. Give the decision one owner, whose interface does not mention it, used by all of them. ([details](findings/5c9a890dfa33.json), last checked 2026-12-22)
- `importData` mixes decisions with input and output. Move the decisions into a pure function that takes values and returns values; keep the input and output in a thin caller. ([details](findings/62cebd168849.json), last checked 2026-12-22)

### `src/server/stats.ts`

- Several places each have to know The number of stretches a track is counted in, and nothing says so: `SCHEMA` and `STRETCHES`. Give the decision one owner, whose interface does not mention it, used by all of them. ([details](findings/93d6c99b6cbc.json), last checked 2026-12-22)
- Done differently from the rest of the repo: Who is racing now, kept in the module instead of in the app, in `mineRoutes`, `racingNow`, `resultRoutes` and `seen`. Follow the existing convention. ([details](findings/fff5b4ee444a.json), last checked 2026-12-22)

### `src/server/worker.ts`

- Several places each have to know The messages between the server and its worker thread, and nothing says so: `WorkerLike`, `createJobs` and `src/server/worker.ts`. Give the decision one owner, whose interface does not mention it, used by all of them. ([details](findings/56639cc2209d.json), last checked 2026-12-22)

### `src/server/main.ts`

- Several places each have to know the line layout of the export file, and nothing says so: `exportData` and `src/server/main.ts`. Give the decision one owner, whose interface does not mention it, used by all of them. ([details](findings/bb2ae01ed1c9.json), last checked 2026-12-22)

### `src/server/mine.ts`

- Several places each have to know expert_ticks = 0 as the mark of an overruled track, and nothing says so: `judgeTrack`, `mineOf`, `mineRoutes`, `resultRoutes` and 1 more. Give the decision one owner, whose interface does not mention it, used by all of them. ([details](findings/95f314741863.json), last checked 2026-12-22)
- Several places each have to know When a track has been tested enough to publish, and nothing says so: `createMineScreen.renderPanel`, `mineOf`, `mineRoutes` and `startApp.finishRace`. Give the decision one owner, whose interface does not mention it, used by all of them. ([details](findings/9313d49f0a3e.json), last checked 2026-12-22)
- The capped counter per day is written out in more than one place. Extract it once, provided the extracted piece has a simple signature. ([details](findings/43806f86ae11.json), last checked 2026-12-22)
- The name does not say what it stands for: `PLACES`, `placesOf` and `placesOfTracks`. Rename it to say what it is, precisely enough to form a picture. ([details](findings/831ae8e4a541.json), last checked 2026-12-22)
- `mineRoutes` does not fit on one screen. Extract the parts that have a clear description of their own. ([details](findings/0b51f65ac7b0.json), last checked 2026-12-22)

### `src/server/tracks.ts`

- Several places each have to know Which results and votes count, and nothing says so: `FIGURES`, `VISIBLE`, `mineOf`, `placesOf` and 2 more. Give the decision one owner, whose interface does not mention it, used by all of them. ([details](findings/441447fa5819.json), last checked 2026-12-22)
- Done differently from the rest of the repo: the count of players and of those who finished, in `Mine`, `countsOf`, `resultRoutes` and `statsRoutes`. Follow the existing convention. ([details](findings/0e3c96b78251.json), last checked 2026-12-22)
- A quick reading is not enough to understand `VISIBLE` and `rankOf`. Make it obvious: a named type, an explicit call, a rename. ([details](findings/f9ff9945667a.json), last checked 2026-12-22)
- Finding out who is asking from the key header is written out in more than one place. If the callers of one module repeat it, pull it down into that module. ([details](findings/515c7a4fe85f.json), last checked 2026-12-22)
- The name does not say what it stands for: `src/online/api.ts::TrackRow` and `src/server/tracks.ts::TrackRow`. Rename it to say what it is, precisely enough to form a picture. ([details](findings/bd33a21efed0.json), last checked 2026-12-22)

### `src/server/votes.ts`

- Several places each have to know Who may rate a track, and nothing says so: `resultRoutes` and `voteRoutes`. Give the decision one owner, whose interface does not mention it, used by all of them. ([details](findings/155b059afe87.json), last checked 2026-12-22)

### `src/ui/trackLists.ts`

- Several places each have to know how long a track counts as new, and nothing says so: `NEW` and `listButtons`. Give the decision one owner, whose interface does not mention it, used by all of them. ([details](findings/99d390d83a0e.json), last checked 2026-12-22)

### `src/ui/hud.ts`

- Several places each have to know how many jumps a ball can hold and a checkpoint gives, and nothing says so: `createHud`, `jumpWarning`, `startApp` and `stepGame`. Give the decision one owner, whose interface does not mention it, used by all of them. ([details](findings/fbbe3dcc1508.json), last checked 2026-12-22)
- Several places each have to know how many jumps a player gets at a checkpoint, and nothing says so: `jumpWarning`, `startApp.frame` and `stepGame`. Give the decision one owner, whose interface does not mention it, used by all of them. ([details](findings/df733b404008.json), last checked 2026-12-22)
- `createHud.update` makes decisions in a place that is hard to test. Move the decision into a function that takes values and returns what to show or do, and leave only the drawing or sending behind. ([details](findings/aed198b31a1a.json), last checked 2026-12-22)

### `src/tracks/builtin.ts`

- Several places each have to know four built-in tracks to a band, and nothing says so: `BUILTINS` and `createMatchScreen`. Give the decision one owner, whose interface does not mention it, used by all of them. ([details](findings/45da6964ed22.json), last checked 2026-12-22)

### `src/ui/matchScreen.ts`

- Several places each have to know which difficulty a built-in track has, and nothing says so: `BUILTINS` and `createMatchScreen.inBand`. Give the decision one owner, whose interface does not mention it, used by all of them. ([details](findings/ebc665c6c58c.json), last checked 2026-12-22)
- The small building kit of the screens is written out in more than one place. Extract it once, provided the extracted piece has a simple signature. ([details](findings/33ba25a9a57b.json), last checked 2026-12-22)
- The frame the track screens share is written out in more than one place. Extract it once, provided the extracted piece has a simple signature. ([details](findings/e916d7feed8c.json), last checked 2026-12-22)
- `createMatchScreen` juggles more things at once than a reader can track. Group values that belong together into one named type. ([details](findings/520abd1e58a4.json), last checked 2026-12-22)
- `createMatchScreen` does not fit on one screen. Extract the parts that have a clear description of their own. ([details](findings/45dd547271f4.json), last checked 2026-12-22)
- `createMatchScreen.render` does not fit on one screen. Extract the parts that have a clear description of their own. ([details](findings/ad0a3f931922.json), last checked 2026-12-22)

### `src/ui/tracksScreen.ts`

- Several places each have to know the distance between checkpoints, and nothing says so: `CHECK_EVERY` and `createTracksScreen.renderPanel`. Give the decision one owner, whose interface does not mention it, used by all of them. ([details](findings/521d0eb9bcbc.json), last checked 2026-12-22)
- `createTracksScreen` juggles more things at once than a reader can track. Group values that belong together into one named type. ([details](findings/50512677d32d.json), last checked 2026-12-22)
- `createTracksScreen` does not fit on one screen. Extract the parts that have a clear description of their own. ([details](findings/25472957ca5b.json), last checked 2026-12-22)

### `src/gen/levels.ts`

- Done differently from the rest of the repo: two ways to write a band, in `BUILTINS`, `Band`, `TrackLoad` and `Verdict`. If the new way is better, convert everything and record it in .tsubo/conventions.md. ([details](findings/cf7361d4ac40.json), last checked 2026-12-22)
- The name does not say what it stands for: `LEVELS`, `Level` and `src/gen/levels.ts`. Rename it to say what it is, precisely enough to form a picture. ([details](findings/b7aa4dbdf20f.json), last checked 2026-12-22)

### `src/render/gates.ts`

- `GATE_NEAR` does how a URL switch is read differently from the rest of the repo. Follow the existing convention. ([details](findings/2bc910ac442c.json), last checked 2026-12-22)

### `src/sim/collide.ts`

- `collideBalls` does collision constants outside the tuning table differently from the rest of the repo. Follow the existing convention. ([details](findings/7a36e7a8da34.json), last checked 2026-12-22)
- `collideBalls` juggles more things at once than a reader can track. Extract a stretch that uses its own few variables. ([details](findings/ea8170ada64c.json), last checked 2026-12-22)

### `src/sim/replay.ts`

- `maxTicks` does the tick rate in maxTicks differently from the rest of the repo. Follow the existing convention. ([details](findings/bff5cd3b54a1.json), last checked 2026-12-22)
- Turning a recorded span back into an input is written out in more than one place. Extract it once, provided the extracted piece has a simple signature. ([details](findings/5297dd3e072e.json), last checked 2026-12-22)
- `decodeReplay` juggles more things at once than a reader can track. Extract a stretch that uses its own few variables. ([details](findings/dcb21a9d86b0.json), last checked 2026-12-22)

### `src/audio/music.ts`

- `createMusic` does not say what it promises. Write the interface comment a caller needs: what it does, what each argument and result means, side effects and errors. ([details](findings/544d61a391b5.json), last checked 2026-12-22)
- `createMusic.schedule` has more paths through it than fit in your head. Replace branching with data: a lookup table or a polymorphic type. ([details](findings/3f9ee234b259.json), last checked 2026-12-22)

### `src/input/input.ts`

- `createInput` does not say what it promises. Write the interface comment a caller needs: what it does, what each argument and result means, side effects and errors. ([details](findings/7a679a2ba51e.json), last checked 2026-12-22)
- Almost nothing is hidden by `releaseAll`. Fold it into the module it serves. ([details](findings/5d7255d160bf.json), last checked 2026-12-22)

### `src/render/renderer.ts`

- `createRenderer` does not say what it promises. Write the interface comment a caller needs: what it does, what each argument and result means, side effects and errors. ([details](findings/2cd4a9220bc7.json), last checked 2026-12-22)
- Every caller has to deal with the list of views draw asks for to use `Renderer.draw`, `View` and `startApp.frame`. Give it a sensible default or work it out, so that the common call does not mention it. ([details](findings/e2cec596b556.json), last checked 2026-12-22)
- The conversion from track to scene coordinates is written out in more than one place. Extract it once, provided the extracted piece has a simple signature. ([details](findings/73f58dbca692.json), last checked 2026-12-22)
- The test for being late for a gate is written out in more than one place. Extract it once, provided the extracted piece has a simple signature. ([details](findings/147e7df78897.json), last checked 2026-12-22)
- `createRenderer` juggles more things at once than a reader can track. Group values that belong together into one named type. ([details](findings/7d1d80a58479.json), last checked 2026-12-22)
- `createRenderer` does not fit on one screen. Extract the parts that have a clear description of their own. ([details](findings/ab7a68f92969.json), last checked 2026-12-22)

### `src/sim/ball.ts`

- `newBall` does not say what it promises. Write the interface comment a caller needs: what it does, what each argument and result means, side effects and errors. ([details](findings/7afa553c84e0.json), last checked 2026-12-22)
- `stepBall` does not say what it promises. Write the interface comment a caller needs: what it does, what each argument and result means, side effects and errors. ([details](findings/bb3d83bb368e.json), last checked 2026-12-22)
- `stepBall` juggles more things at once than a reader can track. Group values that belong together into one named type. ([details](findings/72fbfd2f2c4a.json), last checked 2026-12-22)
- `stepBall` has more paths through it than fit in your head. Extract the cohesive parts into well-named functions that can each be understood alone. ([details](findings/72bff536bf79.json), last checked 2026-12-22)
- `stepBall` does not fit on one screen. Extract the parts that have a clear description of their own. ([details](findings/3dd0c4dc706b.json), last checked 2026-12-22)

### `src/sim/track.ts`

- `parseTrack` does not say what it promises. Write the interface comment a caller needs: what it does, what each argument and result means, side effects and errors. ([details](findings/523af57cfc36.json), last checked 2026-12-22)

### `src/render/feedback.ts`

- `MAP` does something a reader cannot see. Make it obvious: a named type, an explicit call, a rename. ([details](findings/4350dc9a5062.json), last checked 2026-12-22)
- The colour of each tile kind is written out in more than one place. Extract it once, provided the extracted piece has a simple signature. ([details](findings/8c1b6b5bec2b.json), last checked 2026-12-22)
- `createEffects` does not fit on one screen. Extract the parts that have a clear description of their own. ([details](findings/afb0bd328f68.json), last checked 2026-12-22)

### `src/server/testkit.ts`

- A quick reading is not enough to understand `seedKey`. Make it obvious: a named type, an explicit call, a rename. ([details](findings/666eb0889fb1.json), last checked 2026-12-22)
- `testApp` both changes state and returns a value. Split it: a query that returns the value and changes nothing, and a command that changes state and returns nothing. ([details](findings/551c16a02126.json), last checked 2026-12-22)
- Easy to call wrongly without noticing: `seedResult`. Change the interface so that the wrong call cannot be written: named or required arguments, distinct types, one call instead of a sequence. ([details](findings/df85f3fb7c49.json), last checked 2026-12-22)

### `src/sim/driver.ts`

- A quick reading is not enough to understand `Skill.top` and `createBot`. Where it cannot be made obvious, add the one comment that tells the reader what they cannot see. ([details](findings/a6674b08831f.json), last checked 2026-12-22)
- `rollout` does something a reader cannot see. Make it obvious: a named type, an explicit call, a rename. ([details](findings/e8a8df51d03b.json), last checked 2026-12-22)
- The tuning object T is threaded through `createBot`, `decide`, `driverInput` and `rollout` without being used. Hold it in a context object owned by the top level and reached by the code that needs it. ([details](findings/edc0cd6dea5e.json), last checked 2026-12-22)
- `createBot` juggles more things at once than a reader can track. Group values that belong together into one named type. ([details](findings/c7e84f990c8f.json), last checked 2026-12-22)
- `rollout` juggles more things at once than a reader can track. Group values that belong together into one named type. ([details](findings/55ea165ee02e.json), last checked 2026-12-22)

### `src/sim/tuning.ts`

- A quick reading is not enough to understand `SIM_VERSION` and `TUNING`. Where it cannot be made obvious, add the one comment that tells the reader what they cannot see. ([details](findings/014e506a872a.json), last checked 2026-12-22)

### `src/tracks/proof.ts`

- A quick reading is not enough to understand `allowanceFactor` and `provenSeconds`. Make it obvious: a named type, an explicit call, a rename. ([details](findings/7dfa9263e5bd.json), last checked 2026-12-22)

### `src/audio/tunes.ts`

- Every caller has to deal with Tune options that no tune uses to use `Tune.about`, `Tune.arpUp`, `Tune.bass`, `Tune.hats16` and 1 more. Remove the options nobody sets. ([details](findings/d4adbf94e45e.json), last checked 2026-12-22)

### `src/audio/sfx.ts`

- The sound of a lost run is written out in more than one place. Extract it once, provided the extracted piece has a simple signature. ([details](findings/2a3730f12b36.json), last checked 2026-12-22)

### `src/tracks/index.ts`

- Almost nothing is hidden by `TRACKS` and `difficultyNow`. Fold it into the module it serves. ([details](findings/1dedb5af84e9.json), last checked 2026-12-22)

### `src/gen/pieces.ts`

- The name does not say what it stands for: `Ctx`. Rename it to say what it is, precisely enough to form a picture. ([details](findings/340108348af6.json), last checked 2026-12-22)

### `src/online/challenge.ts`

- The name does not say what it stands for: `challengeText`. Rename it to say what it is, precisely enough to form a picture. ([details](findings/389e6116b6ba.json), last checked 2026-12-22)

### `src/params.ts`

- The name does not say what it stands for: `Params.t`. Rename it to say what it is, precisely enough to form a picture. ([details](findings/eb7039d3825c.json), last checked 2026-12-22)

### `src/run.ts`

- The name does not say what it stands for: `Run.level`, `plainRun` and `raceRun`. Rename it to say what it is, precisely enough to form a picture. ([details](findings/e9e84a38cd12.json), last checked 2026-12-22)

### `src/sim/testkit.ts`

- The name does not say what it stands for: `has`. Rename it to say what it is, precisely enough to form a picture. ([details](findings/688836c172a4.json), last checked 2026-12-22)
- `run` uses a name that could mean anything. Rename it to say what it is, precisely enough to form a picture. ([details](findings/d3c7ce1a1097.json), last checked 2026-12-22)
- `until` juggles more things at once than a reader can track. Group values that belong together into one named type. ([details](findings/e7dbaae98894.json), last checked 2026-12-22)

### `src/tracks/slice.ts`

- The name does not say what it stands for: `slice` and `src/tracks/slice.ts`. Rename it to say what it is, precisely enough to form a picture. ([details](findings/18a21e3cb015.json), last checked 2026-12-22)

### `src/ui/celebrate.ts`

- The name does not say what it stands for: `celebrate`. Rename it to say what it is, precisely enough to form a picture. ([details](findings/b10596d9f91f.json), last checked 2026-12-22)

### `src/ui/keyBox.ts`

- The name does not say what it stands for: `keyBox.note` and `keyBox.said`. Rename it to say what it is, precisely enough to form a picture. ([details](findings/ba624574b790.json), last checked 2026-12-22)
- `keyBox` juggles more things at once than a reader can track. Group values that belong together into one named type. ([details](findings/83793eb93b3a.json), last checked 2026-12-22)
- `keyBox.draw` has more paths through it than fit in your head. Extract the cohesive parts into well-named functions that can each be understood alone. ([details](findings/8826e1c8f14b.json), last checked 2026-12-22)

### `src/ui/screens.ts`

- The name does not say what it stands for: `ScreenView`, `Screens`, `createScreens` and `src/ui/screens.ts`. Rename it to say what it is, precisely enough to form a picture. ([details](findings/a86191c25aac.json), last checked 2026-12-22)

### `src/render/world.ts`

- `createWorld` does not fit on one screen. Extract the parts that have a clear description of their own. ([details](findings/1d6eb3b12e65.json), last checked 2026-12-22)

### `src/server/players.ts`

- `keyOf`, `mineRoutes`, `needPlayer` and `playerRoutes` checks its input but keeps passing the unchecked form on. Parse once at the boundary into a type that can only hold valid values, and pass that on. ([details](findings/6a395f44a064.json), last checked 2026-12-22)

### `src/tracks/endurance.ts`

- `CHECK_EVERY`, `ENDURANCE`, `pace` and `src/tracks/judge.ts`: far more is brought in than is used. Move the value or function to a file about the subject it belongs to. ([details](findings/d304a09c7515.json), last checked 2026-12-22)

## No longer a problem

- Whether the result of this race is still the screen being shown would be known to `src/modes/race.ts` and `src/shell.ts` (`src/modes/race.ts` and `src/shell.ts`): The race is now given `onResult`, `redraw` and `dispatch` (line 248), offers `closeVote` for when the result is left (line 239), and line 254 keeps late answers inside it. The shell alone decides which screen is on.
- When the run on screen moves, waits or gives way to the backdrop would be known to `src/shell.ts` and `src/stage.ts` (`src/shell.ts` and `src/stage.ts`): The shell now tells the stage through `look` whether it is playing, behind a menu or covered, and the stage has `backdrop` and `holdJump` (lines 258-275). The shell alone knows the flow and the stage only time.
- How a sound setting is changed, kept and applied would be known to `src/shell.ts` and `src/ui/menus.ts` (`src/shell.ts` and `src/ui/menus.ts`): `menus.ts` now offers `toggle('muted' | 'music')`, and lines 71 and 277 say the shell only reads the key while the menus change the setting, store it and apply it.
- The product's own rules would depend on technical details in `src/modes/race.ts` (`src/modes/race.ts`): Line 281 now writes what a server answer means (which line, which banner) as plain functions without side effects, apart from the calls. Whether to post rests on `better` and `postable`, which already are plain functions in other files.

<sub>tsubo 3.1.1 · rule packs: aposd 1.4.1+afc83b75, cleanarch 1.0.0+fd6a2a7d, ctfiyh 1.2.1+303d5e51, slips 0.1.1+84fa46af · model: claude-opus-5-6 · 2026-12-22T17:21:54Z</sub>
