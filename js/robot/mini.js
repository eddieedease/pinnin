// Zero Gravity: a spacewalk outside the hangar. Balls hardly fall here. Collect the bolts that drift about.
import { MiniGame, miniTable } from '../mini/game.js';

export const SPOTS = [[-4.8, 12.2], [0, 11.6], [4.8, 12.2], [-5.6, 16.6], [5.6, 16.6], [-4.2, 21], [0, 22.6], [4.2, 21]];
export const buildMini = () => miniTable({
  slope: 13,
  sensors: SPOTS.map(([x, y], i) => ({ id: 'bolt' + i, kind: 'bolt', layer: 0, x, y, r: 0.85 })),
  bumpers: [[-2.1, 17.4, 1.05], [2.3, 15.4, 0.8], [1.5, 19.6, 0.65]].map(([x, y, r], i) => ({ id: 'rock' + i, layer: 0, x, y, r, kick: 22 })),
});

export class SpaceGame extends MiniGame {
  name = 'Zero Gravity'; how = 'Collect the drifting bolts'; goal = 18; unit = 'bolts'; reward = 30000;

  // Three bolts drift at a time. A new one shows up as soon as one is caught.
  fresh() { this.here = SPOTS.map(() => false); this.view.here = this.here; this.view.caught = []; for (let i = 0; i < 3; i++) this.drift(-1); }
  drift(not) { const free = this.here.flatMap((on, i) => (on || i === not ? [] : [i])); this.here[free[Math.floor(this.random() * free.length)]] = true; }

  hit(kind, id) {
    if (kind === 'bumper') { this.add(200); this.view.pulseBumper(id); return; }
    if (kind !== 'bolt') return;
    const i = Number(id.slice(4)); if (!this.here[i]) return;
    this.here[i] = false; this.drift(i); this.sound.play('bolt', this.count); this.score(600);
  }
  lamps() { this.here.forEach((on, i) => this.view.setLamp('bolt' + i, on)); for (let i = 0; i < 3; i++) this.view.setLamp('rock' + i, true); }
}
