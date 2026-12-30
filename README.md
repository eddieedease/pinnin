# PinniN: Rust District

A grungy cyberpunk pinball table for the browser, built with three.js. Two levels, two ramps, wire rails, a ball lift and multiball.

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

- `js/layout.js`: the table itself (walls, ramps, rails, targets)
- `js/physics.js`: ball, flipper and rail physics, no rendering
- `js/scene.js`, `js/art.js`: three.js scene and generated textures
- `js/boot.js`, `js/loader.js`: preloader (add new modules to the list in `boot.js`)
- `js/sound.js`: synthesised sound
- `js/game.js`, `js/main.js`: rules, menu and controls

`npm test` simulates hundreds of shots to check that every ramp and target can still be hit.
