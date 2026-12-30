// The Night Arcade: a shooting gallery on the pier. Knock over the ducks; every new row swims faster.
import { MiniGame, miniTable } from '../mini/game.js';

export const ROWS = [12.8, 16.6, 20.4];
export const buildMini = () => miniTable({
  movers: ROWS.flatMap((y, row) => [-1, 1].map((s) => ({ id: `duck${row * 2 + (s > 0 ? 1 : 0)}`, mover: true, x0: s * 3, y, r: 0.85, e: 0.5, swing: (row % 2 ? -1 : 1) * 2.4, speed: 0.9 + row * 0.35 }))),
  bumpers: [{ id: 'bell', layer: 0, x: 0, y: 23.4, r: 0.75, kick: 34 }],
});

export class ArcadeGame extends MiniGame {
  name = 'Night Arcade'; how = 'Knock over three rounds of ducks'; goal = 18; unit = 'ducks'; reward = 30000;

  fresh() { this.pace = 1; this.again = 0; this.p.movers.forEach((m, i) => { m.down = false; m.speed = 0.9 + (i >> 1) * 0.35; }); }

  hit(kind, id) {
    if (kind === 'bumper') { this.add(1000); this.view.pulseBumper(id); return; }
    if (kind !== 'mover') return;
    const m = this.p.movers.find((q) => q.id === id); m.down = true;
    this.score(2000 + 500 * Math.floor(Number(id.at(-1)) / 2)); this.sound.play('duck');
    if (!this.won && this.p.movers.every((q) => q.down)) { this.again = 0.8; this.sound.play('tick'); this.say('Again, faster!'); }
  }

  tick(dt) {
    if (this.again > 0 && (this.again -= dt) <= 0) for (const m of this.p.movers) { m.down = false; m.speed *= 1.4; }
  }
  lamps() { this.view.setLamp('bell', true); }
}
