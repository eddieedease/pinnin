// Halo City rules. The mission is to build the city: five districts, each with its own shot, each three floors high.
// Now and then a district calls: answer in time and it builds straight away. All fifteen floors start the Festival of Lights.
import { Game } from '../game.js';
import { STOPS } from './layout.js';

export const DISTRICTS = [
  { id: 'homes', name: 'Homes', how: 'the Helix ramp', need: 2, lamps: ['shotHelix'] },
  { id: 'transit', name: 'Transit', how: 'the Skybridge ramp', need: 2, lamps: ['shotBridge'] },
  { id: 'energy', name: 'Energy', how: 'solar panels', need: 6, lamps: ['solar0', 'solar1', 'solar2', 'solar3'] },
  { id: 'parks', name: 'Parks', how: 'buildings on the Halo', need: 6, lamps: ['halo'] },
  { id: 'port', name: 'Skyport', how: 'the side lanes', need: 3, lamps: ['shotOrbitL', 'shotOrbitR'] },
];
export const FLOORS = [
  { id: 'lift', name: 'Plaza', text: 'Plaza: build a floor, risky way out' },
  { id: 'garden', name: 'Sky Garden', text: 'Sky Garden: raise the multiplier' },
  { id: 'train', name: 'Skytrain', text: 'Skytrain: every floor you built pays' },
];
const TOP = 3, ALL = DISTRICTS.length * TOP, CALL = 25;

export class CityGame extends Game {
  welcome = 'Welcome, mayor. Build your city';

  fresh() {
    this.city = 1; this.sky = [false, false, false]; this.taxi = [false, false, false, false];
    this.rides = 0; this.rushes = 0; this.newCity();
  }
  newCity() {
    this.levels = DISTRICTS.map(() => 0); this.steps = DISTRICTS.map(() => 0); this.festival = false;
    this.call = null; this.quiet = 12; this.board = null; this.haloRest = 0; this.haloSpeed = 1.5; this.raiseKiosks(); this.show();
  }
  get floors() { return this.levels.reduce((a, b) => a + b, 0); }
  need(i) { return DISTRICTS[i].need + this.city - 1; }
  // The scene lets the towers grow to match and brings on the night.
  show() { this.view.levels = this.levels.slice(); this.view.night = this.festival; this.view.stop = this.board ? this.board.at : 0; }
  raiseKiosks() { for (const m of this.p.movers) m.down = false; }

  // One step towards the next floor of a district.
  step(id) {
    const i = DISTRICTS.findIndex((d) => d.id === id);
    if (this.festival) { this.add(5000); this.say('Festival of Lights: jackpot'); return; }
    this.add(400 * (1 + this.levels[i]));
    if (this.levels[i] === TOP) return;
    if (this.call?.i === i) { this.call = null; this.quiet = 22; this.add(4000); this.build(i, 'Call answered'); return; }
    if (++this.steps[i] >= this.need(i)) this.build(i);
  }

  build(i, why) {
    this.steps[i] = 0; this.levels[i]++;
    if (this.call?.i === i && this.levels[i] === TOP) { this.call = null; this.quiet = 10; }
    const n = this.floors; this.add(1500 * this.levels[i]); this.sound.play('build', n); this.view.onEvent('build', i);
    if (n === ALL) {
      this.festival = true; this.call = null; this.startMultiball(1); this.sound.play('festival'); this.openMini();
      this.say('The city is finished! Festival of Lights');
    } else if (n === 8) { this.extra++; this.say('Halfway there: extra ball'); }
    else this.say(`${why ? why + '. ' : ''}${DISTRICTS[i].name} ${this.levels[i] === TOP ? 'finished' : `floor ${this.levels[i]}`}`);
    this.show();
  }

  // Taxis bring everybody one step closer.
  deliver() { this.add(3000); this.say('Taxis everywhere: every district gets a step'); DISTRICTS.forEach((d, i) => { if (this.levels[i] < TOP && !this.festival && ++this.steps[i] >= this.need(i)) this.build(i); }); }

  // The city sleeps with the last ball of the festival. Next year: a bigger one.
  lost() {
    this.board = null;
    if (!this.festival) return;
    this.city++; this.newCity(); return `Welcome to city number ${this.city}`;
  }

  // ---- Elevator ------------------------------------------------------------
  openBoard(ball) {
    // With more balls in play there is no time to choose: straight to the top.
    if (this.p.balls.length + this.pending > 1) { ball.exit = 'train'; return; }
    ball.held = 99; this.board = { ball, at: 0, t: 0, left: 8 }; this.say('Press a flipper to get off'); this.show();
  }
  choose() {
    const { ball, at } = this.board; this.board = null;
    ball.exit = FLOORS[at].id; ball.held = 0.3; this.sound.play('ding'); this.say(FLOORS[at].name);
  }
  flip() { if (this.board && this.board.t > 0.25) this.choose(); }

  tick(dt) {
    const v = this.view, b = this.board;
    if (b) {
      b.t += dt; b.left -= dt;
      b.ball.z += (STOPS[b.at] - b.ball.z) * Math.min(1, dt * 7);   // the ball rides up and down with the cabin
      const at = [0, 1, 2, 1][Math.floor(b.t / 0.85) % 4];
      if (at !== b.at) { b.at = at; this.sound.play('floor', at); this.show(); this.lamps(); }
      if (b.left <= 0) this.choose();
    }
    const d = this.p.discs[0]; d.speed += (this.haloSpeed - d.speed) * Math.min(1, dt * 1.5);
    if (!this.rolling() || this.festival) return;
    if (this.haloRest > 0 && (this.haloRest -= dt) <= 0) { this.raiseKiosks(); this.lamps(); }
    if (this.call) { if ((this.call.t -= dt) <= 0) { this.call = null; this.quiet = 18; this.lamps(); } }
    else if ((this.quiet -= dt) <= 0) {
      const open = DISTRICTS.map((_, i) => i).filter((i) => this.levels[i] < TOP), i = open[Math.floor(Math.random() * open.length)];
      this.call = { i, t: CALL }; this.sound.play('call'); this.say(`${DISTRICTS[i].name} is calling: shoot ${DISTRICTS[i].how}`); this.lamps();
    }
  }

  mission() {
    if (this.board) return { title: 'Elevator', time: this.board.left / 8, lines: FLOORS.map((f, i) => ({ text: f.text, hot: i === this.board.at })).reverse(), note: 'Press a flipper to get off.', short: FLOORS[this.board.at].text };
    if (this.festival) return { title: 'Festival of Lights', lines: [{ text: 'Every district pays a jackpot', hot: true }], note: 'It lasts until the last ball is gone.', short: 'Festival: every district pays a jackpot' };
    const c = this.call, part = (i) => (this.steps[i] && this.levels[i] < TOP ? `, ${this.steps[i]} of ${this.need(i)}` : '');
    const near = c ? c.i : this.levels.reduce((a, l, i) => (l < TOP && (a < 0 || l > this.levels[a]) ? i : a), -1);
    return {
      title: `Build the city: ${this.floors}/${ALL} floors`, time: c ? c.t / CALL : undefined,
      lines: DISTRICTS.map((d, i) => ({ text: `${d.name} ${this.levels[i]}/${TOP}: ${d.how}${part(i)}`, done: this.levels[i] === TOP, hot: c?.i === i })),
      note: c ? `${DISTRICTS[c.i].name} is calling: one shot builds a floor.` : this.floors < 8 ? 'Eight floors earn an extra ball.' : 'Finish it for the Festival of Lights.',
      short: c ? `${DISTRICTS[c.i].name} calls: ${DISTRICTS[c.i].how}, ${Math.ceil(c.t)}s` : `City ${this.floors}/${ALL}: ${DISTRICTS[near]?.how}`,
    };
  }

  lamps() {
    const v = this.view, f = this.festival;
    DISTRICTS.forEach((d, i) => { const hot = this.call?.i === i; for (const l of d.lamps) v.setLamp(l, f || this.levels[i] < TOP, f || hot); });
    this.sky.forEach((on, i) => v.setLamp('sky' + i, on)); this.taxi.forEach((on, i) => v.setLamp('taxi' + i, on));
    for (let i = 0; i < ALL; i++) v.setLamp('floor' + i, i % TOP < this.levels[Math.floor(i / TOP)], f);
    for (let i = 0; i < 3; i++) v.setLamp('stop' + i, this.board ? this.board.at === i : true, false);
    v.setLamp('shotLift', true, !!this.board); for (let i = 0; i < 3; i++) v.setLamp('pad' + i, true);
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
        if (id.startsWith('solar')) this.step('energy');
        else { this.add(300); if (this.collect(this.taxi, n)) this.deliver(); }
        break;
      case 'mover': {
        const m = this.p.movers.find((q) => q.id === id); m.down = true; v.flash('halo', 1.5); this.step('parks');
        if (this.p.movers.every((q) => q.down)) { this.haloRest = 16; this.haloSpeed *= -1; this.add(2500); this.sound.play('turn'); }
        break;
      }
      case 'inlane': case 'outlane': this.add(50); v.flash(id, 1.5); this.clock = 0; break;
      case 'orbit':
        v.flash(id === 'orbitL' ? 'shotOrbitL' : 'shotOrbitR', 1.5);
        // Only a ball on its way up counts, and not the plunged one.
        if (!this.clock && ball.vy > 0) this.step('port'); else this.add(100);
        break;
      case 'lane':
        this.add(500); v.flash(id, 1.5);
        if (this.collect(this.sky, n)) { this.add(3000); this.save = Math.max(this.save, 10); this.say('SKY complete: ball save for 10 seconds'); }
        break;
      case 'scoop': this.add(1000); this.openBoard(ball); break;
      case 'lift': ball.ride = ball.exit; break;
      case 'ramp': ball.ride = null; v.flash(id === 'helix' ? 'shotHelix' : 'shotBridge', 2); break;
      case 'railEnd': this.arrive(id, ball); break;
    }
  }

  arrive(id, ball) {
    if (id === 'garden') { this.mult = Math.min(6, this.mult + 1); this.sound.play('award'); this.say(`Sky Garden: ${this.mult}x scoring`); return; }
    if (id === 'train') {
      this.sound.play('award'); this.add(this.festival ? 25000 : 2000 + 1000 * this.floors);
      // Every rush hour takes one more ride than the last.
      if (!this.multiball && ++this.rides > this.rushes + 1 && this.startMultiball()) { this.rushes++; this.rides = 0; this.say('Rush hour! Multiball'); }
      else if (!this.multiball) this.say(`Skytrain. ${this.rushes + 2 - this.rides} more for rush hour`);
      return;
    }
    if (id === 'lift') {
      ball.ride = null;
      const low = this.levels.indexOf(Math.min(...this.levels));
      if (this.festival) this.add(5000); else this.build(low, 'Plaza opened');
      return;
    }
    // Balls from the elevator come home over the ramp wires; that is not a ramp shot.
    if (ball.ride) { ball.ride = null; return; }
    this.step(id === 'helix' ? 'homes' : 'transit');
  }
}
