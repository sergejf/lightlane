# Lightlane

A browser game: race a chrome ball down a track of light against the clock.
The colour of a tile changes what the ball does. An original game with an 80s look,
inspired by Trailblazer (1986).

**Play it: https://lightlane.kruppa.app**

![A race in Lightlane: the ball speeds down a track of light, jumps a gap and crosses slow red tiles](media/lightlane.gif)

- **Race** online tracks in three difficulties, each with its top 10 and the record holder's ghost.
- **Match** a computer rival, best of three, side by side.
- **Tutorial**: twelve tracks that teach the tiles, playable offline.
- **Make your own tracks**: a track is a small text file. Upload it, test it, publish it, and see how others play it.
- **Challenge a friend** with a link to a track and your time to beat.

No accounts and no passwords: a player is a random key kept in the browser, plus a nickname and a
country. The server stores nothing else about anyone, and nothing derived from a network address.

The hosted game sends anonymous usage counts (which screens are opened, how races end) to PostHog in the EU:
no cookie, nothing stored in the browser, no key, name or player number, and no location lookup. A browser that
sends Do Not Track or Global Privacy Control is not counted. Running it yourself sends nothing.

Played with a keyboard or a gamepad, on a laptop or a bigger screen.

## Run

    npm install
    npm run dev      # http://localhost:5173/
    npm test         # game rules, run without a browser
    npm run build    # type-check and build the static site into dist/

## Controls

| | Keyboard | Gamepad |
|---|---|---|
| Speed up / slow down | Up / Down or W / S | Left stick |
| Steer | Left / Right or A / D | Left stick |
| Jump (hold for higher) | Space | A |
| Pause | Esc | Start |
| Restart the track (race) | R | |
| Mute everything / music on-off | M / N | |

Music and sound effects start switched off; the title screen offers to turn them on, and each has its own switch there and on the pause menu.

## Tiles

Green speeds you up for as long as you stay on it. Red slows you. Blue
launches you for free. Cyan swaps left and right. Purple throws you
backwards. White is warp: faster and faster until you fall or
hit purple. A gap is a hole: you fall, and come back a few rows behind it.

## Modes and tracks

- **Race**: the online tracks, in three difficulties, each with its top 10. A fall costs time, not
  the run; long tracks top the clock up at checkpoints. Your result is the time to the finish, or
  how far you got. You can race the record holder's ghost. Needs the server (see below).
- **Match against the computer**: three tracks of your choice, side by side.
- **Tutorial**: the twelve tracks in order against the clock, offline.

Every track is generated from a seed by the rules in `src/gen/` (4 low, 4 medium, 4 high, plus
Endurance). `npm test` checks each track against the rules; `npm run test:tracks` has computer
players of three skill levels drive every track to prove it is playable at its level.

## URL switches (for tuning and review)

- `?tune=1` live sliders for the ball's feel; "Copy values" gives the numbers
  for `src/sim/tuning.ts`.
- `?mode=arcade|match&track=N` start straight on track N; `?mode=race&t=ID` races online track ID,
  and `?t=ID` opens the online tracks on it.
- `?autopilot=1` the computer steers your ball.
- `?fps=1` frame times.

## Layout

- `src/sim/` the rules: pure TypeScript at a fixed 120 ticks a second, no
  graphics. Tested with Vitest.
- `src/render/` three.js drawing; `src/audio/` synthesised sound and music;
  `src/ui/` HUD and menus; `src/shell.ts` ties them together.
- `src/gen/` the track generator, its rule checker and path solver.
- `src/tracks/` the seeds of the shipped tracks. A track is a text grid, one character per tile:
  `.` normal, `G` green, `R` red, `B` blue, `C` cyan, `P` purple, `W` white,
  space hole, `S` start, `F` finish.
- `src/server/` the API: plain Node, Postgres, with every limit in `limits.ts`; `src/online/` the browser's side of it.

On WSL2 with the project on a Windows drive, the dev server polls for file
changes (see `vite.config.ts`).

## Online play on the laptop

Race needs the server. In two terminals:

```bash
npm run server   # builds and starts the API on port 8787, with a Postgres inside the process (data in .data/pg)
npm run dev      # the game on port 5173; it passes /api to the server
```

`npm run build && npm run server` serves the built game itself on http://localhost:8787.
Set `DATABASE_URL` to use a real Postgres instead. Delete `.data` to start with an empty database.

## Making a track

Open **My tracks** from the title menu, press **A**, and follow the three steps. A track is a small text file:

```json
{ "lightlane": 1, "rows": [".....", "..G..", ".   ."] }
```

- `rows`: 50 to 6000 texts of exactly 5 characters, the first nearest the start. `.` floor, space hole, `G` fast, `R` slow,
  `B` bounce, `C` swapped steering, `P` throw back, `W` warp. An optional `"comment"` is ignored. Nothing else is allowed; 64 KB at most.
- "Download an example" in step 2 gives a valid file that explains all of this in its comment.
- The server checks every file with the game's own code: a way to the finish, then three test drivers that decide the
  difficulty and the clock. Test your track; once you reach a quarter of it you can publish it.
- A player has 20 private and 20 public places. A private track not tested or given a new file for 6 months is removed. Each difficulty
  keeps its 100 best public tracks (highest rated and most played); one that stays outside for 6 months is removed.
  My tracks warns you first, and **Download** saves any of your tracks as a file you can upload again.

## Playing on another device

My tracks → **Play on another device** shows your key (copy it, paste it in the same box on the other device) and can replace it
if someone else may have seen it. The key is the only thing that says who you are: keep it secret.

## The owner's hand operations

There is no admin screen: these are run directly on the database.

```sql
update track  set hidden = true where id = 123;        -- hide a track (it keeps its place and its name taken, and is never auto-removed)
update player set hidden = true where id = 45;         -- hide a player: their results, votes and name disappear from every board
update player set unlimited = true where id = 45;      -- no per-player track counts or daily publish limit (My tracks shows the player number)
select n from tally where what = 'friend';             -- how many players pressed "I'd play this" on the planned match against a friend
select t.name, s.races, s.finished, s.records from stats s join track t on t.id = s.track order by s.races desc;  -- how each track is played, built-in ones included (races and finishes are what browsers report: not verified)
delete from vote where track = 123; delete from ghost where track = 123; delete from result where track = 123; delete from track where id = 123;  -- remove a track for good
```

The totals for the whole game (2000 private, 2000 public tracks, and the rest) are in `src/server/limits.ts`; change, rebuild, redeploy.

## Saving and loading the data

The tables are made by the server when it starts; these two commands move the data in them, as a text file with one row per line.
On the laptop, stop the server first (its database folder takes one program at a time; the commands refuse while it runs). Build first with `npm run build:server`.

```bash
npm run db:export -- seed/lightlane-content.jsonl --content   # what the owner made: their tracks, results, votes and ghosts. This file is in Git.
npm run db:export -- .data/backups/lightlane-full.jsonl       # everything, every player included: a backup. Private, never in Git.
npm run db:import -- some-file.jsonl                          # into a database with no players and no players' tracks; anything else is refused
```

- "The owner" is every player marked `unlimited`.
- Ids are kept, so links to tracks (`?t=`) stay good after a load.
- With `DATABASE_URL` set, the same commands work on that Postgres (Fly) instead of the laptop's.
- A loaded player still belongs to the browser key it was made with. On another address (Fly) the owner's browser has a new key: in My tracks choose "Play on another device" and paste the key copied from the same box on the laptop's game. The loaded tracks are then theirs to manage, and the `unlimited` mark came with the load.

## Credits

Designed and made by Serge Kruppa, with code written by Claude Fable 5.2 (Anthropic).
Built with three.js. Typeface: Orbitron. Flags: flag-icons.

## Licence

- **The code** is under the MIT licence: see `LICENSE`.
- **The tracks** (the ones in `seed/` and the ones built into the game, their layouts and names) are under
  Creative Commons BY-NC 4.0: share and adapt with credit, not for commercial use. See `seed/LICENSE.md`.
  Tracks uploaded by other players stay theirs.
- **The name "Lightlane"** and its logo are not licensed. A version you publish yourself needs its own name.
- **The Orbitron typeface** is under the SIL Open Font License: see `public/fonts/OFL.txt`.
