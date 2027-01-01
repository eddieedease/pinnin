// Hangar Six rules. Five sparring rivals, one after another. Break the shield, then hit the core behind it.
// Ramps charge your fists, two different ramps in a row land a one-two punch, and the catapult is all about timing.
// Every rival strikes back: dodge through a side lane in time, or lose armour. Armour is your score multiplier.
import { Game } from '../game.js';
import { GATE, CHEST } from './layout.js';

export const RIVALS = [
  { name: 'Bulwark', shield: 3, core: 2, every: 36, tip: 'Big shield, slow fists' },
  { name: 'Hornet', shield: 3, core: 3, every: 32, drones: true, tip: 'Drones guard the shield' },
  { name: 'Echo', shield: 3, core: 3, every: 32, regrow: true, tip: 'The shield grows back after every core hit' },
  { name: 'Piston', shield: 4, core: 4, every: 24, tip: 'Strikes often: keep dodging' },
  { name: 'Kingpin', shield: 4, core: 5, every: 27, drones: true, regrow: true, tip: 'Everything at once' },
];
const WARN = 8, ARMOUR = 4, POWER = 3, AIM = 6;
// How well the catapult was timed: u runs from -1 to 1 and 0 is perfect.
export const timing = (u) => (Math.abs(u) < 0.2 ? 3 : Math.abs(u) < 0.55 ? 2 : 1);
const PRAISE = ['', 'Early', 'Good hit', 'Perfect'];

export class RobotGame extends Game {
  welcome = 'Pilot, your robot is ready';

  fresh() {
    this.season = 1; this.six = [false, false, false]; this.bolts = [false, false, false, false]; this.cells = [false, false, false];
    this.power = 0; this.combo = null; this.aim = null; this.squads = 0; this.run = 0; this.parade = false; this.rise(0);
  }
  get rival() { return RIVALS[this.at5]; }
  get open() { return this.shield <= 0; }
  get drones() { return this.p.movers.some((m) => !m.down); }

  // The next rival climbs up into the ring.
  rise(i) {
    this.at5 = i; const r = this.rival; this.maxShield = r.shield + this.season - 1; this.maxCore = r.core + this.season - 1;
    this.shield = this.maxShield; this.core = this.maxCore; this.wind = r.every; this.rest = 3.5; this.sendDrones(!!r.drones); this.show();
  }
  sendDrones(on) { for (const m of this.p.movers) m.down = !on; }
  // The shield only closes again when no ball is behind it.
  show() {
    const inside = this.p.balls.some((b) => !b.rail && Math.abs(b.x - GATE.x) < 2 && b.y > GATE.y - 0.9 && b.y < GATE.back + 1);
    const off = this.parade || this.rest > 0 || this.open;
    if (off) this.p.off.add('shield'); else if (!inside) this.p.off.delete('shield');
    const v = this.view; v.rival = { i: this.at5, shield: off ? 0 : this.shield / this.maxShield, core: this.core / this.maxCore, rest: this.rest, warn: !off || this.open ? this.warning : 0, parade: this.parade };
    v.power = this.power; v.armour = this.mult; v.aim = this.aim ? this.aim.u : null;
  }
  get warning() { return this.parade || this.rest > 0 ? 0 : Math.max(0, 1 - this.wind / WARN); }

  // ---- Fighting -------------------------------------------------------------
  strike(force, far) {
    if (this.parade) { this.add(6000); this.sound.play('hit', 3); this.say('Last mech standing: jackpot'); return; }
    if (this.rest > 0) return;
    const d = force + (far ? 0 : this.power); if (!far) this.power = 0;
    this.view.onEvent('hit', d); this.sound.play('hit', Math.min(3, d));
    if (!this.open) {
      if (this.drones) { this.add(300); this.say('Drones guard the shield: shoot them down'); return; }
      this.shield = Math.max(0, this.shield - d); this.add(800 * d);
      if (this.open) { this.add(2500); this.sound.play('break'); this.view.onEvent('break'); this.say('Shield down! Shoot the core'); } else this.say(`Shield: ${this.shield} to go`);
      return;
    }
    this.core = Math.max(0, this.core - d); this.add(2000 * d);
    if (!this.core) { this.win(); return; }
    this.say(`Core hit: ${this.core} to go`);
    if (this.rival.regrow) { this.shield = 1; if (this.rival.drones && this.core % 2) this.sendDrones(true); }
  }
  win() {
    const r = this.rival, n = ++this.run; this.add(10000 * (this.at5 + 1)); this.sendDrones(false); this.sound.play('win'); this.view.onEvent('win', this.at5);
    if (this.at5 === RIVALS.length - 1) {
      this.parade = true; this.rest = 0; this.startMultiball(2); this.openMini(); this.sound.play('parade'); this.say('Last mech standing!');
    } else {
      this.rise(this.at5 + 1); if (n === 2) this.extra++; if (this.at5 === 3) this.openMini();
      this.say(n === 2 ? `${r.name} destroyed: extra ball` : `${r.name} destroyed. Next: ${this.rival.name}`);
    }
  }
  // The rival strikes. Without armour left, it repairs itself instead.
  blast() {
    this.wind = this.rival.every; this.sound.play('blast'); this.view.onEvent('blast'); this.view.shake = 1;
    if (this.mult > 1) { this.mult--; this.say(`Hit! Armour down to ${this.mult}x`); }
    else { this.shield = Math.min(this.maxShield, this.shield + 1); this.say(`${this.rival.name} repairs the shield`); }
  }
  dodge() {
    if (this.parade) { this.strike(0); return; }
    if (this.warning > 0) { this.add(4000); this.wind = this.rival.every; this.sound.play('dodge'); this.view.onEvent('dodge'); this.say('Dodged!'); } else { this.add(500); this.wind = Math.min(this.rival.every, this.wind + 6); }
  }
  hook(id) {
    this.add(1500);
    if (this.parade) { this.strike(0); return; }
    if (this.combo && this.combo.id !== id) { this.combo = null; this.add(3000); this.strike(1, true); this.sound.play('combo'); return; }
    this.combo = { id, t: 9 }; this.power = Math.min(POWER, this.power + 1); this.sound.play('charge', this.power); this.say(`Fists charged: +${this.power} damage`);
  }

  // ---- Catapult -------------------------------------------------------------
  // Not while other balls need your flippers.
  load(ball) { if (this.p.balls.length + this.pending > 1) { ball.punch = 1; return; } ball.held = 99; this.aim = { ball, t: 0, u: -1 }; this.say('Catapult: press a flipper in the middle'); }
  fire() { const { ball, u } = this.aim; this.aim = null; ball.held = 0.15; ball.punch = timing(u); this.sound.play('launch', ball.punch); this.say(PRAISE[ball.punch]); }
  flip() { if (this.aim && this.aim.t > 0.3) this.fire(); }

  lost() {
    this.aim = null; this.power = 0; this.combo = null; this.wind = Math.max(this.wind, 15);
    if (!this.parade) return;
    this.parade = false; this.season++; this.run = 0; this.rise(0); return `Season ${this.season}: the rivals got stronger`;
  }

  tick(dt) {
    const a = this.aim;
    if (a) { a.t += dt; a.u = -Math.cos(a.t * 2.6); if (a.t > AIM) this.fire(); }
    if (this.combo && (this.combo.t -= dt) <= 0) this.combo = null;
    // A thrown ball lands its punch as it passes the chest.
    for (const b of this.p.balls) if (b.punch && b.rail?.id === 'lift' && b.x < CHEST[0] + 0.25 && b.z > 4) { const n = b.punch; b.punch = 0; this.at = b; this.strike(n); this.lamps(); }
    if (this.rest > 0) { if ((this.rest -= dt) <= 0) { this.rest = 0; this.sound.play('bell'); this.say(`${this.rival.name}. ${this.rival.tip}`); this.lamps(); } }
    else if (!this.parade && !a && this.rolling()) {
      const before = this.wind; this.wind -= dt;
      if (before > WARN && this.wind <= WARN) { this.sound.play('warn'); this.say('Incoming! Dodge through a side lane'); this.lamps(); }
      if (this.wind <= 0) { this.blast(); this.lamps(); }
    }
    this.show();
  }

  mission() {
    if (this.aim) return { title: 'Catapult', time: 1 - this.aim.t / AIM, lines: [{ text: 'Press a flipper in the yellow zone', hot: true }, { text: 'Middle 3, near 2, outside 1 damage', tip: true }], note: `Fists add ${this.power} more.`, short: 'Press a flipper in the yellow zone' };
    if (this.parade) return { title: 'Last mech standing', lines: [{ text: 'Every shot is a jackpot', hot: true }], note: 'It lasts until the last ball is gone.', short: 'Last mech standing: every shot is a jackpot' };
    const r = this.rival, hot = this.warning > 0, guard = !this.open && this.drones;
    return {
      title: `${this.at5 + 1}/${RIVALS.length}: ${r.name}`, time: hot ? this.wind / WARN : undefined,
      lines: [
        ...(hot ? [{ text: 'Incoming! Dodge: side lanes', hot: true }] : []), ...(guard ? [{ text: 'Shoot down the drones', hot: true }] : []),
        { text: this.open ? 'Shield down' : `Break the shield: ${this.shield} to go`, done: this.open, hot: !guard && !this.open }, { text: `Hit the core: ${this.core} to go`, hot: this.open },
        { text: `Ramps charge your fists: +${this.power}`, tip: true }, { text: `Armour ${this.mult}x: hit four bolts`, tip: true },
      ],
      note: r.tip + '.', short: hot ? 'Incoming! Dodge: side lanes' : guard ? 'Shoot down the drones' : this.open ? `Hit the core: ${this.core} to go` : `Break the shield: ${this.shield} to go`,
    };
  }

  lamps() {
    const v = this.view, j = this.parade, w = this.warning > 0; this.show();
    for (const l of ['shotOrbitL', 'shotOrbitR']) v.setLamp(l, j || w, j || w);
    v.setLamp('shotLeft', true, j || this.combo?.id === 'right'); v.setLamp('shotRight', true, j || this.combo?.id === 'left');
    v.setLamp('shotGate', true, j || this.open); v.setLamp('shotCatapult', true, !!this.aim); v.setLamp('core', j || this.open, true); v.setLamp('shield', !this.open, false);
    this.six.forEach((on, i) => v.setLamp('six' + i, on)); this.bolts.forEach((on, i) => v.setLamp('bolt' + i, on)); this.cells.forEach((on, i) => v.setLamp('cell' + i, on));
    for (let i = 0; i < POWER; i++) v.setLamp('power' + i, i < this.power, this.power === POWER); for (let i = 0; i < ARMOUR; i++) v.setLamp('armour' + i, i < this.mult);
    for (let i = 0; i < RIVALS.length; i++) v.setLamp('rival' + i, j || i <= this.at5, j || i === this.at5); for (let i = 0; i < 3; i++) v.setLamp('piston' + i, true);
  }

  collect(set, i) { set[i] = true; if (!set.every(Boolean)) return false; set.fill(false); this.sound.play('award'); return true; }

  shot(kind, id, ball) {
    const v = this.view, n = typeof id === 'string' ? Number(id.at(-1)) : 0;
    v.onEvent(kind, id, ball);
    switch (kind) {
      case 'plunge': this.clock = 3; break;
      case 'bumper': this.add(150); v.pulseBumper(id); break;
      case 'sling': this.add(20); v.flash(id, 1.5); break;
      case 'target':
        v.flash(id, 1.5);
        if (id === 'shield' || id === 'core') { if (id === 'shield' || this.open || this.parade) this.strike(1); }
        else if (id.startsWith('bolt')) { this.add(300); if (this.collect(this.bolts, n)) { this.add(2500); this.mult = Math.min(ARMOUR, this.mult + 1); this.say(`Armour up: ${this.mult}x scoring`); } }
        else { this.add(300); if (this.collect(this.cells, n)) { this.add(2000); this.power = POWER; this.sound.play('charge', POWER); this.say('All cells full: fists fully charged'); } }
        break;
      case 'mover': {
        this.p.movers[n].down = true; this.add(2000); this.sound.play('crash'); v.onEvent('down', n);
        this.say(this.drones ? 'One more drone' : 'Drones down: hit the shield'); break;
      }
      case 'inlane': case 'outlane': this.add(50); v.flash(id, 1.5); this.clock = 0; break;
      case 'orbit':
        v.flash(id === 'orbitL' ? 'shotOrbitL' : 'shotOrbitR', 1.5);
        if (!this.clock && ball.vy > 0) this.dodge(); else this.add(100);   // only on the way up, and not the plunged ball
        break;
      case 'lane':
        this.add(500); v.flash(id, 1.5);
        if (this.collect(this.six, n)) {
          this.add(3000);
          if (!this.multiball && this.squads-- <= 0 && this.startMultiball()) { this.squads = 1; this.sound.play('squad'); this.say('SIX! Your wingman joins: multiball'); } else { this.save = Math.max(this.save, 10); this.say('SIX: ball save for 10 seconds'); }
        }
        break;
      case 'scoop': this.add(1000); this.load(ball); break;
      case 'ramp': ball.hook = id; v.flash(id === 'left' ? 'shotLeft' : 'shotRight', 2); break;
      // A thrown ball comes home over the left wire too; that is no hook.
      case 'railEnd': if (ball.hook) { ball.hook = null; this.hook(id); } break;
    }
  }
}
