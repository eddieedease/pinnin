// Lights On: the front of a tower after dark. Roll over the windows to light them.
// Every few seconds somebody goes to bed and a light goes out again.
import { MiniGame, miniTable } from '../mini/game.js';

const COLS = [-5, -2.5, 0, 2.5, 5], ROWS = [10.6, 13.1, 15.6, 18.1, 20.6];
export const WINDOWS = ROWS.flatMap((y, r) => COLS.map((x, c) => ({ x, y, r, c })));
export const buildMini = () => miniTable({
  slope: 34,
  sensors: WINDOWS.map((w, i) => ({ id: 'window' + i, kind: 'window', layer: 0, x: w.x, y: w.y, r: 0.6 })),
  bumpers: [[-3.75, 16.85], [3.75, 16.85], [0, 23.2]].map(([x, y], i) => ({ id: 'fan' + i, layer: 0, x, y, r: i === 2 ? 0.8 : 0.55, kick: 34 })),
});

export class WindowGame extends MiniGame {
  name = 'Lights On'; how = 'Light 20 windows before people go to bed'; goal = 20; unit = 'windows'; reward = 30000;

  fresh() { this.lit = WINDOWS.map(() => false); this.paid = new Set(); this.view.lit = this.lit; this.bed = 3; }

  tick(dt) {
    if (this.won || (this.bed -= dt) > 0) return;
    this.bed = 2;
    const on = this.lit.flatMap((l, i) => (l ? [i] : []));
    if (on.length < 5) return;
    this.lit[on[Math.floor(this.random() * on.length)]] = false; this.count--; this.lamps();
  }

  hit(kind, id) {
    if (kind === 'bumper') { this.add(250); this.view.pulseBumper(id); return; }
    if (kind !== 'window') return;
    const i = Number(id.slice(6)); if (this.lit[i]) return;
    this.lit[i] = true; this.sound.play('window'); this.score(500);
    // A whole floor lit pays extra, once.
    const row = WINDOWS[i].r;
    if (!this.won && !this.paid.has(row) && WINDOWS.every((w, k) => w.r !== row || this.lit[k])) { this.paid.add(row); this.add(5000); this.say('Whole floor lit'); }
  }

  lamps() { this.lit.forEach((on, i) => this.view.setLamp('window' + i, on)); for (let i = 0; i < 3; i++) this.view.setLamp('fan' + i, true); }
}
