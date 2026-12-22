# Tsubo: 23 problems to fix first, 126 smaller notes

**Verdict: revise** (there are problems worth fixing first; an audit holds nothing up).
**Your part:** nothing. Every open item has an owner.
Reviewed 85 files in audit mode. Tests: green.
Still open from earlier runs, not checked again in this one: 10 architecture concerns, 1 smaller note, listed further down.

## What happens next

| Action | Who | When |
|---|---|---|
| Give the decision one owner: a single module whose interface does not mention it, used by both (`src/app.ts` and `src/shell.ts`) | build agent | First |
| Give the decision one owner: a single module whose interface does not mention it, used by both (`src/app.ts` and `src/sim/game.ts`) | build agent | First |
| Give the decision one owner: a single module whose interface does not mention it, used by both (`src/gen/check.ts` and `src/server/mine.ts`) | build agent | First |
| Give the decision one owner: a single module whose interface does not mention it, used by both (`src/gen/check.ts` and `src/tracks/judge.slow.ts`) | build agent | First |
| Give the decision one owner: a single module whose interface does not mention it, used by both (`src/server/mine.ts` and `src/tracks/judge.slow.ts`) | build agent | First |
| Give the decision one owner: a single module whose interface does not mention it, used by both (`src/shell.ts` and `src/sim/game.ts`) | build agent | First |
| Give the decision one owner: a single module whose interface does not mention it, used by both (`startApp.dispatch` and `startApp.viewFor`) | build agent | First |
| Give the decision one owner: a single module whose interface does not mention it, used by both (`src/sim/ball.ts` and `src/sim/game.ts`) | build agent | First |
| Give the decision one owner: a single module whose interface does not mention it, used by both (`respawnSpot` and `stepBall`) | build agent | First |
| Give the decision one owner: a single module whose interface does not mention it, used by both (`src/sim/driver.ts` and `src/sim/game.ts`) | build agent | First |
| Give the decision one owner: a single module whose interface does not mention it, used by both (`src/sim/game.ts` and `src/tracks/proof.ts`) | build agent | First |
| Give the decision one owner: a single module whose interface does not mention it, used by both (`src/sim/game.ts` and `src/ui/hud.ts`) | build agent | First |
| Give the decision one owner: a single module whose interface does not mention it, used by both (`expertRace` and `runBots`) | build agent | First |
| Give the decision one owner: a single module whose interface does not mention it, used by both (`src/ui/addTrack.ts` and `src/ui/nameBox.ts`) | build agent | First |
| Give the decision one owner: a single module whose interface does not mention it, used by both (`src/ui/matchScreen.ts` and `src/ui/tracksScreen.ts`) | build agent | First |
| Give the decision one owner: a single module whose interface does not mention it, used by both (`src/ui/mineScreen.ts` and `src/ui/tracksScreen.ts`) | build agent | First |
| Move the special case up into the code that owns that use case (`build`) | build agent | First |
| Redesign so the special case is an ordinary instance of the general mechanism (a rule table, a strategy, a parameter) (`levelAt`) | build agent | First |
| Redesign so the special case is an ordinary instance of the general mechanism (a rule table, a strategy, a parameter) (`createRenderer.handle`) | build agent | First |
| Move the special case up into the code that owns that use case (`startApp.frame`) | build agent | First |
| Redesign so the special case is an ordinary instance of the general mechanism (a rule table, a strategy, a parameter) (`isStranded`) | build agent | First |
| Redesign so the special case is an ordinary instance of the general mechanism (a rule table, a strategy, a parameter) (`stepGame`) | build agent | First |
| Move the special case up into the code that owns that use case (`createScreens.show`) | build agent | First |
| Give the decision one owner, whose interface does not mention it, used by all of them (`createMatchScreen`, `startApp.hudLabel`, `startApp.viewFor` and `transition`) | plan agent | Backlog |
| Give the decision one owner, whose interface does not mention it, used by all of them (`D`, `TUNE_NAMES`, `createAudio.preview`, `startApp.TUNE_LEVEL` and 1 more) | plan agent | Backlog |
| Give the decision one owner, whose interface does not mention it, used by all of them (`hazard` and `hazardous`) | plan agent | Backlog |
| Give the decision one owner, whose interface does not mention it, used by all of them (`open`, `reachable` and `solid`) | plan agent | Backlog |
| Give the decision one owner, whose interface does not mention it, used by all of them (`build.has`, `generated`, `src/online/trackFile.ts::TILES` and `src/sim/track.ts::TILES`) | plan agent | Backlog |
| Give the decision one owner, whose interface does not mention it, used by all of them (`generated` and `unitRows`) | plan agent | Backlog |
| Give the decision one owner, whose interface does not mention it, used by all of them (`Code`, `FAILS`, `Fail`, `Posted` and 7 more) | plan agent | Backlog |
| Give the decision one owner, whose interface does not mention it, used by all of them (`src/online/identity.ts::KEY`, `src/online/keyText.ts::KEY` and `src/server/players.ts::KEY`) | plan agent | Backlog |
| Give the decision one owner, whose interface does not mention it, used by all of them (`NAME_RULE`, `RULE`, `askName`, `cleanName` and 5 more) | plan agent | Backlog |
| Give the decision one owner, whose interface does not mention it, used by all of them (`FILE_BYTES` and `LIMITS`) | plan agent | Backlog |
| Give the decision one owner, whose interface does not mention it, used by all of them (`GUIDE`, `LONG`, `createTracksScreen` and `resultRoutes`) | plan agent | Backlog |
| Give the decision one owner, whose interface does not mention it, used by all of them (`createMineScreen.copy`, `parseParams` and `startApp.copyChallenge`) | plan agent | Backlog |
| Give the decision one owner, whose interface does not mention it, used by all of them (`DEFAULTS`, `LEVELS`, `RIVALS`, `TRACK_COUNT` and 2 more) | plan agent | Backlog |
| Give the decision one owner, whose interface does not mention it, used by all of them (`Level`, `SIZE`, `mineRoutes`, `needPlayer` and 5 more) | plan agent | Backlog |
| Give the decision one owner, whose interface does not mention it, used by all of them (`createApp` and `serve`) | plan agent | Backlog |
| Give the decision one owner, whose interface does not mention it, used by all of them (`cleanup` and `mineOf`) | plan agent | Backlog |
| Give the decision one owner, whose interface does not mention it, used by all of them (`SCHEMA`, `TABLES`, `exportData` and `testApp`) | plan agent | Backlog |
| Give the decision one owner, whose interface does not mention it, used by all of them (`SCHEMA` and `STRETCHES`) | plan agent | Backlog |
| Give the decision one owner, whose interface does not mention it, used by all of them (`WorkerLike`, `createJobs` and `src/server/worker.ts`) | plan agent | Backlog |
| Give the decision one owner, whose interface does not mention it, used by all of them (`LIMITS`, `RULES`, `createMineScreen.render`, `createMineScreen.renderPanel` and 5 more) | plan agent | Backlog |
| Give the decision one owner, whose interface does not mention it, used by all of them (`LIMITS.reportFalls`, `startApp.finishRace`, `startApp.frame` and `statsRoutes`) | plan agent | Backlog |
| Give the decision one owner, whose interface does not mention it, used by all of them (`createMineScreen.renderPanel`, `mineOf`, `mineRoutes` and `startApp.finishRace`) | plan agent | Backlog |
| Give the decision one owner, whose interface does not mention it, used by all of them (`FIGURES`, `VISIBLE`, `mineOf`, `placesOf` and 2 more) | plan agent | Backlog |
| Give the decision one owner, whose interface does not mention it, used by all of them (`judged` and `mineOf`) | plan agent | Backlog |
| Give the decision one owner, whose interface does not mention it, used by all of them (`resultRoutes` and `voteRoutes`) | plan agent | Backlog |
| Give the decision one owner, whose interface does not mention it, used by all of them (`PASSED` and `startApp`) | plan agent | Backlog |
| Give the decision one owner, whose interface does not mention it, used by all of them (`jumpWarning`, `startApp.frame` and `stepGame`) | plan agent | Backlog |
| Give the decision one owner, whose interface does not mention it, used by all of them (`BUILTINS` and `createMatchScreen`) | plan agent | Backlog |
| If the new way is better, convert everything and record it in .tsubo/conventions.md (`BUILTINS`, `Band`, `TrackLoad` and `Verdict`) | build agent | Next change to `src/gen/levels.ts` |
| Follow the existing convention (`GATE_NEAR`) | build agent | Next change to `src/render/gates.ts` |
| Follow the existing convention (`mineRoutes`, `racingNow`, `resultRoutes` and `seen`) | build agent | Next change to `src/server/stats.ts` |
| Follow the existing convention (`collideBalls`) | build agent | Next change to `src/sim/collide.ts` |
| Follow the existing convention (`maxTicks`) | build agent | Next change to `src/sim/replay.ts` |
| Follow the existing convention (`runReplay`) | build agent | Next change to `src/sim/replay.ts` |
| Follow the existing convention (`createMineScreen.loadBoard`, `createMineScreen.loadStats` and `createTracksScreen.loadBoard`) | build agent | Next change to `src/ui/mineScreen.ts` |
| Write the interface comment a caller needs: what it does, what each argument and result means, side effects and errors (`createAudio`) | build agent | Next change to `src/audio/audio.ts` |
| Write the interface comment a caller needs: what it does, what each argument and result means, side effects and errors (`createMusic`) | build agent | Next change to `src/audio/music.ts` |
| Write the interface comment a caller needs: what it does, what each argument and result means, side effects and errors (`createInput`) | build agent | Next change to `src/input/input.ts` |
| Write the interface comment a caller needs: what it does, what each argument and result means, side effects and errors (`createTracker`) | build agent | Next change to `src/online/analytics.ts` |
| Write the interface comment a caller needs: what it does, what each argument and result means, side effects and errors (`createRenderer`) | build agent | Next change to `src/render/renderer.ts` |
| Write the interface comment a caller needs: what it does, what each argument and result means, side effects and errors (`createApp`) | build agent | Next change to `src/server/app.ts` |
| Write the interface comment a caller needs: what it does, what each argument and result means, side effects and errors (`newBall`) | build agent | Next change to `src/sim/ball.ts` |
| Write the interface comment a caller needs: what it does, what each argument and result means, side effects and errors (`stepBall`) | build agent | Next change to `src/sim/ball.ts` |
| Write the interface comment a caller needs: what it does, what each argument and result means, side effects and errors (`createGame`) | build agent | Next change to `src/sim/game.ts` |
| Write the interface comment a caller needs: what it does, what each argument and result means, side effects and errors (`stepGame`) | build agent | Next change to `src/sim/game.ts` |
| Write the interface comment a caller needs: what it does, what each argument and result means, side effects and errors (`parseTrack`) | build agent | Next change to `src/sim/track.ts` |
| Write the interface comment a caller needs: what it does, what each argument and result means, side effects and errors (`playable`) | build agent | Next change to `src/tracks/playable.ts` |
| Make it obvious: a named type, an explicit call, a rename (`AppState.picks`, `AppState.track` and `startApp.trackAt`) | build agent | Next change to `src/app.ts` |
| Make it obvious: a named type, an explicit call, a rename (`reachable`) | build agent | Next change to `src/gen/check.ts` |
| Make it obvious: a named type, an explicit call, a rename (`Track` and `track`) | build agent | Next change to `src/online/analytics.ts` |
| Where it cannot be made obvious, add the one comment that tells the reader what they cannot see (`createApi.replaceKey` and `createApi.wish`) | build agent | Next change to `src/online/api.ts` |
| Make it obvious: a named type, an explicit call, a rename (`MAP`) | build agent | Next change to `src/render/feedback.ts` |
| Make it obvious: a named type, an explicit call, a rename (`startApp.finishRace`, `startApp.prepareRace` and `startApp.replace`) | build agent | Next change to `src/shell.ts` |
| Make it obvious: a named type, an explicit call, a rename (`startApp.shareable`) | build agent | Next change to `src/shell.ts` |
| Make it obvious: a named type, an explicit call, a rename (`rollout`) | build agent | Next change to `src/sim/driver.ts` |
| Make it obvious: a named type, an explicit call, a rename (`Ball.finishTime`, `roundWinner`, `rulesFor` and `stepGame`) | build agent | Next change to `src/sim/game.ts` |
| Make it obvious: a named type, an explicit call, a rename (`Rules.limit`) | build agent | Next change to `src/sim/types.ts` |
| Make it obvious: a named type, an explicit call, a rename (`allowanceFactor` and `provenSeconds`) | build agent | Next change to `src/tracks/proof.ts` |
| Hold it in a context object owned by the top level and reached by the code that needs it (`createBot`, `decide`, `driverInput` and `rollout`) | plan agent | Backlog |
| Extract it once, provided the extracted piece has a simple signature (`createGhost` and `runReplay`) | build agent | Next change to `src/sim/replay.ts` |
| Extract it once, provided the extracted piece has a simple signature (`createBallView.update`, `createRenderer.draw`, `createRenderer.handle` and `createWorld.setTrack`) | build agent | Next change to `src/render/renderer.ts` |
| Extract it once, provided the extracted piece has a simple signature (`EVENT_COLOR` and `TILE_COLOR`) | build agent | Next change to `src/render/feedback.ts` |
| Extract it once, provided the extracted piece has a simple signature (`createHud.update` and `createRenderer.draw`) | build agent | Next change to `src/render/renderer.ts` |
| Extract it once, provided the extracted piece has a simple signature (`mineRoutes` and `removeTracks`) | build agent | Next change to `src/server/cleanup.ts` |
| If the callers of one module repeat it, pull it down into that module (`keyOf`, `trackRoutes` and `viewerOf`) | build agent | Next change to `src/server/tracks.ts` |
| Extract it once, provided the extracted piece has a simple signature (`createGame` and `stepGame`) | build agent | Next change to `src/sim/game.ts` |
| Extract it once, provided the extracted piece has a simple signature (`askName.el`, `button`, `createMatchScreen.button`, `createTracksScreen.button` and 7 more) | build agent | Next change to `src/ui/matchScreen.ts` |
| Fold it into the module it serves (`TRACKS` and `difficultyNow`) | plan agent | Backlog |
| Move it to the module that owns that use, written with the general operations (`askName`) | plan agent | Backlog |
| Reorganise around knowledge: one module owns each decision and offers every operation that depends on it (`startApp.dispatch`, `startApp.trackEnded` and `startApp.viewFor`) | plan agent | Backlog |
| Rename it to say what it is, precisely enough to form a picture (`Ctx`) | build agent | Next change to `src/gen/pieces.ts` |
| Rename it to say what it is, precisely enough to form a picture (`challengeText`) | build agent | Next change to `src/online/challenge.ts` |
| Rename it to say what it is, precisely enough to form a picture (`run`) | build agent | Next change to `src/sim/testkit.ts` |
| Split it: a query that returns the value and changes nothing, and a command that changes state and returns nothing (`testApp`) | plan agent | Backlog |
| Group values that belong together into one named type (`build`) | build agent | Next change to `src/gen/generate.ts` |
| Group values that belong together into one named type (`createRenderer`) | build agent | Next change to `src/render/renderer.ts` |
| Group values that belong together into one named type (`startApp`) | build agent | Next change to `src/shell.ts` |
| Group values that belong together into one named type (`stepBall`) | build agent | Next change to `src/sim/ball.ts` |
| Extract a stretch that uses its own few variables (`collideBalls`) | build agent | Next change to `src/sim/collide.ts` |
| Extract a stretch that uses its own few variables (`createBot`) | build agent | Next change to `src/sim/driver.ts` |
| Group values that belong together into one named type (`rollout`) | build agent | Next change to `src/sim/driver.ts` |
| Group values that belong together into one named type (`createGame`) | build agent | Next change to `src/sim/game.ts` |
| Extract a stretch that uses its own few variables (`decodeReplay`) | build agent | Next change to `src/sim/replay.ts` |
| Group values that belong together into one named type (`until`) | build agent | Next change to `src/sim/testkit.ts` |
| Extract a stretch that uses its own few variables (`open`) | build agent | Next change to `src/tracks/playable.ts` |
| Group values that belong together into one named type (`createMatchScreen`) | build agent | Next change to `src/ui/matchScreen.ts` |
| Group values that belong together into one named type (`createMineScreen`) | build agent | Next change to `src/ui/mineScreen.ts` |
| Replace branching with data: a lookup table or a polymorphic type (`createMusic.schedule`) | build agent | Next change to `src/audio/music.ts` |
| Extract the cohesive parts into well-named functions that can each be understood alone (`build`) | build agent | Next change to `src/gen/generate.ts` |
| Replace branching with data: a lookup table or a polymorphic type (`createRenderer.handle`) | build agent | Next change to `src/render/renderer.ts` |
| Extract the cohesive parts into well-named functions that can each be understood alone (`createLimiter.take`) | build agent | Next change to `src/server/limits.ts` |
| Extract the cohesive parts into well-named functions that can each be understood alone (`startApp.dispatch`) | build agent | Next change to `src/shell.ts` |
| Extract the cohesive parts into well-named functions that can each be understood alone (`startApp.frame`) | build agent | Next change to `src/shell.ts` |
| Extract the cohesive parts into well-named functions that can each be understood alone (`startApp.viewFor`) | build agent | Next change to `src/shell.ts` |
| Extract the cohesive parts into well-named functions that can each be understood alone (`stepBall`) | build agent | Next change to `src/sim/ball.ts` |
| Extract the cohesive parts into well-named functions that can each be understood alone (`isStranded`) | build agent | Next change to `src/sim/game.ts` |
| Extract the cohesive parts into well-named functions that can each be understood alone (`stepGame`) | build agent | Next change to `src/sim/game.ts` |
| Extract the cohesive parts into well-named functions that can each be understood alone (`open`) | build agent | Next change to `src/tracks/playable.ts` |
| Extract the cohesive parts into well-named functions that can each be understood alone (`playable`) | build agent | Next change to `src/tracks/playable.ts` |
| Extract the cohesive parts into well-named functions that can each be understood alone (`keyBox.draw`) | build agent | Next change to `src/ui/keyBox.ts` |
| Extract the cohesive parts into well-named functions that can each be understood alone (`createMineScreen.renderPanel`) | build agent | Next change to `src/ui/mineScreen.ts` |
| Extract the parts that have a clear description of their own (`build`) | build agent | Next change to `src/gen/generate.ts` |
| Extract the parts that have a clear description of their own (`createEffects`) | build agent | Next change to `src/render/feedback.ts` |
| Extract the parts that have a clear description of their own (`createRenderer`) | build agent | Next change to `src/render/renderer.ts` |
| Extract the parts that have a clear description of their own (`createWorld`) | build agent | Next change to `src/render/world.ts` |
| Extract the parts that have a clear description of their own (`mineRoutes`) | build agent | Next change to `src/server/mine.ts` |
| Extract the parts that have a clear description of their own (`resultRoutes`) | build agent | Next change to `src/server/results.ts` |
| Extract the parts that have a clear description of their own (`startApp`) | build agent | Next change to `src/shell.ts` |
| Extract the parts that have a clear description of their own (`startApp.dispatch`) | build agent | Next change to `src/shell.ts` |
| Extract the parts that have a clear description of their own (`startApp.finishRace`) | build agent | Next change to `src/shell.ts` |
| Extract the parts that have a clear description of their own (`startApp.frame`) | build agent | Next change to `src/shell.ts` |
| Extract the parts that have a clear description of their own (`stepBall`) | build agent | Next change to `src/sim/ball.ts` |
| Extract the parts that have a clear description of their own (`stepGame`) | build agent | Next change to `src/sim/game.ts` |
| Extract the parts that have a clear description of their own (`createMatchScreen.render`) | build agent | Next change to `src/ui/matchScreen.ts` |
| Extract the parts that have a clear description of their own (`createMineScreen`) | build agent | Next change to `src/ui/mineScreen.ts` |
| Extract the parts that have a clear description of their own (`createMineScreen.renderPanel`) | build agent | Next change to `src/ui/mineScreen.ts` |
| Extract the parts that have a clear description of their own (`createTracksScreen`) | build agent | Next change to `src/ui/tracksScreen.ts` |
| Move the decisions into a pure function that takes values and returns values; keep the input and output in a thin caller (`importData`) | build agent | Next change to `src/server/snapshot.ts` |
| Express it in the type or the name, then remove the comment (`AppState.mode`) | build agent | Next change to `src/app.ts` |
| Express it in the type or the name, then remove the comment (`Race.rows`) | build agent | Next change to `src/shell.ts` |
| Parse once at the boundary into a type that can only hold valid values, and pass that on (`keyOf`, `mineRoutes`, `needPlayer` and `playerRoutes`) | build agent | Next change to `src/server/players.ts` |
| Change the interface so that the wrong call cannot be written: named or required arguments, distinct types, one call instead of a sequence (`holdKey`, `settleKey`, `startApp` and `storeKey`) | plan agent | Backlog |
| Change the interface so that the wrong call cannot be written: named or required arguments, distinct types, one call instead of a sequence (`seedResult`) | plan agent | Backlog |
| Give parameters and the return value precise types (a domain type, not a string, dict or any) (`track`) | build agent | Next change to `src/online/analytics.ts` |
| Move the decision into a function that takes values and returns what to show or do, and leave only the drawing or sending behind (`startApp.finishRace`, `startApp.hudLabel` and `startApp.viewFor`) | build agent | Next change to `src/shell.ts` |
| Move the value or function to a file about the subject it belongs to (`CHECK_EVERY`, `ENDURANCE`, `pace` and `src/tracks/judge.ts`) | plan agent | Backlog |

## What was found

### 1. `src/app.ts` and `src/shell.ts` both know what each screen change means (fix first)

app.ts `transition` decides which screen follows which, but shell.ts `dispatch` re-derives what each transition meant from (prev.screen, state.screen, mode): `state.screen === 'playing' && prev.screen !== 'paused'` starts a run and `prev.screen === 'trackDone'` means the next tutorial track. `viewFor` repeats the way back from a race (`state.testing ? 'Back to My tracks' : ...`, twice) that `transition` encodes as `s.testing ? 'mine' : 'online'`.

**What it costs:** Whoever adds a screen or a second way into a run (say a restart from the pause menu) edits `transition` and then has to find every prev/next screen test in `dispatch` and `viewFor`; app.test.ts passes even when those are missed.

**For callers:** `state = transition(state, a); if (state.screen === 'playing' && prev.screen !== 'paused') startRun()` becomes `const next = transition(state, a); // next also names the effect ('startRun', 'nextTrack', ...) for the shell to carry out`

**Suggested fix:** Give the decision one owner: a single module whose interface does not mention it, used by both.

<sub>aposd/information-leakage · A Philosophy of Software Design (1st ed.), §5.2</sub>

### 2. `src/app.ts` and `src/sim/game.ts` both know the set of game modes (fix first)

src/app.ts declares AppState.mode as its own union 'arcade' | 'match' | 'race' and transition branches on it, while sim/types.ts already exports Mode and shell.ts hands state.mode straight to createGame, whose rulesFor branches on the same names.

**What it costs:** Whoever renames or adds a mode has to find and edit both unions; nothing in app.ts says its list is a subset of the simulation's Mode.

**For callers:** `mode: 'arcade' | 'match' | 'race';` becomes `mode: Exclude<Mode, 'practice'>;`

**Suggested fix:** Give the decision one owner: a single module whose interface does not mention it, used by both.

<sub>aposd/information-leakage · A Philosophy of Software Design (1st ed.), §5.2</sub>

### 3. `src/gen/check.ts` and `src/server/mine.ts` both know how the start and finish zones are written in a track's rows (fix first)

check.ts::body finds the road by trimming 'SSSSS' rows from the front and 'FFFFF' rows from the back; mine.ts builds BUILT by filtering those same two literals out of every built-in track. Neither uses a shared 'road without its zones' function, and judge.ts::uploadDef writes the same literals a third time when it adds the zones.

**What it costs:** Whoever changes how a zone is written must find BUILT in the server too: if it is missed, the filter strips nothing, no upload matches a built-in track any more and copies of them are accepted, with no error.

**For callers:** `b.def.rows.filter(r => r !== 'SSSSS' && r !== 'FFFFF')` becomes `roadOf(b.def.rows)`

**Suggested fix:** Give the decision one owner: a single module whose interface does not mention it, used by both.

<sub>aposd/information-leakage · A Philosophy of Software Design (1st ed.), §5.2</sub>

### 4. `src/gen/check.ts` and `src/tracks/judge.slow.ts` both know how the start and finish zones are written in a track's rows (fix first)

judge.slow.ts::body strips 'SSSSS' and 'FFFFF' rows from a built-in track with the same filter as server/mine.ts, and check.ts::body locates the same zones by comparing with the same literals.

**What it costs:** Whoever changes the zone rows edits check.ts and also this slow test, which npm test does not run: it would hand the judge a road with zones inside and fail only at the next test:tracks run.

**For callers:** `BUILTINS[i].def.rows.filter(r => r !== 'SSSSS' && r !== 'FFFFF')` becomes `roadOf(BUILTINS[i].def.rows)`

**Suggested fix:** Give the decision one owner: a single module whose interface does not mention it, used by both.

<sub>aposd/information-leakage · A Philosophy of Software Design (1st ed.), §5.2</sub>

### 5. `src/server/mine.ts` and `src/tracks/judge.slow.ts` both know How to get a track's own rows back out of a built-in track (fix first)

judge.ts::uploadDef owns wrapping a track's rows in SSSSS start rows and FFFFF finish rows, but offers no way back. mine.ts (BUILT) and judge.slow.ts (body) each undo it with the same filter on 'SSSSS' and 'FFFFF'. save() in ui/mineScreen.ts undoes it a third way, with slice(3, -3), where 3 is the private ZONE of judge.ts.

**What it costs:** Whoever changes what a start or finish zone looks like must also find both filters; if the one in mine.ts is missed, an uploaded copy of a built-in track is no longer recognised as a copy, and nothing fails to compile.

**For callers:** `b.def.rows.filter(r => r !== 'SSSSS' && r !== 'FFFFF')` becomes `roadOf(b.def) // in tracks/judge.ts, beside uploadDef`

**Suggested fix:** Give the decision one owner: a single module whose interface does not mention it, used by both.

<sub>aposd/information-leakage · A Philosophy of Software Design (1st ed.), §5.2</sub>

### 6. `src/shell.ts` and `src/sim/game.ts` both know which phases mean a track has ended or was finished (fix first)

sim/game.ts exports ended(phase) and raceResult(g).finished, but shell.ts frame still spells the first as game.phase !== 'ready' && game.phase !== 'running' for the backdrop, and finishRace recomputes finished: game.phase === 'finished' although it already holds raceResult(game).

**What it costs:** Whoever adds a phase or changes what counts as finished must also find these two conditions in shell.ts, or the backdrop restarts at the wrong time and the server is told a different result from the one shown.

**For callers:** `if (game.phase !== 'ready' && game.phase !== 'running') game = attract();` becomes `if (ended(game.phase)) game = attract();`

**Suggested fix:** Give the decision one owner: a single module whose interface does not mention it, used by both.

<sub>aposd/information-leakage · A Philosophy of Software Design (1st ed.), §5.2</sub>

### 7. `startApp.dispatch` and `startApp.viewFor` both know which screens draw themselves (fix first)

`startApp.dispatch` and `startApp.viewFor` in `src/shell.ts`

`viewFor` returns null for 'online', 'mine' and 'matchPick' because those screens draw themselves, and `dispatch` names the same three again in one open/close line each. `frame` holds the same list a third time as the chain `tracksScreen.isOpen ? ... : matchScreen.isOpen ? ... : mineScreen.isOpen ? ...`.

**What it costs:** Whoever adds a fourth full-page screen edits `viewFor`, `dispatch` and `frame`; the compiler points at the missing case in `viewFor` only, so forgetting `frame` leaves the gamepad dead on the new screen and the game drawn under it.

**For callers:** `if (state.screen === 'mine') mineScreen.open(); else mineScreen.close(); // one line per screen, plus viewFor and frame` becomes `for (const [name, s] of Object.entries(pages)) name === state.screen ? s.open() : s.close(); // pages = { online, mine, matchPick }`

**Suggested fix:** Give the decision one owner: a single module whose interface does not mention it, used by both.

<sub>aposd/information-leakage · A Philosophy of Software Design (1st ed.), §5.2</sub>

### 8. `src/sim/ball.ts` and `src/sim/game.ts` both know which tiles launch a ball (fix first)

isStranded in game.ts looks for a 'jump' tile between the respawn spot and the gap, but what launches a ball is decided in ball.ts stepBall, which also treats 'warp' as 'jump' when rules.warp is off. The two agree today only because rulesFor always sets warp: true.

**What it costs:** Whoever adds a launching tile or turns warp off for a mode must also edit isStranded, or the game ends a run as stranded although a tile would have carried the ball over the gap.

**For callers:** `track.tileAt(lane + 0.5, r + 0.5) === 'jump'` becomes `launches(track.tileAt(lane + 0.5, r + 0.5), rules)`

**Suggested fix:** Give the decision one owner: a single module whose interface does not mention it, used by both.

<sub>aposd/information-leakage · A Philosophy of Software Design (1st ed.), §5.2</sub>

### 9. `respawnSpot` and `stepBall` both know which tiles move a ball that rests on them (fix first)

`respawnSpot` and `stepBall` in `src/sim/ball.ts`

respawnSpot excludes 'hole', 'throw', 'jump' and 'warp' because stepBall drops, throws or launches a ball standing on them; the two lists are written separately in ball.ts and tied together only by a comment.

**What it costs:** Whoever adds a tile that moves a resting ball to stepBall must remember respawnSpot too, or a fallen ball is put back on that tile and falls again.

**Suggested fix:** Give the decision one owner: a single module whose interface does not mention it, used by both.

<sub>aposd/information-leakage · A Philosophy of Software Design (1st ed.), §5.2</sub>

### 10. `src/sim/driver.ts` and `src/sim/game.ts` both know what counts as a gap across the whole track (fix first)

gapAhead in driver.ts and isStranded in game.ts each test that all five lanes of a row are 'hole' with their own lane list and their own tileAt call, one sampling at z and the other at r + 0.5.

**What it costs:** Whoever changes the number of lanes or what a ball falls through must edit both tests, or the computer player and the stranded rule disagree about where a gap is.

**For callers:** `[0, 1, 2, 3, 4].every(lane => track.tileAt(lane + 0.5, z) === 'hole')` becomes `track.isGap(z)`

**Suggested fix:** Give the decision one owner: a single module whose interface does not mention it, used by both.

<sub>aposd/information-leakage · A Philosophy of Software Design (1st ed.), §5.2</sub>

### 11. `src/sim/game.ts` and `src/tracks/proof.ts` both know which phases mean a track has ended or was finished (fix first)

src/tracks/proof.ts loops while g.phase is 'ready' or 'running' in both runBots and expertRace instead of calling ended(g.phase) from game.ts, and runBots combines finishTime !== null with g.phase === 'finished' because stepGame fills in finishTime at the time limit too.

**What it costs:** Whoever adds a phase to the simulation must also edit these loops, or the bot proofs stop early and report wrong times for tracks that are fine.

**For callers:** `while (g.phase === 'ready' || g.phase === 'running') stepGame(...)` becomes `while (!ended(g.phase)) stepGame(...)`

**Suggested fix:** Give the decision one owner: a single module whose interface does not mention it, used by both.

<sub>aposd/information-leakage · A Philosophy of Software Design (1st ed.), §5.2</sub>

### 12. `src/sim/game.ts` and `src/ui/hud.ts` both know what the score means in each mode (fix first)

stepGame in game.ts makes g.score the rows reached in race mode and speed-weighted points in arcade mode; hud.ts update has to know this to print ROW ${g.score} when g.mode === 'race' and SCORE when g.mode === 'arcade'.

**What it costs:** Whoever changes how a mode scores, or adds a mode, has to edit hud.ts as well, and the single number field score gives no hint that its unit depends on the mode.

**Suggested fix:** Give the decision one owner: a single module whose interface does not mention it, used by both.

<sub>aposd/information-leakage · A Philosophy of Software Design (1st ed.), §5.2</sub>

### 13. `expertRace` and `runBots` both know which phases mean a run is still going (fix first)

`expertRace` and `runBots` in `src/tracks/proof.ts`

runBots and expertRace both loop while g.phase === 'ready' || g.phase === 'running'. sim/game.ts exports ended(phase) for this decision, but it is not used here; judge.ts::drive, sim/replay.ts::runReplay and online/ghost.ts::createGhost.step spell the same pair out as well.

**What it costs:** Whoever adds a phase to Game (a countdown, say) must find every such loop: ended() would be right at once, while these loops would stop a bot's run early and report it as unfinished.

**For callers:** `while (g.phase === 'ready' || g.phase === 'running') stepGame(...)` becomes `while (!ended(g.phase)) stepGame(...)`

**Suggested fix:** Give the decision one owner: a single module whose interface does not mention it, used by both.

<sub>aposd/information-leakage · A Philosophy of Software Design (1st ed.), §5.2</sub>

### 14. `src/ui/addTrack.ts` and `src/ui/nameBox.ts` both know how a box over the game takes the keyboard (fix first)

addTrack.ts::box puts capture listeners for keydown and keyup on window, stops every event there and closes on Escape. nameBox.ts::askName.keys and askName.close write the same listeners, the same swallowing and the same Escape rule again on their own `namebox` veil, without using box().

**What it costs:** Whoever changes how a box treats keys (a focus trap, or gamepad B closing it) edits box() and must remember askName: today mineScreen can close every other box from the gamepad, but not the name box, because askName hands back no close().

**For callers:** `const keys = e => { e.stopImmediatePropagation(); if (e.type === 'keydown' && e.code === 'Escape') close(false); }; window.addEventListener('keydown', keys, true); ...` becomes `const b = box(root, () => close(false)); b.body.append(form);`

**Suggested fix:** Give the decision one owner: a single module whose interface does not mention it, used by both.

<sub>aposd/information-leakage · A Philosophy of Software Design (1st ed.), §5.2</sub>

### 15. `src/ui/matchScreen.ts` and `src/ui/tracksScreen.ts` both know the two track lists of a difficulty, Top rated and New this month (fix first)

matchScreen.ts and tracksScreen.ts each spell out the 'top' | 'new' union, the T key that flips between the two, the two list buttons with identical titles and subtitles ('Published in the last 30 days, newest first'), and when a row gets the NEW badge. api.ts types the pair inline and exports no name for it.

**What it costs:** Whoever adds a third list, say most raced, or changes the 30 days has to change the union, the T toggle, the two-element button row and the empty text in both screens; a screen that is missed keeps offering the old pair.

**For callers:** `lists.replaceChildren(...(['top', 'new'] as const).map(l => { /* button, title, subtitle, aria-pressed */ }))  // in both screens` becomes `lists.replaceChildren(...listTabs(list, page?.counts.new, setList))`

**Suggested fix:** Give the decision one owner: a single module whose interface does not mention it, used by both.

<sub>aposd/information-leakage · A Philosophy of Software Design (1st ed.), §5.2</sub>

### 16. `src/ui/mineScreen.ts` and `src/ui/tracksScreen.ts` both know how a full-page screen takes its keys before the game does (fix first)

mineScreen.ts and tracksScreen.ts each register a capture keydown listener on window that drops a repeated Enter, asks its own key(code) and then calls preventDefault and stopImmediatePropagation; matchScreen.ts holds a third copy. The guards already differ: KeyG is added in tracksScreen, Space in matchScreen, and the modal check exists only in mineScreen.

**What it costs:** Whoever adds a fourth full-page screen or changes the rule, for example so that a held Escape does not repeat, has to find and edit three listeners, and a wrong copy lets Escape or the arrows reach the game underneath.

**For callers:** `window.addEventListener('keydown', onKey, true);  // plus a private onKey in each screen` becomes `takeKeys({ key, noRepeat: ['Enter', 'KeyG'], when: () => !section.hidden });`

**Suggested fix:** Give the decision one owner: a single module whose interface does not mention it, used by both.

<sub>aposd/information-leakage · A Philosophy of Software Design (1st ed.), §5.2</sub>

### 17. `build` has a special case built in for the tutorial hints of the first track (fix first)

`build` in `src/gen/generate.ts`

build is the generator for every track, yet it holds the control hints of one: three branches on o.hints with a piece name (green or fork, fork, gap) and their texts, found again by startsWith('This green') and startsWith('Space'). Only generated.ts sets hints, for i === 0, and generateTrack rejects attempts with fewer than five hints for the same track.

**What it costs:** Whoever rewords or adds a first-track hint edits the piece-placing loop shared by all thirteen built-in tracks, and has to keep the startsWith checks and the count of five in step with the texts.

**For callers:** `generateTrack({ ..., hints: i === 0 })` becomes `generateTrack({ ... }), with generated.ts adding First Light's hints from the placed pieces`

**Suggested fix:** Move the special case up into the code that owns that use case.

<sub>aposd/special-general-mixture · A Philosophy of Software Design (1st ed.), §9.4</sub>

### 18. `levelAt` has a special case built in for greenShare, the one sliding value that is not rounded (fix first)

`levelAt` in `src/gen/levels.ts`

levelAt interpolates every SLIDING entry and rounds it to a whole number, except for the key 'greenShare', which it tests for by name. The table itself does not show that its entries are rounded.

**What it costs:** Whoever adds a second share to SLIDING, such as a cyan share of 0.2, silently gets 0 at every difficulty until they find the name test in levelAt; the types do not warn.

**For callers:** `k === 'greenShare' ? slide(v) : Math.round(slide(v))` becomes `shares in a table of their own that is interpolated without rounding`

**Suggested fix:** Redesign so the special case is an ordinary instance of the general mechanism (a rule table, a strategy, a parameter).

<sub>aposd/special-general-mixture · A Philosophy of Software Design (1st ed.), §9.4</sub>

### 19. `createRenderer.handle` has a special case built in for the exceptions for single events (fix first)

`createRenderer.handle` in `src/render/renderer.ts`

feedback.ts has a table that says what each event looks like, but handle in renderer.ts adds its own cases on top: it skips tick, timeout and nojump, weakens the pulse for 'fast' to 0.75, and gives 'reverse' its own tint strength and a once-only rule.

**What it costs:** Whoever changes how an event looks edits the table in feedback.ts and then finds that the renderer overrides it for five of the event types.

**For callers:** `world.pulse(at.x + 2.5, -at.z, e.type === 'fast' ? 0.75 : 1)` becomes `world.pulse(x, z, f.pulse)`

**Suggested fix:** Redesign so the special case is an ordinary instance of the general mechanism (a rule table, a strategy, a parameter).

<sub>aposd/special-general-mixture · A Philosophy of Software Design (1st ed.), §9.4</sub>

### 20. `startApp.frame` has a special case built in for online-race steps inside the frame loop (fix first)

`startApp.frame` in `src/shell.ts`

`frame` is the general step-and-draw loop, but it carries eight separate `game.mode === 'race'` tests for one use: the R restart, quantising the controls, pushing to `race.recorder`, following the ghost, collecting `race.falls`, picking the tune, and passing the ghost ball to the renderer and to the HUD.

**What it costs:** Whoever changes how a race is recorded or adds a per-tick race feature (split times, a second ghost) edits the loop that also runs the tutorial, matches and the menu backdrop, and has to place the step correctly among the others.

**For callers:** `if (game.mode === 'race') race?.recorder.push(controls); stepGame(...); if (game.mode === 'race') race?.ghost?.follow(game.ticks);` becomes `run.step(controls); // the race run records, follows its ghost and notes falls; other runs only step`

**Suggested fix:** Move the special case up into the code that owns that use case.

<sub>aposd/special-general-mixture · A Philosophy of Software Design (1st ed.), §9.4</sub>

### 21. `isStranded` has a special case built in for race mode's checkpoint refill (fix first)

`isStranded` in `src/sim/game.ts`

isStranded is a general test for a ball with no way across a gap, but it holds if (g.mode === 'race' && check && check.row <= gap) return false, because only race mode gives out jumps at checkpoints, in stepGame.

**What it costs:** Whoever gives another mode checkpoints that refill jumps must also find this line, or that mode ends runs as stranded just before the refill.

**Suggested fix:** Redesign so the special case is an ordinary instance of the general mechanism (a rule table, a strategy, a parameter).

<sub>aposd/special-general-mixture · A Philosophy of Software Design (1st ed.), §9.4</sub>

### 22. `stepGame` has a special case built in for the race and arcade scoring rules (fix first)

`stepGame` in `src/sim/game.ts`

rulesFor(mode) already turns a mode into a Rules object, yet stepGame branches on g.mode === 'race' for checkpoints and row score and on g.mode === 'arcade' for speed-weighted score and the time bonus.

**What it costs:** Whoever adds or changes a mode has to edit rulesFor and find four separate branches in a 73-line step function.

**Suggested fix:** Redesign so the special case is an ordinary instance of the general mechanism (a rule table, a strategy, a parameter).

<sub>aposd/special-general-mixture · A Philosophy of Software Design (1st ed.), §9.4</sub>

### 23. `createScreens.show` has a special case built in for the title screen's cassette and sound chips inside the general menu (fix first)

`createScreens.show` in `src/ui/screens.ts`

ScreenView is described as a heading, lines and buttons, but show() also builds the cassette of the title screen: its label texts, reels, PRESS PLAY and 'No thanks' buttons and the 'played' state. Only the title view in shell.ts passes `tape`, and `beat`, `speaker` and `meter` are set only by the sound settings there.

**What it costs:** Whoever rewords or replaces the sound suggestion edits the function that draws the pause, result and credits menus too, and every further title-screen idea adds another ScreenView field that all the other menus have to read past.

**For callers:** `screens.show({ title: 'LIGHTLANE', buttons, tape: { play, skip } })` becomes `screens.show({ title: 'LIGHTLANE', buttons, beside: soundTape(play, skip) })`

**Suggested fix:** Move the special case up into the code that owns that use case.

<sub>aposd/special-general-mixture · A Philosophy of Software Design (1st ed.), §9.4</sub>

<details><summary>126 smaller notes</summary>

### 24. Several places each have to know a match is three rounds, and nothing says so: `createMatchScreen`, `startApp.hudLabel`, `startApp.viewFor` and `transition` (note)

`createMatchScreen`, `startApp.hudLabel`, `startApp.viewFor` and `transition` in `src/app.ts`, `src/shell.ts`, `src/ui/matchScreen.ts`

That a match has three rounds is written as bare numbers in `transition` (`a.tracks.length !== 3`, `s.round < 2`), in shell.ts (`of 3` in the HUD label and the round result, `state.round < 2` for the button, `[0, 1, 2]` for ?mode=match) and in matchScreen.ts (`picks.length < 3` in several places, `Round 1 of 3`).

**What it costs:** Whoever makes a match best of five has to find about a dozen 3s and 2s in three files; `transition` would refuse five picks silently, and the button would still say `See the result` after round three.

**For callers:** `if (a.type !== 'picks' || a.tracks.length !== 3) return s;` becomes `if (a.type !== 'picks' || a.tracks.length !== ROUNDS) return s; // ROUNDS exported by app.ts`

**Suggested fix:** Give the decision one owner, whose interface does not mention it, used by all of them.

<sub>aposd/back-door-leakage · A Philosophy of Software Design (1st ed.), §5.2</sub>

### 25. Several places each have to know which tune a tune number means, and nothing says so: `D`, `TUNE_NAMES`, `createAudio.preview`, `startApp.TUNE_LEVEL` and 1 more (note)

`D`, `TUNE_NAMES`, `createAudio.preview`, `startApp.TUNE_LEVEL` and 1 more in `src/audio/audio.ts`, `src/audio/tunes.ts`, `src/shell.ts`, `src/tracks/judge.ts`, `src/ui/addTrack.ts`

A track stores its tune as 0, 1 or 2. `preview` turns that into a tune with its own list `[EASY, MEDIUM, HARD]`, while a race goes through shell.ts `TUNE_LEVEL`, which turns the number into a made-up difficulty (0.17, 0.5, 0.83) so that `tuneFor` and `bandOf` turn it back into a tune. addTrack.ts holds the same order again as a list of names. TUNE_LEVEL is also a copy of D in tracks/judge.ts, the same three numbers for the middle of each band.

**What it costs:** Whoever adds a fourth tune for makers to choose cannot do it through `frame` at all, because a difficulty has only three bands, and whoever reorders the tunes or moves a band limit has to keep preview, shell and the name list matching by hand, or a maker hears one tune and gets another.

**For callers:** `audio.frame(game, T, TUNE_LEVEL[race?.load.tune ?? 0])` becomes `audio.frame(game, T, tune) // TUNES in tunes.ts is indexed by the tune number; the tutorial passes tuneFor(difficulty)`

**Suggested fix:** Give the decision one owner, whose interface does not mention it, used by all of them.

<sub>aposd/back-door-leakage · A Philosophy of Software Design (1st ed.), §5.2</sub>

### 26. Several places each have to know which rows count as a hazard, and nothing says so: `hazard` and `hazardous` (note)

`hazard` and `hazardous` in `src/gen/check.ts`, `src/gen/generate.ts`

hazardous in generate.ts and hazard in check.ts each spell the rule as /[^.G]/. The first decides how much clean road the generator lays around a piece, the second measures that spacing; hazard is not exported, though generate.ts already imports width and sincePass from the same file.

**What it costs:** Whoever adds a harmless tile and changes only one of them gets a generator that spaces pieces by one rule and is checked by another: generateTrack then rejects its attempts, or lays needless clean road.

**For callers:** `rows.some(row => /[^.G]/.test(row))` becomes `rows.some(hazard)`

**Suggested fix:** Give the decision one owner, whose interface does not mention it, used by all of them.

<sub>aposd/back-door-leakage · A Philosophy of Software Design (1st ed.), §5.2</sub>

### 27. Several places each have to know the moves a careful ball can make, and nothing says so: `open`, `reachable` and `solid` (note)

`open`, `reachable` and `solid` in `src/gen/check.ts`, `src/tracks/playable.ts`

open spells out its own set of moves (roll on, change one lane over two rows with a free corner, jump 2 to 4 rows ahead) and solid its own idea of a tile that carries a ball, both matching moves and ok inside reachable in check.ts. playable calls reachable to see whether open's repair worked, but no comment says the two must agree.

**What it costs:** Whoever changes how far a jump reaches in reachable must change open too, or it fills tiles along a way that reachable does not accept and playable returns a track that is still blocked.

**Suggested fix:** Give the decision one owner, whose interface does not mention it, used by all of them.

<sub>aposd/back-door-leakage · A Philosophy of Software Design (1st ed.), §5.2</sub>

### 28. Several places each have to know which tile letters exist, and nothing says so: `build.has`, `generated`, `src/online/trackFile.ts::TILES` and `src/sim/track.ts::TILES` (note)

`build.has`, `generated`, `src/online/trackFile.ts::TILES` and `src/sim/track.ts::TILES` in `src/gen/generate.ts`, `src/online/trackFile.ts`, `src/sim/track.ts`, `src/tracks/generated.ts`

trackFile.ts lists the letters a file may use as '.GRBCPW ', next to the map from letter to tile in sim/track.ts, which is what the game reads. generate.ts and generated.ts each write 'GBRCPW' again as the full set of special tiles.

**What it costs:** Whoever adds a tile to the game must also find this string, or every uploaded track that uses the new tile is refused as having 'a tile that does not exist' while the built-in tracks play it.

**For callers:** `TILES.includes(ch)` becomes `isRoadTile(ch), exported by sim/track.ts`

**Suggested fix:** Give the decision one owner, whose interface does not mention it, used by all of them.

<sub>aposd/back-door-leakage · A Philosophy of Software Design (1st ed.), §5.2</sub>

### 29. Several places each have to know how long a standard track is, and nothing says so: `generated` and `unitRows` (note)

`generated` and `unitRows` in `src/gen/levels.ts`, `src/tracks/generated.ts`

generated.ts sets a track's length with Math.round(500 + 500 * d), which is the formula of unitRows in levels.ts, described there as the rows of a standard track at this difficulty and used to scale the counts of gaps, forks and reverse zones.

**What it costs:** Whoever makes standard tracks longer in unitRows leaves the twelve tracks at their old length, so each of them gets fewer gaps and forks than the table says, with nothing pointing to the second formula.

**For callers:** `rows: Math.round(500 + 500 * d)` becomes `rows: Math.round(unitRows(d))`

**Suggested fix:** Give the decision one owner, whose interface does not mention it, used by all of them.

<sub>aposd/back-door-leakage · A Philosophy of Software Design (1st ed.), §5.2</sub>

### 30. Several places each have to know the shapes and failure codes of the server's answers, and nothing says so: `Code`, `FAILS`, `Fail`, `Posted` and 7 more (note)

`Code`, `FAILS`, `Fail`, `Posted` and 7 more in `src/online/api.ts`, `src/server/app.ts`, `src/server/mine.ts`, `src/server/results.ts`, `src/server/stats.ts`, `src/server/tracks.ts`

api.ts declares by hand what the server's routes answer (Mine, TrackRow, Posted, Stats) and casts the JSON to it, while server/mine.ts declares its own Mine and the other routes build untyped bodies. The failure codes are listed three times: Fail, FAILS and the server's Code. Only the comment on Mine points to the other side. The copies already differ: 'big' and 'nokey' are in Code but not in FAILS.

**What it costs:** Whoever renames or adds a field in a route gets no compile error in the page, which then shows undefined; a new refusal code missing from FAILS reaches the player as 'down'.

**For callers:** `object(`/api/tracks/${id}/results`, ...) as Promise<Posted>` becomes `the same call, with Posted and the codes imported by both the route and the page from one file`

**Suggested fix:** Give the decision one owner, whose interface does not mention it, used by all of them.

<sub>aposd/back-door-leakage · A Philosophy of Software Design (1st ed.), §5.2</sub>

### 31. Several places each have to know what a player's key looks like, and nothing says so: `src/online/identity.ts::KEY`, `src/online/keyText.ts::KEY` and `src/server/players.ts::KEY` (note)

`src/online/identity.ts::KEY`, `src/online/keyText.ts::KEY` and `src/server/players.ts::KEY` in `src/online/identity.ts`, `src/online/keyText.ts`, `src/server/players.ts`

The pattern /^[A-Za-z0-9_-]{43}$/ is written out in identity.ts, keyText.ts and server/players.ts. None imports it from another, although the server already imports names.ts and countries.ts from this folder.

**What it costs:** Whoever makes keys longer in newKey must change all three patterns: with keyText.ts missed, a player cannot paste their key on a second device; with identity.ts missed, loadKey throws the stored key away and makes a new player on the next visit.

**For callers:** `const KEY = /^[A-Za-z0-9_-]{43}$/ in three files` becomes `import { isKey } from './keyText'`

**Suggested fix:** Give the decision one owner, whose interface does not mention it, used by all of them.

<sub>aposd/back-door-leakage · A Philosophy of Software Design (1st ed.), §5.2</sub>

### 32. Several places each have to know how long a nickname and a track name may be, and nothing says so: `NAME_RULE`, `RULE`, `askName`, `cleanName` and 5 more (note)

`NAME_RULE`, `RULE`, `askName`, `cleanName` and 5 more in `src/online/names.ts`, `src/server/mine.ts`, `src/server/players.ts`, `src/ui/addTrack.ts`, `src/ui/nameBox.ts`

cleanName takes the limit from its caller, so 16 for a nickname stands in server/players.ts and three times in ui/nameBox.ts (maxLength, the call and the RULE text), and 32 for a track name stands in server/mine.ts and three times in ui/addTrack.ts. All four callers also pair it with isReserved by hand.

**What it costs:** Whoever allows longer track names has to change the server and three spots in the form; if the form is changed alone, the maker gets a bare refusal from the server for a name the form just accepted.

**For callers:** `cleanName(body.name, 32), then isReserved(name)` becomes `cleanTrackName(body.name)`

**Suggested fix:** Give the decision one owner, whose interface does not mention it, used by all of them.

<sub>aposd/back-door-leakage · A Philosophy of Software Design (1st ed.), §5.2</sub>

### 33. Several places each have to know The largest track file, and nothing says so: `FILE_BYTES` and `LIMITS` (note)

`FILE_BYTES` and `LIMITS` in `src/online/trackFile.ts`, `src/server/limits.ts`

LIMITS.fileBytes is 64,000 and nothing reads it. The limit that is applied is FILE_BYTES in online/trackFile.ts, a separate 64,000 that the server uses through parseTrackFile.

**What it costs:** Whoever raises the limit where all the server's other limits are changes nothing, and finds out only when a larger file is still turned down.

**Suggested fix:** Give the decision one owner, whose interface does not mention it, used by all of them.

<sub>aposd/back-door-leakage · A Philosophy of Software Design (1st ed.), §5.2</sub>

### 34. Several places each have to know when a track is long and gets checkpoints, and nothing says so: `GUIDE`, `LONG`, `createTracksScreen` and `resultRoutes` (note)

`GUIDE`, `LONG`, `createTracksScreen` and `resultRoutes` in `src/online/trackFile.ts`, `src/server/results.ts`, `src/tracks/judge.ts`, `src/ui/tracksScreen.ts`

judge.ts keeps LONG = 1000 to itself. The SQL in server/results.ts repeats it (case when rows > 1000 then seconds), trackFile.ts tells makers '1000 rows' and 'every 250 rows' in its GUIDE, and tracksScreen.ts tells players 'every 250 rows' while CHECK_EVERY sits in endurance.ts.

**What it costs:** Whoever moves the limit in judge.ts and misses the SQL gives an overruled track between the old and the new limit the wrong clock once its maker has finished it, and leaves the guide and the track panel telling players the old numbers.

**For callers:** `case when rows > 1000 then seconds else $3 end` becomes `seconds = $3, from a judge.ts function that takes rows, ticks and the present clock`

**Suggested fix:** Give the decision one owner, whose interface does not mention it, used by all of them.

<sub>aposd/back-door-leakage · A Philosophy of Software Design (1st ed.), §5.2</sub>

### 35. Several places each have to know the form of a challenge link, and how it is copied, and nothing says so: `createMineScreen.copy`, `parseParams` and `startApp.copyChallenge` (note)

`createMineScreen.copy`, `parseParams` and `startApp.copyChallenge` in `src/params.ts`, `src/shell.ts`, `src/ui/mineScreen.ts`

mineScreen.copy and shell.ts::copyChallenge each build `?t=<track>&by=<player>` from location, pass it to challengeText and put it on the clipboard with the same fallback for browsers without one; params.ts::parseParams reads the two names back. challenge.ts owns the message but takes the finished address as a string.

**What it costs:** Whoever changes the link, for example to a readable /t/name address, has to edit two writers and a reader in three files; if one writer is missed, the challenges sent from that button open without the challenge.

**For callers:** `challengeText({ ..., url: `${location.origin}${location.pathname}?t=${t.id}&by=${data!.player}` })` becomes `challengeText({ ..., link: { track: t.id, by: data.player } })`

**Suggested fix:** Give the decision one owner, whose interface does not mention it, used by all of them.

<sub>aposd/back-door-leakage · A Philosophy of Software Design (1st ed.), §5.2</sub>

### 36. Several places each have to know how many rivals and tracks there are, and nothing says so: `DEFAULTS`, `LEVELS`, `RIVALS`, `TRACK_COUNT` and 2 more (note)

`DEFAULTS`, `LEVELS`, `RIVALS`, `TRACK_COUNT` and 2 more in `src/rivals.ts`, `src/save.ts`, `src/sim/driver.ts`, `src/ui/matchScreen.ts`

save.ts writes down for itself that there are five rivals (five pairs in DEFAULTS.vs, `<= 5`, `r.vs.length === 5`) and twelve tracks (`TRACK_COUNT = 12`), while the lists are RIVALS in rivals.ts, LEVELS in sim/driver.ts and TRACKS in tracks/index.ts. The match screen has the five once more, in `(n + 4) % 5 + 1`. Nothing links them.

**What it costs:** Whoever adds a sixth rival to RIVALS and LEVELS gets a build that compiles, but the match screen never offers the new rival, `save.vs[matchLevel - 1][w]++` in shell.ts throws at the end of a match reached through the `Next rival` button, and raising the 5 in `loadSave` without a conversion throws away every stored record.

**For callers:** `r.vs.length === 5 && ...` becomes `DEFAULTS.vs = RIVALS.map(() => [0, 0]); loadSave keeps the stored pairs and fills in the missing ones`

**Suggested fix:** Give the decision one owner, whose interface does not mention it, used by all of them.

<sub>aposd/back-door-leakage · A Philosophy of Software Design (1st ed.), §5.2</sub>

### 37. Several places each have to know Which storage level stops which kind of write, and nothing says so: `Level`, `SIZE`, `mineRoutes`, `needPlayer` and 5 more (note)

`Level`, `SIZE`, `mineRoutes`, `needPlayer` and 5 more in `src/server/app.ts`, `src/server/db.ts`, `src/server/mine.ts`, `src/server/players.ts`, `src/server/results.ts`, `src/server/stats.ts`, `src/server/votes.ts`

The size level is a bare number 0 to 3, and ten places in five files compare it with 1, 2 or 3 to decide whether their write is still allowed. The only explanation is the comment on nextLevel, and it is incomplete: it says level 1 means no new players, but mine.ts also refuses uploads and publishes at level 1.

**What it costs:** Whoever adds a level or moves one kind of write to another level must find and reinterpret every `await d.size() >= n`, and whoever adds a route has to guess the right number from its neighbours.

**For callers:** `if (await d.size() >= 1) throw new Refuse(503, 'full', 'ST1');` becomes `await d.room('track', 'ST1'); // one table says from which level each kind of write stops`

**Suggested fix:** Give the decision one owner, whose interface does not mention it, used by all of them.

<sub>aposd/back-door-leakage · A Philosophy of Software Design (1st ed.), §5.2</sub>

### 38. Several places each have to know The limit on requests per address, and nothing says so: `createApp` and `serve` (note)

`createApp` and `serve` in `src/server/app.ts`, `src/server/http.ts`

One allowance covers the game's files and the API together, but it is taken in two places: serve does it for files and createApp for /api, each spelling the key `ip:${ip}`, requestsPerMinute and MINUTE. The two share a count only because the key text happens to be the same, and neither says so.

**What it costs:** Whoever changes the key or the window in one of them silently gives each address two separate allowances, and whoever tunes the limit for the API does not learn from app.ts that page files use it up too.

**For callers:** `limiter.take(`ip:${ip}`, limits.requestsPerMinute, MINUTE) // in both files` becomes `one check for every request, in one of the two`

**Suggested fix:** Give the decision one owner, whose interface does not mention it, used by all of them.

<sub>aposd/back-door-leakage · A Philosophy of Software Design (1st ed.), §5.2</sub>

### 39. Several places each have to know When an unused track is removed, and nothing says so: `cleanup` and `mineOf` (note)

`cleanup` and `mineOf` in `src/server/cleanup.ts`, `src/server/mine.ts`

cleanup removes a private track keepMonths after `touched` and a public one keepMonths after `below_since`, and leaves hidden ones alone. mineOf spells the same rule out again in SQL to tell the maker the date (`removal`). They share only the number of months.

**What it costs:** Whoever changes the rule, for example to count from the last race on the track, and edits only cleanup leaves My tracks promising a removal date that is not the real one.

**Suggested fix:** Give the decision one owner, whose interface does not mention it, used by all of them.

<sub>aposd/back-door-leakage · A Philosophy of Software Design (1st ed.), §5.2</sub>

### 40. Several places each have to know Which tables the database has, and nothing says so: `SCHEMA`, `TABLES`, `exportData` and `testApp` (note)

`SCHEMA`, `TABLES`, `exportData` and `testApp` in `src/server/db.ts`, `src/server/snapshot.ts`, `src/server/testkit.ts`

SCHEMA creates the tables, TABLES and the sql map in snapshot.ts list the ones to back up, and testApp lists the ones to empty. Nothing connects the lists: `daily` is left out of the export, while the comment calls a full export 'everything'.

**What it costs:** Whoever adds a table to SCHEMA and does not know about snapshot.ts gets backups that silently lack it, and learns so when a backup is loaded; neither a type nor a test compares the lists.

**Suggested fix:** Give the decision one owner, whose interface does not mention it, used by all of them.

<sub>aposd/back-door-leakage · A Philosophy of Software Design (1st ed.), §5.2</sub>

### 41. Several places each have to know The number of stretches a track is counted in, and nothing says so: `SCHEMA` and `STRETCHES` (note)

`SCHEMA` and `STRETCHES` in `src/server/db.ts`, `src/server/stats.ts`

STRETCHES in stats.ts is 50, and db.ts writes array[50] twice as the default size of the falls and ends columns. The upsert in statsRoutes adds the stored and the new array element by element, which only works while both have the same length.

**What it costs:** Whoever changes STRETCHES gets no error: for every track that already has counters, the longer array is padded with nulls when the two are added, and those stretches stay null. Nothing at the constant says that stored rows depend on it.

**Suggested fix:** Give the decision one owner, whose interface does not mention it, used by all of them.

<sub>aposd/back-door-leakage · A Philosophy of Software Design (1st ed.), §5.2</sub>

### 42. Several places each have to know The messages between the server and its worker thread, and nothing says so: `WorkerLike`, `createJobs` and `src/server/worker.ts` (note)

`WorkerLike`, `createJobs` and `src/server/worker.ts` in `src/server/jobs.ts`, `src/server/worker.ts`

worker.ts types the job inline ({ kind: 'replay', def, replay } or { kind: 'check', rows, force }) and answers { ok, result }. createJobs builds and reads the same messages separately as unknown and any, so no type links the two ends.

**What it costs:** Whoever adds a kind of job or renames a field in one file gets a clean type check and a job that the worker answers wrongly or with ok: false, which reaches the player as a refused request; jobs.test.ts uses a hand-made worker and does not notice.

**For callers:** `postMessage(m: unknown); on(event, cb: (m: any) => void)` becomes `postMessage(job: Job); on('message', cb: (m: Done) => void) // Job and Done exported from one file`

**Suggested fix:** Give the decision one owner, whose interface does not mention it, used by all of them.

<sub>aposd/back-door-leakage · A Philosophy of Software Design (1st ed.), §5.2</sub>

### 43. Several places each have to know the server's rules for makers, written again on the page, and nothing says so: `LIMITS`, `RULES`, `createMineScreen.render`, `createMineScreen.renderPanel` and 5 more (note)

`LIMITS`, `RULES`, `createMineScreen.render`, `createMineScreen.renderPanel` and 5 more in `src/server/limits.ts`, `src/server/mine.ts`, `src/shell.ts`, `src/ui/mineScreen.ts`

mineScreen.ts repeats the 25 players, 10 votes and 3.5 stars of server/mine.ts::EARN, and the 20 private places, the 100 best and the 6 months of LIMITS. Only the number of public places comes from the server.

**What it costs:** Whoever changes privateTracks, keepMonths or EARN on the server ships a page that still promises the old numbers: makers read 'of 20' on a shelf that holds 10, or see three ticked goals and get no extra place.

**For callers:** `h('span', '', `PRIVATE · ${priv.length} of 20`)` becomes `h('span', '', `PRIVATE · ${priv.length} of ${data.rules.privatePlaces}`)`

**Suggested fix:** Give the decision one owner, whose interface does not mention it, used by all of them.

<sub>aposd/back-door-leakage · A Philosophy of Software Design (1st ed.), §5.2</sub>

### 44. Several places each have to know what a race report may contain, and nothing says so: `LIMITS.reportFalls`, `startApp.finishRace`, `startApp.frame` and `statsRoutes` (note)

`LIMITS.reportFalls`, `startApp.finishRace`, `startApp.frame` and `statsRoutes` in `src/server/limits.ts`, `src/server/stats.ts`, `src/shell.ts`

`frame` stops collecting at a bare `race.falls.length < 40` and clamps each fall to 0..race.rows, and `finishRace` clamps the rows the same way. These are the server's conditions for a report (`reportFalls: 40` in limits.ts, `rowIn` in stats.ts), and neither side mentions the other.

**What it costs:** Whoever lowers `reportFalls` on the server makes every race with more falls than that be refused as 'bad', and because `api.report` ignores failures those races just disappear from the makers' statistics.

**For callers:** `if (race.falls.length < 40 && ...) race.falls.push(Math.max(0, Math.min(race.rows, ...)))` becomes `if (race.falls.length < REPORT_FALLS && ...) ... // one constant, imported by the client and by limits.ts`

**Suggested fix:** Give the decision one owner, whose interface does not mention it, used by all of them.

<sub>aposd/back-door-leakage · A Philosophy of Software Design (1st ed.), §5.2</sub>

### 45. Several places each have to know When a track has been tested enough to publish, and nothing says so: `createMineScreen.renderPanel`, `mineOf`, `mineRoutes` and `startApp.finishRace` (note)

`createMineScreen.renderPanel`, `mineOf`, `mineRoutes` and `startApp.finishRace` in `src/server/mine.ts`, `src/shell.ts`, `src/ui/mineScreen.ts`

The rule 'a quarter of the rows, or all of them if the test drivers were overruled' is worked out in mineOf (canPublish), in the publish route's SQL (tested and finished) and in the band route's SQL, and again on the page in finishRace and renderPanel. finishRace has only the quarter, so for an overruled track it can say 'the track can be published' when it cannot.

**What it costs:** Whoever changes the share to drive must edit five expressions in two languages and three files; one missed gives the maker a PUBLISH button that the server refuses, or the reverse.

**For callers:** `test_rows * 4 >= t.rows  /  r.rows * 4 >= t.rows  /  Math.ceil(t.rows / 4)` becomes `the server sends rowsToPublish with the track; the routes and the page compare with that`

**Suggested fix:** Give the decision one owner, whose interface does not mention it, used by all of them.

<sub>aposd/back-door-leakage · A Philosophy of Software Design (1st ed.), §5.2</sub>

### 46. Several places each have to know Which results and votes count, and nothing says so: `FIGURES`, `VISIBLE`, `mineOf`, `placesOf` and 2 more (note)

`FIGURES`, `VISIBLE`, `mineOf`, `placesOf` and 2 more in `src/server/mine.ts`, `src/server/stats.ts`, `src/server/tracks.ts`, `src/server/votes.ts`

VISIBLE and FIGURES in tracks.ts hold the rule that hidden results and the results and votes of hidden players do not count, but tracks.ts keeps them to itself. The rule is written out again in five subqueries of mineOf, three of placesOf, two queries of statsRoutes and one of voteRoutes.

**What it costs:** Whoever changes who counts, for example to leave out flagged results, must find eleven more SQL fragments in three other files; a missed one makes the players or stars in My tracks differ from those in the public list for the same track.

**For callers:** `(select count(*) from vote v join player p on p.id = v.player where v.track = t.id and not p.hidden)` becomes `one owner of the joins or database views (counted_vote, counted_result) that every query selects from`

**Suggested fix:** Give the decision one owner, whose interface does not mention it, used by all of them.

<sub>aposd/back-door-leakage · A Philosophy of Software Design (1st ed.), §5.2</sub>

### 47. Several places each have to know the predicted time of a track, and nothing says so: `judged` and `mineOf` (note)

`judged` and `mineOf` in `src/server/mine.ts`, `src/tracks/judge.ts`

judged computes predicted as Math.round(secs * 1.2) from the expert's time, and mineOf in server/mine.ts computes it again as Math.round(expert_ticks / 120 * 1.2). The server never reads the judge's value; only convert.slow.ts does.

**What it costs:** Whoever tunes the 1.2 in the judge, where the rule seems to live, changes only the converter's report: makers still see the old prediction in My tracks.

**For callers:** `predicted: Math.round(expert_ticks / 120 * 1.2)` becomes `predicted: predictedSeconds(expert_ticks)`

**Suggested fix:** Give the decision one owner, whose interface does not mention it, used by all of them.

<sub>aposd/back-door-leakage · A Philosophy of Software Design (1st ed.), §5.2</sub>

### 48. Several places each have to know Who may rate a track, and nothing says so: `resultRoutes` and `voteRoutes` (note)

`resultRoutes` and `voteRoutes` in `src/server/results.ts`, `src/server/votes.ts`

voteRoutes lets a player rate a track that is not theirs once a quarter is driven and the result is not hidden; resultRoutes works out canVote again under the comment 'the same rule the vote route applies'. It no longer is: resultRoutes does not look at whether the result is hidden.

**What it costs:** Whoever changes the rule must remember the copy; a player whose result is hidden is already told canVote and then refused as 'unraced' when they rate.

**For callers:** `answer.canVote = !t.private && t.author !== p.id && best.rows * 4 >= t.rows` becomes `answer.canVote = await mayVote(d.db, t, p.id) // the same function the vote route calls`

**Suggested fix:** Give the decision one owner, whose interface does not mention it, used by all of them.

<sub>aposd/back-door-leakage · A Philosophy of Software Design (1st ed.), §5.2</sub>

### 49. Several places each have to know the key and value of the small-screen pass, and nothing says so: `PASSED` and `startApp` (note)

`PASSED` and `startApp` in `src/shell.ts`, `src/smallScreen.ts`

smallScreen.ts keeps `PASSED = 'lightlane.small'` private, and shell.ts reads the same entry with its own literal, `sessionStorage.getItem('lightlane.small') === '1'`, for the page-view count. The copy also lacks the try/catch that smallScreen.ts needs for browsers that block storage.

**What it costs:** Whoever renames the key or stores something other than '1' breaks the `small` figure in the usage counts without any error, and the handling of blocked storage has to be repeated wherever the entry is read.

**For callers:** `track('$pageview', { ..., small: sessionStorage.getItem('lightlane.small') === '1' })` becomes `guardSmallScreen(window, document.body, small => startApp(canvas, ui, params, small))`

**Suggested fix:** Give the decision one owner, whose interface does not mention it, used by all of them.

<sub>aposd/back-door-leakage · A Philosophy of Software Design (1st ed.), §5.2</sub>

### 50. Several places each have to know how many jumps a player gets at a checkpoint, and nothing says so: `jumpWarning`, `startApp.frame` and `stepGame` (note)

`jumpWarning`, `startApp.frame` and `stepGame` in `src/shell.ts`, `src/sim/game.ts`, `src/ui/hud.ts`

stepGame adds 2 jumps at a checkpoint as a bare number. hud.ts repeats it in words: jumpWarning promises '2 more at the next checkpoint', and frame in shell.ts writes '+2 jumps' in the checkpoint hint.

**What it costs:** Whoever gives three jumps at a checkpoint changes stepGame and gets a HUD and a hint that still promise 2, and hud.test.ts, which pins the old sentence, stays green.

**For callers:** `Array.from({ length: 9 }, ...)` becomes `Array.from({ length: MOST_JUMPS }, ...)  // exported by src/sim`

**Suggested fix:** Give the decision one owner, whose interface does not mention it, used by all of them.

<sub>aposd/back-door-leakage · A Philosophy of Software Design (1st ed.), §5.2</sub>

### 51. Several places each have to know four built-in tracks to a band, and nothing says so: `BUILTINS` and `createMatchScreen` (note)

`BUILTINS` and `createMatchScreen` in `src/tracks/builtin.ts`, `src/ui/matchScreen.ts`

builtin.ts gives a track its band as Math.min(2, Math.floor(i / 4)), and matchScreen.ts repeats the expression on t.id to pick the built-in tracks of a difficulty when the server cannot be reached, although BUILTINS already carries the band.

**What it costs:** Whoever adds a fifth easy track changes builtin.ts and gets the right list online, while the match screen without a server still shows that track under MEDIUM.

**For callers:** `tracks.filter(t => Math.min(2, Math.floor(t.id / 4)) === band)` becomes `tracks.filter(t => t.band === band)`

**Suggested fix:** Give the decision one owner, whose interface does not mention it, used by all of them.

<sub>aposd/back-door-leakage · A Philosophy of Software Design (1st ed.), §5.2</sub>

### 52. Done differently from the rest of the repo: two ways to write a band, in `BUILTINS`, `Band`, `TrackLoad` and `Verdict` (note)

`BUILTINS`, `Band`, `TrackLoad` and `Verdict` in `src/gen/levels.ts`, `src/online/api.ts`, `src/tracks/builtin.ts`, `src/tracks/judge.ts`

levels.ts names the bands 'low' | 'medium' | 'high' and bandOf returns those; judge.ts, builtin.ts and api.ts write a band as 0 | 1 | 2, spelled out each time with no name. levelAt itself turns the word into a number with indexOf, and builtin.ts works its number out from the track's index instead of using bandOf.

**What it costs:** Whoever writes code that has a difficulty and needs a track's band, or the reverse, finds that bandOf's answer does not fit the band fields and adds another conversion.

**For callers:** `['low', 'medium', 'high'].indexOf(bandOf(d))` becomes `bandOf(d), with one exported Band type used by the judge, the built-in tracks and the API`

**Suggested fix:** If the new way is better, convert everything and record it in .tsubo/conventions.md.

<sub>aposd/inconsistency · A Philosophy of Software Design (1st ed.), ch. 17</sub>

### 53. `GATE_NEAR` does how a URL switch is read differently from the rest of the repo (note)

`GATE_NEAR` in `src/render/gates.ts`

GATE_NEAR reads location.search itself when gates.ts is loaded, while every other switch for reviewers goes through parseParams in params.ts, is part of Params and counts only as =1; ?gatenear works with any value and is not in the README.

**What it costs:** Whoever looks for the available switches in params.ts or the README misses this one, and a test that imports the renderer needs a browser location.

**For callers:** `const row = check ? (GATE_NEAR ? ... : check.row) : null` becomes `createRenderer(canvas, { gateNear: params.gateNear })`

**Suggested fix:** Follow the existing convention.

<sub>aposd/inconsistency · A Philosophy of Software Design (1st ed.), ch. 17</sub>

### 54. Done differently from the rest of the repo: Who is racing now, kept in the module instead of in the app, in `mineRoutes`, `racingNow`, `resultRoutes` and `seen` (note)

`mineRoutes`, `racingNow`, `resultRoutes` and `seen` in `src/server/mine.ts`, `src/server/results.ts`, `src/server/stats.ts`

resultRoutes (verifying), mineRoutes (turns) and createLimiter keep their in-memory state inside the function that makes them, so each app has its own. stats.ts keeps `seen` at module level, so every app in the process shares it and testApp, which promises a fresh app, does not reset it.

**What it costs:** Whoever tests the 'racing now' figure on a built-in track gets players left over from an earlier test in the same file, because testApp starts every clock at the same moment and the built-in tracks keep their ids.

**For callers:** `racingNow(track, now) // reads a map shared by the whole process` becomes `statsRoutes(d) keeps its own map, like resultRoutes and mineRoutes`

**Suggested fix:** Follow the existing convention.

<sub>aposd/inconsistency · A Philosophy of Software Design (1st ed.), ch. 17</sub>

### 55. `collideBalls` does collision constants outside the tuning table differently from the rest of the repo (note)

`collideBalls` in `src/sim/collide.ts`

collideBalls writes the largest sideways knock (8), the sideways share of a glancing hit (0.02) and the impact scale (push * 2) as bare numbers, while the other collision values (restitution, knockDecay, knockGrip) are in TUNING with their units.

**What it costs:** Whoever tunes how hits feel cannot reach these with the ?tune=1 panel, which shows only what is in TUNING, and has to find unexplained numbers in the formula instead.

**For callers:** `Math.max(-8, Math.min(8, v))` becomes `Math.max(-T.knockMax, Math.min(T.knockMax, v))`

**Suggested fix:** Follow the existing convention.

<sub>aposd/inconsistency · A Philosophy of Software Design (1st ed.), ch. 17</sub>

### 56. `maxTicks` does the tick rate in maxTicks differently from the rest of the repo (note)

`maxTicks` in `src/sim/replay.ts`

maxTicks in src/sim/replay.ts multiplies seconds by a literal 120, while types.ts sets the tick with DT and the rest of the sim converts with it. Outside the sim the same bare 120 stands in shown and gap (online/format.ts), judged and provenSeconds (tracks/judge.ts) and mineOf (server/mine.ts).

**What it costs:** Changing DT would leave maxTicks on the old rate, so decodeReplay rejects valid long replays or accepts overlong ones on the server.

**For callers:** `120 * (def.seconds + ...)` becomes `Math.round((def.seconds + ...) / DT)`

**Suggested fix:** Follow the existing convention.

<sub>aposd/inconsistency · A Philosophy of Software Design (1st ed.), ch. 17</sub>

### 57. `runReplay` does the test for an ended track differently from the rest of the repo (note)

`runReplay` in `src/sim/replay.ts`

game.ts exports ended(phase) for this test and stepGame uses it, but runReplay still spells it as g.phase !== 'ready' && g.phase !== 'running'.

**What it costs:** Whoever adds a phase has to find this copy as well, or the server's replay stops at a different tick from the game the player saw and rejects or misreports the result.

**For callers:** `if (g.phase !== 'ready' && g.phase !== 'running') return raceResult(g);` becomes `if (ended(g.phase)) return raceResult(g);`

**Suggested fix:** Follow the existing convention.

<sub>aposd/inconsistency · A Philosophy of Software Design (1st ed.), ch. 17</sub>

### 58. Done differently from the rest of the repo: how a request under way is told from one that failed, in `createMineScreen.loadBoard`, `createMineScreen.loadStats` and `createTracksScreen.loadBoard` (note)

`createMineScreen.loadBoard`, `createMineScreen.loadStats` and `createTracksScreen.loadBoard` in `src/ui/mineScreen.ts`, `src/ui/tracksScreen.ts`

loadStats marks a track 'loading' and then 'failed'. loadBoard just above it stores 'failed' before the request is even sent, so there 'failed' also means still loading, and the panel shows nothing in either case. In tracksScreen 'failed' means failed and gets its own line.

**What it costs:** Whoever adds a 'could not be loaded' line for the top 10 in My tracks, as the other screen has, will show it to everyone while the board is still on its way.

**For callers:** `boards.set(t.id, 'failed'); // until it answers` becomes `boards.set(t.id, 'loading');`

**Suggested fix:** Follow the existing convention.

<sub>aposd/inconsistency · A Philosophy of Software Design (1st ed.), ch. 17</sub>

### 59. `createAudio` does not say what it promises (note)

`createAudio` in `src/audio/audio.ts`

`createAudio` has no comment and `GameAudio.setMenu(on)` has none either, although `setMenu` also lifts the muffling left by a fall, stops the held warp and reverse sounds and returns to the first tune. shell.ts calls `audio.setMenu(false)` on a race restart only for that side effect and has to explain it at the call (line 467).

**What it costs:** Whoever adds another way to restart a run, or changes `setMenu`, has to read the body of audio.ts to learn that this call is also the reset after a fall; without it the music stays muffled.

**Suggested fix:** Write the interface comment a caller needs: what it does, what each argument and result means, side effects and errors.

<sub>aposd/missing-interface-comment · A Philosophy of Software Design (1st ed.), ch. 12, 13, 15</sub>

### 60. `createMusic` does not say what it promises (note)

`createMusic` in `src/audio/music.ts`

`createMusic(c, filter)` has no comment. The body shows that it steers `filter.frequency` itself, that the voices in `c` must already be connected into that filter by the caller, and that nothing sounds until `setPlaying(true)`; `Music.setPlaying` and `Music.set` are uncommented too.

**What it costs:** Whoever rewires the audio graph in audio.ts `start` (a second music bus, another effect) has to read the sequencer to learn that this filter's frequency is taken and what must feed it.

**Suggested fix:** Write the interface comment a caller needs: what it does, what each argument and result means, side effects and errors.

<sub>aposd/missing-interface-comment · A Philosophy of Software Design (1st ed.), ch. 12, 13, 15</sub>

### 61. `createInput` does not say what it promises (note)

`createInput` in `src/input/input.ts`

`createInput` has no comment, and `pressed` says only `True once per press`. The body keeps every unasked press in `fresh` until somebody asks for that code or the window loses focus, however long that takes, and it also cancels the browser's own action for the arrows and Space.

**What it costs:** The shell's `frame` returns early while a full-page screen is open, so an N pressed there is remembered and switches the music later, once that screen closes; whoever adds a key to `frame` has to read input.ts to see that.

**Suggested fix:** Write the interface comment a caller needs: what it does, what each argument and result means, side effects and errors.

<sub>aposd/missing-interface-comment · A Philosophy of Software Design (1st ed.), ch. 12, 13, 15</sub>

### 62. `createTracker` does not say what it promises (note)

`createTracker` in `src/online/analytics.ts`

createTracker has no comment of its own: nothing says that an undefined key or quiet makes it silent, that visit is the per-visit distinct id, or that an event is dropped whole and silently if a prop's key matches /key|name|player/i or its string value is longer than 40 characters.

**What it costs:** A developer adding an event with a prop such as trackName or a long text sees nothing sent and no error, and has to read the body to learn why.

**Suggested fix:** Write the interface comment a caller needs: what it does, what each argument and result means, side effects and errors.

<sub>aposd/missing-interface-comment · A Philosophy of Software Design (1st ed.), ch. 12, 13, 15</sub>

### 63. `createRenderer` does not say what it promises (note)

`createRenderer` in `src/render/renderer.ts`

createRenderer and the Renderer it returns leave out what a caller must know: that alpha is the 0..1 fraction between the last two ticks, that draw takes the whole game but does not notice a new track until setTrack is called, and that handle drops the events of a ball that has not been drawn yet.

**What it costs:** Whoever calls the renderer from another screen has to read its 120 lines to learn the order of calls, or gets the old track under the new game without an error.

**Suggested fix:** Write the interface comment a caller needs: what it does, what each argument and result means, side effects and errors.

<sub>aposd/missing-interface-comment · A Philosophy of Software Design (1st ed.), ch. 12, 13, 15</sub>

### 64. `createApp` does not say what it promises (note)

`createApp` in `src/server/app.ts`

createApp has no interface comment. Only its body shows that the routes get a different Deps from the one passed in (its db turns every database error into a 503 Refuse), that every request is counted against the per-address limit, that /api/health is always there, and that the returned function answers errors and does not reject.

**What it costs:** Whoever writes a new route has to read createApp to learn that a failed query arrives as Refuse(503, 'down') and not as a database error, so a catch around a query for one specific database error would never match.

**Suggested fix:** Write the interface comment a caller needs: what it does, what each argument and result means, side effects and errors.

<sub>aposd/missing-interface-comment · A Philosophy of Software Design (1st ed.), ch. 12, 13, 15</sub>

### 65. `newBall` does not say what it promises (note)

`newBall` in `src/sim/ball.ts`

newBall(track, lane, jumps) has no comment: nothing says that lane is a 0-based index of the five lanes, that the ball is placed halfway through the start zone, or that jumps may be Infinity for unlimited.

**What it costs:** Callers such as createGame and the ball tests have to read the body to know which lane number and which jump count to pass.

**Suggested fix:** Write the interface comment a caller needs: what it does, what each argument and result means, side effects and errors.

<sub>aposd/missing-interface-comment · A Philosophy of Software Design (1st ed.), ch. 12, 13, 15</sub>

### 66. `stepBall` does not say what it promises (note)

`stepBall` in `src/sim/ball.ts`

stepBall(b, i, track, input, rules, T, events) has no comment: it changes b in place, appends to events without clearing them, uses i only to tag events, and advances exactly one tick of DT.

**What it costs:** Each of its callers (stepGame, the bot's rollout, the test kit) had to learn from 90 lines of body that it must clear the event list itself and that one call is one tick.

**Suggested fix:** Write the interface comment a caller needs: what it does, what each argument and result means, side effects and errors.

<sub>aposd/missing-interface-comment · A Philosophy of Software Design (1st ed.), ch. 12, 13, 15</sub>

### 67. `createGame` does not say what it promises (note)

`createGame` in `src/sim/game.ts`

createGame has no comment: only the body shows that ballCount means 1 or two balls in lanes 1 and 3, that carry.clock is added to the track's seconds, that carry.jumps is added to a base of 7 and capped at 9, and that trackIndex is not used to find the track.

**What it costs:** Callers in the shell, the ghost, the server test kit and the track proofs have to read the body to pass the right index and count, and one asking for three balls silently gets two.

**Suggested fix:** Write the interface comment a caller needs: what it does, what each argument and result means, side effects and errors.

<sub>aposd/missing-interface-comment · A Philosophy of Software Design (1st ed.), ch. 12, 13, 15</sub>

### 68. `stepGame` does not say what it promises (note)

`stepGame` in `src/sim/game.ts`

stepGame has no comment: that it advances g in place by one tick, that inputs[i] drives ball i and a missing entry idles, and that g.events is replaced on each call has to be read out of the body or types.ts.

**What it costs:** Every loop that drives a game (shell, ghost, replay, judge, proof) must know to read g.events after each single call, and one that steps twice before reading loses events without an error.

**Suggested fix:** Write the interface comment a caller needs: what it does, what each argument and result means, side effects and errors.

<sub>aposd/missing-interface-comment · A Philosophy of Software Design (1st ed.), ch. 12, 13, 15</sub>

### 69. `parseTrack` does not say what it promises (note)

`parseTrack` in `src/sim/track.ts`

parseTrack(def) has no comment: it throws Error for rows that are not five wide, unknown letters, missing start or finish zones and misplaced checkpoints, and the letters it accepts are only in the private TILES map.

**What it costs:** Callers that take tracks from outside, such as prepareRace in the shell, have to read the body to learn that they must catch, and track authors to learn the letters.

**Suggested fix:** Write the interface comment a caller needs: what it does, what each argument and result means, side effects and errors.

<sub>aposd/missing-interface-comment · A Philosophy of Software Design (1st ed.), ch. 12, 13, 15</sub>

### 70. `playable` does not say what it promises (note)

`playable` in `src/tracks/playable.ts`

The file header says the repairs 'make it possible' to drive the track, but playable gives up after 60 passes, or as soon as open() finds nothing to mend, and returns the rows anyway. Nothing at the signature says the result may still have no way through, that rows must come without start and finish zones, or what filled and bridges count.

**What it costs:** A caller other than convert.slow.ts, such as an upload path that repairs drawn tracks, would take the returned rows as drivable; only reading the loop shows they still have to be judged.

**Suggested fix:** Write the interface comment a caller needs: what it does, what each argument and result means, side effects and errors.

<sub>aposd/missing-interface-comment · A Philosophy of Software Design (1st ed.), ch. 12, 13, 15</sub>

### 71. A quick reading is not enough to understand `AppState.picks`, `AppState.track` and `startApp.trackAt` (note)

`AppState.picks`, `AppState.track` and `startApp.trackAt` in `src/app.ts`, `src/shell.ts`

AppState.track is documented as `index of the track being played`, but in a match it can also be 10000 plus the server id of a player's track. The offset is `ONLINE` in ui/matchScreen.ts, and shell.ts tells the two apart in four ways: `p < ONLINE`, `tracks[i] ?? fetched.get(i)!`, `i < tracks.length` and `fetched.has(game.trackIndex)`.

**What it costs:** Whoever uses state.track or game.trackIndex as an index, as `difficultyNow(game)` does, gets a wrong answer for a player's track unless they know to check `fetched` first, as `frame` does by hand when it picks the tune.

**For callers:** `const t = tracks[i] ?? fetched.get(i)!.track` becomes `type Pick = { builtin: number } | { online: number }; const t = trackOf(pick)`

**Suggested fix:** Make it obvious: a named type, an explicit call, a rename.

<sub>aposd/nonobvious-code · A Philosophy of Software Design (1st ed.), §18.2</sub>

### 72. A quick reading is not enough to understand `reachable` (note)

`reachable` in `src/gen/check.ts`

reachable returns { finish, deadEnds: number[], traps: number[] }: deadEnds holds row numbers, but traps holds cells coded as row * 5 + lane. Its interface comment does not mention traps; the coding is given only in a remark on a local variable near the end, and playable.ts undoes it with t - 5 and out.length * 5.

**What it costs:** The next caller, for example a page that shows a maker where their track traps a ball, would read traps as rows like the list beside it and point at rows five times too far down.

**For callers:** `way.traps.map(t => t - 5).filter(t => t >= 0 && t < out.length * 5)` becomes `way.traps.map(({ row, lane }) => ...)`

**Suggested fix:** Make it obvious: a named type, an explicit call, a rename.

<sub>aposd/nonobvious-code · A Philosophy of Software Design (1st ed.), §18.2</sub>

### 73. `Track` and `track` does something a reader cannot see (note)

`Track` and `track` in `src/online/analytics.ts`

analytics.ts exports `track` and `Track` for usage counting, in a game whose central noun is the race track (sim/types `Track`); shell.ts imports both, and inside `prepareRace` a local `let track: Track` (the race track) shadows the imported analytics `track` function.

**What it costs:** A reader of shell.ts has to work out which 'track' is meant at each use, and a future edit that calls track('...') inside prepareRace hits the local Track and fails to compile or, worse, is mistaken for a track operation.

**For callers:** `track('race_end', { track: r.load.id })` becomes `usage('race_end', { track: r.load.id })`

**Suggested fix:** Make it obvious: a named type, an explicit call, a rename.

<sub>aposd/nonobvious-code · A Philosophy of Software Design (1st ed.), §18.2</sub>

### 74. A quick reading is not enough to understand `createApi.replaceKey` and `createApi.wish` (note)

`createApi.replaceKey` and `createApi.wish` in `src/online/api.ts`

The comment that explains wish ('I'd play this': counted once) stands above replaceKey's own comment, so replaceKey carries two descriptions and wish, on the line after it, has none.

**What it costs:** Whoever reads or hovers over replaceKey is told it registers interest in matches against a friend, and whoever calls wish is told nothing.

**Suggested fix:** Where it cannot be made obvious, add the one comment that tells the reader what they cannot see.

<sub>aposd/nonobvious-code · A Philosophy of Software Design (1st ed.), §18.2</sub>

### 75. `MAP` does something a reader cannot see (note)

`MAP` in `src/render/feedback.ts`

MAP gives tick and timeout a red tint with the note 'shown by the HUD', but handle in renderer.ts skips both events before it uses the tint, so it never appears; feedback.test.ts still checks that both are visible.

**What it costs:** Whoever changes the colour or strength of these two entries sees no effect and no failing test, and has to trace the skip list in another file to learn why.

**Suggested fix:** Make it obvious: a named type, an explicit call, a rename.

<sub>aposd/nonobvious-code · A Philosophy of Software Design (1st ed.), §18.2</sub>

### 76. `startApp.finishRace`, `startApp.prepareRace` and `startApp.replace` does something a reader cannot see (note)

`startApp.finishRace`, `startApp.prepareRace` and `startApp.replace` in `src/shell.ts`

shell.ts branches on error message text defined in online/api.ts: `(e as Error).message !== 'down'` in replace, `e.message === 'bad'` in finishRace, and prepareRace turns a parse failure into `throw new Error('down')` so callers treat it as a network failure.

**What it costs:** A rename of a failure code in api.ts silently changes shell behaviour (a refused key replacement stops releasing the held key) with no compiler error, and a reader of shell.ts cannot tell which strings exist.

**For callers:** `if ((e as Error).message !== 'down') holdKey(storage(), null);` becomes `if (!(e instanceof ApiError && e.code === 'down')) holdKey(storage(), null);`

**Suggested fix:** Make it obvious: a named type, an explicit call, a rename.

<sub>aposd/nonobvious-code · A Philosophy of Software Design (1st ed.), §18.2</sub>

### 77. `startApp.shareable` does something a reader cannot see (note)

`startApp.shareable` in `src/shell.ts`

The JSDoc `/** Loads an online track and resolves to the call that starts racing it. ... */` sits directly above `const shareable = ...` (line 212), while `prepareRace`, which it describes, starts 14 lines later with no comment.

**What it costs:** Editor hovers and readers attach the wrong contract to shareable, and prepareRace's contract (resolves to a starter, `best` from the tracks screen) is effectively undocumented.

**Suggested fix:** Make it obvious: a named type, an explicit call, a rename.

<sub>aposd/nonobvious-code · A Philosophy of Software Design (1st ed.), §18.2</sub>

### 78. `rollout` does something a reader cannot see (note)

`rollout` in `src/sim/driver.ts`

rollout's parameter HORIZON is upper-case like a module constant and counts ticks, while Skill.horizon and decide's horizon, one line away, count seconds.

**What it costs:** A reader editing the look-ahead takes HORIZON for a constant or for seconds and scales it wrongly by a factor of 120.

**For callers:** `rollout(b, g.track, g.rules, T, lane, jump, ticks, scratch)` becomes `rollout(b, g.track, g.rules, T, lane, jump, horizonTicks, scratch)`

**Suggested fix:** Make it obvious: a named type, an explicit call, a rename.

<sub>aposd/nonobvious-code · A Philosophy of Software Design (1st ed.), §18.2</sub>

### 79. `Ball.finishTime`, `roundWinner`, `rulesFor` and `stepGame` does something a reader cannot see (note)

`Ball.finishTime`, `roundWinner`, `rulesFor` and `stepGame` in `src/sim/game.ts`

When a match hits its limit, stepGame sets b.finishTime ??= rules.limit (99 from rulesFor), so a finishTime that is not null does not mean the ball finished. Only roundWinner's comment says that 99 means 'did not finish', and shell.ts hard-codes it as ?? 99, t >= 99 and times[0] < 99 in trackEnded and viewFor.

**What it costs:** Anyone reading finishTime as 'finished at' gets match results wrong, and changing the match limit in rulesFor silently breaks shell's 'did not finish' text.

**For callers:** `const times = [b.finishTime ?? 99, game.balls[1].finishTime ?? 99];` becomes `const times = matchTimes(game); // each a number or DNF`

**Suggested fix:** Make it obvious: a named type, an explicit call, a rename.

<sub>aposd/nonobvious-code · A Philosophy of Software Design (1st ed.), §18.2</sub>

### 80. `Rules.limit` does something a reader cannot see (note)

`Rules.limit` in `src/sim/types.ts`

Rules is { limitedJumps, warp, countdown, limit } with no comment; limit is the clock ceiling in seconds for modes without a countdown (99, and also the 'did not finish' time), but next to limitedJumps it reads as a jump limit.

**What it costs:** A reader configuring a new mode is likely to set limit as a number of jumps, ending runs at that many seconds instead.

**Suggested fix:** Make it obvious: a named type, an explicit call, a rename.

<sub>aposd/nonobvious-code · A Philosophy of Software Design (1st ed.), §18.2</sub>

### 81. A quick reading is not enough to understand `allowanceFactor` and `provenSeconds` (note)

`allowanceFactor` and `provenSeconds` in `src/tracks/judge.ts`, `src/tracks/proof.ts`

proof.ts opens with 'Test support ... Not used by the game', but judge.ts imports allowanceFactor from it to set the clock of uploaded tracks, and server/results.ts reaches it through provenSeconds.

**What it costs:** Whoever adjusts allowanceFactor to make the slow tests pass, trusting the header, changes the time limit of every track that players upload from then on.

**For callers:** `import { allowanceFactor } from './proof'` becomes `import { allowanceFactor } from './clock'`

**Suggested fix:** Make it obvious: a named type, an explicit call, a rename.

<sub>aposd/nonobvious-code · A Philosophy of Software Design (1st ed.), §18.2</sub>

### 82. The tuning object T is threaded through `createBot`, `decide`, `driverInput` and `rollout` without being used (note)

`createBot`, `decide`, `driverInput` and `rollout` in `src/sim/driver.ts`

driverInput, rollout and the function createBot returns accept T only to hand it to decide or stepBall; every caller in the repo passes the same TUNING object.

**What it costs:** Each new helper on the path to stepBall must grow a T parameter and each caller must thread it, though no caller ever passes anything but TUNING.

**Suggested fix:** Hold it in a context object owned by the top level and reached by the code that needs it.

<sub>aposd/pass-through-variable · A Philosophy of Software Design (1st ed.), §7.5</sub>

### 83. Turning a recorded span back into an input is written out in more than one place (note)

`createGhost` and `runReplay` in `src/sim/replay.ts`

runReplay in replay.ts and createGhost in online/ghost.ts both build { throttle: s.throttle / 8, steer: s.steer / 8, jump: s.jump } from a Span, repeating the scale that eighths and quantise define in replay.ts.

**What it costs:** Whoever changes the recording scale has to edit the ghost as well, or ghosts drive a different line from the run the server verified.

**For callers:** `stepGame(g, [{ throttle: s.throttle / 8, steer: s.steer / 8, jump: s.jump }], T)` becomes `stepGame(g, [inputOf(s)], T)`

**Suggested fix:** Extract it once, provided the extracted piece has a simple signature.

<sub>aposd/repetition · A Philosophy of Software Design (1st ed.), §9.3</sub>

### 84. The conversion from track to scene coordinates is written out in more than one place (note)

`createBallView.update`, `createRenderer.draw`, `createRenderer.handle` and `createWorld.setTrack` in `src/render/renderer.ts`

The step from simulation to scene position (x minus 2.5, z negated) is written out in ballView.update, for the ghost in the renderer's draw, backwards in handle (at.x + 2.5, -at.z) and as cell.x - 2 in world.setTrack; only a comment in world.ts states the rule.

**What it costs:** Whoever changes the track width or where the scene is centred has to find four expressions that look different, or balls, ghost, tiles and pulses no longer line up.

**For callers:** `mix(ghost.px, ghost.x) - 2.5, ..., -mix(ghost.pz, ghost.z)` becomes `toScene(ghost, alpha, ghostBall.position)`

**Suggested fix:** Extract it once, provided the extracted piece has a simple signature.

<sub>aposd/repetition · A Philosophy of Software Design (1st ed.), §9.3</sub>

### 85. The colour of each tile kind is written out in more than one place (note)

`EVENT_COLOR` and `TILE_COLOR` in `src/render/feedback.ts`

EVENT_COLOR repeats six colours of TILE_COLOR in world.ts (fast, slow, jump as bounce, reverse, throw, warp) as literals; the cyan of reverse is written again as CYAN in feedback.ts and as 0x2ff3ff in the renderer's draw.

**What it costs:** Whoever changes a tile's colour has to find the copies too, or the sparks and the screen tint no longer match the tile that caused them.

**For callers:** `fast: 0x3dff8f, slow: 0xff3b4e, bounce: 0x3aa0ff` becomes `fast: TILE_COLOR.fast, slow: TILE_COLOR.slow, bounce: TILE_COLOR.jump`

**Suggested fix:** Extract it once, provided the extracted piece has a simple signature.

<sub>aposd/repetition · A Philosophy of Software Design (1st ed.), §9.3</sub>

### 86. The test for being late for a gate is written out in more than one place (note)

`createHud.update` and `createRenderer.draw` in `src/render/renderer.ts`

The renderer's draw colours the gate with g.clock * TUNING.cruiseMax < check.row - g.balls[0].z and hud.ts update colours its text with g.clock * T.cruiseMax < toGate, where toGate is rounded up, so the two already differ slightly.

**What it costs:** Whoever changes when a player counts as late has to edit both, or the gate says HURRY while the HUD does not.

**For callers:** `g.clock * TUNING.cruiseMax < check.row - g.balls[0].z` becomes `lateForGate(g, T)`

**Suggested fix:** Extract it once, provided the extracted piece has a simple signature.

<sub>aposd/repetition · A Philosophy of Software Design (1st ed.), §9.3</sub>

### 87. Removing a track with everything that hangs on it is written out in more than one place (note)

`mineRoutes` and `removeTracks` in `src/server/cleanup.ts`, `src/server/mine.ts`

cleanup.ts::removeTracks deletes a track's ghost, results and votes and then the track in one statement; the DELETE route in mineRoutes has the same four-part statement again, with another condition.

**What it costs:** Whoever adds a table that refers to a track must extend both statements, or deleting a track fails on the foreign key in the one that was missed; db.ts already gave the stats tables 'on delete cascade' to avoid touching these statements.

**For callers:** `d.db.query(`with t as (...), g as (delete from ghost ...), r as (...), v as (...) delete from track ...`)` becomes `removeTracks(d.db, 'id = $1 and author = $2 and private', [id, p.id])`

**Suggested fix:** Extract it once, provided the extracted piece has a simple signature.

<sub>aposd/repetition · A Philosophy of Software Design (1st ed.), §9.3</sub>

### 88. Finding out who is asking from the key header is written out in more than one place (note)

`keyOf`, `trackRoutes` and `viewerOf` in `src/server/players.ts`, `src/server/tracks.ts`

keyOf, viewerOf and the board route in trackRoutes each read the 'x-lightlane-key' header, test it against KEY and hash it. The board route does so two lines after viewerOf has already looked up the same player, so one request asks the database for that player twice.

**What it costs:** Whoever changes how a key is sent or checked must edit all three, and the exports KEY and hashOf exist partly so that tracks.ts can redo what players.ts already does.

**For callers:** `const key = req.headers['x-lightlane-key']; const me = key && KEY.test(key) ? await findPlayer(d, hashOf(key)) : null;` becomes `const viewer = await viewerOf(d, req); // used for both the track and 'you'`

**Suggested fix:** If the callers of one module repeat it, pull it down into that module.

<sub>aposd/repetition · A Philosophy of Software Design (1st ed.), §9.3</sub>

### 89. The cap of nine jumps is written out in more than one place (note)

`createGame` and `stepGame` in `src/sim/game.ts`

The jump cap is a bare Math.min(9, ...) twice in game.ts, in createGame for carried jumps and in stepGame's checkpoint refill; ui/hud.ts draws the same nine as Array.from({ length: 9 }).

**What it costs:** Changing the cap means finding every literal 9, and missing one lets checkpoints or carries exceed the new limit.

**For callers:** `Math.min(9, b.jumpsLeft + 2)` becomes `Math.min(MAX_JUMPS, b.jumpsLeft + 2)`

**Suggested fix:** Extract it once, provided the extracted piece has a simple signature.

<sub>aposd/repetition · A Philosophy of Software Design (1st ed.), §9.3</sub>

### 90. The small building kit of the screens is written out in more than one place (note)

`askName.el`, `button`, `createMatchScreen.button`, `createTracksScreen.button` and 7 more in `src/ui/addTrack.ts`, `src/ui/matchScreen.ts`, `src/ui/nameBox.ts`, `src/ui/tracksScreen.ts`, `src/ui/voteBox.ts`

matchScreen.ts copies h, Child, BANDS and ACCENT from tracksScreen.ts, though it already imports flag from there, and the function button exists word for word in addTrack.ts, matchScreen.ts and tracksScreen.ts. nameBox.ts and voteBox.ts each have the same local el helper. The shared versions sit inside two screens, which is why keyBox.ts and statsView.ts import from 'addTrack' and 'tracksScreen'.

**What it costs:** Whoever changes what every button does (a click sound, ignoring a double press) or renames or recolours a difficulty has to find three buttons and two sets of names and colours, and whoever writes the next screen has no obvious place to import them from.

**For callers:** `function h<K extends keyof HTMLElementTagNameMap>(tag: K, ...) { ... }  // again in each screen` becomes `import { BANDS, button, h } from './dom';`

**Suggested fix:** Extract it once, provided the extracted piece has a simple signature.

<sub>aposd/repetition · A Philosophy of Software Design (1st ed.), §9.3</sub>

### 91. Almost nothing is hidden by `TRACKS` and `difficultyNow` (note)

`TRACKS` and `difficultyNow` in `src/tracks/index.ts`

index.ts holds two lines: TRACKS is generated under another name, and difficultyNow(g) is difficultyOf(g.trackIndex). It is not the folder's entry point either: BUILTINS, the judge and the rest are imported from their own files.

**What it costs:** A reader who follows TRACKS from shell.ts or main.ts opens index.ts only to be sent on to generated.ts, and has to find out that TRACKS, generated and the first twelve of BUILTINS are the same tracks.

**For callers:** `import { difficultyNow, TRACKS } from './tracks/index'` becomes `import { difficultyOf, TRACKS } from './tracks/generated'`

**Suggested fix:** Fold it into the module it serves.

<sub>aposd/shallow-module · A Philosophy of Software Design (1st ed.), §4.5</sub>

### 92. Code for the top 10 words as the default of a general name box is built into a general module: `askName` (note)

`askName` in `src/ui/nameBox.ts`

askName asks for a name and country for two uses: after a top 10 result (shell.ts) and for makers in My tracks, which passes its own title, text and buttons. The first use lives in the function as the default of `say`, and the interface comment still describes only that one.

**What it costs:** Whoever opens the box from a third place and leaves out the optional `say` congratulates the player on a top 10, and whoever rewords the top 10 moment has to look for it in the box and not in the shell, where the moment is decided.

**For callers:** `askName(ui, guess, save)` becomes `askName(ui, guess, save, { title: 'You made the top 10!', text: '...', no: 'Stay anonymous' })`

**Suggested fix:** Move it to the module that owns that use, written with the general operations.

<sub>aposd/special-purpose-code · A Philosophy of Software Design (1st ed.), §9.4</sub>

### 93. `startApp.dispatch`, `startApp.trackEnded` and `startApp.viewFor` are split by order of execution, not by what each one knows (note)

`startApp.dispatch`, `startApp.trackEnded` and `startApp.viewFor` in `src/shell.ts`

The match state (totals, rounds, matchLevel, opponent) is reset in dispatch when round 0 starts, accumulated in trackEnded when a round ends, turned into a winner and saved in dispatch on matchResult, and read again in viewFor and hudLabel: split by when things happen, all sharing the raw arrays.

**What it costs:** Changing how a match is scored (say best of five, or points per round) means editing four functions in step and keeping their shared assumptions about rounds and totals in sync.

**Suggested fix:** Reorganise around knowledge: one module owns each decision and offers every operation that depends on it.

<sub>aposd/temporal-decomposition · A Philosophy of Software Design (1st ed.), §5.3</sub>

### 94. The name does not say what it stands for: `Ctx` (note)

`Ctx` in `src/gen/pieces.ts`

The exported Ctx holds L, r and t with no comment on any of them: the level's rule values, the random numbers and the position along the track from 0 to 1. In check.ts L is a function that returns a Level and r is a row number.

**What it costs:** Whoever writes a new piece meets conditions such as c.t >= 0.15 and c.r.int(4, c.L.narrowMax) and has to open build in generate.ts to learn that t is a share of the track and not a row, a tile or a time.

**For callers:** `c.t >= 0.15` becomes `c.position >= 0.15`

**Suggested fix:** Rename it to say what it is, precisely enough to form a picture.

<sub>aposd/vague-name · A Philosophy of Software Design (1st ed.), §14.3</sub>

### 95. The name does not say what it stands for: `challengeText` (note)

`challengeText` in `src/online/challenge.ts`

In challengeText players and finished leave the sender out; in bragLine just below, and in the server's Posted that shell.ts passes on, players includes the player. copyChallenge in shell.ts therefore subtracts 1 and done by hand, while mineScreen.ts passes a track's figures as they are because those already leave the maker out.

**What it costs:** Whoever builds a challenge from another answer of the API and passes players straight through compiles cleanly and sends a message that counts the sender among the others.

**For callers:** `challengeText({ ..., finished: r.posted.finishers - done, players: r.posted.players - 1 })` becomes `challengeText({ ..., otherFinishers: r.posted.finishers - done, otherPlayers: r.posted.players - 1 })`

**Suggested fix:** Rename it to say what it is, precisely enough to form a picture.

<sub>aposd/vague-name · A Philosophy of Software Design (1st ed.), §14.3</sub>

### 96. `run` uses a name that could mean anything (note)

`run` in `src/sim/testkit.ts`

testkit.ts exports run(b, track, input, seconds, rules), which steps the physics of one ball for some seconds; elsewhere in the code a run is a player's whole attempt (the Run type in proof.ts) and runReplay plays a whole game.

**What it costs:** A reader of the physics tests has to open the test kit to see that run(...) moves a single ball without clock, score or phases.

**For callers:** `run(b, flat, go, 1)` becomes `stepBallFor(b, flat, go, 1)`

**Suggested fix:** Rename it to say what it is, precisely enough to form a picture.

<sub>aposd/vague-name · A Philosophy of Software Design (1st ed.), §14.3</sub>

### 97. `testApp` both changes state and returns a value (note)

`testApp` in `src/server/testkit.ts`

testApp deletes everything but the built-in tracks before it returns an app, and all apps of a test file share one database, so asking for a second app wipes the data of the first. mine.test.ts and results.test.ts each wrote their own `keep` helper, which rebuilds the app and the request by hand, and the one in results.test.ts says why: 'testApp would empty the database'.

**What it costs:** Whoever writes a test that needs the same data under another limit or another set of jobs cannot call testApp again, and copies `keep` a third time; a change to Req or to the key header then has to be made in testkit.ts and in every copy.

**For callers:** `const t = await testApp(); const low = await keep(t, { ghostBytes: 10 }) // own helper in each test file` becomes `await emptyDb(); const t = appOn(db); const low = appOn(db, { limits: { ...LIMITS, ghostBytes: 10 } })`

**Suggested fix:** Split it: a query that returns the value and changes nothing, and a command that changes state and returns nothing.

<sub>ctfiyh/command-query-separation · Code That Fits in Your Head, §8.1.6</sub>

### 98. `build` juggles more things at once than a reader can track (note)

`build` in `src/gen/generate.ts`

The main loop of build carries last, greenEnd, green, gaps, zones, forks, out, pieces and hints from one turn to the next, next to the fixed total, limit, tail, gapBudget, cyanBudget, forksWanted, r, has and ctx.

**What it costs:** Whoever adds a piece with a budget of its own adds one more total, one more counter, one more filter line and one more update at the end, and has to see how all of them interact with the others in the loop.

**Suggested fix:** Group values that belong together into one named type.

<sub>ctfiyh/count-the-variables · Code That Fits in Your Head, §7.2.1 and §7.2.7</sub>

### 99. `createRenderer` juggles more things at once than a reader can track (note)

`createRenderer` in `src/render/renderer.ts`

createRenderer keeps about twenty names alive for its inner functions, among them four arrays with one entry per ball (balls, positions, rush, fx) that draw fills, handle changes and scenePass.render reads.

**What it costs:** Whoever adds something per ball has to keep four parallel arrays in step across three functions and know which of them may still be empty.

**Suggested fix:** Group values that belong together into one named type.

<sub>ctfiyh/count-the-variables · Code That Fits in Your Head, §7.2.1 and §7.2.7</sub>

### 100. `startApp` juggles more things at once than a reader can track (note)

`startApp` in `src/shell.ts`

startApp holds 54 parameters, locals and closure variables. The mutable ones (state, game, race, dare, copiedFor, voting, totals, rounds, matchLevel, opponent, newRecord, hintsShown, acc, last, lastContact, jumpLocked, credits, ...) can be read and written by every inner function for as long as the page lives.

**What it costs:** Whoever adds state for a new mode or changes when a run resets has to search all 503 lines to learn who else writes it; `hintsShown = 0`, for one, is reset both in `dispatch` and in the R branch of `frame`.

**For callers:** `let totals, rounds, matchLevel, opponent; // written in dispatch and trackEnded, read in viewFor and hudLabel` becomes `const match = createMatch(level); match.roundEnded(game); match.score()`

**Suggested fix:** Group values that belong together into one named type.

<sub>ctfiyh/count-the-variables · Code That Fits in Your Head, §7.2.1 and §7.2.7</sub>

### 101. `stepBall` juggles more things at once than a reader can track (note)

`stepBall` in `src/sim/ball.ts`

stepBall holds its seven parameters plus lastX, lastZ, pressed, steer, tile and entered live across the grounded block while changing a dozen fields of b.

**What it costs:** Whoever changes one tile effect has to keep track of all of these to be sure that a later branch does not depend on the value.

**Suggested fix:** Group values that belong together into one named type.

<sub>ctfiyh/count-the-variables · Code That Fits in Your Head, §7.2.1 and §7.2.7</sub>

### 102. `collideBalls` juggles more things at once than a reader can track (note)

`collideBalls` in `src/sim/collide.ts`

Inside the inner loop of collideBalls a, b, dx, dy, dz, flat, nx, nz, push, side, closing and impulse are live together, next to min, T and events.

**What it costs:** Whoever changes the sideways knock has to work out which of a dozen short names the forward impulse further down still needs.

**Suggested fix:** Extract a stretch that uses its own few variables.

<sub>ctfiyh/count-the-variables · Code That Fits in Your Head, §7.2.1 and §7.2.7</sub>

### 103. `createBot` juggles more things at once than a reader can track (note)

`createBot` in `src/sim/driver.ts`

The function createBot returns keeps plan, wait, tick, idle, acting, queue and r as state across calls, next to skill and the per-call b, pressed and brake.

**What it costs:** Whoever changes the reaction delay has to work out how seven variables that survive between ticks interact, and which of them must be reset after a fall.

**Suggested fix:** Extract a stretch that uses its own few variables.

<sub>ctfiyh/count-the-variables · Code That Fits in Your Head, §7.2.1 and §7.2.7</sub>

### 104. `rollout` juggles more things at once than a reader can track (note)

`rollout` in `src/sim/driver.ts`

rollout takes eight parameters and keeps b, jumps, bad, k and e live in its loop; the plan (lane, jump) and the context (track, rules, T) all arrive separately although a Plan type exists.

**What it costs:** Whoever changes how the bot judges a plan has to keep thirteen values in mind, and decide has to line up eight positional arguments.

**For callers:** `rollout(b, g.track, g.rules, T, lane, jump, ticks, scratch)` becomes `rollout(g, i, T, { lane, jump }, ticks)`

**Suggested fix:** Group values that belong together into one named type.

<sub>ctfiyh/count-the-variables · Code That Fits in Your Head, §7.2.1 and §7.2.7</sub>

### 105. `createGame` juggles more things at once than a reader can track (note)

`createGame` in `src/sim/game.ts`

createGame's five parameters (mode, track, trackIndex, ballCount, carry) and its locals rules, jumps and lanes are all live in one return literal; track and trackIndex always travel as a pair.

**What it costs:** Each caller has to pass a track and a matching index in the right order, and whoever adds a starting value has eight names to follow through the literal.

**Suggested fix:** Group values that belong together into one named type.

<sub>ctfiyh/count-the-variables · Code That Fits in Your Head, §7.2.1 and §7.2.7</sub>

### 106. `decodeReplay` juggles more things at once than a reader can track (note)

`decodeReplay` in `src/sim/replay.ts`

decodeReplay keeps bytes, maxTicks, bad, spans, total, at, count, throttle and steer live in its decode loop.

**What it costs:** Whoever changes the replay byte layout has to follow the offsets, the range checks and the running total at the same time.

**Suggested fix:** Extract a stretch that uses its own few variables.

<sub>ctfiyh/count-the-variables · Code That Fits in Your Head, §7.2.1 and §7.2.7</sub>

### 107. `until` juggles more things at once than a reader can track (note)

`until` in `src/sim/testkit.ts`

until in testkit.ts takes six parameters (b, track, input, type, rules, maxSeconds) and keeps events and n live in its loop.

**What it costs:** A test author who only wants a longer time limit has to spell out the rules argument first to reach the sixth position.

**Suggested fix:** Group values that belong together into one named type.

<sub>ctfiyh/count-the-variables · Code That Fits in Your Head, §7.2.1 and §7.2.7</sub>

### 108. `open` juggles more things at once than a reader can track (note)

`open` in `src/tracks/playable.ts`

Inside the relaxation loop of open the reader needs rows, n, at, cost, from, via, fill, cut, r, l, c, go, side and free together, and from, via and end live on into the walk back that fills the tiles.

**What it costs:** Whoever adjusts one move, for example the length of a jump over a cut, has to work out what cost, from and via must hold for it, and how the walk back at the end reads them.

**Suggested fix:** Extract a stretch that uses its own few variables.

<sub>ctfiyh/count-the-variables · Code That Fits in Your Head, §7.2.1 and §7.2.7</sub>

### 109. `createMatchScreen` juggles more things at once than a reader can track (note)

`createMatchScreen` in `src/ui/matchScreen.ts`

`picks` holds numbers that are either the index of a built-in track or ONLINE (10000) plus a server id, and the names live in a separate `names` map that add() and quick() must fill before the number is picked. shell.ts::startApp takes the number apart again with `p < ONLINE` and `p - ONLINE`.

**What it costs:** Whoever adds another way to pick a track, such as 'play this again' or a shared match, must know both the offset and the names.set step; if the second is forgotten, the round slot and the name shown as the match starts are blank.

**For callers:** `on.start([3, 10042])  // 3 is built in, 10042 is server track 42` becomes `on.start([{ builtin: 3, name: 'Chicane' }, { online: 42, name: 'Tough Cookie' }])`

**Suggested fix:** Group values that belong together into one named type.

<sub>ctfiyh/count-the-variables · Code That Fits in Your Head, §7.2.1 and §7.2.7</sub>

### 110. `createMineScreen` juggles more things at once than a reader can track (note)

`createMineScreen` in `src/ui/mineScreen.ts`

The four variables live for as long as the screen and together say whether an action may start, but each function checks its own selection: test() only `busy`, rename() `asking` and `modal`, device() those three, addTrack() all four and `data`, and publish(), remove() and rate() none.

**What it costs:** Whoever adds an action to a track has to work out which of the four flags to check, and a miss shows: rename() does not look at `busy`, so the name box can be opened while a test is loading and then stays up over the race, as close() only closes `modal`.

**For callers:** `if (busy || modal || asking || failed || !data) return;` becomes `if (doing !== 'nothing') return;  // one value: 'nothing' | 'loading a test' | 'box' | 'name box' | 'unavailable'`

**Suggested fix:** Group values that belong together into one named type.

<sub>ctfiyh/count-the-variables · Code That Fits in Your Head, §7.2.1 and §7.2.7</sub>

### 111. `createMusic.schedule` has more paths through it than fit in your head (note)

`createMusic.schedule` in `src/audio/music.ts`

`schedule` mixes the step number, `menu`, `warp`, the layers and the tune's options in one body. The bass alone picks its steps with a three-level conditional on `tune.bass` (lines 43-46) and its note length with a second test of the same names (line 47); any name not listed is played as 'sixteenths'.

**What it costs:** Whoever adds a bass pattern for a new tune extends the union in tunes.ts, the nested conditional and the separate note-length test; the compiler reports neither of the last two, and a missed one plays as straight sixteenths.

**For callers:** `const [on, up] = tune.bass === 'eighths' ? [...] : tune.bass === 'offbeat' ? [...] : ...` becomes `const { on, up, length } = BASS[tune.bass]; // Record<Tune['bass'], ...>: a missing pattern does not compile`

**Suggested fix:** Replace branching with data: a lookup table or a polymorphic type.

<sub>ctfiyh/cyclomatic-complexity · Code That Fits in Your Head, §7.1.2</sub>

### 112. `build` has more paths through it than fit in your head (note)

`build` in `src/gen/generate.ts`

One loop turn of build decides whether a clean stretch or a fork is due, which pieces the budgets, the last piece and the distance from green allow, how much clean road a piece needs around it, which tutorial hints it earns and which counters move.

**What it costs:** Whoever changes one of these, such as when a fork is due, reads all of them, because nothing in the loop says which conditions are independent; the choice of allowed pieces and the hints could each be read alone.

**Suggested fix:** Extract the cohesive parts into well-named functions that can each be understood alone.

<sub>ctfiyh/cyclomatic-complexity · Code That Fits in Your Head, §7.1.2</sub>

### 113. `createRenderer.handle` has more paths through it than fit in your head (note)

`createRenderer.handle` in `src/render/renderer.ts`

handle has a complexity of 17: an early exit for undrawn balls, a skip list, conditions on the event type, on the feedback fields and on whether the ball is already reversed all follow each other in one loop.

**What it costs:** Whoever adds an event has to work through every condition to know which of ring, tint, flash, shake and streak it will really get.

**Suggested fix:** Replace branching with data: a lookup table or a polymorphic type.

<sub>ctfiyh/cyclomatic-complexity · Code That Fits in Your Head, §7.1.2</sub>

### 114. `createLimiter.take` has more paths through it than fit in your head (note)

`createLimiter.take` in `src/server/limits.ts`

createLimiter.take decides whether one more use of a key is allowed, and between those lines also decides when to sweep expired keys (sweepAt, swept, 10,000 and 50,000 keys, one second) and when to forget the oldest key. The two concerns meet only at 'a new key needs room'.

**What it costs:** Whoever changes how a use is counted, for example to a sliding window, has to work through the four sweeping conditions first to be sure they are not part of the counting.

**Suggested fix:** Extract the cohesive parts into well-named functions that can each be understood alone.

<sub>ctfiyh/cyclomatic-complexity · Code That Fits in Your Head, §7.1.2</sub>

### 115. `startApp.dispatch` has more paths through it than fit in your head (note)

`startApp.dispatch` in `src/shell.ts`

dispatch nests conditions on state.screen, prev.screen, state.mode and state.round (`state.screen === 'playing' && prev.screen !== 'paused'`, then mode, then `state.round === 0`), and then opens and closes four screens and the vote box by further screen tests.

**What it costs:** Whoever adds a mode or a screen has to work out which of the later screen tests also fire for the new pair of screens, for example whether the backdrop is swapped or a match result is counted twice.

**For callers:** `dispatch(a) // decides and does everything inline` becomes `dispatch(a) // calls startRun(prev), recordMatch(), showScreen(state.screen)`

**Suggested fix:** Extract the cohesive parts into well-named functions that can each be understood alone.

<sub>ctfiyh/cyclomatic-complexity · Code That Fits in Your Head, §7.1.2</sub>

### 116. `startApp.frame` has more paths through it than fit in your head (note)

`startApp.frame` in `src/shell.ts`

frame mixes menu forwarding, global keys, gamepad menu moves, the playing step with race recording, ghost, falls, hints and track end, the backdrop, drawing and the fps readout, with conditions on state.screen, game.mode and race throughout.

**What it costs:** Whoever changes one of these, such as the backdrop rule or a new key, has to check by reading that the early return for open menus and the `stepped` flag still hold for the other jobs, since no test runs the shell.

**For callers:** `frame(now) // one 68-line body` becomes `frame(now) // forwardPad(menu) or globalKeys(); playTicks(r.steps) or backdropTicks(r.steps); drawScene(stepped)`

**Suggested fix:** Extract the cohesive parts into well-named functions that can each be understood alone.

<sub>ctfiyh/cyclomatic-complexity · Code That Fits in Your Head, §7.1.2</sub>

### 117. `startApp.viewFor` has more paths through it than fit in your head (note)

`startApp.viewFor` in `src/shell.ts`

viewFor's top level is a flat screen switch, but its raceDone, trackDone and matchResult cases each juggle several independent conditions (race, game.stranded, race.mine, race.status, dare, shareable(race) and copiedFor; took and finish times under 99; w, wins and the next rival).

**What it costs:** Whoever adds a line or a button to a race result has to work through nested spreads on one 200-character line, and must also keep the hard-coded focus index 2 in step with the button order.

**For callers:** `case 'raceDone': return { title: ..., lines: race ? [...] : [], buttons: [...], focus: ... };` becomes `case 'raceDone': return raceDoneView(...);`

**Suggested fix:** Extract the cohesive parts into well-named functions that can each be understood alone.

<sub>ctfiyh/cyclomatic-complexity · Code That Fits in Your Head, §7.1.2</sub>

### 118. `stepBall` has more paths through it than fit in your head (note)

`stepBall` in `src/sim/ball.ts`

stepBall has a complexity of 48: death and respawn, early jump release, the effects of seven tile kinds mixed with warp and throttle, the choice between throw, bounce and jump, and landing are one function.

**What it costs:** Whoever adds a tile or changes warp has to check the change against every other condition in the function, and a mistake also breaks the replay of stored results.

**Suggested fix:** Extract the cohesive parts into well-named functions that can each be understood alone.

<sub>ctfiyh/cyclomatic-complexity · Code That Fits in Your Head, §7.1.2</sub>

### 119. `isStranded` has more paths through it than fit in your head (note)

`isStranded` in `src/sim/game.ts`

isStranded opens with a five-part guard, then looks for a gap, applies an exception for race checkpoints and scans for jump tiles from the respawn spot.

**What it costs:** Whoever changes when a run ends for lack of jumps has to hold ball state, mode, checkpoint order and respawn position in mind to avoid ending a run that could go on.

**Suggested fix:** Extract the cohesive parts into well-named functions that can each be understood alone.

<sub>ctfiyh/cyclomatic-complexity · Code That Fits in Your Head, §7.1.2</sub>

### 120. `stepGame` has more paths through it than fit in your head (note)

`stepGame` in `src/sim/game.ts`

stepGame has a complexity of 25: conditions on g.mode, g.phase, rules.countdown and each ball's finishTime are interleaved and end in a four-way choice between finished, timeout, stranded and match limit.

**What it costs:** Whoever adds a mode or a way to end a track has to work out which combinations of mode, phase and countdown reach each branch.

**Suggested fix:** Extract the cohesive parts into well-named functions that can each be understood alone.

<sub>ctfiyh/cyclomatic-complexity · Code That Fits in Your Head, §7.1.2</sub>

### 121. `open` has more paths through it than fit in your head (note)

`open` in `src/tracks/playable.ts`

open runs a cheapest-path search with three kinds of move, each guarded by its own mix of cut(r + 1), cut(r + 2), r + 2 < n and free, several loops to a line, and then walks the path back and changes rows in place.

**What it costs:** Whoever fixes a track that open mends badly has to follow the move conditions and the filling together; finding the cells to fill and filling them could be two functions, the first testable on its own.

**Suggested fix:** Extract the cohesive parts into well-named functions that can each be understood alone.

<sub>ctfiyh/cyclomatic-complexity · Code That Fits in Your Head, §7.1.2</sub>

### 122. `playable` has more paths through it than fit in your head (note)

`playable` in `src/tracks/playable.ts`

While walking the drawn rows, playable tests jumped in three places (the width of a jump, how far apart lanes may be, where a crossing is spliced in), together with apart, flown and the nested conditions that build cross. The mending loop of step 6 then follows in the same function and needs only out.

**What it costs:** Whoever changes how a crossing is laid keeps the state of jumps and bounces in mind at the same time; laying a crossing and mending the result are steps that could be understood alone.

**Suggested fix:** Extract the cohesive parts into well-named functions that can each be understood alone.

<sub>ctfiyh/cyclomatic-complexity · Code That Fits in Your Head, §7.1.2</sub>

### 123. `keyBox.draw` has more paths through it than fit in your head (note)

`keyBox.draw` in `src/ui/keyBox.ts`

keyBox.draw holds the become, replace and main views as three branches, mixes in `shown`, `copied`, `fresh`, `busy`, `note` and `said` as inline conditions, and ends with a focus line that asks again which view it is and whether it is `fresh`.

**What it costs:** Whoever adds a way to hand over a key, such as a QR code, or changes the wording for a fresh browser has to follow six flags through the main branch and then fix the selector in the last line, which finds the button to focus by view and class name.

**Suggested fix:** Extract the cohesive parts into well-named functions that can each be understood alone.

<sub>ctfiyh/cyclomatic-complexity · Code That Fits in Your Head, §7.1.2</sub>

### 124. `createMineScreen.renderPanel` has more paths through it than fit in your head (note)

`createMineScreen.renderPanel` in `src/ui/mineScreen.ts`

mineScreen.renderPanel draws two different panels. `t.private` is asked again for the four stats, the way to publishing, the caption, the expert time and the chips, and in publicFacts, and within the private half `t.unproven`, `done` and `t.test` select among further sentences.

**What it costs:** Whoever changes what a maker sees of a private track, for example a new step before publishing, has to work out which of the inline conditions also apply to public, hidden and unproven tracks, and there is no test that says when one was missed.

**Suggested fix:** Extract the cohesive parts into well-named functions that can each be understood alone.

<sub>ctfiyh/cyclomatic-complexity · Code That Fits in Your Head, §7.1.2</sub>

### 125. `build` does not fit on one screen (note)

`build` in `src/gen/generate.ts`

build is 63 lines: it sums budgets, prepares the start and the ending, and then runs a 37-line loop whose nine counters and lists are declared above it and updated at its end.

**What it costs:** Whoever adds a piece or a rule scrolls between the budgets at the top, the filter in the middle and the updates at the bottom to change them together.

**Suggested fix:** Extract the parts that have a clear description of their own.

<sub>ctfiyh/eighty-twenty-four · Code That Fits in Your Head, §7.1.3</sub>

### 126. `createEffects` does not fit on one screen (note)

`createEffects` in `src/render/feedback.ts`

createEffects is 67 lines that hold two separate effects, a pool of rings and a pool of sparks, each with its own setup, its own part of spawn and its own loop in update.

**What it costs:** Whoever changes the rings has to scroll past the spark buffers three times to find the lines that belong to them.

**Suggested fix:** Extract the parts that have a clear description of their own.

<sub>ctfiyh/eighty-twenty-four · Code That Fits in Your Head, §7.1.3</sub>

### 127. `createRenderer` does not fit on one screen (note)

`createRenderer` in `src/render/renderer.ts`

createRenderer is 122 lines of up to 208 columns that build the scene, the ghost ball, the colour wash and the bloom passes and also define draw and handle, which change state declared at the top.

**What it costs:** Whoever changes the camera or the ghost has to scroll through the whole function to see where fx, rush and positions are set before they are read.

**Suggested fix:** Extract the parts that have a clear description of their own.

<sub>ctfiyh/eighty-twenty-four · Code That Fits in Your Head, §7.1.3</sub>

### 128. `createWorld` does not fit on one screen (note)

`createWorld` in `src/render/world.ts`

createWorld is 96 lines that build four independent things, the tiles, the stars, the striped sun and the dust, with the tile state declared at the top and used again only after all the scenery.

**What it costs:** Whoever changes how tiles are drawn has to read past the sky, sun and dust code to connect tiles, index and pulses with setTrack and pulse.

**Suggested fix:** Extract the parts that have a clear description of their own.

<sub>ctfiyh/eighty-twenty-four · Code That Fits in Your Head, §7.1.3</sub>

### 129. `mineRoutes` does not fit on one screen (note)

`mineRoutes` in `src/server/mine.ts`

mineRoutes holds the turn-taking queue, the checks before an upload, the copy search and the full bodies of the six /api/mine routes, three of them (upload, publish, replace) about 30 lines each of ordered checks and SQL. A handler can only be read together with closures defined up to 100 lines above it.

**What it costs:** Whoever changes one route, such as the order of checks for publishing, has to scroll between the handler and the helpers at the top and check which of the other five routes share them.

**Suggested fix:** Extract the parts that have a clear description of their own.

<sub>ctfiyh/eighty-twenty-four · Code That Fits in Your Head, §7.1.3</sub>

### 130. `resultRoutes` does not fit on one screen (note)

`resultRoutes` in `src/server/results.ts`

The one handler in resultRoutes checks the request, replays the run, stores the result within the caps, proves an overruled track, works out rank and voting, and keeps the record's ghost and counter. Its `answer` object starts with placeholder values (rank 0, record false, players 0) that later lines fill in, so what is true of it depends on how far down one is.

**What it costs:** Whoever adds something to the answer or a further effect of a new record must follow answer, kept, best and counts through the whole handler to see which are settled at that point; storing the result and keeping the ghost can each be named and read alone.

**Suggested fix:** Extract the parts that have a clear description of their own.

<sub>ctfiyh/eighty-twenty-four · Code That Fits in Your Head, §7.1.3</sub>

### 131. `startApp` does not fit on one screen (note)

`startApp` in `src/shell.ts`

startApp is 503 lines: setup, the race and match helpers, dispatch, finishRace, trackEnded, settings, viewFor, frame and the start-up switches all live inside one closure and share its variables.

**What it costs:** Whoever changes one part, such as how a match is scored or how a race is posted, has to scroll the whole file to see which other inner functions touch the same variables, and none of it can be imported by a test.

**For callers:** `startApp(canvas, ui, params) // everything inside` becomes `startApp(canvas, ui, params) // wires createMatch(), createRaceSession(api, ...) and views.ts together`

**Suggested fix:** Extract the parts that have a clear description of their own.

<sub>ctfiyh/eighty-twenty-four · Code That Fits in Your Head, §7.1.3</sub>

### 132. `startApp.dispatch` does not fit on one screen (note)

`startApp.dispatch` in `src/shell.ts`

dispatch is 39 lines of state.screen and prev.screen tests that start runs, reset match totals, record match results, swap the backdrop and open or close four screens, all reading and writing closure state.

**What it costs:** Whoever changes how a run starts has to read past match bookkeeping and screen switching to be sure the order of `game = ...`, `audio.setMenu`, `hud.show` and `screens.show(viewFor())` still holds.

**Suggested fix:** Extract the parts that have a clear description of their own.

<sub>ctfiyh/eighty-twenty-four · Code That Fits in Your Head, §7.1.3</sub>

### 133. `startApp.finishRace` does not fit on one screen (note)

`startApp.finishRace` in `src/shell.ts`

finishRace is 38 lines with nested promise callbacks that read and set r.status, r.best, r.posted, voting and timers, with separate paths for runs that are not posted, private tests, celebrations, the name box and the vote box.

**What it costs:** Whoever changes what follows a posted result, say asking for the vote before the name, has to trace the `still()` check, two timers and the final redraw across the whole function.

**For callers:** `api.submit(...).then(posted => { /* status, celebration, name box, vote box */ })` becomes `api.submit(...).then(posted => { r.status = postedStatus(posted, r); askAfterwards(r, posted); })`

**Suggested fix:** Extract the parts that have a clear description of their own.

<sub>ctfiyh/eighty-twenty-four · Code That Fits in Your Head, §7.1.3</sub>

### 134. `startApp.frame` does not fit on one screen (note)

`startApp.frame` in `src/shell.ts`

frame is 68 lines covering input, stepping, race recording, hints, audio, the backdrop, drawing and the fps readout, using `r`, `stepped` and closure state across the whole body.

**What it costs:** Whoever touches the drawing at the end has to scroll back through both stepping branches to know when `stepped` is true and which game is on screen.

**Suggested fix:** Extract the parts that have a clear description of their own.

<sub>ctfiyh/eighty-twenty-four · Code That Fits in Your Head, §7.1.3</sub>

### 135. `stepBall` does not fit on one screen (note)

`stepBall` in `src/sim/ball.ts`

stepBall runs for 90 lines of up to 132 columns, and the grounded block alone spans nearly 50 lines that set and reuse tile, entered and steer.

**What it costs:** Whoever edits the landing code at the bottom has to scroll back to see what the grounded block left in chain, sinceLand and grounded.

**Suggested fix:** Extract the parts that have a clear description of their own.

<sub>ctfiyh/eighty-twenty-four · Code That Fits in Your Head, §7.1.3</sub>

### 136. `stepGame` does not fit on one screen (note)

`stepGame` in `src/sim/game.ts`

stepGame is 73 lines that change g in stages (step, collide, checkpoints, start, clock, scores, finishes, ending), where later stages depend on the phase, clock and finishTime that earlier ones set.

**What it costs:** Whoever changes scoring has to read the whole function to learn whether the clock and the phase have already moved for this tick.

**Suggested fix:** Extract the parts that have a clear description of their own.

<sub>ctfiyh/eighty-twenty-four · Code That Fits in Your Head, §7.1.3</sub>

### 137. `createMatchScreen.render` does not fit on one screen (note)

`createMatchScreen.render` in `src/ui/matchScreen.ts`

matchScreen.render is 67 lines that draw the difficulty tabs, footer, list buttons, track rows, round slots, the choice of rival and the start buttons. `start`, `want` and `few` are worked out ahead of a single replaceChildren call of 26 lines whose last line alone draws Quick match and all its conditions.

**What it costs:** Whoever makes the planned friend rival real has to find each place where `friend` matters in that one block (the start label and its disabled state, the kind buttons, the rival box, Quick match) with the track table and the round slots in between.

**Suggested fix:** Extract the parts that have a clear description of their own.

<sub>ctfiyh/eighty-twenty-four · Code That Fits in Your Head, §7.1.3</sub>

### 138. `createMineScreen` does not fit on one screen (note)

`createMineScreen` in `src/ui/mineScreen.ts`

createMineScreen holds the loading of tracks, boards and statistics, the welcome page, the list, the detail panel, the actions, three boxes and the keys, all over the same sixteen or so closure variables. The panel with its two caches (renderPanel, loadBoard, loadStats, warning) has a description of its own: what is known about one track.

**What it costs:** Whoever adds a fact or an action to a track scrolls between `actions`, `renderPanel`, the loaders and the state at the top, and must check by reading that `visit`, `shownId`, `act` and `note` are still reset where they should be.

**Suggested fix:** Extract the parts that have a clear description of their own.

<sub>ctfiyh/eighty-twenty-four · Code That Fits in Your Head, §7.1.3</sub>

### 139. `createMineScreen.renderPanel` does not fit on one screen (note)

`createMineScreen.renderPanel` in `src/ui/mineScreen.ts`

renderPanel is 69 lines: it builds `stats`, `way` and `publicFacts` first and places them some forty lines later in one fill() call, together with the scroll position it saves and restores. The way to publishing and the public facts are both blocks that need only the track.

**What it costs:** Whoever reorders the panel or adds a block to it has to keep the early pieces in mind while reading the final fill(), and cannot change the progress bar without going through the public half.

**Suggested fix:** Extract the parts that have a clear description of their own.

<sub>ctfiyh/eighty-twenty-four · Code That Fits in Your Head, §7.1.3</sub>

### 140. `createTracksScreen` does not fit on one screen (note)

`createTracksScreen` in `src/ui/tracksScreen.ts`

createTracksScreen is 208 lines and carries, between its drawing code, the loading of the lists 50 at a time: load() merges pages, drops doubles, pins a shared track, ignores late answers and keeps `pages`, its `loading` field and the set `first` in step. None of that needs the page, yet it can only be run with the whole screen, and it has no test.

**What it costs:** Whoever changes paging has to follow `pages`, `first`, `visit` and `at` through load, select, show and open. It already went wrong unseen: the pinned track is counted in the next offset, so opening a shared link can leave one track out of the list.

**For callers:** `pages.get(key), first.has(key), visit  // handled by hand in load(), select() and open()` becomes `const page = lists.page(band, list); lists.more(band, list)  // createTrackLists(api), testable with a fake api`

**Suggested fix:** Extract the parts that have a clear description of their own.

<sub>ctfiyh/eighty-twenty-four · Code That Fits in Your Head, §7.1.3</sub>

### 141. `importData` mixes decisions with input and output (note)

`importData` in `src/server/snapshot.ts`

The first part of importData (lines 60 to 70) check the header, every line, table name and column name and unpack the values, and need only the text; the rest writes to the database. They are one function, so what the reading yields can only be seen by loading it into a database. snapshot.test.ts covers the header and an unknown table but not a broken line, an impossible column or an unknown kind of value.

**What it costs:** Whoever adds a version 2 of the file or a new kind of value can check how a good line is read only by loading it into the in-process Postgres and querying it back, and has to pass a database even to test that a bad line is refused; three of the five refusals of a bad file have no test today.

**For callers:** `await importData(db, text)` becomes `const rows = parseExport(text); await importData(db, rows)`

**Suggested fix:** Move the decisions into a pure function that takes values and returns values; keep the input and output in a thin caller.

<sub>ctfiyh/functional-core · Code That Fits in Your Head, §13.1.3</sub>

### 142. A comment on `AppState.mode` says what a name or a type could say (note)

`AppState.mode` in `src/app.ts`

AppState.mode carries the comment `// arcade is the Tutorial: the twelve tracks in a row, offline`; the mode is called 'arcade' in code while the player sees 'Tutorial' (shell's title button dispatches `{ type: 'arcade' }` under the label 'Tutorial').

**What it costs:** Every reader of `mode === 'arcade'` checks in app.ts, shell.ts, game.ts and hud.ts has to remember the translation, and a new contributor looking for the tutorial code will not find it by name.

**For callers:** `if (s.mode === 'arcade') ...` becomes `if (s.mode === 'tutorial') ...`

**Suggested fix:** Express it in the type or the name, then remove the comment.

<sub>ctfiyh/hierarchy-of-communication · Code That Fits in Your Head, §8.1.4 and §8.1.7</sub>

### 143. A comment on `Race.rows` says what a name or a type could say (note)

`Race.rows` in `src/shell.ts`

The Race field is declared `rows: number; // rows = the track's length`, and code then compares it with result rows reached, as in `r.best.rows >= r.rows`, where the same word means two different things.

**What it costs:** Readers of finishRace, copyChallenge and brag must keep checking which 'rows' is the track length and which is the distance reached, which makes a wrong comparison easy to write.

**For callers:** `r.best.rows >= r.rows` becomes `r.best.rows >= r.length`

**Suggested fix:** Express it in the type or the name, then remove the comment.

<sub>ctfiyh/hierarchy-of-communication · Code That Fits in Your Head, §8.1.4 and §8.1.7</sub>

### 144. `keyOf`, `mineRoutes`, `needPlayer` and `playerRoutes` checks its input but keeps passing the unchecked form on (note)

`keyOf`, `mineRoutes`, `needPlayer` and `playerRoutes` in `src/server/mine.ts`, `src/server/players.ts`

Four routes (wish and rename in players.ts, upload and replace in mine.ts) begin with a bare `keyOf(req);` whose result is dropped: it is there only to refuse a bad key early. needPlayer then takes the raw request and parses and hashes the same key again.

**What it costs:** Whoever tidies or copies one of these routes sees a statement that looks like dead code; removing it changes which refusal a request without a key gets, because the body or the storage level is then checked before the key.

**For callers:** `keyOf(req); ... const p = await needPlayer(d, req);` becomes `const key = keyOf(req); ... const p = await needPlayer(d, key, req.ip);`

**Suggested fix:** Parse once at the boundary into a type that can only hold valid values, and pass that on.

<sub>ctfiyh/parse-dont-validate · Code That Fits in Your Head, §7.2.5</sub>

### 145. Easy to call wrongly without noticing: `holdKey`, `settleKey`, `startApp` and `storeKey` (note)

`holdKey`, `settleKey`, `startApp` and `storeKey` in `src/online/identity.ts`, `src/shell.ts`

Replacing a key takes holdKey(next), the server call, holdKey(null) if the server said no but not if it was unreachable, storeKey, and holdKey(null) only if that worked. identity.ts offers the steps and owns the recovery (settleKey), but the order lives in the replace callback inside startApp, where no test reaches it.

**What it costs:** Whoever edits that callback, or adds a second place that replaces a key, can drop or reorder a step and still have it run; the player then loses the only copy of the key the server knows, and their tracks with it.

**For callers:** `holdKey(s, next); await api.replaceKey(next); storeKey(s, next); holdKey(s, null)` becomes `await replaceKey(storage(), next, api.replaceKey)`

**Suggested fix:** Change the interface so that the wrong call cannot be written: named or required arguments, distinct types, one call instead of a sequence.

<sub>ctfiyh/poka-yoke · Code That Fits in Your Head, §8.1.1 and §8.1.2</sub>

### 146. Easy to call wrongly without noticing: `seedResult` (note)

`seedResult` in `src/server/testkit.ts`

seedResult takes player, track, rows, ticks and minute as neighbouring plain numbers and then a flag, so hiding a result means passing a minute first: `seedResult(t.db, seen, track, 100, 950, 0, true)`. seedTrack in the same file already takes its rare settings as a named object.

**What it costs:** Whoever writes a test and swaps rows and ticks gets a valid row with a wrong result and a test that fails, or passes, for the wrong reason; every reader has to count positions to know what 0, true means.

**For callers:** `seedResult(t.db, seen, track, 100, 950, 0, true)` becomes `seedResult(t.db, { player: seen, track, rows: 100, ticks: 950, hidden: true })`

**Suggested fix:** Change the interface so that the wrong call cannot be written: named or required arguments, distinct types, one call instead of a sequence.

<sub>ctfiyh/poka-yoke · Code That Fits in Your Head, §8.1.1 and §8.1.2</sub>

### 147. The signature of `track` says nothing once the name is covered (note)

`track` in `src/online/analytics.ts`

track is typed `(event: string, props?: Record<string, string | number | boolean>) => void`; with the name hidden nothing says it sends usage analytics, and the event names ('screen', 'race_end', 'sound_on', '$pageview') are free strings.

**What it costs:** Callers in shell.ts can misspell an event name or send a forbidden prop and nothing catches it; a reader of a call site needs the name to know this is analytics and not a game-track operation.

**For callers:** `track('race_end', { ... })` becomes `track('race_end', { ... }) // event typed as UsageEvent = 'screen' | 'race_end' | 'sound_on' | '$pageview'`

**Suggested fix:** Give parameters and the return value precise types (a domain type, not a string, dict or any).

<sub>ctfiyh/x-out-names · Code That Fits in Your Head, §8.1.5</sub>

### 148. `startApp.finishRace`, `startApp.hudLabel` and `startApp.viewFor` makes decisions in a place that is hard to test (note)

`startApp.finishRace`, `startApp.hudLabel` and `startApp.viewFor` in `src/shell.ts`

viewFor decides the titles, lines and buttons of every result screen (who won, `decided on total time`, who was faster and by how much, which rival is next), finishRace words how posting went, and hudLabel the match score. All of it depends on plain values, but it sits inside startApp, which needs a canvas, WebGL, audio, storage and a server, and there is no test for shell.ts.

**What it costs:** Whoever changes how a match tie or a private test result is worded has to play a match or post a race by hand to see each variant, whereas online/challenge.ts, which holds the same kind of text as plain functions, is unit tested.

**For callers:** `screens.show(viewFor()) // reads startApp's variables` becomes `screens.show(matchResultView({ rounds, totals, rival, record }, actions)) // a plain function with a unit test`

**Suggested fix:** Move the decision into a function that takes values and returns what to show or do, and leave only the drawing or sending behind.

<sub>cleanarch/humble-object · Clean Architecture, ch. 23</sub>

### 149. `CHECK_EVERY`, `ENDURANCE`, `pace` and `src/tracks/judge.ts`: far more is brought in than is used (note)

`CHECK_EVERY`, `ENDURANCE`, `pace` and `src/tracks/judge.ts` in `src/tracks/endurance.ts`, `src/tracks/judge.ts`

judge.ts needs only pace and CHECK_EVERY, but endurance.ts also runs makeEndurance(7) when it is loaded, which generates and checks a 6000-row track. Loading a bundle of judge.ts took about 80 ms here, and a bundle of endurance.ts alone took as long.

**What it costs:** The server's worker loads judge.ts and pays this at every start, also after a stuck job got it killed, as does every test of the judge; and a generator change that no longer finds a track for seed 7 stops the judging of uploads, which does not use that track.

**For callers:** `import { CHECK_EVERY, pace } from './endurance'` becomes `import { CHECK_EVERY, pace } from './clock'`

**Suggested fix:** Move the value or function to a file about the subject it belongs to.

<sub>cleanarch/needless-dependency · Clean Architecture, ch. 10 and 13</sub>

</details>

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

### `src/shell.ts`

- `startApp.dispatch`, `startApp.finishRace` and `startApp.shareable` was extended by bolting on, not by redesign. Refactor first, so the design is what it would have been with this feature known from the start, then add the feature. ([details](findings/1bdcd419f232.json), last checked 2026-12-21)

<sub>tsubo 3.0.0 · rule packs: aposd 1.3.0+063b4593, cleanarch 1.0.0+fd6a2a7d, ctfiyh 1.2.1+303d5e51 · model: claude-opus-5-6 · 2026-12-22T01:21:42Z</sub>
