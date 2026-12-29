// THE TABLE. Everything about the layout lives here; physics and rendering both read it.
// Units are inches. Origin is bottom centre, x right, y up-table, z height.
// Layer 0 is the main playfield, layer 1 the raised glass platform ("The Grid").
import { Rail } from './rail.js';

export const BALL_R = 0.53;
export const PLATFORM_Z = 6;
export const COLORS = {
  teal: 0x3d7f78, blood: 0x9c2a1c, hazard: 0xd9a21b, steel: 0x6d7275,
  olive: 0x6f7a3a, rust: 0xa8511f, amber: 0xffa030, bone: 0xcfc4a8,
};

const deg = Math.PI / 180;
const arc = (cx, cy, r, a0, a1, n = 24) => Array.from({ length: n + 1 }, (_, i) => {
  const a = (a0 + (a1 - a0) * (i / n)) * deg;
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
});
const mirror = (pts) => pts.map(([x, y, ...z]) => [-x, y, ...z]);

export function buildTable() {
  const walls = [], posts = [], targets = [], drops = [], sensors = [], bumpers = [], slings = [];
  const wall = (pts, o = {}) => walls.push({ layer: 0, r: 0.1, h: 1.1, e: 0.35, color: 'teal', ...o, pts });

  // ---- Rails -------------------------------------------------------------
  const rails = {};
  const rail = (d) => { rails[d.id] = new Rail(d); };

  // Left ramp: climbs beside the platform, U-turns, wireform home to left inlane.
  rail({
    id: 'leftRamp', name: 'DATA STREAM', color: 'teal', width: 1.1, entry: 'ramp', rampPoints: 7,
    points: [[-4.8, 25, 0], [-5.9, 28, 0.95], [-6.85, 31.5, 2.7], [-7, 35, 4.4], [-7.05, 38, 5.2],
      [-7.7, 39.9, 5.35], [-8.75, 39.6, 5.25], [-9.2, 37.8, 5.1], [-9.25, 34, 4.8], [-9.2, 28, 4.2],
      [-9.1, 21, 3.4], [-9.05, 17, 2.6], [-8.5, 14.9, 1.7], [-7.55, 13.4, 1.0], [-7.45, 12.3, 0.6]],
    end: { layer: 0 },
  });
  // Right ramp: climbs to the platform and feeds its right mini flipper.
  rail({
    id: 'rightRamp', name: 'SKYWAY', color: 'blood', width: 1.1, entry: 'ramp', rampPoints: 99,
    points: [[4.8, 25, 0], [5.9, 28, 1.0], [6.85, 31.5, 3.1], [7.05, 35, 5.3], [6.9, 38, 6.8],
      [5.9, 40.1, 7.3], [4.5, 40.4, 7.2], [3.6, 39.5, 7.0], [3.3, 38.3, 6.8]],
    end: { layer: 1, maxV: 28 },
  });
  // Black ICE scoop: vertical lift, wireform over the right ramp, merges into it.
  rail({
    id: 'lift', name: 'UPLINK LIFT', color: 'olive', motor: 46, motorEnd: 9,
    points: [[0, 28.6, -0.6], [0, 28.6, 3], [0, 28.6, 6.4], [0.5, 28.6, 8.0], [2, 28.8, 8.6],
      [4.6, 29.8, 8.6], [6.7, 32, 8.4], [7.1, 34.5, 8.0], [6.97, 37, 7.0]],
    end: { rail: 'rightRamp' },
  });
  // Platform drain: from under the mini flippers, across the table, to right inlane.
  rail({
    id: 'gridDrain', name: 'EXIT NODE', color: 'steel', trough: true,
    points: [[-2.2, 30.5, 6.0], [0, 30.35, 5.85], [2.5, 29.8, 5.65], [5.6, 27.2, 5.2], [8.2, 23.6, 4.6],
      [9.0, 19, 3.5], [8.6, 15.6, 2.1], [7.6, 13.6, 1.1], [7.45, 12.3, 0.6]],
    end: { layer: 0 },
  });
  // Platform jackpot exit: joins the left ramp at its U-turn.
  rail({
    id: 'jackpot', name: 'OVERCLOCK', color: 'hazard',
    points: [[-4.4, 40.8, 6.0], [-5.5, 41.4, 5.9], [-6.7, 41.1, 5.7], [-7.7, 39.95, 5.36]],
    end: { rail: 'leftRamp' },
  });
  for (const r of Object.values(rails)) {
    if (r.end.rail) r.end.s = rails[r.end.rail].nearest(r.pts[r.n]);
  }

  // ---- Main playfield walls ----------------------------------------------
  // Outer shell, left side round the top and down the outside of the shooter lane.
  wall([[-10, 8.4], ...arc(-2, 36, 8, 180, 90), ...arc(3.5, 36, 8, 90, 0), [11.5, 0.3]], { color: 'blood', h: 1.4 });
  // Shooter lane divider, curving in to become the right orbit.
  wall([[10, 0.3], ...arc(2, 36, 8, 0, 20, 8)], { color: 'blood', h: 1.4 });
  // Orbit inner guides.
  wall([[-7.6, 24.9], [-8.1, 27], ...arc(-2, 36, 6.1, 180, 110)], { color: 'teal' });
  wall([[7.6, 24.9], [8.1, 27], ...arc(2, 36, 6.1, 0, 70)], { color: 'teal' });
  // Aprons.
  const apron = [[-10, 8.4], [-2.4, 2.6], [-2.4, 0]];
  wall(apron, { color: 'steel', h: 0.9 });
  wall(mirror(apron), { color: 'steel', h: 0.9 });
  // Inlane guides.
  const guide = [[-8.3, 14], [-8.3, 9.52], [-3.84, 6.94]];
  wall(guide, { color: 'teal', h: 0.9 });
  wall(mirror(guide), { color: 'teal', h: 0.9 });

  // Ramp mouths: side walls up to where the ball fits underneath, then a roof line behind.
  for (const [id, sx] of [['leftRamp', -1], ['rightRamp', 1]]) {
    const r = rails[id], end = r.sAtHeight(1.3), L = [], R = [];
    for (let s = 0; s <= end + 0.01; s += end / 8) {
      const p = r.at(s), t = r.tangent(s), l = Math.hypot(t[0], t[1]), w = r.width + 0.1;
      L.push([p[0] - (t[1] / l) * w, p[1] + (t[0] / l) * w]);
      R.push([p[0] + (t[1] / l) * w, p[1] - (t[0] / l) * w]);
    }
    const inner = sx < 0 ? R : L, outer = sx < 0 ? L : R;
    wall(L, { color: r.color, h: 0.8 });
    wall(R, { color: r.color, h: 0.8 });
    wall([inner[inner.length - 1], [sx * 8.1, 30.9]], { color: 'steel', h: 0.9 });
    // Nose target fills the dead space between ramp and orbit.
    targets.push({ id: sx < 0 ? 'noseL' : 'noseR', layer: 0, a: outer[0], b: [sx * 7.6, 24.9], color: 'rust' });
  }

  // Black ICE vault: drop targets guard the scoop.
  wall([[-1.95, 27.1], [-1.95, 28.7], [0.12, 30], [1.95, 28.7], [1.95, 27.1]], { color: 'olive', h: 0.9 });
  for (let i = 0; i < 3; i++) {
    const x = -1.22 + i * 1.22;
    drops.push({ id: 'drop' + i, layer: 0, a: [x - 0.5, 27], b: [x + 0.5, 27], color: 'olive' });
  }

  // R-U-S-T top lanes.
  for (const x of [-2.05, 0, 2.05]) wall([[x, 39.5], [x, 41]], { color: 'hazard', r: 0.13, h: 0.9 });
  ['R', 'U', 'S', 'T'].forEach((letter, i) => sensors.push({
    id: 'rust' + i, kind: 'lane', letter, layer: 0, x: -3.07 + i * 2.05, y: 40.2, r: 0.8,
  }));

  bumpers.push(
    { id: 'bumperL', layer: 0, x: -2.9, y: 36.3, r: 1.2, color: 'blood' },
    { id: 'bumperR', layer: 0, x: 2.9, y: 36.3, r: 1.2, color: 'teal' },
    { id: 'bumperC', layer: 0, x: 0.1, y: 33.4, r: 1.2, color: 'hazard' },
    { id: 'core', layer: 1, x: -0.9, y: 38.6, r: 0.85, color: 'steel' },
  );

  // Slingshots: kicking face is a-b.
  for (const s of [-1, 1]) {
    const A = [s * 4.5, 9.3], B = [s * 6.6, 13.6], C = [s * 6.6, 10.5];
    wall([B, C, A], { color: 'blood', h: 0.9 });
    slings.push({ id: s < 0 ? 'slingL' : 'slingR', layer: 0, a: A, b: B, c: C });
  }

  // Standup banks on the side walls.
  for (let i = 0; i < 3; i++) {
    const y = 17.4 + i * 1.7;
    targets.push({ id: 'hackL' + i, layer: 0, a: [-9.65, y - 0.6], b: [-9.65, y + 0.6], color: 'hazard' });
    targets.push({ id: 'hackR' + i, layer: 0, a: [9.65, y - 0.6], b: [9.65, y + 0.6], color: 'hazard' });
  }

  // Lane sensors.
  for (const s of [-1, 1]) {
    const k = s < 0 ? 'L' : 'R';
    sensors.push({ id: 'inlane' + k, kind: 'inlane', layer: 0, x: s * 7.45, y: 11.2, r: 0.7 });
    sensors.push({ id: 'outlane' + k, kind: 'outlane', layer: 0, x: s * 9.15, y: 11.2, r: 0.7 });
    sensors.push({ id: 'orbit' + k, kind: 'orbit', layer: 0, x: s * 9.05, y: 33, r: 0.9 });
  }
  const spinners = [{ id: 'spinner', layer: 0, x: -9.05, y: 28.5, w: 1.7 }];

  // One-way gate where the shooter lane joins the orbit: n is the pass direction.
  const gates = [{ layer: 0, pts: arc(2, 36, 8, 20, 65, 12), centre: [2, 36] }];

  // ---- Platform ----------------------------------------------------------
  const pw = (pts, o) => wall(pts, { layer: 1, h: 0.8, color: 'teal', ...o });
  pw([[-3.1, 33.73], [-5.3, 34.9], [-5.3, 40]]);
  pw([[-3.6, 41.8], [4.1, 41.8], [5.3, 40.6], [5.3, 34.9], [3.1, 33.73]]);
  for (let i = 0; i < 3; i++) {
    const x = -1.6 + i * 1.6;
    targets.push({ id: 'grid' + i, layer: 1, a: [x - 0.55, 41.5], b: [x + 0.55, 41.5], color: 'blood' });
  }
  for (const s of [-1, 1]) posts.push({ layer: 0, x: s * 5.2, y: 31.7, r: 0.16, h: PLATFORM_Z });

  // ---- Flippers ----------------------------------------------------------
  const flip = (id, side, layer, x, y, len, r0, r1) => {
    const L = side === 'left';
    return { id, side, layer, x, y, len, r0, r1, rest: (L ? -29 : 209) * deg, up: (L ? 27 : 153) * deg };
  };
  const flippers = [
    flip('flipL', 'left', 0, -3.75, 6.5, 3.0, 0.42, 0.24),
    flip('flipR', 'right', 0, 3.75, 6.5, 3.0, 0.42, 0.24),
    flip('miniL', 'left', 1, -3.0, 33.4, 2.05, 0.32, 0.2),
    flip('miniR', 'right', 1, 3.0, 33.4, 2.05, 0.32, 0.2),
  ];

  return {
    walls, posts, targets, drops, sensors, spinners, bumpers, slings, gates, flippers, rails,
    scoop: { x: 0, y: 28.6, r: 0.6 },
    plunger: { x: 10.75, y: 3.65, tip: 3.1, travel: 1.7 },
    jackpotExit: { a: [-5.3, 40], b: [-3.6, 41.8] },
    bounds: { left: -10.3, right: 11.9, bottom: 0, top: 44.4 },
  };
}
