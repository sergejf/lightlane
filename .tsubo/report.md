# Tsubo: 6 problems to fix before this goes on, 18 smaller notes

**Verdict: revise** (this change needs more work before it goes on).
**Your part:** nothing. Every open item has an owner.
Reviewed 9 files in build mode. Tests: green.
Still open from earlier runs, not checked again in this one: 1 blocking problem, 10 architecture concerns, 153 smaller notes, listed further down.

## Possible bugs

Noticed while reading for design. tsubo does not look for bugs, so there may be others. They do not affect the verdict.

- [`src/modes/race.ts:114`](../src/modes/race.ts#L114): A track that finishes loading while another race is being played replaces the race in hand, although the game does not start it. When the player finishes, their result is neither shown nor posted. Clicking Back while a race loads and then starting it again is enough. It was so before this change. (Seen when run.)
- [`src/modes/race.ts:94`](../src/modes/race.ts#L94): If the player races again before the server has answered for the last run, that answer counts for the new attempt: its banner appears during the new run, and its rank can appear under the new result. It was so before, and a test pins it. (Seen when run.)
- [`src/modes/race.ts:162`](../src/modes/race.ts#L162): After 'Copy challenge' and 'Race again', the next result still counts as copied, so the focus is on 'Back to the tracks' until the server answers, and Enter leaves the track. It was so before, and a test pins it. (Seen when run.)

## What happens next

| Problem | Who | When |
|---|---|---|
| 1. Done differently from the rest of the repo: two ways to work a menu with the gamepad, in `startApp.PAD_KEYS` and `startApp.frame` | build agent | Blocks this change |
| 2. A quick reading is not enough to understand `AppState.picks`, `AppState.track` and `startApp.trackAt` | build agent | Blocks this change |
| 3. `startApp.finishRace`, `startApp.prepareRace` and `startApp.replace` does something a reader cannot see | build agent | Blocks this change |
| 4. Every caller has to deal with the list of views draw asks for to use `Renderer.draw`, `View` and `startApp.frame` | build agent | Blocks this change |
| 5. Every caller has to deal with the saved field reached to use `Save.reached`, `TRACK_COUNT` and `startApp.beginArcade` | build agent | Blocks this change |
| 6. The name does not say what it stands for: `Run.level`, `plainRun` and `raceRun` | build agent | Blocks this change |
| 7. Several places each have to know a match is three rounds, and nothing says so: `createMatchScreen`, `startApp.hudLabel`, `startApp.viewFor` and `transition` | plan agent | Backlog |
| 8. Several places each have to know where the match result screen leads, and nothing says so: `startApp.viewFor` and `transition` | plan agent | Backlog |
| 9. Several places each have to know which tune a tune number means, and nothing says so: `D`, `TUNE_NAMES`, `createAudio.preview`, `startApp.TUNE_LEVEL` and 1 more | plan agent | Backlog |
| 10. Several places each have to know the address of a challenge link, and nothing says so: `createMineScreen.copy`, `parseParams` and `startApp.copyChallenge` | plan agent | Backlog |
| 11. Several places each have to know how many rivals and tracks there are, and nothing says so: `DEFAULTS`, `LEVELS`, `RIVALS`, `TRACK_COUNT` and 2 more | plan agent | Backlog |
| 12. Several places each have to know the server's rules for makers, written again on the page, and nothing says so: `LIMITS`, `RULES`, `createMineScreen.render`, `createMineScreen.renderPanel` and 5 more | plan agent | Backlog |
| 14. Several places each have to know When a track has been tested enough to publish, and nothing says so: `createMineScreen.renderPanel`, `mineOf`, `mineRoutes` and `startApp.finishRace` | plan agent | Backlog |
| 19. `startApp.dispatch`, `startApp.finishRace` and `startApp.shareable` was extended by bolting on, not by redesign | plan agent | Backlog |
| 21. `createMatch.view` has more paths through it than fit in your head | build agent | Backlog |
| 24. Easy to call wrongly without noticing: `holdKey`, `settleKey`, `startApp` and `storeKey` | plan agent | Backlog |

## What was found

### 1. Done differently from the rest of the repo: two ways to work a menu with the gamepad, in `startApp.PAD_KEYS` and `startApp.frame` (blocks this change)

`startApp.PAD_KEYS` and `startApp.frame` in `src/shell.ts`

For the pages, look (it was part of frame) translates gamepad buttons to keys with the PAD_KEYS table and passes them to key(code). For the title, pause and result menus it asks for Pad12 to Pad15 and Pad0 again by hand and calls screens.move and screens.press. The two already differ: B goes back on a page and does nothing in a menu.

**What it costs:** Whoever adds or remaps a gamepad button for the menus must change PAD_KEYS and the separate block in frame, or it works on some screens only.

**For callers:** `if (input.pressed('Pad0')) screens.press();` becomes `for (const [pad, ...codes] of PAD_KEYS) if (input.pressed(pad)) codes.forEach(c => shown.key(c));`

**Suggested fix:** Follow the existing convention.

_Left open in an earlier change and now due, because this code is being changed again._

<sub>aposd/inconsistency · A Philosophy of Software Design (1st ed.), ch. 17</sub>

### 2. A quick reading is not enough to understand `AppState.picks`, `AppState.track` and `startApp.trackAt` (blocks this change)

`AppState.picks`, `AppState.track` and `startApp.trackAt` in `src/app.ts`, `src/shell.ts`

AppState.track is documented as `index of the track being played (tutorial and match)`, but in a match it can also be 10000 plus the server id of a player's track, and so can the entries of picks. The offset is `ONLINE` in ui/matchScreen.ts, and src/modes/match.ts tells the two apart in three ways: `p < ONLINE`, `i < tracks.length` and whether fetched holds the number.

**What it costs:** Whoever uses state.track or game.trackIndex as an index, as `difficultyNow(game)` does, gets a wrong answer for a player's track unless they know to check `fetched` first, as `frame` does by hand when it picks the tune.

**For callers:** `const t = tracks[i] ?? fetched.get(i)!.track` becomes `type Pick = { builtin: number } | { online: number }; const t = trackOf(pick)`

**Suggested fix:** Make it obvious: a named type, an explicit call, a rename.

_Left open in an earlier change and now due, because this code is being changed again._

<sub>aposd/nonobvious-code · A Philosophy of Software Design (1st ed.), §18.2</sub>

### 3. `startApp.finishRace`, `startApp.prepareRace` and `startApp.replace` does something a reader cannot see (blocks this change)

`startApp.finishRace`, `startApp.prepareRace` and `startApp.replace` in `src/shell.ts`

Code branches on error message text defined in online/api.ts: `(e as Error).message !== 'down'` in replace in shell.ts and `e.message === 'bad'` in refusedLine in src/modes/race.ts, where prepare also turns a parse failure into `throw new Error('down')` so callers treat it as a network failure.

**What it costs:** A rename of a failure code in api.ts silently changes shell behaviour (a refused key replacement stops releasing the held key) with no compiler error, and a reader of shell.ts cannot tell which strings exist.

**For callers:** `if ((e as Error).message !== 'down') holdKey(storage(), null);` becomes `if (!(e instanceof ApiError && e.code === 'down')) holdKey(storage(), null);`

**Suggested fix:** Make it obvious: a named type, an explicit call, a rename.

_Left open in an earlier change and now due, because this code is being changed again._

<sub>aposd/nonobvious-code · A Philosophy of Software Design (1st ed.), §18.2</sub>

### 4. Every caller has to deal with the list of views draw asks for to use `Renderer.draw`, `View` and `startApp.frame` (blocks this change)

`Renderer.draw`, `View` and `startApp.frame` in `src/render/renderer.ts`, `src/shell.ts`

draw requires a list of Views, each with a ball and a rectangle on the canvas. Its only caller, frame in src/stage.ts, always passes one view of ball 0 over the whole canvas. A comment in renderer.ts calls it 'split screen ready', and no split screen exists.

**What it costs:** Whoever reads the call in frame has to look up View to see that it means nothing special, and whoever changes scenePass.render must keep viewports and scissors working for a case nobody can start.

**For callers:** `renderer.draw(game, alpha, [{ ball: 0, x: 0, y: 0, w: 1, h: 1 }], run.ghost)` becomes `renderer.draw(game, alpha, run.ghost)`

**Suggested fix:** Give it a sensible default or work it out, so that the common call does not mention it.

_Left open in an earlier change and now due, because this code is being changed again._

<sub>aposd/overexposure · A Philosophy of Software Design (1st ed.), §5.7</sub>

### 5. Every caller has to deal with the saved field reached to use `Save.reached`, `TRACK_COUNT` and `startApp.beginArcade` (blocks this change)

`Save.reached`, `TRACK_COUNT` and `startApp.beginArcade` in `src/save.ts`, `src/shell.ts`

Save.reached is loaded, checked against TRACK_COUNT and raised by reach in src/modes/tutorial.ts, but no screen and no rule ever reads it. TRACK_COUNT and isTrack exist only for this field.

**What it costs:** Whoever changes the number of tutorial tracks or adds a saved field has to keep reached, isTrack and TRACK_COUNT right for a value that changes nothing for the player.

**For callers:** `begin(plain(next)); save.reached = Math.max(save.reached, next.trackIndex); persist();` becomes `begin(plain(next));`

**Suggested fix:** Remove the options nobody sets.

_Left open in an earlier change and now due, because this code is being changed again._

<sub>aposd/overexposure · A Philosophy of Software Design (1st ed.), §5.7</sub>

### 6. The name does not say what it stands for: `Run.level`, `plainRun` and `raceRun` (blocks this change)

`Run.level`, `plainRun` and `raceRun` in `src/run.ts`

Run.level, and the level that plainRun and raceRun take, is a difficulty from 0 to 1 that picks the music, as its comment has to say. Elsewhere a level is a rival's strength from 1 to 5: in newRun of src/modes/match.ts, `level` is the rival and the second argument of plainRun is the other kind. audio.frame calls the same number difficulty.

**What it costs:** A reader of newRun in shell.ts meets LEVELS[matchLevel - 1] and TUNE_LEVEL side by side and must open run.ts to learn that the level given to plainRun has nothing to do with the rival.

**For callers:** `audio.frame(game, T, run.level)` becomes `audio.frame(game, T, run.difficulty)`

**Suggested fix:** Rename it to say what it is, precisely enough to form a picture.

_Left open in an earlier change and now due, because this code is being changed again._

<sub>aposd/vague-name · A Philosophy of Software Design (1st ed.), §14.3</sub>

<details><summary>10 smaller notes</summary>

### 7. Several places each have to know a match is three rounds, and nothing says so: `createMatchScreen`, `startApp.hudLabel`, `startApp.viewFor` and `transition` (note)

`createMatchScreen`, `startApp.hudLabel`, `startApp.viewFor` and `transition` in `src/app.ts`, `src/shell.ts`, `src/ui/matchScreen.ts`

That a match has three rounds is written as bare numbers in `transition` (`a.tracks.length !== 3`, `s.round < 2`), in src/modes/match.ts (`of 3` in the label and the round result, `s.round < 2` for the button), in shell.ts (`[0, 1, 2]` for ?mode=match) and in matchScreen.ts (`picks.length < 3` in several places, `Round 1 of 3`).

**What it costs:** Whoever makes a match best of five has to find about a dozen 3s and 2s in three files; `transition` would refuse five picks silently, and the button would still say `See the result` after round three.

**For callers:** `if (a.type !== 'picks' || a.tracks.length !== 3) return s;` becomes `if (a.type !== 'picks' || a.tracks.length !== ROUNDS) return s; // ROUNDS exported by app.ts`

**Suggested fix:** Give the decision one owner, whose interface does not mention it, used by all of them.

<sub>aposd/back-door-leakage · A Philosophy of Software Design (1st ed.), §5.2</sub>

### 8. Several places each have to know where the match result screen leads, and nothing says so: `startApp.viewFor` and `transition` (note)

`startApp.viewFor` and `transition` in `src/app.ts`, `src/shell.ts`

runHome owns the way back from the pause menu and from a race result, and homeLabel in src/ui/menus.ts words it. The match result still goes around both: transition returns initialApp() for its 'continue', and view in src/modes/match.ts writes the label 'Back to the title' by hand.

**What it costs:** Whoever sends the match result back to the match set-up changes transition and must also find the label in viewFor, or the button promises the title and goes elsewhere.

**For callers:** `{ ...go, label: 'Back to the title' }` becomes `{ ...go, label: homeLabel() }`

**Suggested fix:** Give the decision one owner, whose interface does not mention it, used by all of them.

<sub>aposd/back-door-leakage · A Philosophy of Software Design (1st ed.), §5.2</sub>

### 9. Several places each have to know which tune a tune number means, and nothing says so: `D`, `TUNE_NAMES`, `createAudio.preview`, `startApp.TUNE_LEVEL` and 1 more (note)

`D`, `TUNE_NAMES`, `createAudio.preview`, `startApp.TUNE_LEVEL` and 1 more in `src/audio/audio.ts`, `src/audio/tunes.ts`, `src/shell.ts`, `src/tracks/judge.ts`, `src/ui/addTrack.ts`

A track stores its tune as 0, 1 or 2. `preview` turns that into a tune with its own list `[EASY, MEDIUM, HARD]`, while TUNE_LEVEL, now in src/run.ts and used by modes/match.ts and modes/race.ts, turns the number into a made-up difficulty (0.17, 0.5, 0.83), passed on as Run.level, so that `tuneFor` and `bandOf` turn it back into a tune. addTrack.ts holds the same order again as a list of names. TUNE_LEVEL is also a copy of D in tracks/judge.ts, the same three numbers for the middle of each band.

**What it costs:** Whoever adds a fourth tune for makers to choose cannot do it through `frame` at all, because a difficulty has only three bands, and whoever reorders the tunes or moves a band limit has to keep preview, shell and the name list matching by hand, or a maker hears one tune and gets another.

**For callers:** `audio.frame(game, T, TUNE_LEVEL[race?.load.tune ?? 0])` becomes `audio.frame(game, T, tune) // TUNES in tunes.ts is indexed by the tune number; the tutorial passes tuneFor(difficulty)`

**Suggested fix:** Give the decision one owner, whose interface does not mention it, used by all of them.

<sub>aposd/back-door-leakage · A Philosophy of Software Design (1st ed.), §5.2</sub>

### 10. Several places each have to know the address of a challenge link, and nothing says so: `createMineScreen.copy`, `parseParams` and `startApp.copyChallenge` (note)

`createMineScreen.copy`, `parseParams` and `startApp.copyChallenge` in `src/params.ts`, `src/shell.ts`, `src/ui/mineScreen.ts`

mineScreen.copy and copyChallenge, now in src/modes/race.ts, each build the link as origin, path, `?t=` and `&by=`, and params.ts::parseParams reads `t` and `by` back. No function owns the form of the link; both writers also repeat the clipboard call with its fallback.

**What it costs:** Whoever changes what a challenge link carries must edit both writers and the reader, and links made on the one that was missed stop working as challenges.

**For callers:** ``${location.origin}${location.pathname}?t=${t.id}&by=${data!.player}`` becomes `challengeUrl(location, t.id, data!.player)`

**Suggested fix:** Give the decision one owner, whose interface does not mention it, used by all of them.

<sub>aposd/back-door-leakage · A Philosophy of Software Design (1st ed.), §5.2</sub>

### 11. Several places each have to know how many rivals and tracks there are, and nothing says so: `DEFAULTS`, `LEVELS`, `RIVALS`, `TRACK_COUNT` and 2 more (note)

`DEFAULTS`, `LEVELS`, `RIVALS`, `TRACK_COUNT` and 2 more in `src/rivals.ts`, `src/save.ts`, `src/sim/driver.ts`, `src/ui/matchScreen.ts`

save.ts writes down for itself that there are five rivals (five pairs in DEFAULTS.vs, `<= 5`, `r.vs.length === 5`) and twelve tracks (`TRACK_COUNT = 12`), while the lists are RIVALS in rivals.ts, LEVELS in sim/driver.ts and TRACKS in tracks/index.ts. The match screen has the five once more, in `(n + 4) % 5 + 1`. Nothing links them.

**What it costs:** Whoever adds a sixth rival to RIVALS and LEVELS gets a build that compiles, but the match screen never offers the new rival, `save.vs[matchLevel - 1][w]++` in shell.ts throws at the end of a match reached through the `Next rival` button, and raising the 5 in `loadSave` without a conversion throws away every stored record.

**For callers:** `r.vs.length === 5 && ...` becomes `DEFAULTS.vs = RIVALS.map(() => [0, 0]); loadSave keeps the stored pairs and fills in the missing ones`

**Suggested fix:** Give the decision one owner, whose interface does not mention it, used by all of them.

<sub>aposd/back-door-leakage · A Philosophy of Software Design (1st ed.), §5.2</sub>

### 12. Several places each have to know the server's rules for makers, written again on the page, and nothing says so: `LIMITS`, `RULES`, `createMineScreen.render`, `createMineScreen.renderPanel` and 5 more (note)

`LIMITS`, `RULES`, `createMineScreen.render`, `createMineScreen.renderPanel` and 5 more in `src/server/limits.ts`, `src/server/mine.ts`, `src/shell.ts`, `src/ui/mineScreen.ts`

mineScreen.ts repeats the 25 players, 10 votes and 3.5 stars of server/mine.ts::EARN, and the 20 private places, the 100 best and the 6 months of LIMITS. Only the number of public places comes from the server.

**What it costs:** Whoever changes privateTracks, keepMonths or EARN on the server ships a page that still promises the old numbers: makers read 'of 20' on a shelf that holds 10, or see three ticked goals and get no extra place.

**For callers:** `h('span', '', `PRIVATE · ${priv.length} of 20`)` becomes `h('span', '', `PRIVATE · ${priv.length} of ${data.rules.privatePlaces}`)`

**Suggested fix:** Give the decision one owner, whose interface does not mention it, used by all of them.

<sub>aposd/back-door-leakage · A Philosophy of Software Design (1st ed.), §5.2</sub>

### 14. Several places each have to know When a track has been tested enough to publish, and nothing says so: `createMineScreen.renderPanel`, `mineOf`, `mineRoutes` and `startApp.finishRace` (note)

`createMineScreen.renderPanel`, `mineOf`, `mineRoutes` and `startApp.finishRace` in `src/server/mine.ts`, `src/shell.ts`, `src/ui/mineScreen.ts`

The rule 'a quarter of the rows, or all of them if the test drivers were overruled' is worked out in mineOf (canPublish), in the publish route's SQL (tested and finished) and in the band route's SQL, and once more on the page in online/format.ts::testLine, which ended in src/modes/race.ts calls. The page's copy has both halves of the rule and renderPanel uses the server's canPublish, but the quarter is still repeated in the words of mineScreen.ts and addTrack.ts.

**What it costs:** Whoever changes the share to drive must edit five expressions in two languages and three files; one missed gives the maker a PUBLISH button that the server refuses, or the reverse.

**For callers:** `test_rows * 4 >= t.rows  /  r.rows * 4 >= t.rows  /  Math.ceil(t.rows / 4)` becomes `the server sends rowsToPublish with the track; the routes and the page compare with that`

**Suggested fix:** Give the decision one owner, whose interface does not mention it, used by all of them.

<sub>aposd/back-door-leakage · A Philosophy of Software Design (1st ed.), §5.2</sub>

### 19. `startApp.dispatch`, `startApp.finishRace` and `startApp.shareable` was extended by bolting on, not by redesign (note)

`startApp.dispatch`, `startApp.finishRace` and `startApp.shareable` in `src/shell.ts`

Racing a private test track is still handled by separate `r.load.private` checks, now all in src/modes/race.ts: a special branch and early return in the submit callback of ended, a guard in tell, a flag in the race_end event, a condition in shareable, and one in publicTrack. The shell no longer has one.

**What it costs:** Each new race feature must remember to ask whether it applies to private tests, and the race-result flow can no longer be described without 'except on a private track' at several points.

**Suggested fix:** Refactor first, so the design is what it would have been with this feature known from the start, then add the feature.

<sub>aposd/tactical-patch · A Philosophy of Software Design (1st ed.), ch. 3 and §16.1</sub>

### 21. `createMatch.view` has more paths through it than fit in your head (note)

`createMatch.view` in `src/modes/match.ts`

view holds two unrelated screens in one function. The match result depends on the winner, whether there is a next rival and whether total time decided; the round result depends on who took the round, whether either ball did not finish and whether a round is left.

**What it costs:** Whoever changes the round result has to check first that the match result's w, next and again play no part in it, and the other way round.

**For callers:** `view(s) // if (s.screen === 'matchResult') { ... } ...` becomes `view: s => (s.screen === 'matchResult' ? resultView() : roundView(s))`

**Suggested fix:** Extract the cohesive parts into well-named functions that can each be understood alone.

<sub>ctfiyh/cyclomatic-complexity · Code That Fits in Your Head, §7.1.2</sub>

### 24. Easy to call wrongly without noticing: `holdKey`, `settleKey`, `startApp` and `storeKey` (note)

`holdKey`, `settleKey`, `startApp` and `storeKey` in `src/online/identity.ts`, `src/shell.ts`

Replacing a key takes holdKey(next), the server call, holdKey(null) if the server said no but not if it was unreachable, storeKey, and holdKey(null) only if that worked. identity.ts offers the steps and owns the recovery (settleKey), but the order lives in the replace callback inside startApp, where no test reaches it.

**What it costs:** Whoever edits that callback, or adds a second place that replaces a key, can drop or reorder a step and still have it run; the player then loses the only copy of the key the server knows, and their tracks with it.

**For callers:** `holdKey(s, next); await api.replaceKey(next); storeKey(s, next); holdKey(s, null)` becomes `await replaceKey(storage(), next, api.replaceKey)`

**Suggested fix:** Change the interface so that the wrong call cannot be written: named or required arguments, distinct types, one call instead of a sequence.

<sub>ctfiyh/poka-yoke · Code That Fits in Your Head, §8.1.1 and §8.1.2</sub>

</details>

## The other 8 notes

In full in [report-full.md](report-full.md).

- `src/shell.ts`: 6 notes
- `src/ui/hud.ts`: 2 notes

## Still open elsewhere

Left open by earlier runs and not checked again in this one. They do not affect the verdict above.

### `docs/design/shell.md`

- **Blocking:** Only one design was considered for `Stage`. Sketch a second, materially different interface and record why the chosen one is better for callers. ([details](findings/6b34dc80e9d8.json), last checked 2026-12-22)

In full in [report-full.md](report-full.md):

- The architecture as a whole: 10 notes
- `src/sim/game.ts`: 10 notes
- `src/ui/mineScreen.ts`: 7 notes
- `src/tracks/playable.ts`: 6 notes
- `src/ui/matchScreen.ts`: 6 notes
- `src/gen/generate.ts`: 5 notes
- `src/tracks/judge.ts`: 5 notes
- `src/server/tracks.ts`: 5 notes
- `src/render/renderer.ts`: 5 notes
- `src/sim/ball.ts`: 5 notes
- `src/sim/driver.ts`: 5 notes
- `src/sim/types.ts`: 4 notes
- `src/online/analytics.ts`: 4 notes
- `src/server/mine.ts`: 4 notes
- `src/ui/addTrack.ts`: 3 notes
- `src/gen/check.ts`: 3 notes
- `src/online/api.ts`: 3 notes
- `src/server/app.ts`: 3 notes
- `src/server/cleanup.ts`: 3 notes
- `src/ui/tracksScreen.ts`: 3 notes
- `src/sim/replay.ts`: 3 notes
- `src/render/feedback.ts`: 3 notes
- `src/server/testkit.ts`: 3 notes
- `src/sim/testkit.ts`: 3 notes
- `src/ui/keyBox.ts`: 3 notes
- `src/server/results.ts`: 2 notes
- `src/ui/nameBox.ts`: 2 notes
- `src/server/limits.ts`: 2 notes
- `src/server/snapshot.ts`: 2 notes
- `src/server/stats.ts`: 2 notes
- `src/gen/levels.ts`: 2 notes
- `src/sim/collide.ts`: 2 notes
- `src/audio/music.ts`: 2 notes
- `src/input/input.ts`: 2 notes
- 1 note each: `src/online/trackFile.ts`, `src/tracks/generated.ts`, `src/online/identity.ts`, `src/online/names.ts`, `src/online/stats.ts`, `src/server/db.ts`, `src/server/worker.ts`, `src/server/main.ts`, `src/server/votes.ts`, `src/ui/trackLists.ts`, `src/tracks/builtin.ts`, `src/render/gates.ts`, `src/audio/audio.ts`, `src/sim/track.ts`, `src/sim/tuning.ts`, `src/tracks/proof.ts`, `src/audio/tunes.ts`, `src/audio/sfx.ts`, `src/tracks/index.ts`, `src/gen/pieces.ts`, `src/online/challenge.ts`, `src/params.ts`, `src/tracks/slice.ts`, `src/ui/celebrate.ts`, `src/ui/screens.ts`, `docs/design/shell.md`, `src/render/world.ts`, `src/app.ts`, `src/server/players.ts`, `src/ui/hud.ts`, `src/tracks/endurance.ts`

## No longer a problem

- `createRace.prepare` now treats when the missing-ghost hint is shown differently, and nobody said so (`createRace.prepare`): The call that prepare gives now asks ghostShown(), which src/stage.ts answers from the run on screen in any mode, the same condition as before the split. A test in src/shellRace.test.ts covers a late answer beside a ghost and during the tutorial.

<sub>tsubo 3.1.1 · rule packs: aposd 1.4.1+afc83b75, cleanarch 1.0.0+fd6a2a7d, ctfiyh 1.2.1+303d5e51, slips 0.1.1+84fa46af · model: claude-opus-5-6 · 2026-12-22T17:44:10Z</sub>
