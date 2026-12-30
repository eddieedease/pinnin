# PinniN

Pinball for the browser, built with three.js. Three tables, picked on the start screen, each with its own look, sounds, rules and best score:

- **Rust District**: grungy cyberpunk. Two ramps up to a glass platform with its own flippers.
- **Long Weekend**: a sunny poolside. A diving board drops the ball into a pool with its own flippers, and an upper flipper aims at the garage.
- **Once Upon a Tilt**: a paper pop-up book. Finish a chapter, shoot the bookmark, and the page turns to a new layout: lantern forest, castle, dragon.

## Missions

Each table has its own kind of mission. A panel on the left shows progress; phones show it in the message line.

- **Rust District**: jobs. Break the ICE, park the ball in the lift, pick a job with the flippers and beat the clock. The loot only counts once it is banked at the lift. Four jobs lead to The Heist.
- **Long Weekend**: a holiday to-do list, any order, no clock. Four ticks earn an extra ball, all eight start Golden Hour.
- **Once Upon a Tilt**: a branching story. Every chapter can be finished in a gentle or a bold way, which leads to one of four endings.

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

On a touch screen: tap or hold the left or right half for the flippers, pull down and let go to plunge, swipe up to nudge. On iPhone, add the page to the home screen to play without browser bars.

## Graphics quality

While loading, the game times a few full-screen frames and picks one of five quality levels. It drops a level during play if the frame rate stays low. The menu can fix a level by hand.

## Code

- `js/tables.js`: the list of tables
- `js/rust/`, `js/pool/`, `js/book/`: one folder per table
  - `layout.js`: walls, ramps, rails and targets
  - `scene.js`, `art.js`: how it looks
  - `rules.js`, `voice.js`: scoring and sounds
  - `book/paper.js`: cut-out and folding helpers for the pop-ups
- `js/physics.js`, `js/rail.js`, `js/kit.js`: ball, flipper and rail physics, no rendering
- `js/scene.js`: shared three.js engine (camera, lamps, popups, quality levels)
- `js/game.js`, `js/sound.js`, `js/main.js`, `js/touch.js`: shared rules, sound engine, menu, keyboard and touch controls
- `js/boot.js`, `js/loader.js`: preloader (add new modules to the list in `boot.js`)
- `img/`, `manifest.webmanifest`: table pictures, and the icon for phone home screens

Layout parts with a `page` number only exist while that page of the book is open.

`npm test` simulates hundreds of shots to check that every ramp and target can still be hit, has a robot play the real rules of every table, and walks through all missions and endings.
