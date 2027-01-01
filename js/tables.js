// The tables you can pick on the start screen. To add one: give it a folder and an entry here.
// The first one is what new players see (js/boot.js colours the loading screen to match).
import { buildTable as rustTable, COLORS as RUST } from './rust/layout.js';
import { RustScene } from './rust/scene.js';
import { RustGame } from './rust/rules.js';
import { rustVoice } from './rust/voice.js';
import { rustTune } from './rust/tune.js';
import { titleArt as rustTitle, artSteps } from './rust/art.js';
import { buildTable as poolTable } from './pool/layout.js';
import { PoolScene } from './pool/scene.js';
import { PoolGame } from './pool/rules.js';
import { poolVoice } from './pool/voice.js';
import { poolTune } from './pool/tune.js';
import { titleArt as poolTitle } from './pool/art.js';
import { buildTable as bookTable } from './book/layout.js';
import { BookScene } from './book/scene.js';
import { BookGame } from './book/rules.js';
import { bookVoice } from './book/voice.js';
import { bookTune } from './book/tune.js';
import { titleArt as bookTitle } from './book/art.js';
import { buildTable as cityTable } from './city/layout.js';
import { CityScene } from './city/scene.js';
import { CityGame } from './city/rules.js';
import { cityVoice } from './city/voice.js';
import { cityTune } from './city/tune.js';
import { titleArt as cityTitle } from './city/art.js';
import { buildTable as paintTable } from './paint/layout.js';
import { PaintScene } from './paint/scene.js';
import { PaintGame } from './paint/rules.js';
import { paintVoice } from './paint/voice.js';
import { paintTune } from './paint/tune.js';
import { titleArt as paintTitle } from './paint/art.js';
import { buildTable as robotTable } from './robot/layout.js';
import { RobotScene } from './robot/scene.js';
import { RobotGame } from './robot/rules.js';
import { robotVoice } from './robot/voice.js';
import { robotTune } from './robot/tune.js';
import { titleArt as robotTitle } from './robot/art.js';

import { buildMini as rustMini, VaultGame } from './rust/mini.js';
import { VaultScene } from './rust/minilook.js';
import { buildMini as poolMini, ArcadeGame } from './pool/mini.js';
import { ArcadeScene } from './pool/minilook.js';
import { buildMini as bookMini, HollowGame } from './book/mini.js';
import { HollowScene } from './book/minilook.js';
import { buildMini as cityMini, WindowGame } from './city/mini.js';
import { WindowScene } from './city/minilook.js';
import { buildMini as paintMini, TrainGame } from './paint/mini.js';
import { TrainScene } from './paint/minilook.js';
import { buildMini as robotMini, SpaceGame } from './robot/mini.js';
import { SpaceScene } from './robot/minilook.js';

export const TABLES = [
  {
    id: 'pool', name: 'Long Weekend', note: 'Three balls. Bring sunscreen.',
    bestKey: 'edpin-best-pool', build: poolTable, Scene: PoolScene, Rules: PoolGame, voice: poolVoice, tune: poolTune, mini: { build: poolMini, Scene: ArcadeScene, Rules: ArcadeGame }, title: poolTitle, prepare: () => [],
    loading: ['Filling the pool', 'Putting out the parasols'],
    shots: [['blood', 'The right key also works the upper flipper'], ['teal', 'Diving board drops the ball into the pool'],
      ['hazard', 'Knock down C-A-R to open the garage'], ['olive', 'In the pool, shoot the ladder (top left) for multiball']],
  },
  {
    id: 'book', name: 'Once Upon a Tilt', note: 'Three balls. One dragon.',
    bestKey: 'edpin-best-book', build: bookTable, Scene: BookScene, Rules: BookGame, voice: bookVoice, tune: bookTune, mini: { build: bookMini, Scene: HollowScene, Rules: HollowGame }, title: bookTitle, prepare: () => [],
    loading: ['Painting the pages', 'Folding the paper'],
    shots: [['hazard', 'Every chapter can be finished in two ways'], ['blood', 'Your choices decide how the story ends'],
      ['teal', 'Page finished? Shoot the bookmark, top centre']],
  },
  {
    id: 'city', name: 'Halo City', note: 'Three balls. Good luck, mayor.',
    bestKey: 'edpin-best-city', build: cityTable, Scene: CityScene, Rules: CityGame, voice: cityVoice, tune: cityTune, mini: { build: cityMini, Scene: WindowScene, Rules: WindowGame }, title: cityTitle, prepare: () => [],
    loading: ['Drawing the plans', 'Raising the towers'],
    shots: [['teal', 'The Halo turns and carries the ball along'], ['hazard', 'Shoot the elevator, then press a flipper to pick a floor'],
      ['blood', 'Every shot builds its own district'], ['olive', 'When a district calls, one shot builds a floor']],
  },
  {
    id: 'paint', name: 'Wet Paint', note: 'Three balls. Five cans. One very tired sergeant.',
    bestKey: 'edpin-best-paint', build: paintTable, Scene: PaintScene, Rules: PaintGame, voice: paintVoice, tune: paintTune, mini: { build: paintMini, Scene: TrainScene, Rules: TrainGame }, title: paintTitle, prepare: artSteps,
    loading: ['Shaking the cans', 'Spraying the walls'],
    shots: [['hazard', 'The ball paints the street: more colour, more points'], ['blood', 'Lanes, ramps and doughnuts each hold a spray can'],
      ['teal', 'Shoot the ladder, then throw a tag with a flipper'], ['olive', 'Chased? Ramps and doughnuts shake Scrub off']],
  },
  {
    id: 'robot', name: 'Hangar Six', note: 'Three balls. Five rivals. No mercy.',
    bestKey: 'edpin-best-robot', build: robotTable, Scene: RobotScene, Rules: RobotGame, voice: robotVoice, tune: robotTune, mini: { build: robotMini, Scene: SpaceScene, Rules: SpaceGame }, title: robotTitle, prepare: () => [],
    loading: ['Tightening the bolts', 'Waking the robots'],
    shots: [['hazard', 'Break the shield, then hit the core behind it'], ['teal', 'Ramps charge your fists, left then right is a one-two punch'],
      ['olive', 'Catapult: press a flipper when the needle is in the yellow'], ['blood', 'Red alarm? Dodge through a side lane']],
  },
  {
    id: 'rust', name: 'Rust District', note: 'Three balls. No refunds.',
    bestKey: 'edpin-best', build: rustTable, Scene: RustScene, Rules: RustGame, voice: rustVoice, tune: rustTune, mini: { build: rustMini, Scene: VaultScene, Rules: VaultGame }, title: (text) => rustTitle(text, RUST), prepare: artSteps,
    loading: ['Mixing rust', 'Welding the table'],
    shots: [['teal', 'Data Stream ramp returns to the left flipper'], ['blood', 'Skyway ramp climbs to The Grid'],
      ['olive', 'Break the ICE to reach the lift and its job board'], ['hazard', 'Overclock exit on The Grid starts multiball'], ['blood', 'Hit the crane magnet three times, then build a getaway car']],
  },
];
