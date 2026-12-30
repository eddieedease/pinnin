// The tables you can pick on the start screen. To add one: give it a folder and an entry here.
// The first one is what new players see (js/boot.js colours the loading screen to match).
import { buildTable as rustTable, COLORS as RUST } from './rust/layout.js';
import { RustScene } from './rust/scene.js';
import { RustGame } from './rust/rules.js';
import { rustVoice } from './rust/voice.js';
import { titleArt as rustTitle, artSteps } from './rust/art.js';
import { buildTable as poolTable } from './pool/layout.js';
import { PoolScene } from './pool/scene.js';
import { PoolGame } from './pool/rules.js';
import { poolVoice } from './pool/voice.js';
import { titleArt as poolTitle } from './pool/art.js';

export const TABLES = [
  {
    id: 'pool', name: 'Long Weekend', about: 'Sun, sea and a very deep pool', note: 'Three balls. Bring sunscreen.',
    bestKey: 'edpin-best-pool', build: poolTable, Scene: PoolScene, Rules: PoolGame, voice: poolVoice, title: poolTitle, prepare: () => [],
    loading: ['Filling the pool', 'Putting out the parasols'],
    shots: [['blood', 'The right key also works the upper flipper'], ['teal', 'Diving board drops the ball into the pool'],
      ['hazard', 'Knock down C-A-R to open the garage'], ['olive', 'In the pool, shoot the ladder (top left) for multiball']],
  },
  {
    id: 'rust', name: 'Rust District', about: 'Scrap metal, toxic rain, no refunds', note: 'Three balls. No refunds.',
    bestKey: 'edpin-best', build: rustTable, Scene: RustScene, Rules: RustGame, voice: rustVoice, title: (text) => rustTitle(text, RUST), prepare: artSteps,
    loading: ['Mixing rust', 'Welding the table'],
    shots: [['teal', 'Data Stream ramp returns to the left flipper'], ['blood', 'Skyway ramp climbs to The Grid'],
      ['olive', 'Drop all 3 ICE targets to open the uplink lift'], ['hazard', 'Overclock exit on The Grid starts multiball']],
  },
];
