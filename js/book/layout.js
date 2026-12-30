// ONCE UPON A TILT. An open pop-up book. Parts with a page number belong to one chapter and only
// exist while that spread is open; everything else is there all the time.
import { arc, mirror, flipper, makeRails, mouth } from '../kit.js';

// The open book: spine at x = 0.
export const BOOK = { w: 7.7, y0: 13.9, y1: 33.3 };
export const FOREST = 0, CASTLE = 1, DRAGON = 2;
export const COLORS = {
  night: 0x1c2250, indigo: 0x2d3278, violet: 0x584a98, plum: 0x7d4a86, rose: 0xdb6a7e, peach: 0xf7b48c,
  cream: 0xfff3dc, gold: 0xf0b445, teal: 0x2d8a8c, mint: 0x9ed3b5, forest: 0x2b6650, red: 0xc93a45, coral: 0xee7a5f, peacock: 0x1c6476, blossom: 0xf2a3b3, apricot: 0xf3b566, leaf: 0x5fa777, sky: 0x8fb6e0,
};

export function buildTable() {
  const walls = [], posts = [], targets = [], drops = [], sensors = [], bumpers = [], slings = [];
  const wall = (pts, o = {}) => walls.push({ layer: 0, r: 0.1, h: 0.9, e: 0.35, color: 'cream', ...o, pts });

  // ---- Rails -------------------------------------------------------------
  const flip = (d, id, end) => ({ ...d, id, points: mirror(d.points), end });
  // Satin ribbons down both sides: every ramp in the book ends on one of them.
  const ribbonR = {
    id: 'ribbonR', name: 'RIBBON', color: 'coral',
    points: [[8.2, 32.6, 5.3], [9.0, 31.2, 5.1], [9.2, 28.5, 4.7], [9.2, 23, 3.8], [9.1, 18, 2.8], [8.5, 15.1, 1.8], [7.55, 13.4, 1.0], [7.45, 12.3, 0.6]],
    end: { layer: 0 },
  };
  // Folded paper ramp, up the outside of the page.
  const ramp = {
    id: 'riverR', color: 'sky', width: 1.15, entry: 'ramp', rampPoints: 99,
    points: [[4.5, 20.8, 0], [5.4, 23.8, 1.05], [6.0, 27.0, 2.8], [6.1, 30.0, 4.4], [6.6, 32.3, 5.3], [7.5, 33.2, 5.45], [8.4, 32.5, 5.35]],
    end: { rail: 'ribbonR' },
  };
  const rails = makeRails([
    ribbonR, flip(ribbonR, 'ribbonL', { layer: 0 }),
    { ...ramp, name: 'RIVER', page: FOREST },
    { ...flip(ramp, 'stair', { rail: 'ribbonL' }), name: 'SPIRAL STAIR', color: 'rose', page: CASTLE },
    { ...flip(ramp, 'wingL', { rail: 'ribbonL' }), name: 'LEFT WING', color: 'red', page: DRAGON },
    { ...ramp, id: 'wingR', name: 'RIGHT WING', color: 'red', page: DRAGON },
    // The bookmark at the top of the spine: lifts the ball while the page turns, then over to the left ribbon.
    {
      id: 'lift', name: 'BOOKMARK', color: 'gold', motor: 34, motorEnd: 9,
      points: [[0, 34.7, -0.6], [0, 34.7, 2.5], [0, 34.7, 6], [-0.8, 34.9, 7.4], [-3, 35.3, 7.5], [-6, 34.9, 6.8], [-8.1, 33.2, 5.7], [-8.95, 31.4, 5.12]],
      end: { rail: 'ribbonL' },
    },
  ]);

  // ---- Always there ------------------------------------------------------
  wall([[-10, 8.4], ...arc(-2, 36, 8, 180, 90), ...arc(3.5, 36, 8, 90, 0), [11.5, 0.3]], { h: 1.4, color: 'indigo' });
  wall([[10, 0.3], ...arc(2, 36, 8, 0, 20, 8)], { h: 1.4, color: 'indigo' });
  const guide = [[-7.95, 29.4], [-8.1, 31], ...arc(-2, 36, 6.1, 180, 138, 10)];
  wall(guide, { color: 'gold' }); wall(mirror(guide), { color: 'gold' });
  const apron = [[-10, 8.4], [-2.4, 2.6], [-2.4, 0]], inlane = [[-8.3, 14], [-8.3, 9.52], [-3.84, 6.94]];
  for (const pts of [apron, mirror(apron)]) wall(pts, { color: 'coral' });
  for (const pts of [inlane, mirror(inlane)]) wall(pts, { color: 'gold' });
  // Pocket for the bookmark, with a wide funnel. Balls from above roll off its pointed back.
  wall([[-2.9, 30.6], [-1.45, 33.6], [-1.35, 35.2], [0, 36.6], [1.35, 35.2], [1.45, 33.6], [2.9, 30.6]], { color: 'gold' });

  for (const s of [-1, 1]) {
    const A = [s * 4.5, 9.3], B = [s * 6.6, 13.6], C = [s * 6.6, 10.5], k = s < 0 ? 'L' : 'R';
    wall([B, C, A], { color: 'teal' });
    wall([[s * 10, 18.2], [s * 8.75, 16.2], [s * 10, 14.6]], { color: 'rose' });   // tips fast orbit balls into the inlane
    slings.push({ id: 'sling' + k, layer: 0, a: A, b: B, c: C });
    sensors.push({ id: 'inlane' + k, kind: 'inlane', layer: 0, x: s * 7.45, y: 11.2, r: 0.7 });
    sensors.push({ id: 'outlane' + k, kind: 'outlane', layer: 0, x: s * 9.15, y: 11.2, r: 0.7 });
    sensors.push({ id: 'orbit' + k, kind: 'orbit', layer: 0, x: s * 9.05, y: 33.4, r: 0.9 });
  }
  // Five stars in the open sky above the book. One of them twinkles: that is the skill shot.
  [[-5.4, 38.6], [-2.9, 40.0], [0, 39.0], [2.9, 40.0], [5.4, 38.6]].forEach(([x, y], i) => sensors.push({ id: 'star' + i, kind: 'star', layer: 0, x, y, r: 1.0 }));
  const gates = [{ layer: 0, pts: arc(2, 36, 8, 20, 65, 12), centre: [2, 36] }];

  // ---- Chapter one: the forest ------------------------------------------
  const lantern = (i, x, y, ang) => {
    const c = Math.cos(ang) * 0.62, s = Math.sin(ang) * 0.62;
    targets.push({ id: 'lantern' + i, page: FOREST, layer: 0, a: [x - c, y - s], b: [x + c, y + s] });
  };
  lantern(0, -7.35, 20.4, 1.45); lantern(1, -3.1, 25.4, 0.28); lantern(2, 2.75, 26.4, -0.28); lantern(3, -6.5, 27.6, 0.75);
  bumpers.push(
    { id: 'tree0', page: FOREST, layer: 0, x: -5.0, y: 23.4, r: 0.95 },
    { id: 'tree1', page: FOREST, layer: 0, x: -4.0, y: 28.6, r: 1.05 },
    { id: 'tree2', page: FOREST, layer: 0, x: 4.0, y: 28.6, r: 1.05 },
  );

  // ---- Chapter two: the castle ------------------------------------------
  for (const s of [-1, 1]) wall([[s * 3.4, 26.6], [s * 3.4, 24.8], [s * 1.95, 24.8], [s * 1.95, 27.2], [s * 1.45, 33.6]], { page: CASTLE, color: 'plum' });
  for (const s of [-1, 1]) wall([[s * 3.4, 26.6], [s * 1.95, 28.4]], { page: CASTLE, color: 'plum' });
  for (let i = 0; i < 3; i++) {
    const x = -1.24 + i * 1.24;
    drops.push({ id: 'gate' + i, page: CASTLE, layer: 0, a: [x - 0.53, 24.9], b: [x + 0.53, 24.9] });
  }
  bumpers.push(
    { id: 'knight0', page: CASTLE, layer: 0, x: 5.4, y: 23.2, r: 1.0 },
    { id: 'knight1', page: CASTLE, layer: 0, x: 5.0, y: 28.6, r: 1.0 },
  );
  for (let i = 0; i < 2; i++) targets.push({ id: 'flag' + i, page: CASTLE, layer: 0, a: [7.45, 17.9 + i * 1.7], b: [7.35, 19.1 + i * 1.7] });

  // ---- Chapter three: the dragon ----------------------------------------
  // Its head sways across the spine; the coils behind it are solid.
  const movers = [{ id: 'dragon', mover: true, page: DRAGON, x0: 0, y: 26.2, r: 1.35, e: 0.6, swing: 2.7, speed: 1.15 }];
  for (const s of [-1, 1]) posts.push({ page: DRAGON, layer: 0, x: s * 3.9, y: 29.4, r: 0.75, h: 1 });

  // Side walls of each folded ramp.
  for (const r of Object.values(rails)) {
    if (r.entry !== 'ramp') continue;
    const { left, right } = mouth(r);
    wall(left, { page: r.page, color: r.color, h: 0.8 }); wall(right, { page: r.page, color: r.color, h: 0.8 });
    // Closed at the back, where the ramp is high enough to roll under. Balls from behind slide off to the side.
    wall([left.at(-1), right.at(-1)], { page: r.page, color: r.color, h: 0.8 });
  }

  return {
    walls, posts, targets, drops, sensors, bumpers, slings, gates, movers, rails,
    spinners: [{ id: 'pinwheel', layer: 0, x: 9.05, y: 31.2, w: 1.7 }],
    flippers: [
      flipper('flipL', 'left', 0, -3.75, 6.5, 3.0, 0.42, 0.24),
      flipper('flipR', 'right', 0, 3.75, 6.5, 3.0, 0.42, 0.24),
    ],
    scoop: { x: 0, y: 34.7, r: 0.65 },
    pageArea: { y0: BOOK.y0 - 0.3, y1: 33.6 },
    plunger: { x: 10.75, y: 3.65, tip: 3.1, travel: 1.7 },
    bounds: { left: -10.3, right: 11.9, bottom: 0, top: 44.4 },
  };
}
