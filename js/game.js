// Light rule set: enough to make every shot on the layout mean something.
const SHOT_LAMP = { leftRamp: 'shotLeftRamp', rightRamp: 'shotRightRamp' };

export class Game {
  constructor(physics, view, sound) {
    this.p = physics; this.view = view; this.sound = sound;
    this.state = 'ready';
    try { this.best = Number(localStorage.getItem('edpin-best')) || 0; } catch { this.best = 0; }
    this.reset();
  }

  reset() {
    this.score = 0; this.ball = 1; this.mult = 1; this.save = 0; this.autoPlunge = 0; this.pending = 0;
    this.rust = [false, false, false, false];
    this.multiball = false;
    this.view.clearPopups();
    this.p.balls.length = 0; this.p.resetDrops(); this.p.setFlippers('left', false); this.p.setFlippers('right', false);
    this.refresh();
  }

  start() {
    this.reset(); this.state = 'playing';
    this.p.serve();
    this.say('Plunge gently to land in the RUST lanes');
  }

  quit() { this.reset(); this.message = ''; this.pending = 0; this.state = 'ready'; }

  add(points) {
    const won = points * this.mult;
    this.score += won;
    if (this.at) this.view.popup(won, this.at.x, this.at.y, this.at.z);
  }
  say(text) { this.message = text; this.messageT = 4; }

  refresh() {
    this.rust.forEach((on, i) => this.view.setLamp('rust' + i, on));
    const open = Object.keys(this.p.dropDown).length === 3;
    this.view.setLamp('scoop', open, true); this.view.setLamp('shotScoop', true, open);
    for (const id of ['shotLeftRamp', 'shotRightRamp', 'shotOrbitL', 'shotOrbitR']) this.view.setLamp(id, true);
    for (let i = 0; i < 3; i++) this.view.setLamp('drop' + i, true);
    for (const id of ['bumperL', 'bumperR', 'bumperC', 'core']) this.view.setLamp(id, true);
  }

  event(kind, id, ball) {
    if (this.state !== 'playing') return;
    const v = this.view;
    this.at = ball;   // points pop up where this ball is
    switch (kind) {
      case 'plunge': if (!this.multiball) this.save = 12; break;
      case 'bumper': this.add(110); v.pulseBumper(id); break;
      case 'sling': this.add(20); v.flash(id, 1.5); break;
      case 'target': this.add(250); v.flash(id, 1.5); break;
      case 'spinner': this.add(100); v.spin = Math.min(60, id * 0.6); break;
      case 'inlane': case 'outlane': this.add(50); v.flash(id, 1.5); break;
      case 'orbit': this.add(300); v.flash(id === 'orbitL' ? 'shotOrbitL' : 'shotOrbitR', 1.5); break;
      case 'lane': {
        const i = Number(id.slice(4));
        this.add(500); this.rust[i] = true; v.flash(id, 1.5);
        if (this.rust.every(Boolean)) {
          this.rust.fill(false); this.mult = Math.min(6, this.mult + 1);
          this.sound.play('award');
          this.say(`RUST complete: ${this.mult}x scoring`);
        }
        break;
      }
      case 'drop':
        this.add(750);
        if (Object.keys(this.p.dropDown).length === 3) { this.sound.play('award'); this.say('ICE broken. Shoot the uplink lift'); }
        break;
      case 'scoop': this.add(5000); this.say('Uplink lift to The Grid'); break;
      case 'lift': this.p.resetDrops(); break;
      case 'ramp': v.flash(SHOT_LAMP[id], 2); break;
      case 'railEnd':
        if (id === 'rightRamp') { this.add(2500); this.say('Welcome to The Grid. Shoot top left for Overclock'); }
        if (id === 'leftRamp') { this.add(2000); this.say('Data Stream'); }
        break;
      case 'jackpot':
        this.add(10000);
        if (this.p.balls.length < 3) { this.multiball = true; this.save = 10; this.queueBall(); }
        this.say('Overclock jackpot. Multiball');
        break;
      case 'drain': this.drained(); break;
    }
    this.refresh();
  }

  queueBall() { this.pending = (this.pending || 0) + 1; }

  drained() {
    if (this.save > 0) { this.queueBall(); this.sound.play('saved'); this.say('Ball saved'); return; }
    if (this.p.balls.length + (this.pending || 0) > 0) {
      if (this.p.balls.length === 1 && !this.pending) this.multiball = false;
      return;
    }
    this.multiball = false;
    this.sound.play('lost');
    if (this.ball >= 3) {
      this.state = 'over'; this.sound.play('over');
      if (this.score > this.best) { this.best = this.score; try { localStorage.setItem('edpin-best', this.best); } catch { /* private mode */ } }
      return;
    }
    this.ball++; this.mult = 1; this.p.resetDrops(); this.p.serve();
    this.say(`Ball ${this.ball}`);
  }

  update(dt) {
    if (this.state !== 'playing') return;
    // The save timer only runs once the ball has left the shooter lane.
    if (!this.p.ballInLane()) this.save = Math.max(0, this.save - dt);
    this.view.setLamp('save', this.save > 0, this.save < 4);
    // Saved and multiball balls are served and launched automatically, one at a time.
    const laneBusy = this.p.balls.some((b) => !b.rail && b.x > 10 && b.y < 36);
    if (this.pending && !laneBusy) { this.pending--; this.p.serve(); this.autoPlunge = 1.8; }
    if (this.autoPlunge > 0 && (this.autoPlunge -= dt) <= 0) this.p.plunge(0.75);
    if (this.messageT > 0 && (this.messageT -= dt) <= 0) this.message = '';
  }
}
