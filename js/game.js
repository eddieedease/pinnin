// Rules every table shares: balls, score, ball save, multiball and the high score.
// Each table adds its own shots in <table>/rules.js.
export class Game {
  constructor(physics, view, sound, bestKey) {
    this.p = physics; this.view = view; this.sound = sound; this.bestKey = bestKey;
    this.state = 'ready'; this.best = Game.readBest(bestKey);
    this.reset();
  }

  static readBest(key) { try { return Number(localStorage.getItem(key)) || 0; } catch { return 0; } }

  // Table hooks: clear progress, set the lamps, react to a shot, run timers, use the flipper keys, lose a ball (may return news to show).
  fresh() {}
  lamps() {}
  shot() {}
  tick() {}
  flip() {}
  lost() {}
  // A big mission moment opens the table's bonus game, once the fireworks have had a moment.
  openMini() { this.bonusIn = 1.6; }
  // Bonus points count as they are, without the multiplier.
  award(points, name) { this.score += points; this.save = Math.max(this.save, 8); this.say(`${name}: ${points.toLocaleString('en-US')}`); }
  // What the mission panel shows: { title, lines: [{ text, done, hot }], time: 0..1, note, short }, or null.
  mission() { return null; }
  welcome = '';

  reset() {
    this.score = 0; this.ball = 1; this.mult = 1; this.save = 0; this.autoPlunge = 0; this.pending = 0;
    this.multiball = false; this.extra = 0; this.clock = 0; this.bonusIn = 0; this.bonusReady = false;
    this.fresh();
    this.view.clearPopups();
    this.p.balls.length = 0; this.p.resetDrops(); this.p.setFlippers('left', false); this.p.setFlippers('right', false);
    this.lamps();
  }

  start() {
    this.reset(); this.state = 'playing';
    this.p.serve();
    this.say(this.welcome);
  }

  quit() { this.reset(); this.message = ''; this.state = 'ready'; }

  add(points) {
    const won = points * this.mult;
    this.score += won;
    if (this.at) this.view.popup(won, this.at.x, this.at.y, this.at.z);
  }
  // Mission timers only run while a ball is rolling on the main table.
  rolling() { return this.p.balls.some((b) => !b.rail && !b.held && b.layer === 0 && b.x < 10); }
  say(text) { this.message = text; this.messageT = 4; }
  dropsDown() { return Object.keys(this.p.dropDown).length === this.p.table.drops.length; }

  event(kind, id, ball) {
    if (this.state !== 'playing') return;
    this.at = ball;   // points pop up where this ball is
    if (kind === 'plunge' && !this.multiball) this.save = 12;
    if (kind === 'drain') this.drained(); else this.shot(kind, id, ball);
    this.lamps();
  }

  queueBall() { this.pending++; }
  startMultiball(extra = 1) {
    if (this.p.balls.length + this.pending >= 3) return false;
    this.multiball = true; this.save = 10;
    for (let i = 0; i < extra; i++) this.queueBall();
    return true;
  }

  drained() {
    if (this.save > 0) { this.queueBall(); this.sound.play('saved'); this.say('Ball saved'); return; }
    if (this.p.balls.length + this.pending > 0) {
      if (this.p.balls.length === 1 && !this.pending) this.multiball = false;
      return;
    }
    this.multiball = false;
    const news = this.lost();
    if (this.extra > 0) { this.extra--; this.sound.play('saved'); this.p.resetDrops(); this.p.serve(); this.say(`${news ? news + '. ' : ''}Extra ball: shoot again`); return; }
    this.sound.play('lost');
    if (this.ball >= 3) {
      this.state = 'over'; this.sound.play('over');
      if (this.score > this.best) { this.best = this.score; try { localStorage.setItem(this.bestKey, this.best); } catch { /* private mode */ } }
      return;
    }
    this.ball++; this.mult = 1; this.p.resetDrops(); this.p.serve();
    this.say(news || `Ball ${this.ball}`);
  }

  update(dt) {
    if (this.state !== 'playing') return;
    if (this.bonusIn > 0 && (this.bonusIn -= dt) <= 0) this.bonusReady = true;
    // The save timer only runs once the ball has left the shooter lane.
    if (!this.p.ballInLane()) this.save = Math.max(0, this.save - dt);
    this.view.setLamp('save', this.save > 0, this.save < 4);
    // Saved and multiball balls are served and launched automatically, one at a time.
    const laneBusy = this.p.balls.some((b) => !b.rail && b.x > 10 && b.y < 36);
    if (this.pending && !laneBusy) { this.pending--; this.p.serve(); this.autoPlunge = 1.8; }
    if (this.autoPlunge > 0 && (this.autoPlunge -= dt) <= 0) this.p.plunge(0.75);
    this.clock = Math.max(0, this.clock - dt);   // time since the plunge, for shots a plunged ball makes by itself
    this.tick(dt);
    if (this.messageT > 0 && (this.messageT -= dt) <= 0) this.message = '';
  }
}
