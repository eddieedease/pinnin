// A rail is a 3D path (ramp or wireform) the ball travels along in 1D.
// Coordinates are table inches: x right, y up-table, z height above playfield.

function catmull(p0, p1, p2, p3, t) {
  // Centripetal Catmull-Rom (Barry-Goldman): no overshoot on uneven spacing.
  const d = (a, b) => Math.max(1e-4, Math.sqrt(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])));
  const t0 = 0, t1 = t0 + d(p0, p1), t2 = t1 + d(p1, p2), t3 = t2 + d(p2, p3);
  const u = t1 + (t2 - t1) * t;
  const mix = (a, b, ta, tb) => a.map((v, i) => (v * (tb - u) + b[i] * (u - ta)) / (tb - ta));
  const a1 = mix(p0, p1, t0, t1), a2 = mix(p1, p2, t1, t2), a3 = mix(p2, p3, t2, t3);
  const b1 = mix(a1, a2, t0, t2), b2 = mix(a2, a3, t1, t3);
  return mix(b1, b2, t1, t2);
}

export class Rail {
  constructor(def) {
    Object.assign(this, def);
    const c = def.points;
    const ext = (a, b) => a.map((v, i) => 2 * v - b[i]);
    const p = [ext(c[0], c[1]), ...c, ext(c[c.length - 1], c[c.length - 2])];
    const raw = [];
    for (let i = 1; i < p.length - 2; i++) {
      for (let k = 0; k < 40; k++) raw.push(catmull(p[i - 1], p[i], p[i + 1], p[i + 2], k / 40));
    }
    raw.push(c[c.length - 1].slice());

    // Resample at constant arc length so s maps directly to an index.
    const cum = [0];
    for (let i = 1; i < raw.length; i++) {
      cum.push(cum[i - 1] + Math.hypot(...raw[i].map((v, k) => v - raw[i - 1][k])));
    }
    this.length = cum[cum.length - 1];
    this.n = Math.ceil(this.length / 0.12);
    this.ds = this.length / this.n;
    this.pts = [];
    for (let i = 0, j = 0; i <= this.n; i++) {
      const s = Math.min(this.length, i * this.ds);
      while (j < cum.length - 2 && cum[j + 1] < s) j++;
      const f = (s - cum[j]) / (cum[j + 1] - cum[j] || 1);
      this.pts.push(raw[j].map((v, k) => v + (raw[j + 1][k] - v) * f));
    }
  }

  at(s) {
    const u = Math.max(0, Math.min(this.length, s)) / this.ds;
    const i = Math.min(this.n - 1, Math.floor(u)), f = u - i;
    const a = this.pts[i], b = this.pts[i + 1];
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
  }

  tangent(s) {
    const i = Math.max(0, Math.min(this.n - 1, Math.floor(s / this.ds)));
    const a = this.pts[i], b = this.pts[i + 1];
    return [(b[0] - a[0]) / this.ds, (b[1] - a[1]) / this.ds, (b[2] - a[2]) / this.ds];
  }

  nearest(p) {
    let best = 0, bd = Infinity;
    this.pts.forEach((q, i) => {
      const d = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 + (q[2] - p[2]) ** 2;
      if (d < bd) { bd = d; best = i; }
    });
    return best * this.ds;
  }

  // First arc length at which the rail reaches height z.
  sAtHeight(z) {
    const i = this.pts.findIndex((p) => p[2] >= z);
    return (i < 0 ? this.n : i) * this.ds;
  }
}
