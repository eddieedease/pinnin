// HALO CITY. A clean city of the future. The plaza in the middle turns, the elevator offers three floors,
// and the Skytrain carries the ball around the skyline. All on one level.
import { arc, mirror, flipper, makeRails, mouth } from '../kit.js';

export const HALO = { x: 0.2, y: 18.3, r: 4.3 };
export const TOWER = [0.2, 27.7];
export const STOPS = [0.1, 4.2, 6.6];   // height of the elevator floors
export const COLORS = {
  white: 0xf7fafb, mist: 0xd5e0e6, slate: 0x5d7383, ink: 0x10303f, glass: 0x8fd3ea, sky: 0x2f8fd0,
  jade: 0x14b89a, orange: 0xff6b35, lime: 0xa9d64b, sun: 0xffc62e, violet: 0x7a6cf0,
};

export function buildTable() {
  const walls = [], targets = [], sensors = [], slings = [];
  const wall = (pts, o = {}) => walls.push({ layer: 0, r: 0.1, h: 0.9, e: 0.35, color: 'white', ...o, pts });

  // ---- Rails -------------------------------------------------------------
  const spiral = arc(-6, 30.4, 1.95, 0, 495, 11).map(([x, y], i) => [x, y, 2.4 + 2.9 * (i / 11)]);
  const [tx, ty] = TOWER;
  const rails = makeRails([
    // One and a half turns around the apartment tower, then home down the left side.
    {
      id: 'helix', name: 'THE HELIX', color: 'orange', width: 1.1, entry: 'ramp', rampPoints: 13,
      points: [[-3.3, 25.2, 0], [-4.0, 27.8, 1.0], ...spiral, [-8.15, 30.2, 5.2], [-9.05, 27.4, 4.8], [-9.2, 24, 4.0], [-9.1, 18.5, 2.9], [-8.5, 15.2, 1.8], [-7.55, 13.5, 1.0], [-7.45, 12.3, 0.6]],
      end: { layer: 0 },
    },
    // A short hop over the right side.
    {
      id: 'bridge', name: 'SKYBRIDGE', color: 'sky', width: 1.1, entry: 'ramp', rampPoints: 4,
      points: [[3.6, 25.2, 0], [4.6, 27.7, 1.0], [5.3, 30, 2.3], [5.7, 32, 3.5], [6.7, 33.4, 4.2], [8.1, 33.2, 4.4], [9.0, 31.2, 4.4], [9.2, 28, 4.2], [9.2, 24, 3.8],
        [9.1, 18.5, 2.9], [8.5, 15.2, 1.8], [7.55, 13.5, 1.0], [7.45, 12.3, 0.6]],
      end: { layer: 0 },
    },
    // Elevator, ground floor: straight back out onto the Halo.
    { id: 'lift', name: 'PLAZA', color: 'steel', motor: 16, motorEnd: 99, points: [[tx, ty, -0.6], [tx, ty, 0], [tx, ty - 1, 0], [tx, ty - 2.8, 0]], end: { layer: 0, maxV: 12 } },
    // Middle floor: a short wire behind the tower, onto the Skybridge.
    {
      id: 'garden', name: 'SKY GARDEN', color: 'steel', motor: 22, motorEnd: 9,
      points: [[tx, ty, -0.6], [tx, ty, 2], [tx, ty + 0.1, 4.2], [tx + 0.8, ty + 1.3, 5.2], [3.2, 31.4, 5.6], [5.4, 32.9, 5.0], [6.9, 33.5, 4.3]],
      end: { rail: 'bridge' },
    },
    // Top floor: all the way round the skyline.
    {
      id: 'train', name: 'SKYTRAIN', color: 'white', motor: 24, motorEnd: 999,
      points: [[tx, ty, -0.6], [tx, ty, 3], [tx, ty, 6.2], [tx + 0.9, ty + 0.8, 7.2], [4.4, 31.6, 7.4], [8.3, 34.6, 7.4], [9.5, 38.6, 7.4], [7.2, 42.2, 7.4], [2, 43.6, 7.4], [-4, 43.4, 7.4], [-8.6, 41, 7.4],
        [-10.3, 36, 7.3], [-10.5, 28, 6.9], [-10.4, 22, 6.2], [-9.9, 18.4, 4.6], [-9.0, 17, 2.8]],
      end: { rail: 'helix' },
    },
  ]);

  // ---- Playfield ---------------------------------------------------------
  wall([[-10, 8.4], ...arc(-2, 36, 8, 180, 90), ...arc(3.5, 36, 8, 90, 0), [11.5, 0.3]], { h: 1.4, color: 'white' });
  wall([[10, 0.3], ...arc(2, 36, 8, 0, 20, 8)], { h: 1.4, color: 'white' });
  // Inner orbit guides. Both have a gap where the upper district spills out.
  wall([[-7.75, 25.2], [-7.85, 31.0], [0, 34.2], [7.85, 31.0], [7.75, 25.2]], { color: 'glass' });
  wall(arc(-2, 36, 6.1, 186, 118), { color: 'glass' });
  wall(arc(2, 36, 6.1, -6, 62), { color: 'glass' });

  const apron = [[-10, 8.4], [-2.4, 2.6], [-2.4, 0]], guide = [[-8.3, 14], [-8.3, 9.52], [-3.84, 6.94]];
  for (const pts of [apron, mirror(apron), guide, mirror(guide)]) wall(pts);

  // The back line: orbit, solar panels, Helix, elevator lobby, Skybridge, solar panels, orbit.
  const H = mouth(rails.helix), B = mouth(rails.bridge);
  wall([...H.left, ...H.right.slice().reverse()], { color: 'orange', h: 0.8 });
  wall([...B.left, ...B.right.slice().reverse()], { color: 'sky', h: 0.8 });
  wall([H.right[0], [tx - 1.6, 26.6], [tx - 1.45, 28.2], [tx - 0.7, 29], [tx + 0.7, 29], [tx + 1.45, 28.2], [tx + 1.6, 26.6], B.left[0]], { color: 'white' });
  const solar = (i, a, b) => targets.push({ id: 'solar' + i, layer: 0, a, b });
  solar(0, [-7.75, 25.2], [-6.2, 25.7]); solar(1, [-6.2, 25.7], H.left[0]); solar(2, B.right[0], [6.3, 25.7]); solar(3, [6.3, 25.7], [7.75, 25.2]);

  // Wedges on the outer walls push falling balls inwards, away from the outlanes.
  for (const s of [-1, 1]) wall([[s * 10, 25.6], [s * 9.0, 23.4], [s * 10, 22.4]], { color: 'jade', h: 1.1 });

  // S-K-Y lanes, with three landing pads below them.
  for (const x of [-1.05, 1.05]) wall([[x, 39.6], [x, 41.1]], { color: 'jade', r: 0.13 });
  for (const x of [-3.15, 3.15]) wall([[x, 39.6], [x, 41.3]], { color: 'jade', r: 0.13 });
  ['S', 'K', 'Y'].forEach((letter, i) => sensors.push({ id: 'sky' + i, kind: 'lane', letter, layer: 0, x: -2.1 + i * 2.1, y: 40.3, r: 0.8 }));
  const bumpers = [[0, 37.0], [-3.9, 35.8], [3.9, 35.8]].map(([x, y], i) => ({ id: 'pad' + i, layer: 0, x, y, r: 0.95, kick: 40 }));

  for (const s of [-1, 1]) {
    const A = [s * 4.5, 9.3], P = [s * 6.6, 13.6], C = [s * 6.6, 10.5], k = s < 0 ? 'L' : 'R';
    wall([P, C, A], { color: 'jade' });
    slings.push({ id: 'sling' + k, layer: 0, a: A, b: P, c: C });
    sensors.push({ id: 'inlane' + k, kind: 'inlane', layer: 0, x: s * 7.45, y: 11.2, r: 0.7 });
    sensors.push({ id: 'outlane' + k, kind: 'outlane', layer: 0, x: s * 9.15, y: 11.2, r: 0.7 });
    sensors.push({ id: 'orbit' + k, kind: 'orbit', layer: 0, x: s * 9.0, y: 27, r: 0.9 });
  }
  // Taxi rank down the right wall.
  for (let i = 0; i < 4; i++) {
    const y = 21.4 - i * 1.6;
    targets.push({ id: 'taxi' + i, letter: 'TAXI'[i], layer: 0, a: [9.65, y - 0.6], b: [9.65, y + 0.6] });
  }

  return {
    walls, posts: [], targets, drops: [], sensors, spinners: [], bumpers, slings, rails,
    gates: [{ layer: 0, pts: arc(2, 36, 8, 20, 65, 12), centre: [2, 36] }],
    // The Halo: a turning floor with three small buildings on it. A building sinks when hit.
    discs: [{ ...HALO, speed: 1.5, grip: 3.2 }],
    movers: [0, 1, 2].map((i) => ({ id: 'kiosk' + i, mover: true, disc: 0, phase: (i * Math.PI * 2) / 3, radius: 3.1, x0: 0, x: 0, y: 0, r: 0.5, e: 0.5 })),
    flippers: [flipper('flipL', 'left', 0, -3.75, 6.5, 3.0, 0.42, 0.24), flipper('flipR', 'right', 0, 3.75, 6.5, 3.0, 0.42, 0.24)],
    scoop: { x: tx, y: ty, r: 0.85 },
    plunger: { x: 10.75, y: 3.65, tip: 3.1, travel: 1.7 },
    bounds: { left: -10.3, right: 11.9, bottom: 0, top: 44.4 },
  };
}
