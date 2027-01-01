// Last Train: two rows of dull grey carriages roll by. Every hit is a coat of paint, and two coats make a carriage.
// Fresh paint has to dry for a moment before the next coat sticks.
// A finished one drives off proudly and a grey one takes its place.
import { MiniGame, miniTable } from '../mini/game.js';
import { CANS } from './layout.js';

export const CARS = [0, 1, 2, 3, 4, 5].map((i) => ({ id: 'car' + i, mover: true, x0: (i % 3 - 1) * 4.1, x: 0, y: i < 3 ? 13.6 : 18.8, swing: 1.2, speed: i < 3 ? 1.1 : -1.4, r: 1.0, e: 0.5 }));
export const buildMini = () => miniTable({
  slope: 38, movers: CARS,
  bumpers: [[0, 22.9]].map(([x, y], i) => ({ id: 'light' + i, layer: 0, x, y, r: 0.7, kick: 34 })),
});

export class TrainGame extends MiniGame {
  name = 'Last Train'; how = 'Paint the grey carriages, and let them dry between two coats'; goal = 34; unit = 'coats'; reward = 30000;

  fresh() { this.coats = CARS.map(() => 0); this.gone = CARS.map(() => 0); this.wet = CARS.map(() => 0); this.tint = 0; this.p.movers.forEach((m) => (m.down = false)); this.show(); }
  show() { this.view.coats = this.coats.slice(); }

  tick(dt) { this.wet = this.wet.map((t) => Math.max(0, t - dt)); this.gone.forEach((t, i) => { if (t > 0 && (this.gone[i] -= dt) <= 0) { this.coats[i] = 0; this.p.movers[i].down = false; this.view.onEvent('arrive', i); this.show(); } }); }

  hit(kind, id) {
    if (kind === 'bumper') { this.add(250); this.view.pulseBumper(id); return; }
    if (kind !== 'mover') return;
    const i = Number(id.slice(3)); if (this.wet[i]) return;
    this.wet[i] = 3; this.coats[i]++; this.sound.play('coat'); this.view.onEvent('coat', i, CANS[this.tint++ % 5].id); this.score(600);
    if (this.coats[i] >= 2 && !this.won) { this.gone[i] = 2.2; this.p.movers[i].down = true; this.add(1500); }
    this.show();
  }

  lamps() { this.view.setLamp('light0', true); }
}
