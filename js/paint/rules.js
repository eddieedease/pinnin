// Wet Paint rules. Collect spray cans, climb the ladder and throw tags at the big wall until the whole word is up.
// The ball paints the street wherever it rolls: more colour, higher multiplier. All of it brings out Sergeant Scrub
// of the cleaning department, who has a mop and no sense of art.
import { Game } from '../game.js';
import { CANS, STREET } from './layout.js';

export const WORDS = ['REBEL', 'CHAOS', 'NIGHT', 'GHOST', 'STEEL'];
const CHASE = 28, SHAKE = 3, AIM = 9, SWEEP = 2.6, THROWS = 2;   // seconds, hits, seconds, seconds for one pass along the wall, throws per climb
const W = STREET.x1 - STREET.x0, H = STREET.y1 - STREET.y0;
const can = (id) => CANS.find((c) => c.id === id);
const list = (names) => (names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names.at(-1) : names[0]);

export class PaintGame extends Game {
  welcome = 'Grab some cans. The wall is waiting';

  fresh() {
    this.wall = 0; this.color = 'pink'; this.cans = []; this.tags = [false, false, false]; this.pigeons = [false, false, false, false];
    this.crews = 0; this.tagged = 0; this.extraGiven = false; this.newWall();
  }
  newWall() {
    this.word = WORDS[this.wall % WORDS.length]; this.letters = Array(5).fill(null); this.order = [];
    this.heat = 0; this.calm = 0; this.chase = null; this.aim = null; this.party = false;
    this.washStreet(); this.p.movers[0].down = true;
    this.show();
  }
  washStreet() { this.street = new Uint8Array(W * H); this.covered = 0; this.view.washAll?.(); }
  show() { Object.assign(this.view, { word: this.word, letters: this.letters.slice(), cans: this.cans.slice(), color: this.color, chase: !!this.chase, party: this.party, aim: this.aim ? this.aim.u : null, heat: this.heat }); }
  get done() { return this.order.length; }
  get cover() { return Math.min(1, this.covered / (W * H * 0.9)); }   // walls and slingshots take up the rest

  // ---- The street ------------------------------------------------------------
  brush(x, y, r, on) {
    for (let j = Math.floor(y - r - STREET.y0); j <= y + r - STREET.y0; j++) for (let i = Math.floor(x - r - STREET.x0); i <= x + r - STREET.x0; i++) {
      if (i < 0 || j < 0 || i >= W || j >= H || Math.hypot(i + 0.5 + STREET.x0 - x, j + 0.5 + STREET.y0 - y) > r) continue;
      const k = j * W + i; this.covered += on - this.street[k]; this.street[k] = on;
    }
  }

  // ---- Cans and tags ---------------------------------------------------------
  collect(id, ball) {
    this.color = ball.paint = id; const c = can(id); this.view.onEvent('can', id, ball);
    if (this.party) { this.add(5000); this.say('Block party: jackpot'); return; }
    if (this.cans.includes(id)) { this.add(600); this.say(`${c.name} topped up`); return; }
    this.cans.push(id); this.add(1000); this.sound.play('can', this.cans.length);
    this.say(this.cans.length === 5 ? 'All five cans! Up the ladder' : `${c.name} can. Throw it from the ladder`);
  }

  climb(ball) {
    this.add(1000);
    if (this.party) { this.add(5000); return; }
    if (!this.cans.length) { this.say('No paint! Grab a can first'); return; }
    // With more balls in play there is no time to aim: one quick tag.
    if (this.p.balls.length + this.pending > 1) { this.throw(this.letters.indexOf(null), 0.5); return; }
    ball.held = 99; this.aim = { ball, u: 0, t: 0, left: AIM, wait: 0.5, throws: THROWS }; this.sound.play('rattle'); this.say('Aim, then throw with a flipper');
  }
  flip() {
    const a = this.aim;
    if (!a || a.wait > 0) return;
    const at = Math.min(4, Math.floor(a.u * 5)); this.throw(at, a.u * 5 - at); a.wait = 0.55; a.left = AIM;
    if (--a.throws <= 0 || !this.cans.length || this.party) this.comeDown(0.9);
  }
  comeDown(after = 0.3) { if (this.aim) { this.aim.ball.held = after; this.aim = null; } }

  // One can flies at letter i. `where` is 0 to 1 across it: the middle is the best spot.
  throw(i, where) {
    const color = this.cans.shift(), letter = this.word[i], bull = Math.abs(where - 0.5) < 0.17;
    this.sound.play('spray'); this.view.onEvent('throw', { i, where, color });
    if (this.letters[i]) { this.add(500); this.say(`The ${letter} is already up there`); return; }
    this.letters[i] = color; this.order.push(i); if (++this.heat === 2) this.calm = 3;
    this.add(2000 + 1000 * this.done + (bull ? 3000 : 0)); this.sound.play('tag', this.done);
    if (this.done === 5) { this.finish(); return; }
    if (this.done === 3 && !this.extraGiven) { this.extraGiven = true; this.extra++; this.say('The crowd loves it: extra ball'); }
    else this.say(`${bull ? 'Bullseye! ' : ''}${letter} is up, ${5 - this.done} to go`);
  }

  finish() {
    const rainbow = new Set(this.letters).size === 5;
    if (rainbow) this.add(15000);
    this.party = true; this.endChase(); this.cans = []; this.startMultiball(1); this.sound.play('party'); this.openMini();
    this.say(`${rainbow ? 'Five colours! ' : ''}${this.word} is finished: block party`);
  }

  // Overnight the street is washed. After a party, a new wall is waiting too.
  lost() {
    this.washStreet();
    this.comeDown(); this.endChase(); this.calm = 6;   // he remembers faces
    if (!this.party) return;
    this.wall++; this.extraGiven = false; this.newWall(); return `A fresh wall. Next word: ${this.word}`;
  }

  // ---- The chase -------------------------------------------------------------
  startChase() { this.chase = { t: CHASE, shake: 0, snack: 0 }; this.p.movers[0].down = false; this.sound.play('siren'); this.say('Sergeant Scrub is coming! Shake him off'); this.show(); this.lamps(); }
  endChase() { this.chase = null; this.p.movers[0].down = true; }
  shake(n, text) {
    this.chase.shake += n; this.add(1500 * n);
    if (this.chase.shake < SHAKE) { this.say(text); return; }
    this.endChase(); this.heat = 0; this.add(10000); this.sound.play('escape'); this.view.onEvent('escape'); this.say('He slipped on wet paint. You got away');
  }
  caught() {
    this.endChase(); this.heat = 0; const i = this.order.pop(), had = i !== undefined; if (had) this.letters[i] = null;
    this.sound.play('caught'); this.view.onEvent('caught', i); this.say(had ? `Scrub got there first: the ${this.word[i]} is gone` : 'Scrub lectures you about the rules');
  }

  tick(dt) {
    const a = this.aim, scrub = this.p.movers[0];
    if (a) {
      // The stencil slides to and fro along the wall.
      a.wait -= dt; a.left -= dt; a.ball.z = Math.min(1.2, a.ball.z + dt * 6);
      if (a.wait <= 0) { a.t += dt * (1 + 0.15 * this.wall); const k = (a.t / SWEEP) % 2; a.u = k < 1 ? k : 2 - k; }
      if (a.left <= 0) { this.comeDown(); this.say('Too slow, the cans stay in your bag'); }
    }
    for (const b of this.p.balls) if (!b.rail && !b.held && b.x < 10 && b.layer === 0) { b.paint ||= this.color; this.brush(b.x, b.y, 0.5, 1); }
    if (this.chase && !this.chase.snack) this.brush(scrub.x, scrub.y, 1.5, 0);
    this.mult = 1 + Math.floor(this.cover * 4);
    if (this.rolling() && !this.party) {
      const c = this.chase;
      if (c) {
        c.snack = Math.max(0, c.snack - dt);
        if (!c.snack && (c.t -= dt) <= 0) this.caught();
      } else if (this.heat >= 2 && !a && (this.calm -= dt) <= 0) this.startChase();
    }
    this.show();
  }

  mission() {
    const pct = Math.min(100, Math.round(this.cover * 100)), street = `Street ${pct}% painted: ${this.mult}x points`;
    const names = this.cans.map((c) => can(c).name.toLowerCase()), missing = CANS.filter((c) => !this.cans.includes(c.id));
    const word = [...this.word].map((l, i) => (this.letters[i] ? l : '_')).join(' ');
    if (this.aim) return { title: 'Throw a tag', time: this.aim.left / AIM, lines: [{ text: word, tip: true }, { text: 'Press a flipper when the stencil is over an empty letter', hot: true }], note: `Next: ${names[0]}. ${this.aim.throws === 1 ? 'One throw' : 'Two throws'}, then somebody opens a window.`, short: `Throw with a flipper: ${word}` };
    if (this.party) return { title: 'Block party', lines: [{ text: 'Every can pays a jackpot', hot: true }], note: 'It lasts until the last ball is gone.', short: 'Block party: every can pays a jackpot' };
    if (this.chase) {
      const c = this.chase;
      return { title: 'Sergeant Scrub is after you', time: c.t / CHASE,
        lines: [{ text: `Shake him off: ${c.shake} of ${SHAKE}`, hot: true }, { text: 'Bump into him, or take a ramp: 1' }, { text: 'Knock him down a doughnut: 2' }],
        note: c.snack ? 'He is busy with a doughnut.' : 'In time, or he scrubs a letter off the wall.', short: `Shake off Scrub ${c.shake}/${SHAKE}: ramps, doughnut, or bump him, ${Math.ceil(c.t)}s` };
    }
    return {
      title: `The wall: ${word}`,
      lines: [{ text: names.length ? `Cans: ${list(names)}` : 'Collect spray cans', done: this.cans.length === 5, hot: !names.length }, { text: 'Throw them from the ladder', hot: names.length > 0 }, ...missing.slice(0, 3).map((c) => ({ text: `${c.name}: ${c.shot}`, tip: true }))],
      note: street, short: names.length ? `Wall ${this.done}/5: ${names.length} ${names.length === 1 ? 'can' : 'cans'}, shoot the ladder` : `Wall ${this.done}/5: collect spray cans`,
    };
  }

  lamps() {
    const v = this.view, c = this.chase;
    for (const q of CANS) v.setLamp(q.lamp, this.party || !this.cans.includes(q.id) || !!c, this.party || (!!c && ['shotRoof', 'shotOver', 'shotStand'].includes(q.lamp)));
    CANS.forEach((q) => v.setLamp('can' + q.id, this.cans.includes(q.id)));
    v.setLamp('shotLadder', this.cans.length > 0 || this.party, true);
    for (let i = 0; i < 5; i++) v.setLamp('heat' + i, i < this.heat || !!c, !!c);
    this.tags.forEach((on, i) => v.setLamp('tag' + i, on)); for (let i = 0; i < 3; i++) v.setLamp('bucket' + i, true);
  }

  all(set, i) { set[i] = true; if (!set.every(Boolean)) return false; set.fill(false); this.sound.play('award'); return true; }

  shot(kind, id, ball) {
    const v = this.view, n = typeof id === 'string' ? Number(id.at(-1)) : 0;
    v.onEvent(kind, id, ball);
    switch (kind) {
      case 'plunge': this.clock = 3; ball.paint = this.color; break;
      case 'bumper': this.add(150); v.pulseBumper(id); break;
      case 'sling': this.add(20); v.flash(id, 1.5); break;
      case 'target':
        v.flash(id, 1.5);
        if (!id.startsWith('pigeon')) { this.add(500); break; }
        this.add(300); this.sound.play('coo');
        // Four startled pigeons drop whatever they were sitting on: a can you do not have yet.
        if (this.all(this.pigeons, n)) { const c = CANS.find((q) => !this.cans.includes(q.id)); if (c && !this.party) { this.cans.push(c.id); this.say(`The pigeons had a ${c.name.toLowerCase()} can`); } this.add(2000); }
        break;
      case 'captive':
        v.flash('shotStand', 2); if (!ball) break;
        if (this.chase) { this.chase.snack = 6; this.sound.play('munch'); this.shake(2, 'Doughnut! He can never say no'); } else this.collect('yellow', ball);
        break;
      case 'mover': if (this.chase) { this.sound.play('honk'); this.shake(1, 'Bonk! Right in the mop bucket'); } break;
      case 'inlane': case 'outlane': this.add(50); v.flash(id, 1.5); this.clock = 0; break;
      case 'orbit': {
        const left = id === 'orbitL'; v.flash(left ? 'shotOrbitL' : 'shotOrbitR', 1.5);
        // Only a ball on its way up counts, and not the plunged one.
        if (!this.clock && ball.vy > 0) this.collect(left ? 'pink' : 'blue', ball); else this.add(100);
        break;
      }
      case 'lane':
        this.add(500); v.flash(id, 1.5);
        if (!this.all(this.tags, n)) break;
        this.add(3000);
        if (++this.tagged > this.crews && this.startMultiball()) { this.crews++; this.tagged = 0; this.say('The crew is here! Multiball'); }
        else { this.save = Math.max(this.save, 10); this.say('TAG complete: ball save for 10 seconds'); }
        break;
      case 'scoop': this.climb(ball); break;
      case 'ramp': v.flash(id === 'roof' ? 'shotRoof' : 'shotOver', 2); break;
      case 'railEnd':
        if (id === 'lift') break;
        if (this.chase) { this.shake(1, 'Over the roofs. He hates heights'); ball.paint = id === 'roof' ? 'orange' : 'green'; } else this.collect(id === 'roof' ? 'orange' : 'green', ball);
    }
  }
}
