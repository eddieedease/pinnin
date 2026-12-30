// Long Weekend rules. The mission is a holiday to-do list: any order, no clock, and it keeps between balls.
// Tick off everything and the sun goes down: Golden Hour.
import { Game } from '../game.js';

export const LIST = [
  { id: 'dive', text: 'Jump off the diving board', need: 2 },
  { id: 'coast', text: 'Drive the Coast Road', need: 2 },
  { id: 'wave', text: 'Send postcards: W-A-V-E', need: 4 },
  { id: 'sun', text: 'Sunbathe: S-U-N', need: 3 },
  { id: 'shell', text: 'Find the starfish', need: 3 },
  { id: 'ball', text: 'Play beach ball', need: 10 },
  { id: 'garage', text: 'Park the car', need: 1 },
  { id: 'stroll', text: 'Stroll both side lanes', need: 2 },
];

export class PoolGame extends Game {
  welcome = 'You are on holiday. Do whatever is on the list';

  fresh() {
    this.sun = [false, false, false]; this.wave = [false, false, false, false]; this.shells = [false, false, false]; this.climbs = 0; this.parties = 0;
    this.trips = 0; this.golden = false; this.newList();
  }
  newList() { this.todo = LIST.map((t) => ({ ...t, need: t.need === 2 && t.id !== 'stroll' ? 2 + this.trips : t.need, n: 0 })); this.walked = new Set(); this.view.golden = this.golden; }
  get ticked() { return this.todo.filter((t) => t.n >= t.need).length; }

  add(points) { super.add(this.golden ? points * 3 : points); }

  // One step closer to ticking something off.
  did(id) {
    const t = this.todo.find((q) => q.id === id);
    if (this.golden || t.n >= t.need || ++t.n < t.need) return;
    const n = this.ticked; this.add(2500 * n); this.sound.play('tick');
    if (n === LIST.length) {
      this.golden = this.view.golden = true; this.startMultiball(1); this.sound.play('golden'); this.openMini();
      this.say('Golden Hour! Everything pays triple');
    } else if (n === 4) { this.extra++; this.say('Halfway through the list: extra ball'); } else this.say(`Ticked off: ${t.text.split(':')[0].toLowerCase()}`);
  }

  // The sun has set with the last ball. Time to plan the next trip.
  lost() { if (!this.golden) return; this.golden = false; this.trips++; this.newList(); return 'What a day. Here is a new list'; }

  mission() {
    if (this.golden) return { title: 'Golden Hour', lines: [{ text: 'Everything pays triple', hot: true }], note: 'It lasts until the last ball is gone.', short: 'Golden Hour: everything pays triple' };
    const next = this.todo.filter((t) => t.n < t.need).sort((a, b) => b.n / b.need - a.n / a.need)[0], count = (t) => (t.need > 1 && t.n < t.need ? ` (${t.n}/${t.need})` : '');
    return { title: 'Holiday to-do list', lines: this.todo.map((t) => ({ text: t.text + count(t), done: t.n >= t.need })), note: this.ticked < 4 ? 'Four ticks earn an extra ball.' : 'Finish the list for Golden Hour.', short: next && `List ${this.ticked}/${LIST.length}: ${next.text}${count(next)}` };
  }

  lamps() {
    const v = this.view, open = this.dropsDown(), left = (id) => !this.golden && this.todo.some((t) => t.id === id && t.n < t.need);
    this.sun.forEach((on, i) => v.setLamp('sun' + i, on));
    this.wave.forEach((on, i) => v.setLamp('card' + i, on));
    this.shells.forEach((on, i) => v.setLamp('shell' + i, on));
    this.todo.forEach((t, i) => v.setLamp('todo' + i, this.golden || t.n >= t.need, this.golden));
    for (let i = 0; i < 3; i++) v.setLamp('door' + i, true);
    v.setLamp('garage', open, true); v.setLamp('shotGarage', left('garage') || open, open);
    v.setLamp('shotDive', left('dive') || this.golden || this.multiball, this.multiball);
    v.setLamp('shotCoast', left('coast') || this.golden); for (const s of 'LR') v.setLamp('shotOrbit' + s, this.golden || (left('stroll') && !this.walked.has('orbit' + s)));
  }

  // Light one of a set. True when that completes it (and clears the set).
  collect(set, i, item) {
    if (!set[i]) this.did(item);
    set[i] = true;
    if (!set.every(Boolean)) return false;
    set.fill(false); this.sound.play('award'); return true;
  }

  shot(kind, id) {
    const v = this.view, n = typeof id === 'string' ? Number(id.at(-1)) : 0;
    v.onEvent(kind, id);
    switch (kind) {
      case 'plunge': this.clock = 3; break;
      case 'bumper': this.add(id === 'floatRing' ? 200 : 110); v.pulseBumper(id); if (id === 'beachBall') this.did('ball'); break;
      case 'sling': this.add(20); v.flash(id, 1.5); break;
      case 'target':
        v.flash(id, 1.5);
        if (id.startsWith('card')) {
          this.add(250);
          if (this.collect(this.wave, n, 'wave')) { this.add(3000); this.save = Math.max(this.save, 10); this.say('WAVE complete: ball save for 10 seconds'); }
        } else if (id.startsWith('shell')) {
          this.add(500);
          if (this.collect(this.shells, n, 'shell')) { this.add(7500); this.say('Three starfish: sunken treasure'); }
        } else this.add(300);
        break;
      case 'inlane': case 'outlane': this.add(50); v.flash(id, 1.5); this.clock = 0; break;
      case 'orbit':
        this.add(300); v.flash(id === 'orbitL' ? 'shotOrbitL' : 'shotOrbitR', 1.5);
        if (!this.clock && !this.walked.has(id)) { this.walked.add(id); this.did('stroll'); }   // plunged balls do not count
        break;
      case 'lane':
        this.add(500); v.flash(id, 1.5);
        if (this.collect(this.sun, n, 'sun')) { this.mult = Math.min(6, this.mult + 1); this.say(`SUN complete: ${this.mult}x scoring`); }
        break;
      case 'drop':
        this.add(750);
        if (this.dropsDown()) { this.sound.play('award'); this.say('Garage open. Park the ball'); }
        break;
      case 'scoop': this.add(5000); this.say('Taking the scenic route to the pool'); this.did('garage'); break;
      case 'lift': this.p.resetDrops(); break;
      case 'ramp': v.flash(id === 'dive' ? 'shotDive' : 'shotCoast', 2); break;
      case 'railEnd':
        if (id === 'coast') { this.add(2000); this.say('Coast Road'); this.did('coast'); }
        if (id === 'dive') {
          // The judges are generous during a pool party.
          const mark = (this.multiball ? 8 : 5) + Math.floor(Math.random() * (this.multiball ? 5 : 11)) / 2;
          this.add(mark * 500); this.say(`Dive scores ${mark.toFixed(1)}. Shoot the ladder, top left`); this.did('dive');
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
