# Tsubo: 10 architecture concerns

The code is divided by what each part knows, and the main lines hold up. The game rules in src/sim need no screen, network or database, and the browser and the server run the same code, which is why the server can check every posted run. No two folders really depend on each other. What does not hold up is ownership of the rules around the game. Rules for publishing tracks, for a track's clock, for the letters of a track file and for what the page and the server send each other are each written in several places. Take the publishing rules first: they already disagree, and a maker can be told that a track is ready to publish when the server will refuse it. Next, give the page and the server one shared description of their messages, because the compiler cannot see a difference there today. src/shell.ts is the largest risk for new features: races, matches, key replacement and all result texts live in one function without tests. Move one feature out whenever you change it, rather than all at once.

**Verdict: pass** (nothing blocks this change).
**Your part:** decide which of these are worth taking on. They are advice and block nothing.
Reviewed 88 files in architecture mode.
Still open from earlier runs, not checked again in this one: 10 blocking problems, 57 smaller notes, listed further down.

## How the modules fit together

```mermaid
flowchart TD
  m0["<b>src</b><br/>8&nbsp;files,&nbsp;738&nbsp;lines<br/>Findings&nbsp;2,&nbsp;6,&nbsp;7"]:::found
  m1["<b>src/audio</b><br/>4&nbsp;files,&nbsp;390&nbsp;lines"]
  m2["<b>src/gen</b><br/>5&nbsp;files,&nbsp;401&nbsp;lines<br/>Findings&nbsp;3,&nbsp;4"]:::found
  m3["<b>src/input</b><br/>1&nbsp;file,&nbsp;49&nbsp;lines"]
  m4["<b>src/online</b><br/>12&nbsp;files,&nbsp;412&nbsp;lines<br/>Findings&nbsp;1,&nbsp;3,&nbsp;5"]:::found
  m5["<b>src/render</b><br/>5&nbsp;files,&nbsp;532&nbsp;lines"]
  m6["<b>src/server</b><br/>17&nbsp;files,&nbsp;1199&nbsp;lines<br/>Findings&nbsp;5,&nbsp;7,&nbsp;8,&nbsp;9"]:::found
  m7["<b>src/sim</b><br/>9&nbsp;files,&nbsp;586&nbsp;lines<br/>Findings&nbsp;3,&nbsp;4,&nbsp;6"]:::found
  m8["<b>src/tracks</b><br/>11&nbsp;files,&nbsp;396&nbsp;lines<br/>Findings&nbsp;3,&nbsp;8"]:::found
  m9["<b>src/ui</b><br/>13&nbsp;files,&nbsp;1681&nbsp;lines<br/>Findings&nbsp;3,&nbsp;7"]:::found
  m0 --> m1
  m0 --> m3
  m0 --> m8
  m0 --> m9
  m1 --> m7
  m3 --> m7
  m4 --> m7
  m5 --> m7
  m6 --> m8
  m7 --> m2
  m8 --> m4
  m9 --> m4
  m9 --> m5
  m9 -.-> m0
  m2 -.-> m7
  classDef found stroke:#d97706,stroke-width:3px
```

An arrow means "uses". A dotted arrow points back up and closes a circle. Orange boxes have findings; the numbers match the list below. Not drawn: 9 links that a longer path already implies and 1 module with few links or none; the module table further down has everything.

| Module | What it is for |
|---|---|
| `(top level)` | Settings for building and testing the game and its server |
| `src` | Starts the game in the browser and moves the player between menus, races and results |
| `src/audio` | Plays the music and the sound effects |
| `src/gen` | Makes new tracks from a seed and checks that a track can be finished |
| `src/input` | Reads the keyboard and the gamepad |
| `src/online` | What the page needs for playing online: talking to the server, who the player is, ghosts and challenges |
| `src/render` | Draws the track, the balls and the effects in 3D |
| `src/server` | Keeps players, tracks, results and votes, and decides which results and uploads are accepted |
| `src/sim` | The game itself without pictures: how the ball moves, the rules of each mode, the computer drivers and replays |
| `src/tracks` | The built-in tracks, and the judging of tracks that players upload |
| `src/ui` | The screens, boxes and the display during a race |

## The findings

1. [`src/online/identity.ts` asks its users to know nearly as much as it hides](#finding-1)
2. [Almost everything runs through `src/shell.ts`](#finding-2)
3. [Several parts each have to know the letters of a track and which of them are floor: `src/gen/check.ts`, `src/online/trackFile.ts`, `src/sim`, `src/tracks/playable.ts` and 1 more](#finding-3)
4. [Several parts each have to know how far the ball can jump and where it comes back: `src/gen/check.ts` and `src/sim`](#finding-4)
5. [Several parts each have to know what the page and the server send each other: `src/online/api.ts` and `src/server`](#finding-5)
6. [Several parts each have to know how many rivals there are and in which order: `src/rivals.ts`, `src/save.ts` and `src/sim/driver.ts`](#finding-6)
7. [Several parts each have to know the rules for publishing a track and keeping it: `src/server`, `src/shell.ts` and `src/ui/mineScreen.ts`](#finding-7)
8. [Several parts each have to know how a track gets its clock and checkpoints: `src/server`, `src/tracks/endurance.ts`, `src/tracks/judge.ts` and `src/tracks/proof.ts`](#finding-8)
9. [Several parts each have to know which results and votes count: `src/server/mine.ts`, `src/server/stats.ts`, `src/server/tracks.ts` and `src/server/votes.ts`](#finding-9)
10. [Which phases mean that a run is still going is worked out separately in many modules](#finding-10) (the whole codebase, so on no box)

## What was found

### Finding 1

**`src/online/identity.ts` asks its users to know nearly as much as it hides**

src/online/identity.ts offers single steps (newKey, holdKey, storeKey, settleKey) and leaves the order to its user. To replace a key, src/shell.ts has to make one, hold it aside, ask the server, let go of it only if the server really refused, store it and let go again, and call settleKey at the next start. The reasons for this order are in comments in both files.

**Where:**

- `src/shell.ts` (Runs the game in the browser: connects all parts and handles what happens on every screen): [line 91](../src/shell.ts#L91), [line 55](../src/shell.ts#L55)
- `src/online/identity.ts` (Keeps the player's secret key in the browser): [line 38](../src/online/identity.ts#L38), [line 51](../src/online/identity.ts#L51)

**What it costs:** Whoever touches the key replacement has to know the whole protocol from two files, and a step in the wrong order locks a player out of their tracks and results for good, since there is no other way to log in.

**For callers:** `holdKey(...); await api.replaceKey(next); storeKey(...); holdKey(storage(), null)` becomes `const { key, kept } = await replaceKey(storage(), random, api.replaceKey)`

**Suggested fix:** Move the work its users repeat into the module, so that the common use is one short call.

<sub>aposd/architecture-deep-modules · A Philosophy of Software Design (1st ed.), ch. 4</sub>

### Finding 2

**Almost everything runs through `src/shell.ts`**

startApp in src/shell.ts connects the parts, but also decides what belongs to single features: when a race is posted and what the player is told about it (finishRace), how a match is scored and recorded (dispatch, trackEnded), the text of every result screen (viewFor), how a player's secret key is replaced, which music level goes with a difficulty, and how a challenge link is made. All of it shares one set of variables inside one function, and there is no test file for it.

**Where:**

- `src/shell.ts` (Runs the game in the browser: connects all parts and handles what happens on every screen): [line 248](../src/shell.ts#L248), [line 288](../src/shell.ts#L288), [line 187](../src/shell.ts#L187), [line 328](../src/shell.ts#L328), [line 91](../src/shell.ts#L91), [line 105](../src/shell.ts#L105)

**What it costs:** Whoever changes the online race, the match, the key replacement or a result screen edits the same 500-line function, has to work out which shared variables the other features rely on, and has no test to say what broke.

**Suggested fix:** Move each feature's decisions into the module that owns the feature, and leave only the wiring here.

<sub>aposd/architecture-hub · A Philosophy of Software Design (1st ed.), ch. 2</sub>

### Finding 3

**Several parts each have to know the letters of a track and which of them are floor: `src/gen/check.ts`, `src/online/trackFile.ts`, `src/sim`, `src/tracks/playable.ts` and 1 more**

src/sim/track.ts knows which letter is which tile but keeps the table to itself. src/online/trackFile.ts has its own list of allowed letters, src/ui/mineScreen.ts its own legend, and src/gen/check.ts (twice) and src/tracks/playable.ts each say again that a space and P cannot be stood on.

**Where:**

- `src/sim/track.ts` (Turns the text of a track into something that can be driven): [line 3](../src/sim/track.ts#L3)
- `src/online/trackFile.ts` (Reads and writes the track files that players upload): [line 5](../src/online/trackFile.ts#L5)
- `src/gen/check.ts` (Checks that a track follows the rules and can be finished): [line 4](../src/gen/check.ts#L4), [line 128](../src/gen/check.ts#L128)
- `src/tracks/playable.ts` (Turns a small drawing of a track into one that can be driven): [line 10](../src/tracks/playable.ts#L10)
- `src/ui/mineScreen.ts` (The screen with a player's own tracks): [line 36](../src/ui/mineScreen.ts#L36)

**What it costs:** Whoever adds a kind of tile has to edit five files besides the physics; a missed one means that uploads with the new letter are refused, or that the route check takes a tile nobody can stand on for ordinary floor.

**For callers:** `const TILES = '.GRBCPW ';` becomes `import { TILE_LETTERS, isFloor } from '../sim/track'`

**Suggested fix:** Give the decision one owner. Divide modules by what each one knows, not by the order in which things happen.

<sub>aposd/architecture-one-owner · A Philosophy of Software Design (1st ed.), ch. 5</sub>

### Finding 4

**Several parts each have to know how far the ball can jump and where it comes back: `src/gen/check.ts` and `src/sim`**

The physics decide this through src/sim/tuning.ts (jump speed, gravity, respawnBack: 6) and respawnSpot in src/sim/ball.ts. reachable in src/gen/check.ts, which decides whether an uploaded track is possible at all, has it again as fixed numbers: up to 3 rows for a jump, up to 5 from blue, and a return 6 rows back to the nearest lane that is not blue or white.

**Where:**

- `src/gen/check.ts` (Checks that a track follows the rules and can be finished): [line 132](../src/gen/check.ts#L132), [line 136](../src/gen/check.ts#L136), [line 151](../src/gen/check.ts#L151)
- `src/sim/tuning.ts` (The numbers that set how the ball feels): [line 7](../src/sim/tuning.ts#L7)
- `src/sim/ball.ts` (How one ball rolls, jumps, falls and comes back): [line 31](../src/sim/ball.ts#L31)

**What it costs:** Whoever retunes the jump or the respawn distance changes the game but not the check, so the server turns down tracks that can be finished, or lets through a gap nobody can jump until the test drivers fail on it, and the reason given to the maker is wrong.

**Suggested fix:** Give the decision one owner. Divide modules by what each one knows, not by the order in which things happen.

<sub>aposd/architecture-one-owner · A Philosophy of Software Design (1st ed.), ch. 5</sub>

### Finding 5

**Several parts each have to know what the page and the server send each other: `src/online/api.ts` and `src/server`**

The shapes of the answers are written by hand on both sides: Mine in src/server/mine.ts and again in src/online/api.ts, and the refusal codes as Code in src/server/app.ts and as Fail and FAILS in api.ts. The lists already differ: the server can refuse with 'nokey' and 'big', which api.ts does not know and shows as 'down'. The pattern of a player's key is written three times, in src/server/players.ts, src/online/identity.ts and src/online/keyText.ts. api.ts casts what arrives to its own types, so the compiler cannot notice a difference.

**Where:**

- `src/server/app.ts` (Receives a request, finds the code that answers it, and words refusals): [line 18](../src/server/app.ts#L18)
- `src/online/api.ts` (The page's calls to the server): [line 28](../src/online/api.ts#L28), [line 8](../src/online/api.ts#L8)
- `src/server/mine.ts` (Uploading, publishing and deleting a player's own tracks): [line 15](../src/server/mine.ts#L15)
- `src/server/players.ts` (Who is asking, by their key): [line 7](../src/server/players.ts#L7)
- `src/online/identity.ts` (Keeps the player's secret key in the browser): [line 2](../src/online/identity.ts#L2)

**What it costs:** Whoever adds a field or a refusal on the server gets no error when the page is not changed with it; the player sees a missing value or is told that the server is down.

**For callers:** `export interface Mine { ... } // in both src/server/mine.ts and src/online/api.ts` becomes `import type { Mine, Code } from '../protocol'`

**Suggested fix:** Give the decision one owner. Divide modules by what each one knows, not by the order in which things happen.

<sub>aposd/architecture-one-owner · A Philosophy of Software Design (1st ed.), ch. 5</sub>

### Finding 6

**Several parts each have to know how many rivals there are and in which order: `src/rivals.ts`, `src/save.ts` and `src/sim/driver.ts`**

The five match opponents are two lists that have to be kept in step by position: names in src/rivals.ts and skills as LEVELS in src/sim/driver.ts. src/save.ts has the number five again in its defaults and in the checks on a stored game.

**Where:**

- `src/rivals.ts` (Names and descriptions of the match opponents): [line 2](../src/rivals.ts#L2)
- `src/sim/driver.ts` (The computer players): [line 24](../src/sim/driver.ts#L24)
- `src/save.ts` (What the browser remembers between visits): [line 16](../src/save.ts#L16), [line 36](../src/save.ts#L36), [line 38](../src/save.ts#L38)

**What it costs:** Whoever adds a sixth rival has to edit three files; if save.ts is missed, choosing the new rival is not remembered, and if its length check is raised without converting old saves, players lose their record of wins and losses.

**Suggested fix:** Give the decision one owner. Divide modules by what each one knows, not by the order in which things happen.

<sub>aposd/architecture-one-owner · A Philosophy of Software Design (1st ed.), ch. 5</sub>

### Finding 7

**Several parts each have to know the rules for publishing a track and keeping it: `src/server`, `src/shell.ts` and `src/ui/mineScreen.ts`**

A track may be published once its maker has driven a quarter of it, or all of it if the test drivers could not finish. src/server/mine.ts writes this three times (canPublish, the publish route, the difficulty route), and src/shell.ts and src/ui/mineScreen.ts work it out again from the row numbers. The same quarter decides who may vote, in src/server/votes.ts and src/server/results.ts. The goals for another public place (25 players, 10 votes, 3.5 stars) and the 6 months and 100 best that keep a track are also typed twice, in the server and in mineScreen.ts. They already disagree: shell.ts forgets the second half of the rule and tells the maker of a track the drivers could not finish that it can be published after a quarter, which the server then refuses.

**Where:**

- `src/server/mine.ts` (Uploading, publishing and deleting a player's own tracks): [line 44](../src/server/mine.ts#L44), [line 154](../src/server/mine.ts#L154)
- `src/shell.ts` (Runs the game in the browser: connects all parts and handles what happens on every screen): [line 263](../src/shell.ts#L263)
- `src/ui/mineScreen.ts` (The screen with a player's own tracks): [line 194](../src/ui/mineScreen.ts#L194), [line 31](../src/ui/mineScreen.ts#L31)
- `src/server/votes.ts` (Ratings of tracks): [line 22](../src/server/votes.ts#L22)

**What it costs:** Whoever changes what it takes to publish, vote or keep a track has to find the server routes, their SQL and two screens, or makers are promised something the server refuses, as happens today.

**For callers:** `(r.best?.rows ?? 0) * 4 >= r.rows ? 'the track can be published' : ...` becomes `posted.canPublish ? 'the track can be published' : ...`

**Suggested fix:** Give the decision one owner. Divide modules by what each one knows, not by the order in which things happen.

<sub>aposd/architecture-one-owner · A Philosophy of Software Design (1st ed.), ch. 5</sub>

### Finding 8

**Several parts each have to know how a track gets its clock and checkpoints: `src/server`, `src/tracks/endurance.ts`, `src/tracks/judge.ts` and `src/tracks/proof.ts`**

src/tracks/judge.ts holds most of this rule, but takes the checkpoint distance and the pace from the file about the Endurance track (src/tracks/endurance.ts) and the time allowance from src/tracks/proof.ts, whose first line says it is test support that the game does not use, although the server runs it. The limit of 1000 rows is LONG in judge.ts and a bare number in the SQL of src/server/results.ts; the predicted time (expert time times 1.2) is worked out in judge.ts and again in src/server/mine.ts.

**Where:**

- `src/tracks/judge.ts` (Decides whether an uploaded track is accepted, how hard it is and how much time it gets): [line 18](../src/tracks/judge.ts#L18), [line 77](../src/tracks/judge.ts#L77)
- `src/server/results.ts` (Checks a posted run and puts it on the board): [line 47](../src/server/results.ts#L47)
- `src/server/mine.ts` (Uploading, publishing and deleting a player's own tracks): [line 42](../src/server/mine.ts#L42)
- `src/tracks/endurance.ts` (The one very long built-in track): [line 7](../src/tracks/endurance.ts#L7)
- `src/tracks/proof.ts` (Runs computer players over tracks, and sets how generous the time is): [line 1](../src/tracks/proof.ts#L1)

**What it costs:** Whoever makes checkpoints closer together or gives long tracks another clock has to find five files, one of them labelled as test code; if the SQL is missed, a long track that the drivers could not finish gets the wrong clock once its maker finishes it.

**Suggested fix:** Give the decision one owner. Divide modules by what each one knows, not by the order in which things happen.

<sub>aposd/architecture-one-owner · A Philosophy of Software Design (1st ed.), ch. 5</sub>

### Finding 9

**Several parts each have to know which results and votes count: `src/server/mine.ts`, `src/server/stats.ts`, `src/server/tracks.ts` and `src/server/votes.ts`**

Results and votes of hidden players do not count. src/server/tracks.ts has this as VISIBLE but does not export it; the condition 'not hidden', with the join to the player that it needs, is typed out again in the queries of src/server/mine.ts, src/server/stats.ts, src/server/votes.ts and in FIGURES in tracks.ts itself.

**Where:**

- `src/server/tracks.ts` (Lists of tracks and their boards): [line 33](../src/server/tracks.ts#L33), [line 52](../src/server/tracks.ts#L52)
- `src/server/mine.ts` (Uploading, publishing and deleting a player's own tracks): [line 30](../src/server/mine.ts#L30), [line 58](../src/server/mine.ts#L58)
- `src/server/stats.ts` (The figures a maker sees about a track): [line 73](../src/server/stats.ts#L73)
- `src/server/votes.ts` (Ratings of tracks): [line 29](../src/server/votes.ts#L29)

**What it costs:** Whoever adds another reason for not counting someone, such as a flagged result, has to change about a dozen queries in four files; a missed one lets those results still earn a maker public places or move a track's rating.

**Suggested fix:** Give the decision one owner. Divide modules by what each one knows, not by the order in which things happen.

<sub>aposd/architecture-one-owner · A Philosophy of Software Design (1st ed.), ch. 5</sub>

### Finding 10

**Which phases mean that a run is still going is worked out separately in many modules**

src/sim/game.ts has ended(phase), which src/app.ts and one place in src/shell.ts use. Six files still work it out themselves by comparing the phase with 'ready' and 'running': src/online/ghost.ts, src/tracks/judge.ts, src/tracks/proof.ts, src/sim/replay.ts, src/server/testkit.ts and the backdrop in src/shell.ts.

**Where:**

- `src/sim/game.ts` (One game from start to finish: clock, score and how it ends): [line 56](../src/sim/game.ts#L56)
- `src/sim/replay.ts` (Records a run and plays it back): [line 63](../src/sim/replay.ts#L63)
- `src/online/ghost.ts` (Shows the record holder's run beside the player): [line 25](../src/online/ghost.ts#L25)
- `src/tracks/judge.ts` (Decides whether an uploaded track is accepted, how hard it is and how much time it gets): [line 35](../src/tracks/judge.ts#L35)
- `src/tracks/proof.ts` (Runs computer players over tracks, and sets how generous the time is): [line 15](../src/tracks/proof.ts#L15)
- `src/shell.ts` (Runs the game in the browser: connects all parts and handles what happens on every screen): [line 494](../src/shell.ts#L494)

**What it costs:** Whoever adds a phase, such as a countdown before the start, has to find all six: the server's replay, the ghost and the track judge would otherwise stop early and give results that differ from the game the player saw.

**For callers:** `while (g.phase === 'ready' || g.phase === 'running') stepGame(...)` becomes `while (!ended(g.phase)) stepGame(...)`

**Suggested fix:** Let the module that owns the decision answer the question its users are really asking, such as is_open(order) instead of comparing states, and use that everywhere.

<sub>aposd/architecture-spread-decision · A Philosophy of Software Design (1st ed.), §5.2</sub>

## The modules

| Module | Files | Lines | Uses | Used by | Files others reach into |
|---|---|---|---|---|---|
| `(top level)` | 3 | 17 | nothing | nothing | 0 |
| `src` | 8 | 738 | `src/audio`, `src/input`, `src/online`, `src/render`, `src/sim`, `src/tracks`, `src/ui` | `src/ui` | 1 |
| `src/audio` | 4 | 390 | `src/gen`, `src/sim` | `src` | 1 |
| `src/gen` | 5 | 401 | `src/sim` | `src/audio`, `src/sim`, `src/tracks` | 4 |
| `src/input` | 1 | 49 | `src/sim` | `src` | 1 |
| `src/online` | 12 | 412 | `src/sim` | `src`, `src/server`, `src/tracks`, `src/ui` | 12 |
| `src/render` | 5 | 532 | `src/sim` | `src`, `src/ui` | 2 |
| `src/server` | 17 | 1199 | `src/online`, `src/sim`, `src/tracks` | nothing | 0 |
| `src/sim` | 9 | 586 | `src/gen` | `src`, `src/audio`, `src/gen`, `src/input`, `src/online`, `src/render`, `src/server`, `src/tracks`, `src/ui` | 6 |
| `src/tracks` | 11 | 396 | `src/gen`, `src/online`, `src/sim` | `src`, `src/server` | 3 |
| `src/ui` | 13 | 1681 | `src`, `src/online`, `src/render`, `src/sim` | `src` | 9 |

From imports only; tests are left out.

## Still open elsewhere

Left open by earlier runs and not checked again in this one. They do not affect the verdict above.

### `src/app.ts`

- **Blocking:** `src/app.ts` and `src/shell.ts` both know the screen flow. Give the decision one owner: a single module whose interface does not mention it, used by both. ([details](findings/726ab90680e1.json), last checked 2026-12-21)
- **Blocking:** `src/app.ts` and `src/sim/game.ts` both know the set of game modes. Give the decision one owner: a single module whose interface does not mention it, used by both. ([details](findings/84c5398f41eb.json), last checked 2026-12-21)
- A comment on `AppState.mode` says what a name or a type could say. Express it in the type or the name, then remove the comment. ([details](findings/dd85dbfe1341.json), last checked 2026-12-21)

### `src/shell.ts`

- **Blocking:** `src/shell.ts` and `src/sim/game.ts` both know which phases mean a track has ended or was finished. Give the decision one owner: a single module whose interface does not mention it, used by both. ([details](findings/88ae8e34094c.json), last checked 2026-12-21)
- **Blocking:** `startApp.frame` has a special case built in for the online race inside the frame loop. Move the special case up into the code that owns that use case. ([details](findings/153082681a3a.json), last checked 2026-12-21)
- `startApp.finishRace`, `startApp.prepareRace` and `startApp.replace` does something a reader cannot see. Make it obvious: a named type, an explicit call, a rename. ([details](findings/6ef2d5e21910.json), last checked 2026-12-21)
- `startApp.shareable` does something a reader cannot see. Make it obvious: a named type, an explicit call, a rename. ([details](findings/51554f20606f.json), last checked 2026-12-21)
- `startApp.dispatch`, `startApp.finishRace` and `startApp.shareable` was extended by bolting on, not by redesign. Refactor first, so the design is what it would have been with this feature known from the start, then add the feature. ([details](findings/1bdcd419f232.json), last checked 2026-12-21)
- `startApp.dispatch`, `startApp.trackEnded` and `startApp.viewFor` are split by order of execution, not by what each one knows. Reorganise around knowledge: one module owns each decision and offers every operation that depends on it. ([details](findings/5a47eb4aeaf5.json), last checked 2026-12-21)
- `startApp` juggles more things at once than a reader can track. Group values that belong together into one named type. ([details](findings/9edfed514925.json), last checked 2026-12-21)
- `startApp.dispatch` has more paths through it than fit in your head. Extract the cohesive parts into well-named functions that can each be understood alone. ([details](findings/81373a5db0aa.json), last checked 2026-12-21)
- `startApp.frame` has more paths through it than fit in your head. Extract the cohesive parts into well-named functions that can each be understood alone. ([details](findings/afbd6f834f80.json), last checked 2026-12-21)
- `startApp.viewFor` has more paths through it than fit in your head. Extract the cohesive parts into well-named functions that can each be understood alone. ([details](findings/7fe6a8c5c9b3.json), last checked 2026-12-21)
- `startApp` does not fit on one screen. Extract the parts that have a clear description of their own. ([details](findings/d06171a86045.json), last checked 2026-12-21)
- `startApp.dispatch` does not fit on one screen. Extract the parts that have a clear description of their own. ([details](findings/58eb24859bbc.json), last checked 2026-12-21)
- `startApp.finishRace` does not fit on one screen. Extract the parts that have a clear description of their own. ([details](findings/be083d05c547.json), last checked 2026-12-21)
- `startApp.frame` does not fit on one screen. Extract the parts that have a clear description of their own. ([details](findings/c009fc18aa3c.json), last checked 2026-12-21)
- A comment on `Race.rows` says what a name or a type could say. Express it in the type or the name, then remove the comment. ([details](findings/11ed52a5757c.json), last checked 2026-12-21)

### `src/sim/ball.ts`

- **Blocking:** `src/sim/ball.ts` and `src/sim/game.ts` both know which tiles launch a ball. Give the decision one owner: a single module whose interface does not mention it, used by both. ([details](findings/97ab2dc9f8c7.json), last checked 2026-12-21)
- **Blocking:** `respawnSpot` and `stepBall` both know which tiles move a ball that rests on them. Give the decision one owner: a single module whose interface does not mention it, used by both. ([details](findings/2a624a3edb82.json), last checked 2026-12-21)
- `newBall` does not say what it promises. Write the interface comment a caller needs: what it does, what each argument and result means, side effects and errors. ([details](findings/7afa553c84e0.json), last checked 2026-12-21)
- `stepBall` does not say what it promises. Write the interface comment a caller needs: what it does, what each argument and result means, side effects and errors. ([details](findings/bb3d83bb368e.json), last checked 2026-12-21)
- `stepBall` juggles more things at once than a reader can track. Group values that belong together into one named type. ([details](findings/72fbfd2f2c4a.json), last checked 2026-12-21)
- `stepBall` has more paths through it than fit in your head. Extract the cohesive parts into well-named functions that can each be understood alone. ([details](findings/72bff536bf79.json), last checked 2026-12-21)
- `stepBall` does not fit on one screen. Extract the parts that have a clear description of their own. ([details](findings/3dd0c4dc706b.json), last checked 2026-12-21)

### `src/sim/driver.ts`

- **Blocking:** `src/sim/driver.ts` and `src/sim/game.ts` both know what counts as a gap across the whole track. Give the decision one owner: a single module whose interface does not mention it, used by both. ([details](findings/efadde5bc90a.json), last checked 2026-12-21)
- `rollout` does something a reader cannot see. Make it obvious: a named type, an explicit call, a rename. ([details](findings/e8a8df51d03b.json), last checked 2026-12-21)
- The tuning object T is threaded through `createBot`, `decide`, `driverInput` and `rollout` without being used. Hold it in a context object owned by the top level and reached by the code that needs it. ([details](findings/edc0cd6dea5e.json), last checked 2026-12-21)
- `createBot` juggles more things at once than a reader can track. Extract a stretch that uses its own few variables. ([details](findings/c7e84f990c8f.json), last checked 2026-12-21)
- `rollout` juggles more things at once than a reader can track. Group values that belong together into one named type. ([details](findings/55ea165ee02e.json), last checked 2026-12-21)

### `src/sim/game.ts`

- **Blocking:** `src/sim/game.ts` and `src/tracks/proof.ts` both know which phases mean a track has ended or was finished. Give the decision one owner: a single module whose interface does not mention it, used by both. ([details](findings/342cacc5e83f.json), last checked 2026-12-21)
- **Blocking:** `src/sim/game.ts` and `src/ui/hud.ts` both know what the score means in each mode. Give the decision one owner: a single module whose interface does not mention it, used by both. ([details](findings/389004c45e97.json), last checked 2026-12-21)
- **Blocking:** `stepGame` has a special case built in for the race and arcade scoring rules. Redesign so the special case is an ordinary instance of the general mechanism (a rule table, a strategy, a parameter). ([details](findings/c83ef07cad85.json), last checked 2026-12-21)
- `createGame` does not say what it promises. Write the interface comment a caller needs: what it does, what each argument and result means, side effects and errors. ([details](findings/a9a5bcce3a8a.json), last checked 2026-12-21)
- `stepGame` does not say what it promises. Write the interface comment a caller needs: what it does, what each argument and result means, side effects and errors. ([details](findings/1d0c4dfc080e.json), last checked 2026-12-21)
- `Ball.finishTime`, `roundWinner`, `rulesFor` and `stepGame` does something a reader cannot see. Make it obvious: a named type, an explicit call, a rename. ([details](findings/fc6d1dca0460.json), last checked 2026-12-21)
- The cap of nine jumps is written out in more than one place. Extract it once, provided the extracted piece has a simple signature. ([details](findings/a59bd1ebfc6a.json), last checked 2026-12-21)
- `isStranded` has a special case built in for race mode's checkpoint refill. Redesign so the special case is an ordinary instance of the general mechanism (a rule table, a strategy, a parameter). ([details](findings/584947d214c4.json), last checked 2026-12-21)
- `createGame` juggles more things at once than a reader can track. Group values that belong together into one named type. ([details](findings/095a44bd8d9c.json), last checked 2026-12-21)
- `isStranded` has more paths through it than fit in your head. Extract the cohesive parts into well-named functions that can each be understood alone. ([details](findings/cccc246daed7.json), last checked 2026-12-21)
- `stepGame` has more paths through it than fit in your head. Extract the cohesive parts into well-named functions that can each be understood alone. ([details](findings/35156135cd1f.json), last checked 2026-12-21)
- `stepGame` does not fit on one screen. Extract the parts that have a clear description of their own. ([details](findings/afbc74bb3907.json), last checked 2026-12-21)

### `src/render/gates.ts`

- `GATE_NEAR` does how a URL switch is read differently from the rest of the repo. Follow the existing convention. ([details](findings/2bc910ac442c.json), last checked 2026-12-21)

### `src/sim/collide.ts`

- `collideBalls` does collision constants outside the tuning table differently from the rest of the repo. Follow the existing convention. ([details](findings/7a36e7a8da34.json), last checked 2026-12-21)
- `collideBalls` juggles more things at once than a reader can track. Extract a stretch that uses its own few variables. ([details](findings/ea8170ada64c.json), last checked 2026-12-21)

### `src/sim/replay.ts`

- `maxTicks` does the tick rate in maxTicks differently from the rest of the repo. Follow the existing convention. ([details](findings/bff5cd3b54a1.json), last checked 2026-12-21)
- `runReplay` does the test for an ended track differently from the rest of the repo. Follow the existing convention. ([details](findings/afb04c1e4920.json), last checked 2026-12-21)
- Turning a recorded span back into an input is written out in more than one place. Extract it once, provided the extracted piece has a simple signature. ([details](findings/5297dd3e072e.json), last checked 2026-12-21)
- `decodeReplay` juggles more things at once than a reader can track. Extract a stretch that uses its own few variables. ([details](findings/dcb21a9d86b0.json), last checked 2026-12-21)

### `src/online/analytics.ts`

- `createTracker` does not say what it promises. Write the interface comment a caller needs: what it does, what each argument and result means, side effects and errors. ([details](findings/6c4c3425afa0.json), last checked 2026-12-21)
- `Track` and `track` does something a reader cannot see. Make it obvious: a named type, an explicit call, a rename. ([details](findings/c99f2b7510e5.json), last checked 2026-12-21)
- The signature of `track` says nothing once the name is covered. Give parameters and the return value precise types (a domain type, not a string, dict or any). ([details](findings/abe9eab22fdd.json), last checked 2026-12-21)

### `src/render/renderer.ts`

- `createRenderer` does not say what it promises. Write the interface comment a caller needs: what it does, what each argument and result means, side effects and errors. ([details](findings/2cd4a9220bc7.json), last checked 2026-12-21)
- The conversion from track to scene coordinates is written out in more than one place. Extract it once, provided the extracted piece has a simple signature. ([details](findings/73f58dbca692.json), last checked 2026-12-21)
- The test for being late for a gate is written out in more than one place. Extract it once, provided the extracted piece has a simple signature. ([details](findings/147e7df78897.json), last checked 2026-12-21)
- `createRenderer.handle` has a special case built in for the exceptions for single events. Redesign so the special case is an ordinary instance of the general mechanism (a rule table, a strategy, a parameter). ([details](findings/9b06d5fb7463.json), last checked 2026-12-21)
- `createRenderer` juggles more things at once than a reader can track. Group values that belong together into one named type. ([details](findings/7d1d80a58479.json), last checked 2026-12-21)
- `createRenderer.handle` has more paths through it than fit in your head. Replace branching with data: a lookup table or a polymorphic type. ([details](findings/4eeb3a92ae2e.json), last checked 2026-12-21)
- `createRenderer` does not fit on one screen. Extract the parts that have a clear description of their own. ([details](findings/ab7a68f92969.json), last checked 2026-12-21)

### `src/sim/track.ts`

- `parseTrack` does not say what it promises. Write the interface comment a caller needs: what it does, what each argument and result means, side effects and errors. ([details](findings/523af57cfc36.json), last checked 2026-12-21)

### `src/render/feedback.ts`

- `MAP` does something a reader cannot see. Make it obvious: a named type, an explicit call, a rename. ([details](findings/4350dc9a5062.json), last checked 2026-12-21)
- The colour of each tile kind is written out in more than one place. Extract it once, provided the extracted piece has a simple signature. ([details](findings/8c1b6b5bec2b.json), last checked 2026-12-21)
- `createEffects` does not fit on one screen. Extract the parts that have a clear description of their own. ([details](findings/afb0bd328f68.json), last checked 2026-12-21)

### `src/sim/types.ts`

- `Rules.limit` does something a reader cannot see. Make it obvious: a named type, an explicit call, a rename. ([details](findings/ae4493822514.json), last checked 2026-12-21)

### `src/sim/testkit.ts`

- `run` uses a name that could mean anything. Rename it to say what it is, precisely enough to form a picture. ([details](findings/d3c7ce1a1097.json), last checked 2026-12-21)
- `until` juggles more things at once than a reader can track. Group values that belong together into one named type. ([details](findings/e7dbaae98894.json), last checked 2026-12-21)

### `src/render/world.ts`

- `createWorld` does not fit on one screen. Extract the parts that have a clear description of their own. ([details](findings/1d6eb3b12e65.json), last checked 2026-12-21)

<sub>tsubo 2.5.0 · rule packs: aposd 1.3.0+063b4593, cleanarch 1.0.0+fd6a2a7d, ctfiyh 1.2.1+303d5e51 · model: claude-opus-5-6 · 2026-12-22T00:55:04Z</sub>
