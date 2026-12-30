// Long Weekend rules.
import { Game } from '../game.js';

export class PoolGame extends Game {
  welcome = 'Plunge gently: SUN lanes feed the upper flipper';

  fresh() { this.sun = [false, false, false]; this.wave = [false, false, false, false]; this.shells = [false, false, false]; this.climbs = 0; this.parties = 0; }

  lamps() {
    const v = this.view, open = this.dropsDown();
    this.sun.forEach((on, i) => v.setLamp('sun' + i, on));
    this.wave.forEach((on, i) => v.setLamp('card' + i, on));
    this.shells.forEach((on, i) => v.setLamp('shell' + i, on));
    for (let i = 0; i < 3; i++) v.setLamp('door' + i, true);
    v.setLamp('garage', open, true); v.setLamp('shotGarage', true, open);
    v.setLamp('shotDive', true, this.multiball);
    for (const id of ['shotCoast', 'shotOrbitL', 'shotOrbitR']) v.setLamp(id, true);
  }

  // Light one of a set. True when that completes it (and clears the set).
  collect(set, i) {
    set[i] = true;
    if (!set.every(Boolean)) return false;
    set.fill(false); this.sound.play('award'); return true;
  }

  shot(kind, id) {
    const v = this.view, n = typeof id === 'string' ? Number(id.at(-1)) : 0;
    v.onEvent(kind, id);
    switch (kind) {
      case 'bumper': this.add(id === 'floatRing' ? 200 : 110); v.pulseBumper(id); break;
      case 'sling': this.add(20); v.flash(id, 1.5); break;
      case 'target':
        v.flash(id, 1.5);
        if (id.startsWith('card')) {
          this.add(250);
          if (this.collect(this.wave, n)) { this.add(3000); this.save = Math.max(this.save, 10); this.say('WAVE complete: ball save for 10 seconds'); }
        } else if (id.startsWith('shell')) {
          this.add(500);
          if (this.collect(this.shells, n)) { this.add(7500); this.say('Three starfish: sunken treasure'); }
        } else this.add(300);
        break;
      case 'inlane': case 'outlane': this.add(50); v.flash(id, 1.5); break;
      case 'orbit': this.add(300); v.flash(id === 'orbitL' ? 'shotOrbitL' : 'shotOrbitR', 1.5); break;
      case 'lane':
        this.add(500); v.flash(id, 1.5);
        if (this.collect(this.sun, n)) { this.mult = Math.min(6, this.mult + 1); this.say(`SUN complete: ${this.mult}x scoring`); }
        break;
      case 'drop':
        this.add(750);
        if (this.dropsDown()) { this.sound.play('award'); this.say('Garage open. Park the ball'); }
        break;
      case 'scoop': this.add(5000); this.say('Taking the scenic route to the pool'); break;
      case 'lift': this.p.resetDrops(); break;
      case 'ramp': v.flash(id === 'dive' ? 'shotDive' : 'shotCoast', 2); break;
      case 'railEnd':
        if (id === 'coast') { this.add(2000); this.say('Coast Road'); }
        if (id === 'dive') {
          // The judges are generous during a pool party.
          const mark = (this.multiball ? 8 : 5) + Math.floor(Math.random() * (this.multiball ? 5 : 11)) / 2;
          this.add(mark * 500); this.say(`Dive scores ${mark.toFixed(1)}. Shoot the ladder, top left`);
        }
        break;
      case 'ladder':
        // Every pool party takes one more climb than the last. During one, each climb is a jackpot.
        if (this.multiball) { this.add(10000); this.say('Out of the pool: jackpot'); break; }
        this.add(5000);
        if (++this.climbs > this.parties && this.startMultiball()) { this.parties++; this.climbs = 0; this.say('Pool party! Multiball'); } else {
          const left = this.parties + 1 - this.climbs; this.say(`Up the ladder. ${left} more for a pool party`);
        }
        break;
    }
  }
}
