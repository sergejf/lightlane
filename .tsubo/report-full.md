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
| 13. Several places each have to know what a race report may contain, and nothing says so: `LIMITS.reportFalls`, `startApp.finishRace`, `startApp.frame` and `statsRoutes` | plan agent | Backlog |
| 14. Several places each have to know When a track has been tested enough to publish, and nothing says so: `createMineScreen.renderPanel`, `mineOf`, `mineRoutes` and `startApp.finishRace` | plan agent | Backlog |
| 15. Several places each have to know how many jumps a ball can hold and a checkpoint gives, and nothing says so: `createHud`, `jumpWarning`, `startApp` and `stepGame` | plan agent | Backlog |
| 16. Several places each have to know how long the celebration banner stays, and nothing says so: `celebrate` and `startApp.finishRace` | plan agent | Backlog |
| 17. Several places each have to know how many jumps a player gets at a checkpoint, and nothing says so: `jumpWarning`, `startApp.frame` and `stepGame` | plan agent | Backlog |
| 18. Several places each have to know the order of the buttons on the title and pause screens, and nothing says so: `startApp.settings`, `startApp.showCredits` and `startApp.viewFor` | plan agent | Backlog |
| 19. `startApp.dispatch`, `startApp.finishRace` and `startApp.shareable` was extended by bolting on, not by redesign | plan agent | Backlog |
| 20. `startApp` juggles more things at once than a reader can track | build agent | Backlog |
| 21. `createMatch.view` has more paths through it than fit in your head | build agent | Backlog |
| 22. `startApp` does not fit on one screen | build agent | Backlog |
| 23. A comment on `Race.rows` says what a name or a type could say | build agent | Backlog |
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

<details><summary>18 smaller notes</summary>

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

### 13. Several places each have to know what a race report may contain, and nothing says so: `LIMITS.reportFalls`, `startApp.finishRace`, `startApp.frame` and `statsRoutes` (note)

`LIMITS.reportFalls`, `startApp.finishRace`, `startApp.frame` and `statsRoutes` in `src/server/limits.ts`, `src/server/stats.ts`, `src/shell.ts`

raceRun in src/run.ts stops collecting falls at its own MOST_FALLS = 40 and clamps each fall to 0..the track's rows, and ended in src/modes/race.ts clamps the rows the same way. These are the server's conditions for a report (`reportFalls: 40` in limits.ts, `rowIn` in stats.ts). The comment on MOST_FALLS mentions the server, but the number is still a copy and nothing in limits.ts or stats.ts points back.

**What it costs:** Whoever lowers `reportFalls` on the server makes every race with more falls than that be refused as 'bad', and because `api.report` ignores failures those races just disappear from the makers' statistics.

**For callers:** `if (race.falls.length < 40 && ...) race.falls.push(Math.max(0, Math.min(race.rows, ...)))` becomes `if (race.falls.length < REPORT_FALLS && ...) ... // one constant, imported by the client and by limits.ts`

**Suggested fix:** Give the decision one owner, whose interface does not mention it, used by all of them.

<sub>aposd/back-door-leakage · A Philosophy of Software Design (1st ed.), §5.2</sub>

### 14. Several places each have to know When a track has been tested enough to publish, and nothing says so: `createMineScreen.renderPanel`, `mineOf`, `mineRoutes` and `startApp.finishRace` (note)

`createMineScreen.renderPanel`, `mineOf`, `mineRoutes` and `startApp.finishRace` in `src/server/mine.ts`, `src/shell.ts`, `src/ui/mineScreen.ts`

The rule 'a quarter of the rows, or all of them if the test drivers were overruled' is worked out in mineOf (canPublish), in the publish route's SQL (tested and finished) and in the band route's SQL, and once more on the page in online/format.ts::testLine, which ended in src/modes/race.ts calls. The page's copy has both halves of the rule and renderPanel uses the server's canPublish, but the quarter is still repeated in the words of mineScreen.ts and addTrack.ts.

**What it costs:** Whoever changes the share to drive must edit five expressions in two languages and three files; one missed gives the maker a PUBLISH button that the server refuses, or the reverse.

**For callers:** `test_rows * 4 >= t.rows  /  r.rows * 4 >= t.rows  /  Math.ceil(t.rows / 4)` becomes `the server sends rowsToPublish with the track; the routes and the page compare with that`

**Suggested fix:** Give the decision one owner, whose interface does not mention it, used by all of them.

<sub>aposd/back-door-leakage · A Philosophy of Software Design (1st ed.), §5.2</sub>

### 15. Several places each have to know how many jumps a ball can hold and a checkpoint gives, and nothing says so: `createHud`, `jumpWarning`, `startApp` and `stepGame` (note)

`createHud`, `jumpWarning`, `startApp` and `stepGame` in `src/shell.ts`, `src/sim/game.ts`, `src/ui/hud.ts`

sim/game.ts::stepGame gives 2 jumps at a checkpoint and holds at most 9, as bare numbers. hud.ts::jumpWarning says '2 more at the next checkpoint', createHud draws 9 pips, and the hint in src/stage.ts::play says '+2 jumps'.

**What it costs:** Whoever changes the jumps in the simulation must find the two sentences and the row of pips, or the screen promises jumps the game does not give.

**For callers:** ``No jumps left: 2 more at the next checkpoint`` becomes ``No jumps left: ${CHECKPOINT_JUMPS} more at the next checkpoint``

**Suggested fix:** Give the decision one owner, whose interface does not mention it, used by all of them.

<sub>aposd/back-door-leakage · A Philosophy of Software Design (1st ed.), §5.2</sub>

### 16. Several places each have to know how long the celebration banner stays, and nothing says so: `celebrate` and `startApp.finishRace` (note)

`celebrate` and `startApp.finishRace` in `src/shell.ts`, `src/ui/celebrate.ts`

celebrated in src/modes/race.ts waits a bare 2400 ms, in two places, before it asks for a name or a vote, after the banner has 'had its moment'. How long the banner stays is decided inside celebrate: 4200, 3000 or 2000 ms by kind. The two already disagree: the name box opens over a top 10 banner that still has 600 ms to go.

**What it costs:** Whoever makes a banner stay longer in celebrate must also find the two 2400s in finishRace, or the name box and the vote box open on top of it.

**For callers:** `celebrate(ui, kind, reducedNow()); ... setTimeout(ask, 2400)` becomes `celebrate(ui, kind, reducedNow()).then(ask)`

**Suggested fix:** Give the decision one owner, whose interface does not mention it, used by all of them.

<sub>aposd/back-door-leakage · A Philosophy of Software Design (1st ed.), §5.2</sub>

### 17. Several places each have to know how many jumps a player gets at a checkpoint, and nothing says so: `jumpWarning`, `startApp.frame` and `stepGame` (note)

`jumpWarning`, `startApp.frame` and `stepGame` in `src/shell.ts`, `src/sim/game.ts`, `src/ui/hud.ts`

stepGame adds 2 jumps at a checkpoint as a bare number. hud.ts repeats it in words: jumpWarning promises '2 more at the next checkpoint', and play in src/stage.ts writes '+2 jumps' in the checkpoint hint.

**What it costs:** Whoever gives three jumps at a checkpoint changes stepGame and gets a HUD and a hint that still promise 2, and hud.test.ts, which pins the old sentence, stays green.

**For callers:** `Array.from({ length: 9 }, ...)` becomes `Array.from({ length: MOST_JUMPS }, ...)  // exported by src/sim`

**Suggested fix:** Give the decision one owner, whose interface does not mention it, used by all of them.

<sub>aposd/back-door-leakage · A Philosophy of Software Design (1st ed.), §5.2</sub>

### 18. Several places each have to know the order of the buttons on the title and pause screens, and nothing says so: `startApp.settings`, `startApp.showCredits` and `startApp.viewFor` (note)

`startApp.settings`, `startApp.showCredits` and `startApp.viewFor` in `src/shell.ts`

Which button gets the focus is a position in the list that title() builds, now in src/ui/menus.ts. showCredits writes the position of Credits as a bare 8, and settings is told by hand how many buttons come before it: settings(4) on the title, settings(1) in the pause menu.

**What it costs:** Whoever adds a button to the title screen, or a chip to settings, must also correct the 8 and the 4, or pressing a setting or closing the credits puts the focus on another button.

**For callers:** `screens.show({ ...view, focus: 8 })` becomes `screens.show({ ...view, focus: 'Credits' })`

**Suggested fix:** Give the decision one owner, whose interface does not mention it, used by all of them.

<sub>aposd/back-door-leakage · A Philosophy of Software Design (1st ed.), §5.2</sub>

### 19. `startApp.dispatch`, `startApp.finishRace` and `startApp.shareable` was extended by bolting on, not by redesign (note)

`startApp.dispatch`, `startApp.finishRace` and `startApp.shareable` in `src/shell.ts`

Racing a private test track is still handled by separate `r.load.private` checks, now all in src/modes/race.ts: a special branch and early return in the submit callback of ended, a guard in tell, a flag in the race_end event, a condition in shareable, and one in publicTrack. The shell no longer has one.

**What it costs:** Each new race feature must remember to ask whether it applies to private tests, and the race-result flow can no longer be described without 'except on a private track' at several points.

**Suggested fix:** Refactor first, so the design is what it would have been with this feature known from the start, then add the feature.

<sub>aposd/tactical-patch · A Philosophy of Software Design (1st ed.), ch. 3 and §16.1</sub>

### 20. `startApp` juggles more things at once than a reader can track (note)

`startApp` in `src/shell.ts`

startApp holds 34 parameters and locals, down from 58. Only state and key still change, but all 34 share one scope for the life of the page. random, key and whoIs serve only the player's key; menus, tracksScreen and mineScreen are built before state, stage, cheer and race, which they reach through closures.

**What it costs:** Whoever adds a page or a part has to know which of the names declared further down may already be used while startApp is still running, and which only later from a callback.

**Suggested fix:** Extract a stretch that uses its own few variables.

<sub>ctfiyh/count-the-variables · Code That Fits in Your Head, §7.2.1 and §7.2.7</sub>

### 21. `createMatch.view` has more paths through it than fit in your head (note)

`createMatch.view` in `src/modes/match.ts`

view holds two unrelated screens in one function. The match result depends on the winner, whether there is a next rival and whether total time decided; the round result depends on who took the round, whether either ball did not finish and whether a round is left.

**What it costs:** Whoever changes the round result has to check first that the match result's w, next and again play no part in it, and the other way round.

**For callers:** `view(s) // if (s.screen === 'matchResult') { ... } ...` becomes `view: s => (s.screen === 'matchResult' ? resultView() : roundView(s))`

**Suggested fix:** Extract the cohesive parts into well-named functions that can each be understood alone.

<sub>ctfiyh/cyclomatic-complexity · Code That Fits in Your Head, §7.1.2</sub>

### 22. `startApp` does not fit on one screen (note)

`startApp` in `src/shell.ts`

startApp is 187 lines, down from 505. Beside wiring the parts together it still holds the replacement of the player's key, the three pages, dispatch, the keys outside a run with the gamepad table, and the address switches.

**What it costs:** Whoever changes one of these, for example how a key is replaced or what a gamepad button does, scrolls through the others to find it and to see what it shares with them.

**Suggested fix:** Extract the parts that have a clear description of their own.

<sub>ctfiyh/eighty-twenty-four · Code That Fits in Your Head, §7.1.3</sub>

### 23. A comment on `Race.rows` says what a name or a type could say (note)

`Race.rows` in `src/shell.ts`

The Race field, now in src/modes/race.ts, is declared `rows: number; // rows = the track's length`, and code then compares it with result rows reached, as in `r.best.rows >= r.rows`, where the same word means two different things.

**What it costs:** Readers of finishRace, copyChallenge and brag must keep checking which 'rows' is the track length and which is the distance reached, which makes a wrong comparison easy to write.

**For callers:** `r.best.rows >= r.rows` becomes `r.best.rows >= r.length`

**Suggested fix:** Express it in the type or the name, then remove the comment.

<sub>ctfiyh/hierarchy-of-communication · Code That Fits in Your Head, §8.1.4 and §8.1.7</sub>

### 24. Easy to call wrongly without noticing: `holdKey`, `settleKey`, `startApp` and `storeKey` (note)

`holdKey`, `settleKey`, `startApp` and `storeKey` in `src/online/identity.ts`, `src/shell.ts`

Replacing a key takes holdKey(next), the server call, holdKey(null) if the server said no but not if it was unreachable, storeKey, and holdKey(null) only if that worked. identity.ts offers the steps and owns the recovery (settleKey), but the order lives in the replace callback inside startApp, where no test reaches it.

**What it costs:** Whoever edits that callback, or adds a second place that replaces a key, can drop or reorder a step and still have it run; the player then loses the only copy of the key the server knows, and their tracks with it.

**For callers:** `holdKey(s, next); await api.replaceKey(next); storeKey(s, next); holdKey(s, null)` becomes `await replaceKey(storage(), next, api.replaceKey)`

**Suggested fix:** Change the interface so that the wrong call cannot be written: named or required arguments, distinct types, one call instead of a sequence.

<sub>ctfiyh/poka-yoke · Code That Fits in Your Head, §8.1.1 and §8.1.2</sub>

</details>

## Still open elsewhere

Left open by earlier runs and not checked again in this one. They do not affect the verdict above.

### `docs/design/shell.md`

- **Blocking:** Only one design was considered for `Stage`. Sketch a second, materially different interface and record why the chosen one is better for callers. ([details](findings/6b34dc80e9d8.json), last checked 2026-12-22)
- `ModePlay` would let callers use it wrongly. Change the interface so the invalid use cannot be expressed: required constructor arguments, distinct types, one call instead of a sequence. ([details](findings/97bed153d807.json), last checked 2026-12-22)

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
- Several places each have to know the server's limits on a maker's tracks, and nothing says so: `LIMITS`, `RULES`, `createMineScreen.render`, `createMineScreen.warning` and 2 more. Give the decision one owner, whose interface does not mention it, used by all of them. ([details](findings/1b4431d81130.json), last checked 2026-12-22)
- Done differently from the rest of the repo: how a request under way is told from one that failed, in `createMineScreen.loadBoard`, `createMineScreen.loadStats` and `createTracksScreen.loadBoard`. Follow the existing convention. ([details](findings/c9520da9e187.json), last checked 2026-12-22)
- `createMineScreen` juggles more things at once than a reader can track. Group values that belong together into one named type. ([details](findings/d091336805b3.json), last checked 2026-12-22)
- `createMineScreen.renderPanel` has more paths through it than fit in your head. Extract the cohesive parts into well-named functions that can each be understood alone. ([details](findings/df469cc6b900.json), last checked 2026-12-22)
- `createMineScreen` does not fit on one screen. Extract the parts that have a clear description of their own. ([details](findings/a838920273b2.json), last checked 2026-12-22)
- `createMineScreen.renderPanel` does not fit on one screen. Extract the parts that have a clear description of their own. ([details](findings/9dae7c06b7bf.json), last checked 2026-12-22)

### `src/online/identity.ts`

- Several places each have to know what a player's key looks like, and nothing says so: `src/online/identity.ts::KEY`, `src/online/keyText.ts::KEY` and `src/server/players.ts::KEY`. Give the decision one owner, whose interface does not mention it, used by all of them. ([details](findings/9c2df95f9215.json), last checked 2026-12-22)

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

### `src/audio/audio.ts`

- `createAudio` does not say what it promises. Write the interface comment a caller needs: what it does, what each argument and result means, side effects and errors. ([details](findings/4f66e48883d9.json), last checked 2026-12-22)

### `src/audio/music.ts`

- `createMusic` does not say what it promises. Write the interface comment a caller needs: what it does, what each argument and result means, side effects and errors. ([details](findings/544d61a391b5.json), last checked 2026-12-22)
- `createMusic.schedule` has more paths through it than fit in your head. Replace branching with data: a lookup table or a polymorphic type. ([details](findings/3f9ee234b259.json), last checked 2026-12-22)

### `src/input/input.ts`

- `createInput` does not say what it promises. Write the interface comment a caller needs: what it does, what each argument and result means, side effects and errors. ([details](findings/7a679a2ba51e.json), last checked 2026-12-22)
- Almost nothing is hidden by `releaseAll`. Fold it into the module it serves. ([details](findings/5d7255d160bf.json), last checked 2026-12-22)

### `src/render/renderer.ts`

- `createRenderer` does not say what it promises. Write the interface comment a caller needs: what it does, what each argument and result means, side effects and errors. ([details](findings/2cd4a9220bc7.json), last checked 2026-12-22)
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

### `src/app.ts`

- A comment on `AppState.mode` says what a name or a type could say. Express it in the type or the name, then remove the comment. ([details](findings/dd85dbfe1341.json), last checked 2026-12-22)

### `src/server/players.ts`

- `keyOf`, `mineRoutes`, `needPlayer` and `playerRoutes` checks its input but keeps passing the unchecked form on. Parse once at the boundary into a type that can only hold valid values, and pass that on. ([details](findings/6a395f44a064.json), last checked 2026-12-22)

### `src/ui/hud.ts`

- `createHud.update` makes decisions in a place that is hard to test. Move the decision into a function that takes values and returns what to show or do, and leave only the drawing or sending behind. ([details](findings/aed198b31a1a.json), last checked 2026-12-22)

### `src/tracks/endurance.ts`

- `CHECK_EVERY`, `ENDURANCE`, `pace` and `src/tracks/judge.ts`: far more is brought in than is used. Move the value or function to a file about the subject it belongs to. ([details](findings/d304a09c7515.json), last checked 2026-12-22)

## No longer a problem

- `createRace.prepare` now treats when the missing-ghost hint is shown differently, and nobody said so (`createRace.prepare`): The call that prepare gives now asks ghostShown(), which src/stage.ts answers from the run on screen in any mode, the same condition as before the split. A test in src/shellRace.test.ts covers a late answer beside a ghost and during the tutorial.

<sub>tsubo 3.1.1 · rule packs: aposd 1.4.1+afc83b75, cleanarch 1.0.0+fd6a2a7d, ctfiyh 1.2.1+303d5e51, slips 0.1.1+84fa46af · model: claude-opus-5-6 · 2026-12-22T17:44:10Z</sub>
