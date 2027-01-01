// WET PAINT. A back street that is begging for colour: seven shots in a fan, two ramps that cross over each other,
// a captive ball under the doughnut stand, and a ladder up to the big wall.
import { arc, mirror, flipper, makeRails, mouth } from '../kit.js';

export const LADDER = [1.35, 27.6];
export const COLORS = {
  brick: 0x70382e, concrete: 0x6a6872, asphalt: 0x23222b, ink: 0x0d0b12, chalk: 0xd9d2c0,
  pink: 0xe8265e, orange: 0xff6a1f, yellow: 0xf2b21b, green: 0x5fb83a, blue: 0x14b8d4, violet: 0x5a35b8,
};
// One can on each of the five big shots.
export const CANS = [
  { id: 'pink', name: 'Magenta', shot: 'left lane', lamp: 'shotOrbitL' },
  { id: 'orange', name: 'Orange', shot: 'Rooftops ramp', lamp: 'shotRoof' },
  { id: 'yellow', name: 'Yellow', shot: 'doughnut stand', lamp: 'shotStand' },
  { id: 'green', name: 'Green', shot: 'Overpass ramp', lamp: 'shotOver' },
  { id: 'blue', name: 'Cyan', shot: 'right lane', lamp: 'shotOrbitR' },
];
// The part of the street that counts as painted, in cells of one inch.
export const STREET = { x0: -8, x1: 8, y0: 8, y1: 24 };

export function buildTable() {
  const walls = [], targets = [], sensors = [], slings = [];
  const wall = (pts, o = {}) => walls.push({ layer: 0, r: 0.1, h: 0.9, e: 0.35, color: 'concrete', ...o, pts });
  const [lx, ly] = LADDER;

  const home = (s) => [[s * 9.2, 24, 3.9], [s * 9.1, 18.5, 2.9], [s * 8.5, 15.2, 1.8], [s * 7.55, 13.5, 1.0], [s * 7.45, 12.3, 0.6]];
  const rails = makeRails([
    // Left ramp: up, along the back, and home down the right side.
    { id: 'roof', name: 'ROOFTOPS', color: 'orange', width: 1.1, entry: 'ramp', rampPoints: 5,
      points: [[-5.1, 24.8, 0], [-5.7, 27.3, 1.0], [-5.95, 29.8, 2.2], [-5.5, 32.3, 3.4], [-3.7, 34.1, 4.3], [-0.6, 34.9, 4.8], [3.4, 34.6, 4.9], [6.9, 32.9, 4.8], [8.8, 29.4, 4.5], ...home(1)], end: { layer: 0 } },
    // Right ramp: over the other one, and home down the left side.
    { id: 'over', name: 'OVERPASS', color: 'green', width: 1.1, entry: 'ramp', rampPoints: 4,
      points: [[4.9, 24.8, 0], [5.5, 27.3, 1.0], [5.3, 29.7, 2.4], [3.6, 31.3, 3.9], [0.4, 31.8, 4.9], [-3.4, 31.0, 5.2], [-6.7, 29.4, 5.2], [-8.7, 27.2, 4.8], ...home(-1)], end: { layer: 0 } },
    // Down the ladder and out onto the street, or over the roofs when there is company.
    { id: 'lift', name: 'LADDER', color: 'steel', motor: 15, motorEnd: 99, points: [[lx, ly, -0.6], [lx, ly, 0], [lx, ly - 1, 0], [lx - 0.3, ly - 3.2, 0]], end: { layer: 0, maxV: 13 } },
  ]);

  wall([[-10, 8.4], ...arc(-2, 36, 8, 180, 90), ...arc(3.5, 36, 8, 90, 0), [11.5, 0.3]], { h: 1.4, color: 'brick' });
  wall([[10, 0.3], ...arc(2, 36, 8, 0, 20, 8)], { h: 1.4, color: 'brick' });
  wall([[-7.75, 25.2], [-7.85, 31.0], [0, 34.2], [7.85, 31.0], [7.75, 25.2]], { color: 'brick' });
  wall(arc(-2, 36, 6.1, 186, 118), { color: 'brick' });
  wall(arc(2, 36, 6.1, -6, 62), { color: 'brick' });
  const apron = [[-10, 8.4], [-2.4, 2.6], [-2.4, 0]], guide = [[-8.3, 14], [-8.3, 9.52], [-3.84, 6.94]];
  for (const pts of [apron, mirror(apron), guide, mirror(guide)]) wall(pts);

  // The fan: lane, hydrant, ramp, postbox, doughnut stand, ladder, ramp, bin, lane.
  const R = mouth(rails.roof), O = mouth(rails.over), stand = { a: [-2.75, 25.0], b: [-1.15, 25.0], top: 28.6 };
  wall([...R.left, ...R.right.slice().reverse()], { color: 'orange', h: 0.8 });
  wall([...O.left, ...O.right.slice().reverse()], { color: 'green', h: 0.8 });
  wall([stand.a, [-2.75, stand.top], [-1.15, stand.top], stand.b], { color: 'yellow' });
  wall([stand.b, [0.05, 26.4], [0.05, 28.4], [lx - 0.6, 29.3], [lx + 0.6, 29.3], [lx + 1.3, 28.3], [lx + 1.3, 26.4], O.left[0]], { color: 'brick' });
  const plate = (id, a, b) => targets.push({ id, layer: 0, a, b });
  plate('hydrant', [-7.75, 25.2], R.left[0]); plate('postbox', R.right[0], stand.a); plate('bin', O.right[0], [7.75, 25.2]);

  for (const s of [-1, 1]) wall([[s * 10, 25.6], [s * 9.0, 23.4], [s * 10, 22.4]], { color: 'violet', h: 1.1 });
  for (const x of [-1.05, 1.05]) wall([[x, 39.6], [x, 41.1]], { color: 'chalk', r: 0.13 });
  for (const x of [-3.15, 3.15]) wall([[x, 39.6], [x, 41.3]], { color: 'chalk', r: 0.13 });
  ['T', 'A', 'G'].forEach((letter, i) => sensors.push({ id: 'tag' + i, kind: 'lane', letter, layer: 0, x: -2.1 + i * 2.1, y: 40.3, r: 0.8 }));
  const bumpers = [[-3.6, 37.0], [0, 36.2], [3.6, 37.0]].map(([x, y], i) => ({ id: 'bucket' + i, layer: 0, x, y, r: 0.95, kick: 40 }));

  for (const s of [-1, 1]) {
    const A = [s * 4.5, 9.3], P = [s * 6.6, 13.6], C = [s * 6.6, 10.5], k = s < 0 ? 'L' : 'R';
    wall([P, C, A], { color: 'ink' });
    slings.push({ id: 'sling' + k, layer: 0, a: A, b: P, c: C });
    sensors.push({ id: 'inlane' + k, kind: 'inlane', layer: 0, x: s * 7.45, y: 11.2, r: 0.7 });
    sensors.push({ id: 'outlane' + k, kind: 'outlane', layer: 0, x: s * 9.15, y: 11.2, r: 0.7 });
    sensors.push({ id: 'orbit' + k, kind: 'orbit', layer: 0, x: s * 9.0, y: 27, r: 0.9 });
  }
  // Two pigeons on either side wall.
  [[-1, 20.6], [-1, 18.7], [1, 20.6], [1, 18.7]].forEach(([s, y], i) => targets.push({ id: 'pigeon' + i, layer: 0, a: [s * 9.65, y - 0.65], b: [s * 9.65, y + 0.65] }));

  return {
    walls, posts: [], targets, drops: [], sensors, spinners: [], bumpers, slings, rails,
    gates: [{ layer: 0, pts: arc(2, 36, 8, 20, 65, 12), centre: [2, 36] }],
    // A second ball that never leaves its lane: hit it, and it knocks on the stand.
    captives: [{ id: 'stand', x: -1.95, y: 25.55, dir: [0, 1], travel: 2.2 }],
    // Sergeant Scrub only drives out for a chase.
    movers: [{ id: 'scrub', mover: true, x0: 0, x: 0, y: 19.2, swing: 5.6, speed: 0.85, r: 1.15, e: 0.5 }],
    flippers: [flipper('flipL', 'left', 0, -3.75, 6.5, 3.0, 0.42, 0.24), flipper('flipR', 'right', 0, 3.75, 6.5, 3.0, 0.42, 0.24)],
    scoop: { x: lx, y: ly, r: 0.85 },
    plunger: { x: 10.75, y: 3.65, tip: 3.1, travel: 1.7 },
    bounds: { left: -10.3, right: 11.9, bottom: 0, top: 44.4 },
  };
}
