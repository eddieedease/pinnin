# PinniN

Pinball for the browser, built with three.js. Two tables, picked on the start screen, each with its own look, sounds, rules and best score:

- **Rust District**: grungy cyberpunk. Two ramps up to a glass platform with its own flippers.
- **Long Weekend**: a sunny poolside. A diving board drops the ball into a pool with its own flippers, and an upper flipper aims at the garage.

## Run

Serve the folder with any web server and open it. For development:

    node tools/serve.mjs

then go to http://localhost:8123. There is no build step.

## Controls

| Key | Action |
|---|---|
| Left / Right, or A / D | Flippers |
| Space | Hold and release to plunge |
| Q / W / E | Nudge |
| - / + | Game speed |
| C | Camera |
| P / M / F / H | Pause, sound, fullscreen, help panel |
| I | Frame rate, quality level and graphics chip |

## Graphics quality

While loading, the game times a few full-screen frames and picks one of five quality levels. It drops a level during play if the frame rate stays low. The menu can fix a level by hand.

## Code

- `js/tables.js`: the list of tables
- `js/rust/`, `js/pool/`: one folder per table
  - `layout.js`: walls, ramps, rails and targets
  - `scene.js`, `art.js`: how it looks
  - `rules.js`, `voice.js`: scoring and sounds
- `js/physics.js`, `js/rail.js`, `js/kit.js`: ball, flipper and rail physics, no rendering
- `js/scene.js`: shared three.js engine (camera, lamps, popups, quality levels)
- `js/game.js`, `js/sound.js`, `js/main.js`: shared rules, sound engine, menu and controls
- `js/boot.js`, `js/loader.js`: preloader (add new modules to the list in `boot.js`)
- `img/`: pictures for the table picker

`npm test` simulates hundreds of shots to check that every ramp and target can still be hit.
