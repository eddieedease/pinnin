// Rust District rules.
import { Game } from '../game.js';

const SHOT_LAMP = { leftRamp: 'shotLeftRamp', rightRamp: 'shotRightRamp' };

export class RustGame extends Game {
  welcome = 'Plunge gently to land in the RUST lanes';

  fresh() { this.rust = [false, false, false, false]; }

  lamps() {
    this.rust.forEach((on, i) => this.view.setLamp('rust' + i, on));
    const open = this.dropsDown();
    this.view.setLamp('scoop', open, true); this.view.setLamp('shotScoop', true, open);
    for (const id of ['shotLeftRamp', 'shotRightRamp', 'shotOrbitL', 'shotOrbitR', 'drop0', 'drop1', 'drop2', 'bumperL', 'bumperR', 'bumperC', 'core']) this.view.setLamp(id, true);
  }

  shot(kind, id) {
    const v = this.view;
    switch (kind) {
      case 'bumper': this.add(110); v.pulseBumper(id); break;
      case 'sling': this.add(20); v.flash(id, 1.5); break;
      case 'target': this.add(250); v.flash(id, 1.5); break;
      case 'spinner': this.add(100); v.spin = Math.min(60, id * 0.6); break;
      case 'inlane': case 'outlane': this.add(50); v.flash(id, 1.5); break;
      case 'orbit': this.add(300); v.flash(id === 'orbitL' ? 'shotOrbitL' : 'shotOrbitR', 1.5); break;
      case 'lane':
        this.add(500); this.rust[Number(id.slice(4))] = true; v.flash(id, 1.5);
        if (this.rust.every(Boolean)) {
          this.rust.fill(false); this.mult = Math.min(6, this.mult + 1);
          this.sound.play('award');
          this.say(`RUST complete: ${this.mult}x scoring`);
        }
        break;
      case 'drop':
        this.add(750);
        if (this.dropsDown()) { this.sound.play('award'); this.say('ICE broken. Shoot the uplink lift'); }
        break;
      case 'scoop': this.add(5000); this.say('Uplink lift to The Grid'); break;
      case 'lift': this.p.resetDrops(); break;
      case 'ramp': v.flash(SHOT_LAMP[id], 2); break;
      case 'railEnd':
        if (id === 'rightRamp') { this.add(2500); this.say('Welcome to The Grid. Shoot top left for Overclock'); }
        if (id === 'leftRamp') { this.add(2000); this.say('Data Stream'); }
        break;
      case 'jackpot':
        this.add(10000); this.startMultiball();
        this.say('Overclock jackpot. Multiball');
        break;
    }
  }
}
