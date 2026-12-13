# Lightlane

A browser game: race a chrome ball down a track of light against the clock.
Tile colours change what the ball does. Solo, or against a computer opponent.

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
| Restart the track (practice) | R | |
| Mute / music on-off | M / N | |

## Tiles

Green speeds you up for as long as you stay on it. Red slows you. Blue
launches you for free. Cyan swaps left and right. Purple throws you
backwards. White is warp: faster and faster until you fall or
hit purple. A gap is a hole: you fall, and come back a few rows behind it.

## Modes and tracks

- **Arcade**: the twelve tracks in order against the clock; leftover time and jumps carry over.
- **Endurance**: one very long track that goes from easy to hard. One fall ends the run, and each
  checkpoint is a deadline. Your score is how far you got.
- **Practice** and **Match** (against the computer) on tracks you have reached in arcade.

Every track is generated from a seed by the rules in `src/gen/` (4 low, 4 medium, 4 high, plus
Endurance). `npm test` checks each track against the rules; `npm run test:tracks` has computer
players of three skill levels drive every track to prove it is playable at its level.

## URL switches (for tuning and review)

- `?tune=1` live sliders for the ball's feel; "Copy values" gives the numbers
  for `src/sim/tuning.ts`.
- `?mode=arcade|practice|match&track=N` start straight on track N; `?mode=endurance`.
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
- `docs/superpowers/` the design and the build plan.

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
