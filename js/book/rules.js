// Once Upon a Tilt rules: finish the page, shoot the bookmark, and the story moves on.
import { Game } from '../game.js';
import { FOREST, DRAGON } from './layout.js';

// Each chapter: how it opens, and what lights the bookmark. `reads` counts finished stories, which get harder.
const CHAPTERS = [
  { intro: 'Chapter one. Wake the four lanterns', done: 'The forest glows. Shoot the bookmark' },
  { intro: 'Chapter two. Knock down the castle gate', done: 'The gate is open. Shoot the bookmark' },
  { intro: 'Chapter three. Hit the dragon, or fly up its wings', done: 'The dragon bows. Shoot the bookmark' },
];
const LANTERN_WORDS = ['', 'Three lanterns left', 'Two lanterns left', 'One lantern left'];

export class BookGame extends Game {
  welcome = 'Once upon a tilt... wake the four lanterns';

  fresh() {
    this.reads = 0; this.stars = [false, false, false, false, false]; this.wish = 2; this.wishing = false; this.turning = false;
    this.p.balls.length = 0;
    this.open(FOREST);
  }

  // Start a chapter with nothing done yet.
  open(chapter) {
    this.chapter = chapter; this.lit = false; this.lanterns = [false, false, false, false]; this.hits = 0; this.gates = 0;
    this.p.turnPage(chapter, 'ribbonR'); this.view.turnTo(chapter);
  }
  finish() { this.lit = true; this.add(5000); this.sound.play('award'); this.say(CHAPTERS[this.chapter].done); }
  get dragonNeeds() { return 4 + this.reads * 2; }

  // Broken planks of the castle gate stay broken when a ball is lost.
  drained() {
    const gate = { ...this.p.dropDown };
    super.drained(); this.p.dropDown = gate;
  }

  lamps() {
    const v = this.view;
    this.stars.forEach((on, i) => v.setLamp('star' + i, on || (this.wishing && i === this.wish), this.wishing && i === this.wish));
    this.lanterns.forEach((on, i) => v.setLamp('lantern' + i, on));
    for (let i = 0; i < 3; i++) { v.setLamp('gate' + i, true); v.setLamp('chapter' + i, i <= this.chapter, i === this.chapter); }
    for (const id of ['flag0', 'flag1', 'tree0', 'tree1', 'tree2', 'knight0', 'knight1', 'shotOrbitL', 'shotOrbitR']) v.setLamp(id, true);
    for (const id of ['bookmark', 'shotBook', 'shotBook2']) v.setLamp(id, this.lit, true);
    v.setLamp('eyes', !(this.chapter === DRAGON && this.lit));
  }

  hitDragon() {
    if (this.lit) return;
    this.view.hitDragon();
    const left = this.dragonNeeds - ++this.hits;
    if (left > 0) { this.say(`Ouch! The dragon can take ${left} more`); return; }
    this.p.movers[0].down = true; this.add(10000); this.view.celebrate(); this.finish();
  }

  shot(kind, id) {
    const v = this.view, n = typeof id === 'string' ? Number(id.at(-1)) : 0;
    switch (kind) {
      case 'plunge': this.wish = Math.floor(Math.random() * 5); this.wishing = !this.multiball; break;
      case 'bumper': this.add(id.startsWith('tree') ? 110 : 150); v.pulseBumper(id); break;
      case 'sling': this.add(20); v.flash(id, 1.5); break;
      case 'spinner': this.add(100); v.spin = Math.min(45, id * 0.5); break;
      case 'inlane': case 'outlane': this.add(50); v.flash(id, 1.5); this.wishing = false; break;
      case 'orbit': this.add(300); v.flash(id === 'orbitL' ? 'shotOrbitL' : 'shotOrbitR', 1.5); break;
      case 'star':
        v.flash(id, 1.2);
        if (this.wishing && n === this.wish) { this.add(3000); this.sound.play('wish'); this.say('Your wish came true'); } else this.add(200);
        this.wishing = false; this.stars[n] = true;
        if (this.stars.every(Boolean)) { this.stars.fill(false); this.mult = Math.min(6, this.mult + 1); this.sound.play('award'); this.say(`All five stars: ${this.mult}x scoring`); }
        break;
      case 'target':
        v.flash(id, 1.5);
        if (!id.startsWith('lantern')) { this.add(400); break; }
        if (this.lanterns[n] || this.lit) { this.add(200); break; }
        this.lanterns[n] = true; this.add(1000);
        if (this.lanterns.every(Boolean)) this.finish(); else this.say(LANTERN_WORDS[this.lanterns.filter(Boolean).length]);
        break;
      case 'drop':
        this.add(750);
        if (!this.dropsDown() || this.lit) break;
        // On later readings there is another gate behind the first.
        if (++this.gates <= Math.min(2, this.reads)) { this.p.resetDrops(); this.sound.play('award'); this.say('Behind the gate: another gate'); } else this.finish();
        break;
      case 'mover': this.add(1000); this.hitDragon(); break;
      case 'railEnd':
        if (id === 'riverR') { this.add(2000); this.say('Up the river'); }
        if (id === 'stair') { this.add(2500); this.say('Up the winding stair'); }
        if (id.startsWith('wing')) { this.add(2500); this.hitDragon(); }
        break;
      case 'scoop':
        if (!this.lit) { this.add(1000); this.say('This page is not finished yet'); break; }
        this.lit = false; this.turning = true; this.save = Math.max(this.save, 8);
        this.add(5000 * (this.chapter + 1)); this.sound.play('fold'); v.fold();
        break;
      case 'lift':
        if (!this.turning) break;
        this.turning = false; this.sound.play('page');
        if (this.chapter < DRAGON) { this.open(this.chapter + 1); this.say(CHAPTERS[this.chapter].intro); break; }
        this.reads++; this.open(FOREST); this.add(25000); v.celebrate(0, 34, 5); this.sound.play('ending');
        this.say(this.startMultiball(this.reads > 1 ? 2 : 1) ? 'Happily ever after! Multiball' : 'Happily ever after! Read it again');
        break;
    }
  }
}
