// Bonus mini tables: one small table, a short clock, and balls that keep coming.
// Each table has its own in <table>/mini.js (layout and rules) and <table>/minilook.js.
import { arc, mirror, flipper } from '../kit.js';

// The room every mini table is cut out of, starting at the left flipper and going round.
const half = [[-3.49, 5.64], [-7.5, 8.2]];
export const ROOM = [...half, ...arc(0, 17.5, 7.5, 180, 0, 32), ...mirror(half).reverse()];
export const DRAIN = [[-3.49, 5.64], [-4.1, 5.0], [-3.7, 4.1], [-2.4, 1.8], [-2.4, 0]];

export function miniTable(parts) {
  const wall = (pts) => ({ layer: 0, r: 0.1, h: 1.2, e: 0.4, pts });
  return {
    posts: [], targets: [], drops: [], sensors: [], spinners: [], bumpers: [], slings: [], gates: [], rails: {}, movers: [], rings: [],
    ...parts,
    walls: [wall(ROOM), wall(DRAIN), wall(mirror(DRAIN)), ...(parts.walls || []).map(wall)],
    flippers: [flipper('flipL', 'left', 0, -3.4, 5.2, 2.7, 0.4, 0.23), flipper('flipR', 'right', 0, 3.4, 5.2, 2.7, 0.4, 0.23)],
    scoop: { x: 99, y: 99, r: 0 }, plunger: { x: 99, y: 0, tip: 0, travel: 1 },   // neither exists here
    bounds: { left: -8.6, right: 8.6, bottom: 0, top: 25.9 },
  };
}

export class MiniGame {
  // Set by each mini table: name, how (one line of instructions), goal, unit.
  time = 45; goal = 10; reward = 25000;
  constructor(physics, view, sound, random = Math.random) { this.p = physics; this.view = view; this.sound = sound; this.random = random; }

  // Hooks: a clean start, react to a hit, move things along, set the lamps.
  fresh() {}
  hit() {}
  tick() {}
  lamps() {}

  start() {
    this.points = 0; this.count = 0; this.left = this.time; this.over = false; this.won = false; this.ending = 0;
    this.message = ''; this.messageT = 0; this.wait = 0.3;
    this.p.balls.length = 0; this.p.time = 0; this.view.clearPopups();
    this.fresh(); this.lamps();
  }

  say(text) { this.message = text; this.messageT = 2.5; }
  add(points) { this.points += points; if (this.at) this.view.popup(points, this.at.x, this.at.y, this.at.z); }
  score(points) {   // one step closer to the goal
    this.add(points);
    if (this.won || ++this.count < this.goal) return;
    this.won = true; this.ending = 1.4;
    const extra = this.reward + Math.ceil(this.left) * 500; this.points += extra;
    this.sound.play('award'); this.say(`Perfect! +${extra.toLocaleString('en-US')}`);
  }

  event(kind, id, ball) {
    if (this.over || this.won) return;
    this.at = ball;
    if (kind !== 'drain') this.hit(kind, id, ball);
    this.lamps();
  }

  update(dt) {
    if (this.over) return;
    if (this.messageT > 0 && (this.messageT -= dt) <= 0) this.message = '';
    if (this.won) { if ((this.ending -= dt) <= 0) this.over = true; return; }
    // Balls are free here: a new one drops in right after the last.
    if (!this.p.balls.length && (this.wait -= dt) <= 0) {
      const b = this.p.addBall((this.random() - 0.5) * 7, 22.5); b.vx = (this.random() - 0.5) * 16; this.wait = 0.5;
    }
    this.tick(dt);
    if ((this.left -= dt) <= 0) { this.left = 0; this.over = true; }
  }

  mission() {
    const n = `${Math.min(this.count, this.goal)} of ${this.goal} ${this.unit}`, s = Math.ceil(this.left);
    return { title: this.name, time: this.left / this.time, lines: [{ text: this.how, hot: true }, { text: n, tip: true }], note: `Bonus so far: ${this.points.toLocaleString('en-US')}`, short: `${n}, ${s}s` };
  }
}
