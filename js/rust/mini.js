// The Vault: a turning steel ring guards the lock. Get the ball through the gap, five times.
import { MiniGame, miniTable } from '../mini/game.js';

export const buildMini = () => miniTable({
  rings: [{ id: 'dial', x: 0, y: 16, r: 4.1, gap: 1.5, angle: -Math.PI / 2, speed: 0.75 }],
  bumpers: [{ id: 'lock', layer: 0, x: 0, y: 16, r: 1.25, kick: 26 }],
  targets: [[-1, 12], [-1, 17.4], [1, 12], [1, 17.4]].map(([s, y], i) => ({ id: 'code' + i, layer: 0, a: [s * 7.2, y - 0.8], b: [s * 7.2, y + 0.8] })),
});

export class VaultGame extends MiniGame {
  name = 'The Vault'; how = 'Shoot through the gap and hit the lock'; goal = 5; unit = 'bolts open'; reward = 30000;

  fresh() { this.codes = [false, false, false, false]; this.frozen = 0; this.ready = true; Object.assign(this.p.rings[0], { angle: -Math.PI / 2, speed: 0.75 }); this.speed = 0.75; }

  hit(kind, id) {
    if (kind === 'target') {
      this.view.flash(id, 1.5); const n = Number(id.at(-1));
      this.add(this.codes[n] ? 250 : 1000); this.codes[n] = true;
      // The whole code stops the dial for a while, with the gap towards the flippers.
      if (this.codes.every(Boolean)) { this.codes.fill(false); this.frozen = 7; this.sound.play('award'); this.say('Code cracked: the dial is jammed'); }
    }
    if (kind === 'bumper') {
      this.view.pulseBumper(id);
      if (!this.ready) { this.add(500); return; }
      // The ball has to leave the ring before the next bolt counts.
      this.ready = false; this.speed *= -1.3; this.score(10000); this.sound.play('bank');
      if (!this.won) this.say(this.count === 4 ? 'One bolt left' : 'Bolt open');
    }
  }

  tick(dt) {
    const r = this.p.rings[0];
    if (!this.p.balls.some((b) => Math.hypot(b.x - r.x, b.y - r.y) < r.r)) this.ready = true;
    this.frozen = Math.max(0, this.frozen - dt);
    // Jammed: roll on to the nearest open position and stay there.
    const off = Math.atan2(Math.sin(-Math.PI / 2 - r.angle), Math.cos(-Math.PI / 2 - r.angle));
    r.speed = this.frozen ? Math.max(-4, Math.min(4, off * 5)) : this.speed;
  }

  lamps() { this.codes.forEach((on, i) => this.view.setLamp('code' + i, on || this.frozen > 0, this.frozen > 0)); this.view.setLamp('lock', true, this.ready); for (let i = 0; i < 5; i++) this.view.setLamp('bolt' + i, i < this.count); }
}
