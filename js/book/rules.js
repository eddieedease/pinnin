// Once Upon a Tilt rules. The mission is the story itself: every chapter can be finished in two ways,
// a gentle one and a bold one. What you did is written on the next page and decides the ending.
import { Game } from '../game.js';
import { FOREST, CASTLE, DRAGON } from './layout.js';

const CHAPTERS = [
  { name: 'The Lantern Forest', intro: 'Wake the lanterns, or ride the river', gentle: ['Wake the lanterns', 'The forest glows'], bold: ['Ride the river', 'The river carried you through'] },
  { name: 'The Shut Castle', intro: 'Climb the stair, or break the gate', gentle: ['Climb the stair', 'The castle lets you in'], bold: ['Break the gate', 'The gate is down'] },
  { name: 'The Paper Dragon', intro: 'Fly up the wings, or fight', gentle: ['Fly up its wings', 'The dragon likes you'], bold: ['Hit its nose', 'The dragon is beaten'] },
];
// What the pages say: left page by how the last chapter went (gentle or bold), right page always the same.
const BEGIN = 'Once upon a tilt, in a forest that had lost its light, a small silver ball set out to look for it.';
const STORY = [
  { right: '“Wake the four lanterns,” said the owl, “or ride the river, if you are in a hurry.”', again: '“Again?” said the owl. “Wake the lanterns or ride the river. Try the other way for once.”' },
  { gentle: 'The lanterns lit the way to a castle whose gate had not opened for a hundred years.', bold: 'The river threw the ball out, dripping wet, in front of a castle that had been shut for a century.', right: '“Knock it down!” said the drummers. “Or take the stair,” said the gate, “like a proper guest.”' },
  { gentle: 'From the highest tower you could see it: the dragon who had swallowed the stars, humming softly.', bold: 'News of the broken gate had flown ahead. On the very last page the dragon was waiting.', right: '“Aim for the nose,” said the drummers. “Or ask it for a ride,” said the owl, “up the wings.”' },
];
// By the number of gentle chapters.
export const ENDINGS = [
  { name: 'The Lonely Hero', text: 'The ball won every fight and had nobody to tell. So it rolled all the way back to page one.' },
  { name: 'The Silver Crown', text: 'They gave the ball a crown. It slid off at once, and everybody agreed that this was very royal.' },
  { name: 'Friends in the Sky', text: 'The dragon flew the ball home. On clear nights the two of them hang up the stars.' },
  { name: 'Tea with the Dragon', text: 'The dragon poured the tea, gave back the stars, and asked the ball to come again on Thursday.' },
];
const SAVED = 'edpin-endings';
const LANTERN_WORDS = ['', 'Three lanterns left', 'Two lanterns left', 'One lantern left'];

export class BookGame extends Game {
  welcome = 'Once upon a tilt... lanterns or river?';

  fresh() {
    this.reads = 0; this.path = []; this.ending = null; this.seen = new Set();
    try { this.found = new Set(JSON.parse(localStorage.getItem(SAVED)) || []); } catch { this.found = new Set(); }
    this.stars = [false, false, false, false, false]; this.wish = 2; this.wishing = false; this.turning = false;
    this.p.balls.length = 0;
    this.open(FOREST);
  }

  // Start a chapter with nothing done yet.
  open(chapter) {
    this.chapter = chapter; this.lit = false; this.lanterns = [false, false, false, false]; this.hits = 0; this.gates = 0; this.rides = 0;
    this.p.turnPage(chapter, 'ribbonR'); this.view.turnTo(chapter, this.pageText());
  }
  pageText() {
    const s = STORY[this.chapter], key = this.path.at(-1) ? 'gentle' : 'bold';
    if (this.chapter !== FOREST) return (s[key + 'Page'] ||= [s[key], s.right]);
    return this.ending ? (this.ending.page ||= [this.ending.text, s.again]) : (s.page ||= [BEGIN, s.right]);
  }
  finish(gentle) {
    this.lit = true; this.path[this.chapter] = gentle; this.add(5000); this.sound.play('award');
    this.say(`${CHAPTERS[this.chapter][gentle ? 'gentle' : 'bold'][1]}. Shoot the bookmark`);
  }
  // Ramps are the second way through each chapter: up the river, the stair or a wing.
  get ridesNeeded() { return 3 + Math.min(2, this.reads); }
  ride(words, gentle) {
    if (this.lit) { this.say(words); return; }
    const left = this.ridesNeeded - ++this.rides;
    if (left > 0) this.say(`${words}. ${left} more`); else this.finish(gentle);
    if (this.lit && this.chapter === DRAGON) this.tamed();
  }
  tamed() { this.p.movers[0].down = true; this.add(10000); this.view.celebrate(); }

  // The last page: four endings, kept in the collection for good.
  end() {
    const n = this.path.filter(Boolean).length, e = this.ending = ENDINGS[n], fresh = !this.seen.has(n);
    this.seen.add(n); this.found.add(n); this.reads++;
    try { localStorage.setItem(SAVED, JSON.stringify([...this.found])); } catch { /* private mode */ }
    this.path = []; this.open(FOREST); this.add(fresh ? 40000 : 20000); this.view.celebrate(0, 34, 5); this.sound.play('ending'); this.openMini();
    const multi = this.startMultiball(this.reads > 1 ? 2 : 1);
    this.say(`The end: ${e.name}${multi ? '. Multiball' : ''}`);
  }

  mission() {
    const c = CHAPTERS[this.chapter], found = `Endings found: ${this.found.size} of ${ENDINGS.length}`;
    if (this.lit) return { title: c.name, lines: [{ text: c[this.path[this.chapter] ? 'gentle' : 'bold'][1], done: true }, { text: 'Shoot the bookmark', hot: true }], note: found, short: 'Shoot the bookmark to turn the page' };
    const rides = `${this.rides}/${this.ridesNeeded}`, planks = this.p.table.drops.length;
    const count = [
      [`${this.lanterns.filter(Boolean).length}/4`, rides],
      [rides, `${this.gates * planks + Object.keys(this.p.dropDown).length}/${planks * (1 + Math.min(2, this.reads))}`],
      [rides, `${this.hits}/${this.dragonNeeds}`],
    ][this.chapter];
    const [a, b] = [`${c.gentle[0]} (${count[0]})`, `${c.bold[0]} (${count[1]})`];
    return { title: c.name, lines: [{ text: a }, { text: `or: ${b}` }], note: found, short: `${a} or ${b.toLowerCase()}` };
  }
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
    for (const s of 'LR') v.setLamp('shotRamp' + s, !this.lit, this.rides > 0);
    v.setLamp('eyes', !(this.chapter === DRAGON && this.lit));
  }

  hitDragon() {
    if (this.lit) return;
    this.view.hitDragon();
    const left = this.dragonNeeds - ++this.hits;
    if (left > 0) { this.say(`Ouch! The dragon can take ${left} more`); return; }
    this.tamed(); this.finish(false);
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
        if (this.lanterns.every(Boolean)) this.finish(true); else this.say(LANTERN_WORDS[this.lanterns.filter(Boolean).length]);
        break;
      case 'drop':
        this.add(750);
        if (!this.dropsDown() || this.lit) break;
        // On later readings there is another gate behind the first.
        if (++this.gates <= Math.min(2, this.reads)) { this.p.resetDrops(); this.sound.play('award'); this.say('Behind the gate: another gate'); } else this.finish(false);
        break;
      case 'mover': this.add(1000); this.hitDragon(); break;
      case 'railEnd':
        if (id === 'riverR') { this.add(2000); if (this.chapter === FOREST) this.ride('Down the river', false); }
        if (id === 'stair') { this.add(2500); if (this.chapter === CASTLE) this.ride('Up the winding stair', true); }
        if (id.startsWith('wing')) { this.add(2500); if (this.chapter === DRAGON) this.ride('Up, up, over the wing', true); }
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
        this.end();
        break;
    }
  }
}
