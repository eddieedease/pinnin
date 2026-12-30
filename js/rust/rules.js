// Rust District rules. Missions are jobs: pick one at the uplink, beat the clock, then get the loot
// back to the lift. Until it is banked it is hot, and losing the ball loses the lot.
import { Game } from '../game.js';

const SHOT_LAMP = { leftRamp: 'shotLeftRamp', rightRamp: 'shotRightRamp' };
export const JOBS = [
  { id: 'courier', name: 'Courier run', goal: 'Shoot the lit ramp', unit: 'drops', need: 2, time: 60, pay: 15000 },
  { id: 'power', name: 'Power cut', goal: 'Smash bumpers and targets', unit: 'fuses', need: 10, time: 50, pay: 12000 },
  { id: 'smash', name: 'Smash and grab', goal: 'Break the ICE again', unit: 'panels', need: 3, time: 60, pay: 18000 },
  { id: 'tail', name: 'Shake the tail', goal: 'Race through the side lanes', unit: 'laps', need: 3, time: 60, pay: 20000 },
];
const HEIST = { id: 'heist', name: 'The Heist', goal: 'Hit all four lit shots', unit: 'vaults', need: 4, time: 90, pay: 60000 };
const VAULTS = ['leftRamp', 'rightRamp', 'orbitL', 'orbitR'];
const money = (n) => Math.round(n).toLocaleString('en-US');

export class RustGame extends Game {
  welcome = 'Break the ICE to reach the job board';

  fresh() { this.rust = [false, false, false, false]; this.crew(); }
  // A clean slate with the fixer: no jobs done, nothing in the bag.
  crew() { this.done = {}; this.job = null; this.board = null; this.loot = 0; this.left = 0; this.count = 0; this.ramp = 'leftRamp'; this.vaults = new Set(); }
  // Broken ICE stays broken when a ball is lost.
  drained() { const ice = { ...this.p.dropDown }; super.drained(); this.p.dropDown = ice; }
  get open() { return JOBS.filter((j) => !this.done[j.id]); }

  lamps() {
    const v = this.view, ice = this.dropsDown(), job = this.job?.id, hot = this.loot > 0;
    this.rust.forEach((on, i) => v.setLamp('rust' + i, on));
    JOBS.forEach((j, i) => v.setLamp('job' + i, this.done[j.id] || job === j.id, job === j.id));
    v.setLamp('scoop', ice, true); v.setLamp('shotScoop', !job || job === 'smash' || ice, ice);
    // On a job only the shots that count stay lit, and they blink.
    const want = (id) => (job === 'courier' ? id === this.ramp : job === 'tail' ? id.startsWith('orbit') : job === 'heist' ? !this.vaults.has(id) : !job);
    for (const id of VAULTS) v.setLamp(SHOT_LAMP[id] || (id === 'orbitL' ? 'shotOrbitL' : 'shotOrbitR'), want(id), !!job || hot);
    for (let i = 0; i < 3; i++) { v.setLamp('drop' + i, true, job === 'smash'); for (const s of 'LR') v.setLamp(`hack${s}${i}`, job === 'power', true); }
    for (const id of ['bumperL', 'bumperR', 'bumperC']) v.setLamp(id, true, job === 'power');
    v.setLamp('core', true); v.alarm = hot;
  }

  // ---- Job board: the flippers browse while the lift holds the ball -----------
  openBoard(ball) {
    this.board = { i: 0, t: 5, ball }; ball.held = 99;
    this.sound.play('board'); this.offer();
  }
  pitch() { const j = this.open[this.board.i]; return `${j.name}: ${j.goal.toLowerCase()}, pays ${money(j.pay)}`; }
  offer() { this.say(this.pitch()); }
  flip(side) {
    if (!this.board) return;
    if (this.p.flippers.every((f) => f.pressed)) { this.board.t = 0; return; }   // both at once: take it
    const n = this.open.length;
    this.board.i = (this.board.i + (side === 'left' ? n - 1 : 1)) % n; this.board.t = Math.max(this.board.t, 3);
    this.sound.play('board'); this.offer();
  }
  take(job) {
    this.job = job; this.count = 0; this.left = job.time; this.ramp = 'leftRamp'; this.vaults.clear();
    this.sound.play('award'); this.say(`${job.name}. ${job.goal}`);
  }

  tick(dt) {
    if (this.board && (this.board.t -= dt) <= 0) {
      const { ball, i } = this.board, job = this.open[i]; this.board = null; ball.held = 0.12; this.take(job); this.lamps();
    }
    if (!this.job || !this.rolling()) return;
    this.left -= dt;
    if (this.left > 0) return;
    const heist = this.job === HEIST; this.job = null;
    this.sound.play('blown'); this.say(heist && this.loot ? 'Time is up. Get the bag to the lift' : 'Too slow. The fixer is not amused');
    if (heist) { this.done = {}; if (this.loot) this.p.table.drops.forEach((d) => (this.p.dropDown[d.id] = true)); }
    this.lamps();
  }

  progress(n = 1) {
    const j = this.job; this.count = Math.min(j.need, this.count + n); this.add(500); this.sound.play('step');
    if (this.count < j.need) return;
    this.loot += j.pay + Math.round(this.left) * 200; this.job = null; this.done[j.id] = true;
    if (j === HEIST) { this.loot *= 2; this.done = {}; this.openMini(); }
    for (const d of this.p.table.drops) this.p.dropDown[d.id] = true;   // the way to the lift is open
    this.save = Math.max(this.save, 10);   // a fair chance to get away with it
    this.sound.play('alarm'); this.say(`Got it: ${money(this.loot)}. Bank it at the lift, or push your luck`);
  }

  // Every big shot counts towards the job, or fattens the bag while the loot is hot.
  big(id) {
    const job = this.job?.id;
    if (job === 'courier' && id === this.ramp) { this.ramp = id === 'leftRamp' ? 'rightRamp' : 'leftRamp'; this.progress(); return; }
    if (job === 'tail' && id.startsWith('orbit')) { this.progress(); return; }
    if (job === 'heist') { this.loot += 5000; if (!this.vaults.has(id)) { this.vaults.add(id); this.progress(); } return; }
    if (this.loot && !job) { this.loot += Math.max(1500, Math.round(this.loot * 0.1)); this.sound.play('step'); this.say(`The bag is worth ${money(this.loot)}`); }
  }

  atLift(ball) {
    this.add(5000);
    if (this.loot) {
      this.add(this.loot); const sum = money(this.loot); this.loot = 0; this.sound.play('bank');
      this.say(this.open.length || this.job ? `Banked ${sum}` : `Banked ${sum}. One big job left: The Heist`); return;
    }
    if (this.job) { this.left = Math.min(this.job.time, this.left + 10); this.say('The fixer buys you ten more seconds'); return; }
    if (this.multiball) { this.say('Uplink lift to The Grid'); return; }
    if (!this.open.length) { this.take(HEIST); this.startMultiball(2); return; }
    this.openBoard(ball);
  }

  lost() {
    const had = this.loot; this.loot = 0; this.board = null;
    if (this.job === HEIST) this.done = {};
    this.job = null; if (had) this.sound.play('blown');
    return had ? 'You lost the loot' : '';
  }

  mission() {
    const line = (text, o) => ({ text, ...o });
    if (this.board) return { title: 'Job board', time: this.board.t / 5, lines: this.open.map((j, i) => line(`${j.name}: ${money(j.pay)}`, { hot: i === this.board.i })), note: 'Flippers choose. Press both to take it.', short: this.pitch() };
    if (this.job) {
      const j = this.job, s = Math.ceil(this.left), n = `${this.count} of ${j.need} ${j.unit}`;
      return { title: j.name, time: Math.max(0, this.left / j.time), lines: [line(j.goal, { hot: true }), line(n, { tip: true })], note: this.loot ? `In the bag: ${money(this.loot)}` : `${s} seconds`, short: `${j.goal} (${this.count}/${j.need}) ${s}s` };
    }
    if (this.loot) return { title: `Hot loot: ${money(this.loot)}`, lines: [line('Bank it at the lift', { hot: true }), line('Ramps and side lanes add more', { tip: true }), line('Overclock on The Grid doubles it', { tip: true })], note: 'Lose the ball and it is gone.', short: `Hot loot ${money(this.loot)}: bank it at the lift` };
    if (!this.open.length) return { title: 'The Heist', lines: [line('Break the ICE and take the lift', { hot: true })], note: 'Three balls, four vaults.', short: 'Break the ICE for The Heist' };
    return { title: 'Jobs', lines: JOBS.map((j) => line(j.name, { done: this.done[j.id] })), note: 'Break the ICE and park the ball to pick a job.', short: 'Break the ICE to pick a job' };
  }

  shot(kind, id, ball) {
    const v = this.view;
    switch (kind) {
      case 'plunge': this.clock = 3; break;
      case 'bumper': this.add(110); v.pulseBumper(id); if (this.job?.id === 'power') this.progress(); break;
      case 'sling': this.add(20); v.flash(id, 1.5); break;
      case 'target': this.add(250); v.flash(id, 1.5); if (this.job?.id === 'power') this.progress(); break;
      case 'spinner': this.add(100); v.spin = Math.min(60, id * 0.6); break;
      case 'inlane': case 'outlane': this.add(50); v.flash(id, 1.5); this.clock = 0; break;
      case 'orbit':
        this.add(300); v.flash(id === 'orbitL' ? 'shotOrbitL' : 'shotOrbitR', 1.5);
        if (!this.clock) this.big(id);   // a plunged ball passes here by itself
        break;
      case 'lane':
        this.add(500); this.rust[Number(id.slice(4))] = true; v.flash(id, 1.5); this.clock = 0;
        if (this.rust.every(Boolean)) {
          this.rust.fill(false); this.mult = Math.min(6, this.mult + 1);
          this.sound.play('award');
          this.say(`RUST complete: ${this.mult}x scoring`);
        }
        break;
      case 'drop':
        this.add(750);
        if (this.job?.id === 'smash') { const all = this.dropsDown(); this.progress(); if (this.job && all) this.p.resetDrops(); break; }
        if (this.dropsDown()) { this.sound.play('award'); this.say(this.job ? 'ICE broken. Park the ball for more time' : 'ICE broken. Park the ball in the lift'); }
        break;
      case 'scoop': this.atLift(ball); break;
      case 'lift': this.p.resetDrops(); break;
      case 'ramp': v.flash(SHOT_LAMP[id], 2); break;
      case 'railEnd':
        if (id === 'rightRamp') { this.add(2500); this.say('Welcome to The Grid. Shoot top left for Overclock'); if (!ball.lifted) this.big(id); ball.lifted = false; }
        if (id === 'leftRamp') { this.add(2000); this.say('Data Stream'); if (!ball.lifted) this.big(id); ball.lifted = false; }
        // The lift and the Overclock exit join a ramp near its end. That is not a ramp shot.
        if (id === 'lift' || id === 'jackpot') ball.lifted = true;
        break;
      case 'jackpot':
        this.add(10000); this.startMultiball();
        if (this.loot) { this.loot *= 2; this.say(`Overclocked: the bag doubles to ${money(this.loot)}`); } else this.say('Overclock jackpot. Multiball');
        break;
    }
  }
}
