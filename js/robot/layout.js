// HANGAR SIX. A rival robot blocks the gate at the back. Two ramps bring the ball straight home for one-two punches,
// and a catapult throws it through the air, right at the rival's chest.
import { arc, mirror, flipper, makeRails, mouth } from '../kit.js';

export const GATE = { x: -0.6, y: 25.5, half: 1.3, back: 29.5 };
export const CATAPULT = [2.15, 27.7];
export const CHEST = [GATE.x, 29.3, 5.4];   // where a thrown ball hits
export const COLORS = {
  white: 0xf6f8fa, pale: 0xdfe5ea, grey: 0x9aa7b2, slate: 0x4a5866, ink: 0x1b2430,
  red: 0xe5322d, blue: 0x1f5fd0, yellow: 0xffc61a, cyan: 0x38c6f4,
};

export function buildTable() {
  const walls = [], targets = [], sensors = [], slings = [];
  const wall = (pts, o = {}) => walls.push({ layer: 0, r: 0.1, h: 0.9, e: 0.35, color: 'white', ...o, pts });
  const [cx, cy] = CATAPULT, [hx, hy, hz] = CHEST;

  // ---- Rails -------------------------------------------------------------
  const ramp = (s) => [[s * 4.5, 24.8, 0], [s * 5.4, 27.3, 0.9], [s * 6.0, 29.7, 2.1], [s * 6.7, 31.8, 3.5], [s * 7.6, 33.1, 4.2], [s * 8.6, 32.8, 4.4], [s * 9.15, 31, 4.4], [s * 9.25, 28, 4.2],
    [s * 9.2, 24, 3.8], [s * 9.1, 18.5, 2.9], [s * 8.5, 15.2, 1.8], [s * 7.55, 13.5, 1.0], [s * 7.45, 12.3, 0.6]];
  const rails = makeRails([
    { id: 'left', name: 'LEFT HOOK', color: 'blue', width: 1.3, entry: 'ramp', rampPoints: 4, points: ramp(-1), end: { layer: 0 } },
    { id: 'right', name: 'RIGHT HOOK', color: 'red', width: 1.3, entry: 'ramp', rampPoints: 4, points: ramp(1), end: { layer: 0 } },
    // The catapult: up, past the rival's chest at full speed, and home over the left wire.
    { id: 'lift', name: 'CATAPULT', color: 'yellow', motor: 34, motorEnd: 13,
      points: [[cx, cy, -0.6], [cx, cy, 2.4], [cx - 0.3, cy - 0.1, 4.6], [cx - 1.3, cy + 0.6, 5.5], [hx, hy, hz], [-2.6, 29.0, 5.5], [-4.9, 30.0, 5.4], [-6.9, 31.9, 5.2], [-8.3, 32.4, 4.8]], end: { rail: 'left' } },
  ]);

  // ---- Playfield ---------------------------------------------------------
  wall([[-10, 8.4], ...arc(-2, 36, 8, 180, 90), ...arc(3.5, 36, 8, 90, 0), [11.5, 0.3]], { h: 1.4 });
  wall([[10, 0.3], ...arc(2, 36, 8, 0, 20, 8)], { h: 1.4 });
  wall([[-7.75, 25.2], [-7.85, 31.0], [0, 34.2], [7.85, 31.0], [7.75, 25.2]], { color: 'grey' });
  wall(arc(-2, 36, 6.1, 186, 118), { color: 'blue' });
  wall(arc(2, 36, 6.1, -6, 62), { color: 'red' });
  const apron = [[-10, 8.4], [-2.4, 2.6], [-2.4, 0]], guide = [[-8.3, 14], [-8.3, 9.52], [-3.84, 6.94]];
  for (const pts of [apron, mirror(apron), guide, mirror(guide)]) wall(pts);

  // Across the back: lane, cell, ramp, cell, the gate, the catapult, ramp, cell, lane.
  const L = mouth(rails.left), R = mouth(rails.right), gl = GATE.x - GATE.half, gr = GATE.x + GATE.half;
  wall([...L.left, ...L.right.slice().reverse()], { color: 'blue', h: 0.8 });
  wall([...R.left, ...R.right.slice().reverse()], { color: 'red', h: 0.8 });
  wall([[gl, 25.0], [gl, GATE.back], [gr, GATE.back], [gr, 25.0]], { color: 'slate', h: 1.2 });
  wall([[gr, 25.0], [cx - 1.3, 26.5], [cx - 1.2, 28.4], [cx - 0.6, 29.3], [cx + 0.6, 29.3], [cx + 1.25, 28.3], [cx + 1.25, 26.5], R.left[0]], { color: 'yellow' });
  // The shield is a wall until it breaks; behind it waits the core.
  // It is slightly pointed, so the ball glances off to the sides.
  for (const x of [gl, gr]) targets.push({ id: 'shield', layer: 0, a: [x, GATE.y + 0.35], b: [GATE.x, GATE.y - 0.25] });
  targets.push({ id: 'core', layer: 0, a: [gl + 0.2, GATE.back - 0.3], b: [gr - 0.2, GATE.back - 0.3] });
  targets.push({ id: 'cell0', layer: 0, a: [-7.75, 25.2], b: L.left[0] }, { id: 'cell1', layer: 0, a: L.right[0], b: [gl, 25.0] }, { id: 'cell2', layer: 0, a: R.right[0], b: [7.75, 25.2] });

  for (const s of [-1, 1]) wall([[s * 10, 25.6], [s * 9.0, 23.4], [s * 10, 22.4]], { color: s < 0 ? 'blue' : 'red', h: 1.1 });
  for (const x of [-1.05, 1.05]) wall([[x, 39.6], [x, 41.1]], { color: 'yellow', r: 0.13 });
  for (const x of [-3.15, 3.15]) wall([[x, 39.6], [x, 41.3]], { color: 'yellow', r: 0.13 });
  ['S', 'I', 'X'].forEach((letter, i) => sensors.push({ id: 'six' + i, kind: 'lane', letter, layer: 0, x: -2.1 + i * 2.1, y: 40.3, r: 0.8 }));
  const bumpers = [[-3.7, 36.6], [0.1, 37.3], [3.9, 36.6]].map(([x, y], i) => ({ id: 'piston' + i, layer: 0, x, y, r: 0.95, kick: 40 }));

  for (const s of [-1, 1]) {
    const A = [s * 4.5, 9.3], P = [s * 6.6, 13.6], C = [s * 6.6, 10.5], k = s < 0 ? 'L' : 'R';
    wall([P, C, A], { color: 'ink' });
    slings.push({ id: 'sling' + k, layer: 0, a: A, b: P, c: C });
    sensors.push({ id: 'inlane' + k, kind: 'inlane', layer: 0, x: s * 7.45, y: 11.2, r: 0.7 });
    sensors.push({ id: 'outlane' + k, kind: 'outlane', layer: 0, x: s * 9.15, y: 11.2, r: 0.7 });
    sensors.push({ id: 'orbit' + k, kind: 'orbit', layer: 0, x: s * 9.0, y: 27, r: 0.9 });
  }
  // Two bolts on either side wall.
  [[-1, 20.6], [-1, 18.7], [1, 20.6], [1, 18.7]].forEach(([s, y], i) => targets.push({ id: 'bolt' + i, layer: 0, a: [s * 9.65, y - 0.65], b: [s * 9.65, y + 0.65] }));

  return {
    walls, posts: [], targets, drops: [], sensors, spinners: [], bumpers, slings, rails,
    gates: [{ layer: 0, pts: arc(2, 36, 8, 20, 65, 12), centre: [2, 36] }],
    // Repair drones, for the rivals that have them.
    movers: [{ id: 'drone0', mover: true, x0: 0, x: 0, y: 21.4, swing: 5.2, speed: 0.9, r: 0.8, e: 0.5, down: true }, { id: 'drone1', mover: true, x0: 0, x: 0, y: 18.2, swing: 5.2, speed: -0.7, r: 0.8, e: 0.5, down: true }],
    flippers: [flipper('flipL', 'left', 0, -3.75, 6.5, 3.0, 0.42, 0.24), flipper('flipR', 'right', 0, 3.75, 6.5, 3.0, 0.42, 0.24)],
    scoop: { x: cx, y: cy, r: 0.85 },
    plunger: { x: 10.75, y: 3.65, tip: 3.1, travel: 1.7 },
    bounds: { left: -10.3, right: 11.9, bottom: 0, top: 44.4 },
  };
}
