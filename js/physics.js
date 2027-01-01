// Fixed-step pinball physics. The ball is 2D on each layer and 1D on rails.
// No three.js in here, so it also runs headless in node (see test/shots.mjs).
import { BALL_R } from './kit.js';

export const DT = 1 / 1000;
const G = 48;             // table slope, in/s^2 (rolling-ball corrected)
const G_RAIL = 121;       // vertical gravity along rails, softened so ramps are makeable
const G_FALL = 386;
const MAX_V = 230;

const FLIP = { accelUp: 4200, maxUp: 36, accelDown: 1500, maxDown: 20 };

export class Physics {
  constructor(table, onEvent = () => {}, random = Math.random) {
    this.table = table;
    this.floor = [0, table.second?.z ?? 0];
    this.page = 0;          // parts with a page number only exist while that page is open
    this.movers = (table.movers || []).map((m) => ({ ...m, x: m.x0, down: false }));
    // Turntables: round pieces of floor that turn and carry the ball along. Movers can ride on them.
    this.discs = (table.discs || []).map((d) => ({ ...d, angle: 0 }));
    // Captive balls: each slides along a short lane, and knocks on whatever is at the end of it.
    this.captives = (table.captives || []).map((c) => ({ ...c, s: 0, v: 0, x0: c.x, y0: c.y }));
    this.slope = table.slope ?? G;
    this.emit = onEvent;
    this.random = random;
    this.balls = [];
    this.time = 0;
    this.pull = 0;          // plunger draw, 0 = at rest, 1 = fully back
    this.fireV = 0;         // plunger speed while it springs forward
    this.flippers = table.flippers.map((f) => ({ ...f, angle: f.rest, w: 0, pressed: false }));
    this.dropDown = {};
    this.off = new Set();   // targets that are out of the way for now
    this.segs = [[], []];
    this.circles = [[], []];
    const seg = (layer, a, b, o) => this.segs[layer].push({ ax: a[0], ay: a[1], bx: b[0], by: b[1], r: 0.1, e: 0.35, ...o });
    for (const w of table.walls) {
      for (let i = 1; i < w.pts.length; i++) seg(w.layer, w.pts[i - 1], w.pts[i], { r: w.r, e: w.e, page: w.page });
    }
    for (const t of table.targets) seg(t.layer, t.a, t.b, { e: 0.5, target: t.id, page: t.page });
    for (const t of table.drops) seg(t.layer, t.a, t.b, { e: 0.3, drop: t.id, page: t.page });
    for (const s of table.slings) seg(s.layer, s.a, s.b, { r: 0.15, e: 0.4, sling: s.id });
    for (const g of table.gates) {
      for (let i = 1; i < g.pts.length; i++) {
        const a = g.pts[i - 1], b = g.pts[i];
        const nx = g.centre[0] - (a[0] + b[0]) / 2, ny = g.centre[1] - (a[1] + b[1]) / 2, l = Math.hypot(nx, ny);
        seg(g.layer, a, b, { gate: [nx / l, ny / l] });
      }
    }
    // Turning rings: walls in a circle with a gap in them.
    this.rings = (table.rings || []).map((r) => {
      const from = this.segs[0].length, n = 30;
      for (let i = 0; i < n; i++) seg(0, [r.x, r.y], [r.x, r.y + 1], { r: 0.14, e: 0.5 });
      return { ...r, segs: this.segs[0].slice(from) };
    });
    this.turnRings(0);
    for (const p of table.posts) this.circles[p.layer].push({ x: p.x, y: p.y, r: p.r, e: 0.4, page: p.page });
    for (const b of table.bumpers) this.circles[b.layer].push({ x: b.x, y: b.y, r: b.r, e: 0.5, bumper: b.id, kick: b.kick, page: b.page });
    this.ramps = Object.values(table.rails).filter((r) => r.entry === 'ramp').map((r) => {
      const t = r.tangent(0), l = Math.hypot(t[0], t[1]);
      return { rail: r, x: r.pts[0][0], y: r.pts[0][1], dx: t[0] / l, dy: t[1] / l };
    });
  }

  addBall(x, y, layer = 0) {
    const b = {
      x, y, z: this.floor[layer], vx: 0, vy: 0, vz: 0, layer, rail: null, s: 0, v: 0,
      off: [0, 0, 0], held: 0, inside: new Set(), still: 0,
    };
    this.balls.push(b);
    return b;
  }

  // A new ball drops into the lane and rolls down onto the plunger.
  serve() { return this.addBall(this.table.plunger.x, this.table.plunger.y + 6); }

  plungerTip() { return this.table.plunger.tip - this.pull * this.table.plunger.travel; }

  ballInLane() {
    return this.balls.find((b) => !b.rail && b.layer === 0 && b.x > 10 && b.y < 4.8 && Math.abs(b.vy) < 8);
  }

  plunge(power) {
    this.pull = Math.max(0.05, power);
    // Gentle through the middle of the pull for the skill shot, then ramps up to full strength.
    this.fireV = 58 + 18 * power + 64 * Math.max(0, (power - 0.75) / 0.25) ** 2;
    const b = this.ballInLane();
    if (!b) return;
    // Seat a ball that is still bouncing on the tip, so a quick plunge never misses it.
    b.y = Math.min(b.y, this.plungerTip() + BALL_R); b.vy = 0;
    this.emit('plunge', power, b);
  }

  setFlippers(side, pressed) {
    for (const f of this.flippers) if (f.side === side) f.pressed = pressed;
  }

  nudge(dx, dy) {
    for (const b of this.balls) if (!b.rail && !b.held) { b.vx += dx; b.vy += dy; }
  }

  resetDrops() { this.dropDown = {}; }

  open(part) { return part.page === undefined || part.page === this.page; }

  // Change the page. Balls on the old one are swept up and carried to an inlane by the given rail.
  turnPage(page, sweepRail) {
    this.page = page; this.resetDrops();
    for (const m of this.movers) m.down = false;
    const { y0, y1 } = this.table.pageArea, r = this.table.rails[sweepRail];
    for (const b of this.balls) {
      if (b.held || b.x > 10) continue;
      if (b.rail ? b.rail.page !== undefined && b.rail.page !== page : b.y > y0 && b.y < y1) this.attach(b, r, 0, 14);
    }
  }

  stepMovers(dt) {
    for (const d of this.discs) d.angle += d.speed * dt;
    for (const m of this.movers) if (m.disc !== undefined) {
      const d = this.discs[m.disc], a = d.angle + m.phase;
      m.x = d.x + Math.cos(a) * m.radius; m.y = d.y + Math.sin(a) * m.radius;
    } else if (this.open(m)) m.x = m.x0 + m.swing * Math.sin(this.time * m.speed);
  }

  // `angle` is the middle of the gap.
  turnRings(dt) {
    for (const r of this.rings) {
      r.angle += r.speed * dt;
      const from = r.angle + r.gap / 2, step = (Math.PI * 2 - r.gap) / r.segs.length;
      r.segs.forEach((s, i) => {
        const a = from + i * step, b = a + step;
        s.ax = r.x + Math.cos(a) * r.r; s.ay = r.y + Math.sin(a) * r.r; s.bx = r.x + Math.cos(b) * r.r; s.by = r.y + Math.sin(b) * r.r;
      });
    }
  }

  attach(b, rail, s, v) {
    const p = rail.at(s);
    // Keep the current position as an offset that fades out, so joins look smooth.
    b.off = [b.x - p[0], b.y - p[1], b.z - p[2]];
    b.rail = rail; b.s = s; b.v = v;
    b.inside.clear();
  }

  step() {
    const dt = DT;
    this.time += dt;
    for (const f of this.flippers) this.stepFlipper(f, dt);
    this.stepMovers(dt);
    if (this.rings.length) this.turnRings(dt);
    for (const c of this.captives) this.stepCaptive(c, dt);
    if (this.fireV) this.pull = Math.max(0, this.pull - (this.fireV * dt) / this.table.plunger.travel);
    for (const b of this.balls) {
      if (b.held > 0) this.stepHeld(b, dt);
      else if (b.rail) this.stepRail(b, dt);
      else this.stepField(b, dt);
    }
    if (this.pull === 0) this.fireV = 0;
    if (this.balls.length > 1) this.collideBalls();
    for (let i = this.balls.length - 1; i >= 0; i--) {
      const b = this.balls[i];
      if (b.dead) { this.balls.splice(i, 1); this.emit('drain', null, b); }
    }
  }

  stepFlipper(f, dt) {
    const dir = Math.sign(f.up - f.rest);
    if (f.pressed) f.w = dir * Math.min(FLIP.maxUp, Math.max(0, dir * f.w) + FLIP.accelUp * dt);
    else f.w = -dir * Math.min(FLIP.maxDown, Math.max(0, -dir * f.w) + FLIP.accelDown * dt);
    const lo = Math.min(f.rest, f.up), hi = Math.max(f.rest, f.up);
    const a = f.angle + f.w * dt;
    if (a <= lo || a >= hi) f.w = 0;
    f.angle = Math.max(lo, Math.min(hi, a));
  }

  stepHeld(b, dt) {
    if (b.carried) return;   // something else is moving this ball
    b.held -= dt;
    b.z = Math.max(-0.6, b.z - 4 * dt);
    b.x += (this.table.scoop.x - b.x) * 10 * dt;
    b.y += (this.table.scoop.y - b.y) * 10 * dt;
    if (b.held <= 0) {
      b.held = 0;
      const r = this.table.rails[b.exit || 'lift'];
      this.attach(b, r, b.exit ? r.nearest([b.x, b.y, b.z]) : 0, 5);
      this.emit('lift', null, b);
    }
  }

  stepRail(b, dt) {
    const r = b.rail, t = r.tangent(b.s);
    let a = -G * t[1] - G_RAIL * t[2] - 0.12 * b.v;
    if (a * b.v > 0) a -= 0.022 * b.v * Math.abs(b.v);   // wires brake fast downhill balls
    if (r.motor && b.s < r.motorEnd) a = (r.motor - b.v) * 12;
    b.v += a * dt;
    // Only ramps let a weak ball roll back out; everything else is one-way.
    if (r.entry !== 'ramp' && b.v < 4) b.v = 4;
    b.s += b.v * dt;
    const k = Math.exp(-9 * dt);
    for (let i = 0; i < 3; i++) b.off[i] *= k;
    const p = r.at(b.s);
    b.x = p[0] + b.off[0]; b.y = p[1] + b.off[1]; b.z = p[2] + b.off[2];

    if (b.s < 0) {
      b.rail = null; b.layer = 0; b.z = 0; b.vz = 0;
      b.vx = t[0] * b.v; b.vy = t[1] * b.v;
      this.emit('railBack', r.id, b);
    } else if (b.s >= r.length) {
      if (r.end.rail) {
        const next = this.table.rails[r.end.rail];
        this.attach(b, next, r.end.s, b.v);
      } else {
        const v = Math.min(b.v, r.end.maxV ?? 60);
        b.rail = null; b.layer = r.end.layer;
        b.vx = t[0] * v; b.vy = t[1] * v; b.vz = 0;
      }
      this.emit('railEnd', r.id, b);
    }
  }

  stepField(b, dt) {
    const T = this.table;
    b.vy -= this.slope * dt;
    const drag = 1 - (b.layer ? T.second.drag : 0.09) * dt;
    b.vx *= drag; b.vy *= drag;
    for (const d of this.discs) {
      const dx = b.x - d.x, dy = b.y - d.y;
      if (b.layer || Math.hypot(dx, dy) > d.r) continue;
      const k = Math.min(1, d.grip * dt);
      b.vx += (-dy * d.speed - b.vx) * k; b.vy += (dx * d.speed - b.vy) * k;
    }
    const sp = Math.hypot(b.vx, b.vy);
    if (sp > MAX_V) { b.vx *= MAX_V / sp; b.vy *= MAX_V / sp; }
    b.x += b.vx * dt; b.y += b.vy * dt;

    const floor = this.floor[b.layer];
    if (b.z > floor || b.vz !== 0) {
      b.vz -= G_FALL * dt; b.z += b.vz * dt;
      if (b.z <= floor) { b.z = floor; b.vz = b.vz < -25 ? -b.vz * 0.3 : 0; }
    }

    for (const s of this.segs[b.layer]) if (this.open(s)) this.collideSeg(b, s);
    for (const c of this.circles[b.layer]) if (this.open(c)) this.collideCircle(b, c);
    for (const m of this.movers) if (b.layer === 0 && !m.down && this.open(m)) this.collideCircle(b, m);
    for (const c of this.captives) if (b.layer === 0) this.collideCaptive(b, c);
    for (const f of this.flippers) if (f.layer === b.layer) this.collideFlipper(b, f);

    if (b.layer === 0 && b.x > 10) this.collidePlunger(b);

    this.checkSensors(b);
    this.unstick(b, dt);

    if (b.layer === 0) {
      if (b.y < 1.2 && b.x < 9.5) { b.dead = true; return; }
      for (const m of this.ramps) {
        if (!this.open(m.rail)) continue;
        const px = b.x - m.x, py = b.y - m.y;
        const along = px * m.dx + py * m.dy, lat = px * m.dy - py * m.dx, v = b.vx * m.dx + b.vy * m.dy;
        if (along > 0 && along < 1.5 && Math.abs(lat) < m.rail.width && v > 0) {
          this.attach(b, m.rail, along, Math.hypot(v, 0.6 * (b.vx * m.dy - b.vy * m.dx)));
          this.emit('ramp', m.rail.id, b);
          return;
        }
      }
      const sc = T.scoop;
      if (Math.hypot(b.x - sc.x, b.y - sc.y) < sc.r) {
        b.held = 1.1; b.vx = b.vy = 0; b.inside.clear();
        this.emit('scoop', null, b);
      }
    } else {
      const { exit, drain } = T.second, { a, b: c } = exit;
      const beyond = (c[0] - a[0]) * (b.y - a[1]) - (c[1] - a[1]) * (b.x - a[0]);
      if (beyond > 0 && b.x < c[0]) {
        this.attach(b, T.rails[exit.rail], 0.3, Math.max(14, Math.min(40, Math.hypot(b.vx, b.vy))));
        this.emit(exit.event, null, b);
      } else if (b.y < drain.y) {
        const r = T.rails[drain.rail];
        this.attach(b, r, Math.min(r.nearest([b.x, b.y, b.z]), drain.maxS), 10);
        this.emit(drain.event, null, b);
      }
    }
  }

  // The ball rests on the plunger tip, follows it back, and is struck by it on release.
  collidePlunger(b) {
    const rest = this.plungerTip() + BALL_R;
    if (b.y > rest) return;
    b.y = rest;
    if (this.fireV) b.vy = Math.max(b.vy, this.fireV);
    else if (b.vy < 0) b.vy = b.vy < -12 ? -b.vy * 0.25 : 0;
  }

  bounce(b, nx, ny, e, svx = 0, svy = 0) {
    const rx = b.vx - svx, ry = b.vy - svy, vn = rx * nx + ry * ny;
    if (vn >= 0) return 0;
    // Slow contacts do not bounce, otherwise the ball would jitter when rolling.
    const k = 1 + e * Math.min(1, Math.max(0, (-vn - 4) / 12));
    b.vx -= k * vn * nx; b.vy -= k * vn * ny;
    return -vn;
  }

  collideSeg(b, s) {
    if ((s.drop && this.dropDown[s.drop]) || (s.target && this.off.has(s.target))) return;
    const dx = s.bx - s.ax, dy = s.by - s.ay;
    const t = Math.max(0, Math.min(1, ((b.x - s.ax) * dx + (b.y - s.ay) * dy) / (dx * dx + dy * dy)));
    let nx = b.x - s.ax - t * dx, ny = b.y - s.ay - t * dy;
    const d = Math.hypot(nx, ny), min = BALL_R + s.r;
    if (d >= min || d < 1e-9) return;
    nx /= d; ny /= d;
    let push = min - d;
    if (s.gate) {
      const inside = nx * s.gate[0] + ny * s.gate[1] > 0;
      if (!inside || b.vx * s.gate[0] + b.vy * s.gate[1] > 0) return;
      push = Math.min(push, 0.04);
    }
    b.x += nx * push; b.y += ny * push;
    const hit = this.bounce(b, nx, ny, s.e);
    if (s.sling && hit > 12 && t > 0.08 && t < 0.92) {
      b.vx += nx * 48; b.vy += ny * 48;
      this.emit('sling', s.sling, b);
    } else if (s.target && hit > 8) this.emit('target', s.target, b);
    else if (s.drop && hit > 8) { this.dropDown[s.drop] = true; this.emit('drop', s.drop, b); }
    else if (hit > 25) this.emit('wall', hit, b);
  }

  collideCircle(b, c) {
    let nx = b.x - c.x, ny = b.y - c.y;
    const d = Math.hypot(nx, ny), min = BALL_R + c.r;
    if (d >= min || d < 1e-9) return;
    nx /= d; ny /= d;
    b.x = c.x + nx * min; b.y = c.y + ny * min;
    const hit = this.bounce(b, nx, ny, c.e);
    if (c.mover) { if (hit > 8) { b.vx += nx * 14; b.vy += ny * 14; this.emit('mover', c.id, b); } return; }
    if (c.bumper && hit > 3) {
      const kick = c.kick ?? (b.layer ? this.table.second.kick : 52);
      b.vx += nx * kick; b.vy += ny * kick;
      this.emit('bumper', c.bumper, b);
    }
  }

  stepCaptive(c, dt) {
    if (!c.s && !c.v) return;
    c.v -= this.slope * c.dir[1] * dt; c.s += c.v * dt;
    if (c.s >= c.travel) { c.s = c.travel; if (c.v > 10) this.emit('captive', c.id, c.by); c.v *= -0.35; }
    if (c.s <= 0) c.s = c.v = 0;
    c.x = c.x0 + c.dir[0] * c.s; c.y = c.y0 + c.dir[1] * c.s;
  }

  // Two equal balls meet, but one of them can only move along its lane.
  collideCaptive(b, c) {
    let nx = b.x - c.x, ny = b.y - c.y;
    const d = Math.hypot(nx, ny), min = 2 * BALL_R;
    if (d >= min || d < 1e-9) return;
    nx /= d; ny /= d;
    b.x = c.x + nx * min; b.y = c.y + ny * min;
    const along = nx * c.dir[0] + ny * c.dir[1], vn = b.vx * nx + b.vy * ny - c.v * along;
    if (vn >= 0) return;
    const free = along < 0 || c.s > 0, j = (-1.9 * vn) / (1 + (free ? along * along : 0));
    b.vx += j * nx; b.vy += j * ny;
    if (free) { c.v -= j * along; c.by = b; }
  }

  collideFlipper(b, f) {
    const cx = Math.cos(f.angle), cy = Math.sin(f.angle);
    const px = b.x - f.x, py = b.y - f.y;
    const t = Math.max(0, Math.min(1, (px * cx + py * cy) / f.len));
    let nx = px - cx * f.len * t, ny = py - cy * f.len * t;
    const d = Math.hypot(nx, ny), min = BALL_R + f.r0 + (f.r1 - f.r0) * t;
    if (d >= min || d < 1e-9) return;
    nx /= d; ny /= d;
    b.x += nx * (min - d); b.y += ny * (min - d);
    const rx = b.x - f.x - nx * BALL_R, ry = b.y - f.y - ny * BALL_R;
    this.bounce(b, nx, ny, f.w ? 0.3 : 0.42, -f.w * ry, f.w * rx);
  }

  checkSensors(b) {
    for (const s of this.table.sensors) {
      if (s.layer !== b.layer || !this.open(s)) continue;
      const inside = Math.hypot(b.x - s.x, b.y - s.y) < s.r;
      if (inside && !b.inside.has(s.id)) { b.inside.add(s.id); this.emit(s.kind, s.id, b); }
      else if (!inside) b.inside.delete(s.id);
    }
    for (const s of this.table.spinners) {
      const side = b.y > s.y;
      if (b.layer === s.layer && b.spinSide !== undefined && side !== b.spinSide && Math.abs(b.x - s.x) < s.w / 2) {
        this.emit('spinner', Math.abs(b.vy), b);
      }
      b.spinSide = side;
    }
  }

  // Free a ball that has come to rest somewhere other than a raised flipper or the plunger.
  unstick(b, dt) {
    const parked = b.x > 10 || this.flippers.some((f) => f.pressed && f.layer === b.layer);
    if (parked || Math.hypot(b.vx, b.vy) > 2.5) { b.still = 0; return; }
    b.still += dt;
    if (b.still > 2) {
      b.still = 0;
      b.vx += (this.random() - 0.5) * 50; b.vy += 20 + this.random() * 25;
      this.emit('unstick', null, b);
    }
  }

  collideBalls() {
    for (let i = 0; i < this.balls.length; i++) {
      for (let j = i + 1; j < this.balls.length; j++) {
        const a = this.balls[i], b = this.balls[j];
        if (a.held || b.held) continue;
        if (a.rail || b.rail) {
          if (a.rail === b.rail && Math.abs(a.s - b.s) < 2 * BALL_R) {
            const [lo, hi] = a.s < b.s ? [a, b] : [b, a], m = (lo.s + hi.s) / 2;
            lo.s = m - BALL_R; hi.s = m + BALL_R;
            if (lo.v > hi.v) [lo.v, hi.v] = [hi.v, lo.v];
          }
          continue;
        }
        if (a.layer !== b.layer) continue;
        let nx = b.x - a.x, ny = b.y - a.y;
        const d = Math.hypot(nx, ny);
        if (d >= 2 * BALL_R || d < 1e-9) continue;
        nx /= d; ny /= d;
        const p = (2 * BALL_R - d) / 2;
        a.x -= nx * p; a.y -= ny * p; b.x += nx * p; b.y += ny * p;
        const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (vn < 0) {
          const k = 0.95 * vn;
          a.vx += k * nx; a.vy += k * ny; b.vx -= k * nx; b.vy -= k * ny;
        }
      }
    }
  }
}
