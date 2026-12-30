// Shared by all table layouts. Units are inches: x right, y up-table, z height above the playfield.
import { Rail } from './rail.js';

export const BALL_R = 0.53;
export const deg = Math.PI / 180;
export const arc = (cx, cy, r, a0, a1, n = 24) => Array.from({ length: n + 1 }, (_, i) => {
  const a = (a0 + (a1 - a0) * (i / n)) * deg;
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
});
export const mirror = (pts) => pts.map(([x, y, ...z]) => [-x, y, ...z]);
export const flipper = (id, side, layer, x, y, len, r0, r1, o = {}) => ({
  id, side, layer, x, y, len, r0, r1, rest: (side === 'left' ? -29 : 209) * deg, up: (side === 'left' ? 27 : 153) * deg, ...o,
});
export function makeRails(defs) {
  const rails = Object.fromEntries(defs.map((d) => [d.id, new Rail(d)]));
  for (const r of Object.values(rails)) if (r.end.rail) r.end.s = rails[r.end.rail].nearest(r.pts[r.n]);
  return rails;
}
// Side walls of a ramp mouth, up to the point where a ball fits underneath.
export function mouth(r, z = 1.3) {
  const end = r.sAtHeight(z), left = [], right = [];
  for (let s = 0; s <= end + 0.01; s += end / 8) {
    const p = r.at(s), t = r.tangent(s), l = Math.hypot(t[0], t[1]), w = r.width + 0.1;
    left.push([p[0] - (t[1] / l) * w, p[1] + (t[0] / l) * w]);
    right.push([p[0] + (t[1] / l) * w, p[1] - (t[0] / l) * w]);
  }
  return { left, right };
}
