# PinniN

**Playable on [edease.nl/pinball](https://edease.nl/pinball)**

Pinball for the browser, built with three.js. Six tables, picked on the start screen, each with its own look, sounds, rules and best score:

- **Rust District**: a scrapyard at sunset. Two ramps up to a glass platform with its own flippers, and a crane with a magnet that picks up the ball.
- **Long Weekend**: a sunny poolside. A diving board drops the ball into a pool with its own flippers, and an upper flipper aims at the garage.
- **Once Upon a Tilt**: a paper pop-up book. Finish a chapter, shoot the bookmark, and the page turns to a new layout: lantern forest, castle, dragon.
- **Halo City**: a clean city of the future. The plaza in the middle turns and carries the ball, an elevator lets you pick your floor with a flipper, and a glass train takes the ball around the skyline.
- **Wet Paint**: a back alley at night. The faded raven mural on the ground gets its colours back wherever the ball rolls, and a big brick wall waits for your tags.
- **Hangar Six**: a white hangar full of war machines. An enemy mech guards the gate at the back, an armed squad lines the table, and your own mech towers over it all: its arms follow your flippers.

## Missions

Each table has its own kind of mission. A panel on the left shows progress; phones show it in the message line.

- **Rust District**: jobs. Break the ICE, park the ball in the lift, pick a job with the flippers and beat the clock. The loot only counts once it is banked at the lift. Four jobs lead to The Heist. Between jobs, hit the crane's magnet three times: it grabs the ball, the flippers drive it, and both flippers at once drop the ball on a car part. Four parts build a getaway car that saves your loot once.
- **Long Weekend**: a holiday to-do list, any order, no clock. Four ticks earn an extra ball, all eight start Golden Hour.
- **Once Upon a Tilt**: a branching story. Every chapter can be finished in a gentle or a bold way, which leads to one of four endings.
- **Halo City**: build the city. Every shot belongs to a district, whose tower rises beside the table. A district that calls builds after one shot. All fifteen floors start the Festival of Lights.
- **Wet Paint**: collect spray cans, climb the ladder and throw them at the wall with a flipper until the word is complete. Two letters in, Sergeant Scrub comes out with his mop. Shake him off with ramps, doughnuts or a good bump, or he scrubs a letter away. The more street you colour, the higher the multiplier.
- **Hangar Six**: five enemy mechs. Break the shield, then hit the core behind it. Ramps charge your fists, left and right in a row land a one-two punch, and the catapult hits hardest when you press a flipper at the right moment. Rivals strike back: dodge through a side lane, or lose armour, which is your score multiplier.

## Bonus tables

The big moment of each table opens a small extra table: 45 seconds, and lost balls come back. The points are added to the score.

- **Zero Gravity**, after the third and the fifth rival: a spacewalk where balls hardly fall. Collect 18 drifting bolts.
- **The Vault**, after The Heist: shoot through the gap in a turning ring to open five bolts.
- **Night Arcade**, at Golden Hour: knock over three rounds of ducks, each faster than the last.
- **The Owl's Hollow**, after an ending: catch fireflies in low gravity.
- **Lights On**, at the Festival of Lights: light the windows of a tower while people go to bed.
- **Last Train**, at the block party: give every passing carriage two coats of paint.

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
| C | Camera: head, behind the flippers, full table, top |
| P / M / F / H | Pause, sound (all, no music, off), fullscreen, help panel |
| I | Frame rate, quality level and graphics chip |

With a controller: bumpers or triggers are the flippers, hold and release A to plunge, the left stick nudges, Y changes the camera and Start pauses. In menus: stick or d-pad, A to choose, B to go back.

On a touch screen: tap or hold the left or right half for the flippers, pull down and let go to plunge, swipe up to nudge. On iPhone, add the page to the home screen to play without browser bars.

## Graphics quality

While loading, the game times a few full-screen frames and picks one of five quality levels. It drops a level during play if the frame rate stays low. The menu can fix a level by hand.

## Code

- `js/tables.js`: the list of tables
- `js/rust/`, `js/pool/`, `js/book/`, `js/city/`, `js/paint/`, `js/robot/`: one folder per table
  - `layout.js`: walls, ramps, rails and targets
  - `scene.js`, `art.js`: how it looks
  - `rules.js`, `voice.js`: scoring and sounds
  - `tune.js`: the background music, written bar by bar
  - `mini.js`, `minilook.js`: the bonus table, its layout and rules, and how it looks
  - `book/paper.js`: cut-out and folding helpers for the pop-ups
- `js/mini/`: what the bonus tables share
- `js/physics.js`, `js/rail.js`, `js/kit.js`: ball, flipper and rail physics, no rendering
- `js/scene.js`: shared three.js engine (camera, lamps, popups, quality levels)
- `js/game.js`, `js/sound.js`, `js/music.js`, `js/main.js`, `js/touch.js`, `js/pad.js`: shared rules, sound and music engine, menu, keyboard, touch and controller input
- `js/boot.js`, `js/loader.js`: preloader (add new modules to the list in `boot.js`)
- `img/`, `manifest.webmanifest`: table pictures, and the icon for phone home screens

Layout parts with a `page` number only exist while that page of the book is open.

`npm test` simulates hundreds of shots to check that every ramp and target can still be hit, has a robot play the real rules of every table, and walks through all missions and endings.
