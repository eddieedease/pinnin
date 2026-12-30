// The Owl's Hollow: inside the old tree everything is half as heavy. Catch the fireflies with the ball.
import { MiniGame, miniTable } from '../mini/game.js';

const SHROOMS = [[-3.9, 13.2, 1.0], [3.9, 13.2, 1.0], [0, 18.4, 1.15]];
export const buildMini = () => miniTable({
  slope: 24,
  bumpers: SHROOMS.map(([x, y, r], i) => ({ id: 'shroom' + i, layer: 0, x, y, r, kick: 26 })),
  sensors: [0, 1, 2].map((i) => ({ id: 'fly' + i, kind: 'firefly', layer: 0, x: 0, y: 12, r: 1.15 })),
});

export class HollowGame extends MiniGame {
  name = 'The Owl\'s Hollow'; how = 'Catch the fireflies with the ball'; goal = 22; unit = 'fireflies'; reward = 30000;

  fresh() { this.flies = this.p.table.sensors.map((s) => ({ s, x: 0, y: 12 })); this.flies.forEach((f) => this.hide(f)); this.streak = 0; }

  // Pick a new spot, away from mushrooms, balls and the other fireflies.
  hide(f) {
    for (let k = 0; k < 40; k++) {
      f.x = (this.random() - 0.5) * 10.5; f.y = 10.5 + this.random() * 11.5;
      const far = (x, y, d) => Math.hypot(f.x - x, f.y - y) > d;
      if (SHROOMS.every(([x, y, r]) => far(x, y, r + 1.4)) && this.p.balls.every((b) => far(b.x, b.y, 4)) && this.flies.every((q) => q === f || far(q.x, q.y, 3)) && Math.hypot(f.x, Math.max(0, f.y - 17.5)) < 5.6) break;
    }
    f.s.x = f.x; f.s.y = f.y;
  }

  hit(kind, id) {
    if (kind === 'bumper') { this.add(250); this.view.pulseBumper(id); return; }
    if (kind !== 'firefly') return;
    // Catching several in one go pays more and more.
    this.streak = Math.min(5, this.streak + 1); this.last = 1.5;
    this.score(1000 * this.streak); this.sound.play('wish');
    if (this.streak > 2 && !this.won) this.say(`${this.streak} in a row`);
    this.hide(this.flies[Number(id.at(-1))]);
  }

  tick(dt) {
    if (this.last > 0 && (this.last -= dt) <= 0) this.streak = 0;
    this.flies.forEach((f, i) => { const t = this.p.time * 1.3 + i * 2; f.s.x = f.x + Math.sin(t) * 0.7; f.s.y = f.y + Math.cos(t * 0.8) * 0.6; });
  }
  lamps() { for (let i = 0; i < 3; i++) this.view.setLamp('shroom' + i, true); }
}
