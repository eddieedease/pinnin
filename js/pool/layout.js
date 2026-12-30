// LONG WEEKEND. A sunny poolside table. Layer 1 is a second playfield at the bottom of the pool:
// main-level balls roll across the water, balls that take the diving board drop through it.
import { arc, mirror, flipper, makeRails, mouth, deg } from '../kit.js';

export const POOL_Z = -3;
// Waterline, clockwise from bottom left.
export const POOL = [[-4.1, 11.7], [-6.2, 14.7], [-6.2, 23.7], [6.2, 23.7], [6.2, 14.7], [4.1, 11.7]];
export const COLORS = {
  sky: 0x1c3f94, navy: 0x14296b, water: 0x4db4dc, aqua: 0x8fdcea, deck: 0xf4c9bd, coral: 0xf2705c,
  pink: 0xe23a86, yellow: 0xffc531, lavender: 0x9a9ce0, green: 0x1f7a4a, palm: 0x0f4d3a, white: 0xfdf8ee, road: 0x55597a,
};

export function buildTable() {
  const walls = [], posts = [], targets = [], drops = [], sensors = [], bumpers = [], slings = [];
  const wall = (pts, o = {}) => walls.push({ layer: 0, r: 0.1, h: 0.9, e: 0.35, color: 'white', ...o, pts });

  // ---- Rails -------------------------------------------------------------
  const rails = makeRails([
    // Diving board: up, round, and out over the water. Reachable from the right and the upper flipper.
    {
      id: 'dive', name: 'DIVING BOARD', color: 'aqua', width: 1.15, entry: 'ramp', rampPoints: 9,
      points: [[-4.8, 25.6, 0], [-6.0, 28.2, 1.15], [-6.75, 30.8, 3.0], [-6.2, 32.9, 4.4], [-4.6, 33.7, 4.9],
        [-3.1, 32.6, 5.05], [-2.6, 30, 5.1], [-2.4, 26.8, 5.1], [-2.3, 23.9, 5.1],
        [-2.27, 22.3, 4.7], [-2.24, 20.9, 3.3], [-2.2, 19.9, 1.0], [-2.17, 19.4, -1.2], [-2.15, 19.1, POOL_Z]],
      end: { layer: 1, maxV: 12 },
    },
    // Coast road: over the top and home down the left side.
    {
      id: 'coast', name: 'COAST ROAD', color: 'coral', width: 1.1, entry: 'ramp', rampPoints: 4,
      points: [[0.7, 26.8, 0], [1.1, 29.6, 1.2], [1.2, 32.8, 3.2], [0.6, 35.6, 4.5], [-1.3, 37.4, 5.1],
        [-4.4, 37.8, 5.3], [-7.3, 36.7, 5.25], [-8.9, 33.9, 5.1], [-9.25, 30, 4.8], [-9.2, 24, 4.0],
        [-9.1, 18.5, 2.9], [-8.5, 15.2, 1.8], [-7.55, 13.5, 1.0], [-7.45, 12.3, 0.6]],
      end: { layer: 0 },
    },
    // Out of the garage, over the coast road and onto the diving board.
    {
      id: 'lift', name: 'GARAGE', color: 'white', motor: 40, motorEnd: 11,
      points: [[4.7, 30.2, -0.6], [5.6, 30.9, -1.2], [6.2, 31.1, 0.6], [6.2, 31.1, 3.4], [6.1, 31.1, 6], [5.2, 31.2, 7.4], [3.0, 31.3, 7.7], [0.6, 31.3, 7.4],
        [-1.2, 31.2, 6.6], [-2.3, 30.2, 5.7], [-2.52, 29, 5.15]],
      end: { rail: 'dive' },
    },
    // Pool ladder: climbs out of the water and crosses the whole table to the right inlane.
    {
      id: 'ladder', name: 'POOL LADDER', color: 'steel', motor: 34, motorEnd: 9,
      points: [[-5.2, 22.6, POOL_Z], [-5.5, 23, -1], [-5.6, 23.1, 2], [-5.5, 22.9, 4.3], [-4.5, 21.3, 5.0], [-2.2, 19.6, 5.0],
        [2.5, 19.6, 4.7], [6.6, 20.0, 4.3], [8.8, 18.7, 3.6], [8.9, 16.4, 2.6], [8.2, 14.6, 1.6], [7.5, 13.4, 1.0], [7.45, 12.3, 0.6]],
      end: { layer: 0 },
    },
    // Pool pump: under the deck and up into the left inlane.
    {
      id: 'pump', name: 'POOL PUMP', color: 'steel', motor: 26, motorEnd: 99,
      points: [[0, 14.3, POOL_Z], [-2.5, 13.6, -3.1], [-5.6, 13.6, -3.1], [-7.2, 14.3, -2.6], [-7.45, 14.7, -1], [-7.45, 14.4, 0.8], [-7.45, 13.5, 1.1], [-7.45, 12.4, 0.5]],
      end: { layer: 0, maxV: 14 },
    },
  ]);

  // ---- Main playfield ----------------------------------------------------
  wall([[-10, 8.4], ...arc(-2, 36, 8, 180, 90), ...arc(3.5, 36, 8, 90, 0), [11.5, 0.3]], { h: 1.4, color: 'sky' });
  wall([[10, 0.3], ...arc(2, 36, 8, 0, 20, 8)], { h: 1.4, color: 'sky' });
  // Left orbit guide, running on as the floor of the upper deck: everything up there rolls to the right.
  wall([[-7.75, 25.2], [-8.1, 27.2], ...arc(-2, 36, 6.1, 180, 120)], { color: 'aqua' });
  wall([[-8.1, 37], [7.7, 32.3]], { color: 'coral' });
  // Right orbit guides, with a gap that lets the upper deck spill down to the upper flipper.
  wall([[7.7, 32.3], [7.75, 26.4]], { color: 'aqua' });
  wall(arc(2, 36, 6.1, 5, 62), { color: 'aqua' });

  const apron = [[-10, 8.4], [-2.4, 2.6], [-2.4, 0]], guide = [[-8.3, 14], [-8.3, 9.52], [-3.84, 6.94]];
  for (const pts of [apron, mirror(apron)]) wall(pts, { color: 'deck' });
  for (const pts of [guide, mirror(guide)]) wall(pts, { color: 'aqua' });

  // The back line: orbit, diving board, coast road, garage, orbit.
  const D = mouth(rails.dive), K = mouth(rails.coast);
  wall([...D.left, ...D.right.slice().reverse()], { color: 'aqua', h: 0.8 });
  wall([...K.left, ...K.right.slice().reverse()], { color: 'coral', h: 0.8 });
  targets.push({ id: 'float0', layer: 0, a: [-7.75, 25.2], b: D.left[0] });
  wall([D.right[0], [-2.4, 28.2], [-1.0, 28.2], K.left[0]], { color: 'green' });
  targets.push({ id: 'float1', layer: 0, a: [-2.3, 27.9], b: [-1.1, 27.9] });
  // Garage: three door panels guard the car port.
  wall([K.right[0], [2.75, 28.4], [2.75, 30.6], [3.8, 31.6], [5.6, 31.6], [6.65, 30.6], [6.65, 28.4], [7.75, 26.4]], { color: 'white', h: 1.1 });
  for (let i = 0; i < 3; i++) {
    const x = 3.48 + i * 1.22;
    drops.push({ id: 'door' + i, letter: 'CAR'[i], layer: 0, a: [x - 0.52, 28.4], b: [x + 0.52, 28.4] });
  }

  // S-U-N lanes on the upper deck.
  for (const x of [-1.05, 1.05]) wall([[x, 39.4], [x, 40.9]], { color: 'yellow', r: 0.13 });
  for (const x of [-3.15, 3.15]) wall([[x, 39.4], [x, 41.2]], { color: 'yellow', r: 0.13 });
  ['S', 'U', 'N'].forEach((letter, i) => sensors.push({ id: 'sun' + i, kind: 'lane', letter, layer: 0, x: -2.1 + i * 2.1, y: 40.1, r: 0.8 }));

  // One big beach-ball bumper low on the right, and one drifting in the pool.
  bumpers.push(
    { id: 'beachBall', layer: 0, x: 7.65, y: 17.4, r: 1.15 },
    { id: 'floatRing', layer: 1, x: 1.1, y: 20.6, r: 0.85 },
  );

  for (const s of [-1, 1]) {
    const A = [s * 4.5, 9.3], B = [s * 6.6, 13.6], C = [s * 6.6, 10.5];
    wall([B, C, A], { color: 'coral' });
    slings.push({ id: s < 0 ? 'slingL' : 'slingR', layer: 0, a: A, b: B, c: C });
  }
  // Postcard targets down the left wall.
  for (let i = 0; i < 4; i++) {
    const y = 16.6 + i * 1.6;
    targets.push({ id: 'card' + i, letter: 'EVAW'[i], layer: 0, a: [-9.65, y - 0.6], b: [-9.65, y + 0.6] });
  }
  posts.push({ layer: 0, x: -5.6, y: 23.1, r: 0.2, h: 4 });   // foot of the pool ladder

  for (const s of [-1, 1]) {
    const k = s < 0 ? 'L' : 'R';
    sensors.push({ id: 'inlane' + k, kind: 'inlane', layer: 0, x: s * 7.45, y: 11.2, r: 0.7 });
    sensors.push({ id: 'outlane' + k, kind: 'outlane', layer: 0, x: s * 9.15, y: 11.2, r: 0.7 });
    sensors.push({ id: 'orbit' + k, kind: 'orbit', layer: 0, x: s * 9.0, y: 30, r: 0.9 });
  }
  const gates = [{ layer: 0, pts: arc(2, 36, 8, 20, 65, 12), centre: [2, 36] }];

  // ---- Bottom of the pool ------------------------------------------------
  const pw = (pts, o) => wall(pts, { layer: 1, h: 0.7, color: 'aqua', ...o });
  pw([[-3.1, 16.0], [-6.1, 17.8], [-6.1, 21.2]]);
  pw([[-3.9, 23.6], [6.1, 23.6], [6.1, 17.8], [3.1, 16.0]]);
  for (let i = 0; i < 3; i++) {
    const x = -1.3 + i * 1.7;
    targets.push({ id: 'shell' + i, layer: 1, a: [x - 0.6, 23.3], b: [x + 0.6, 23.3] });
  }

  return {
    walls, posts, targets, drops, sensors, spinners: [], bumpers, slings, gates, rails,
    flippers: [
      flipper('flipL', 'left', 0, -3.75, 6.5, 3.0, 0.42, 0.24),
      flipper('flipR', 'right', 0, 3.75, 6.5, 3.0, 0.42, 0.24),
      flipper('upper', 'right', 0, 9.7, 21.5, 3.0, 0.38, 0.22, { rest: 210 * deg, up: 158 * deg }),
      flipper('miniL', 'left', 1, -3.0, 15.7, 2.05, 0.32, 0.2),
      flipper('miniR', 'right', 1, 3.0, 15.7, 2.05, 0.32, 0.2),
    ],
    scoop: { x: 4.7, y: 30.2, r: 0.65 },
    plunger: { x: 10.75, y: 3.65, tip: 3.1, travel: 1.7 },
    // Water slows the ball a little and softens the bumper.
    second: {
      z: POOL_Z, drag: 0.3, kick: 26,
      exit: { a: [-6.1, 21.2], b: [-3.9, 23.6], rail: 'ladder', event: 'ladder' },
      drain: { y: 13.9, rail: 'pump', event: 'pump', maxS: 4 },
    },
    bounds: { left: -10.3, right: 11.9, bottom: 0, top: 44.4 },
  };
}
