// The mecha, sculpted from angled armour outlines: seen from the front (x, y) or from the side (z, y), then given depth.
// All parts of one limb share a single mesh with its colours in the corners, so a whole crew stays cheap to draw.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { shapeOf } from '../scene.js';

const flat = (g) => (g.index ? g.toNonIndexed() : g);

class Sculpt {
  constructor(rig, colors) { this.rig = rig; this.c = colors; this.solid = []; this.edge = []; }
  put(key, g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, lines = true) {
    g = flat(g); if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); if (rz) g.rotateZ(rz); g.translate(x, y, z);
    const c = new THREE.Color(this.c[key]), n = g.attributes.position.count, col = new Float32Array(n * 3); for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); this.solid.push(g); if (lines) this.edge.push(new THREE.EdgesGeometry(g, 40)); return this;
  }
  // d is the depth; the bevel catches the light along every edge.
  extrude(pts, d) { const b = this.rig.lite ? 0 : Math.min(0.055, d * 0.2); return new THREE.ExtrudeGeometry(shapeOf(pts), { depth: d - 2 * b, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 1 }).translate(0, 0, -d / 2 + b); }
  front(key, pts, d, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { return this.put(key, this.extrude(pts, d), x, y, z, rx, ry, rz); }
  side(key, pts, w, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { return this.put(key, this.extrude(pts, w).rotateY(-Math.PI / 2), x, y, z, rx, ry, rz); }
  // The same part on both sides; outlines are written for the right side.
  pair(fn) { for (const s of [-1, 1]) fn(s, (pts) => pts.map(([a, b]) => [a * s, b])); return this; }
  rod(key, r, h, x, y, z, rx = 0, rz = 0, r2 = r, n = 12) { return this.put(key, new THREE.CylinderGeometry(r2, r, h, n), x, y, z, rx, 0, rz, false); }
  done(parent) {
    const m = new THREE.Mesh(mergeGeometries(this.solid), this.rig.skin); m.castShadow = m.receiveShadow = true; parent.add(m);
    if (this.rig.ink) parent.add(new THREE.LineSegments(mergeGeometries(this.edge), this.rig.ink));
  }
}

// colors: a armour, m main, t trim, r feet and accents, j joints, s bare metal. look: see KITS in scene.js.
export function figure({ skin, ink, eye, lite = false }, colors, look = {}) {
  const C = { a: 0xf4f6f8, m: 0x1f5fd0, t: 0xffc61a, r: 0xe5322d, j: 0x343d49, s: 0x9aa7b2, ...colors }, rig = { skin, ink, lite }, g = new THREE.Group();
  const W = look.wide || 1, L = look.leg || 1, part = (x, y, z, parent) => { const q = new THREE.Group(); q.position.set(x, y, z); parent.add(q); return q; }, kit = () => new Sculpt(rig, C);
  const body = part(0, 0, 0, g), glow = (geo, x, y, z, parent) => { const m = new THREE.Mesh(geo, eye); m.position.set(x, y, z); m.userData.eye = true; parent.add(m); return m; };

  // ---- Torso: dark waist, angled chest, white collar ------------------------
  let k = kit();
  k.rod('j', 0.5, 1.2, 0, 0.55, 0, 0, 0, 0.62); for (const y of [0.35, 0.6, 0.85]) k.side('j', [[-0.55, y], [0.62, y], [0.62, y + 0.15], [-0.55, y + 0.15]], 1.0);
  k.front('r', [[-0.36, 1.05], [0.36, 1.05], [0.27, 0.35], [0, 0.08], [-0.27, 0.35]], 0.5, 0, 0, 0.5);
  k.side('m', [[-0.85, 1.05], [0.5, 0.95], [1.02, 1.6], [0.95, 2.5], [0.4, 2.95], [-0.8, 2.95]], 1.9 * W);
  k.pair((s, f) => {
    k.front('m', f([[0.1, 1.45], [1.15 * W, 1.6], [1.85 * W, 2.45], [1.7 * W, 2.95], [0.1, 2.85]]), 1.35, 0, 0, 0.3);
    k.front('a', f([[0.3, 2.78], [1.72 * W, 2.98], [1.35 * W, 3.34], [0.42, 3.24]]), 1.5, 0, 0, 0.05); k.front('a', f([[0.62 * W, 1.2], [1.2 * W, 1.5], [1.42 * W, 1.95], [0.72 * W, 1.72]]), 0.5, 0, 0, 0.78);
    k.front('t', f([[0.5 * W, 1.98], [1.36 * W, 2.12], [1.52 * W, 2.62], [0.56 * W, 2.56]]), 0.16, 0, 0, 1.02); for (let i = 0; i < 3; i++) k.front('j', f([[0.6 * W, 2.07 + i * 0.16], [(1.36 + i * 0.04) * W, 2.19 + i * 0.15], [(1.37 + i * 0.04) * W, 2.28 + i * 0.15], [0.6 * W, 2.16 + i * 0.16]]), 0.1, 0, 0, 1.1);
  });
  k.front('a', [[-0.3, 1.15], [0.3, 1.15], [0.46, 2.1], [0.3, 2.72], [-0.3, 2.72], [-0.46, 2.1]], 0.42, 0, 0, 1.0, -0.05); k.rod('j', 0.26, 0.6, 0, 3.2, 0);
  // Hips: a keel, two front plates, side skirts and one at the back.
  k.front('r', [[-0.27, 0.22], [0.27, 0.22], [0.2, -0.55], [0, -0.85], [-0.2, -0.55]], 0.95, 0, 0, 0.1); k.rod('j', 0.34, 1.5 * W, 0, -0.35, 0, 0, Math.PI / 2);
  const long = look.skirt || 1; k.pair((s, f) => {
    k.front('a', f([[0.1, 0.16], [0.9, 0.2], [1.12, -0.5], [0.84, -1.3 * long], [0.34, -1.12 * long]]), 0.2, 0.1 * s, 0, 0.62, -0.2, 0.12 * s); k.front('t', f([[0.42, -0.3], [0.84, -0.34], [0.78, -0.62], [0.5, -0.56]]), 0.1, 0.1 * s, -0.02, 0.8, -0.2, 0.12 * s);
    k.side('a', [[-0.5, 0.15], [0.45, 0.15], [0.55, -0.9 * long], [0.05, -1.5 * long], [-0.55, -1.0 * long]], 0.22, 1.13 * s * W, 0, 0, 0, 0, 0.2 * s); k.front('a', f([[0.06, 0.15], [0.8, 0.15], [0.95, -1.1 * long], [0.2, -1.2 * long]]), 0.18, 0, 0, -0.68, 0.22);
  });
  // ---- Back: this is where the silhouettes differ -----------------------------
  k.side('a', [[-1.45, 1.35], [-0.75, 1.2], [-0.75, 2.9], [-1.25, 2.85]], 1.5); k.pair((s) => k.rod('s', 0.24, 0.5, 0.42 * s, 1.12, -1.15, 0.25, 0, 0.17));
  const back = look.back; if (back === 'binders') k.pair((s, f) => { k.front('a', f([[0, 0], [0.5, 0.15], [1.5, 2.5], [1.62, 3.5], [1.05, 2.9], [0.1, 0.9]]), 0.2, 0.5 * s, 2.2, -1.3, -0.12); k.front('m', f([[0, 0], [0.35, -0.1], [1.0, -2.2], [0.72, -2.9], [0.28, -2.1]]), 0.2, 0.55 * s, 2.1, -1.35, 0.2); k.front('r', f([[1.25, 2.2], [1.5, 2.55], [1.62, 3.5], [1.32, 3.1]]), 0.24, 0.5 * s, 2.2, -1.3, -0.12); });
  if (back === 'wings') k.pair((s, f) => { for (const [a, l, key] of [[0.5, 1, 's'], [-0.05, 0.86, 't'], [-0.6, 0.66, 's']]) k.front(key, f([[0, -0.08], [1.1, 0.26], [3.4 * l, 0.16], [3.0 * l, -0.16], [1.0, -0.3]]), 0.06, 0.35 * s, 2.3, -1.35, 0, 0.35 * s, a * s); });
  if (back === 'halo') { k.put('t', new THREE.TorusGeometry(2.1, 0.13, 6, 40), 0, 3.3, -1.3, 0, 0, 0, false); k.put('s', new THREE.TorusGeometry(1.75, 0.05, 6, 40), 0, 3.3, -1.3, 0, 0, 0, false); for (let i = 0; i < 9; i++) { const a = -0.55 + (i / 8) * 4.25; k.front('m', [[-0.13, 0], [0.13, 0], [0, 0.72]], 0.12, Math.cos(a) * 2.2, 3.3 + Math.sin(a) * 2.2, -1.3, 0, 0, a - Math.PI / 2); } }
  if (back === 'pipes') k.pair((s) => { for (const [x, h] of [[0.5, 2.0], [0.95, 1.5]]) { k.rod('s', 0.2, h, x * s, 3.0 + h * 0.3, -1.25, -0.2, -0.14 * s, 0.24); k.rod('j', 0.15, 0.1, (x + h * 0.11) * s, 3.02 + h * 0.8, -1.25 - h * 0.1, -0.2, -0.14 * s); } });
  if (back === 'cape') k.pair((s, f) => { for (let i = 0; i < 3; i++) k.front(i === 1 ? 'm' : 'a', f([[0, 0], [0.6, 0.1], [0.95, -4.4 + i * 0.7], [0.55, -5.2 + i * 0.7], [0.1, -4.3 + i * 0.7]]), 0.12, (0.15 + i * 0.5) * s, 2.8, -1.25 + i * 0.1, 0.16, 0.2 * i * s, 0.1 * i * s); });
  if (back === 'tank') { k.rod('m', 0.6, 2.6, 0, 2.5, -1.55); k.rod('t', 0.63, 0.25, 0, 3.0, -1.55); k.pair((s) => k.rod('a', 0.4, 2.0, 0.85 * s, 2.3, -1.35)); }
  k.done(body); const core = part(0, 1.95, 1.24, body); glow(new THREE.CylinderGeometry(0.2, 0.2, 0.1, 6).rotateX(Math.PI / 2), 0, 0, 0, core);

  // ---- Head: small, with a visor in the shade of the brow -----------------------
  const head = part(0, 3.24, 0.12, body), hs = look.head || 0.9; head.scale.setScalar(hs); k = kit(); const crest = look.crest || 'fin';
  k.side('a', [[0.34, 0.06], [0.44, 0.34], [0.5, 0.62], [0.28, 0.92], [-0.3, 0.92], [-0.55, 0.55], [-0.38, 0.05]], 0.62); k.front('a', [[-0.36, 0.6], [0.36, 0.6], [0.24, 0.86], [-0.24, 0.86]], 0.3, 0, 0, 0.42, -0.25); k.front('j', [[-0.3, 0.3], [0.3, 0.3], [0.33, 0.6], [-0.33, 0.6]], 0.1, 0, 0, 0.42); k.front('a', [[-0.12, -0.04], [0.12, -0.04], [0.3, 0.2], [0.28, 0.33], [0, 0.27], [-0.28, 0.33], [-0.3, 0.2]], 0.24, 0, 0, 0.44); k.front('r', [[-0.07, -0.1], [0.07, -0.1], [0.1, 0.05], [-0.1, 0.05]], 0.2, 0, 0, 0.5); k.pair((s, f) => { for (const y of [0.1, 0.17]) k.front('j', f([[0.05, y], [0.19, y + 0.05], [0.19, y + 0.08], [0.05, y + 0.035]]), 0.06, 0, 0, 0.57); }); k.front('m', [[-0.42, 0.66], [0, 0.5], [0.42, 0.66], [0.34, 0.8], [0, 0.66], [-0.34, 0.8]], 0.34, 0, 0, 0.48);
  k.pair((s) => { k.side('a', [[0.5, 0.12], [0.42, 0.5], [0.0, 0.66], [-0.32, 0.5], [-0.2, 0.08]], 0.1, 0.36 * s); k.rod('s', 0.13, 0.1, 0.42 * s, 0.42, -0.08, 0, Math.PI / 2); });
  if (crest === 'fin') { k.side('m', [[0.52, 0.72], [0.34, 1.0], [-0.55, 1.5], [-0.35, 0.8]], 0.12); k.pair((s) => k.side('t', [[0.12, 0.55], [-0.1, 0.8], [-1.0, 1.25], [-0.32, 0.48]], 0.07, 0.46 * s, 0, 0, 0, 0.18 * s)); }
  if (crest === 'wedge') { k.side('m', [[0.78, 0.66], [0.42, 1.0], [-0.5, 1.1], [-0.98, 0.7], [-0.6, 0.5]], 0.9); k.side('t', [[0.84, 0.68], [0.3, 1.12], [-0.9, 1.5], [-0.5, 0.95]], 0.09); }
  if (crest === 'antenna') k.pair((s, f) => k.front('t', f([[0, 0], [0.1, 0], [0.62, 1.5], [1.15, 1.9], [0.5, 1.62]]), 0.05, 0.2 * s, 0.82, 0.1, -0.15));
  if (crest === 'hood') { k.side('m', [[0.62, 0.72], [0.3, 1.14], [-0.5, 1.2], [-0.95, 0.4], [-0.5, 0.0]], 0.78); k.front('t', [[-0.05, 0], [0.05, 0], [0.02, 0.5], [-0.02, 0.5]], 0.05, 0, 0.95, 0.5, -0.3); }
  if (crest === 'horns') k.pair((s, f) => { k.front('t', f([[0, 0], [0.5, -0.05], [1.0, 0.5], [0.95, 1.15], [0.7, 0.6], [0, 0.28]]), 0.22, 0.32 * s, 0.5, 0); });
  if (crest === 'crown') { k.side('t', [[0.5, 0.66], [0.3, 0.95], [-0.5, 2.1], [-0.2, 0.9]], 0.08); k.pair((s, f) => { k.front('t', f([[0, 0], [0.24, 0.02], [0.72, 0.9], [0.62, 2.1], [0.36, 1.0]]), 0.08, 0.2 * s, 0.74, 0.1, -0.35); k.front('s', f([[0, 0], [0.2, -0.05], [1.0, 0.35], [1.5, 1.1], [0.8, 0.55]]), 0.07, 0.3 * s, 0.6, -0.1, -0.35); }); }
  k.done(head); for (const s of [-1, 1]) glow(new THREE.ExtrudeGeometry(shapeOf([[0.04, 0.36], [0.3, 0.45], [0.35, 0.6], [0.07, 0.45]].map(([a, b]) => [a * s, b])), { depth: 0.07, bevelEnabled: false }), 0, 0, 0.5, head);

  // ---- Arms -------------------------------------------------------------------
  const arms = [-1, 1].map((s) => {
    const a = part(s * 2.0 * W, 2.55, 0, body), f = (pts) => pts.map(([x, y]) => [x * s, y]), T = look.arm || 1, sh = look.shoulder || 'wing'; k = kit();
    k.rod('j', 0.36, 0.7, -0.1 * s, 0, 0, 0, Math.PI / 2); k.rod('j', 0.27 * T, 1.9, 0.28 * s, -1.0, 0);
    if (sh === 'wing') { k.front('a', f([[-0.28, 0.42], [0.3, 0.78], [1.42, 1.18], [1.1, 0.1], [0.72, -0.72], [0.0, -0.48]]), 1.15); k.front('m', f([[0.95, 0.95], [1.5, 1.24], [1.2, 0.1], [0.82, -0.66], [0.78, 0.1]]), 1.24); k.front('t', f([[0.1, -0.12], [0.6, -0.16], [0.52, -0.4], [0.14, -0.32]]), 0.1, 0, 0, 0.6); }
    if (sh === 'shell') { k.front('a', f([[-0.35, 0.55], [0.5, 0.95], [1.35, 0.6], [1.5, -0.35], [1.05, -1.05], [0.75, -0.45], [-0.05, -0.4]]), 1.7); k.front('m', f([[0.0, 0.5], [0.55, 0.72], [1.2, 0.45], [1.3, -0.3], [0.8, -0.2], [0.1, -0.05]]), 1.84); for (const z of [-0.5, 0, 0.5]) k.front('s', f([[1.0, 0.72], [1.35, 0.5], [1.95, 1.2]]), 0.16, 0, 0, z); }
    if (sh === 'point') { k.front('a', f([[-0.2, 0.5], [0.35, 0.62], [1.9, 0.35], [0.85, -0.05], [0.5, -0.6], [0, -0.35]]), 0.9); k.front('m', f([[0.9, 0.5], [1.9, 0.35], [0.9, 0.12]]), 1.0); }
    if (sh === 'stack') for (let i = 0; i < 3; i++) k.front(i === 1 ? 'm' : 'a', f([[-0.25, 0.1], [0.7 + i * 0.12, 0.28], [1.02 + i * 0.14, -0.12], [0.85 + i * 0.1, -0.3], [-0.1, -0.16]]), 1.3 - i * 0.12, 0, 0.5 - i * 0.44);
    if (sh === 'block') { k.front('a', f([[-0.3, 0.7], [0.95, 0.85], [1.25, 0.3], [1.1, -0.72], [-0.1, -0.6]]), 1.5); k.front('t', f([[0.1, 0.45], [0.9, 0.55], [0.95, 0.35], [0.1, 0.25]]), 0.1, 0, 0, 0.78); for (const y of [-0.1, -0.35]) k.front('j', f([[0.15, y], [0.9, y], [0.9, y + 0.12], [0.15, y + 0.12]]), 0.1, 0, 0, 0.77); }
    if (sh === 'spike') { k.front('a', f([[-0.3, 0.45], [0.5, 0.9], [1.25, 2.2], [1.3, 0.5], [0.9, -0.75], [-0.05, -0.5]]), 1.15); k.front('t', f([[0.85, 1.35], [1.25, 2.2], [1.34, 0.5], [1.05, 0.55]]), 1.22); }
    k.front('a', f([[0.28 - 0.3 * T, -0.72], [0.28 + 0.3 * T, -0.72], [0.28 + 0.24 * T, -1.55], [0.28 - 0.24 * T, -1.55]]), 0.62 * T); k.done(a);
    const e = part(s * 0.28, -1.85, 0, a), F = look.fore || 1; e.scale.set(F, Math.min(1.15, F), F); k = kit();
    k.rod('j', 0.28, 0.66, 0, 0, 0, 0, Math.PI / 2); k.front('a', f([[-0.28, -0.14], [0.3, -0.14], [0.47, -0.85], [0.36, -1.9], [-0.32, -1.9], [-0.4, -0.85]]), 0.8); k.side('m', [[-0.34, -0.3], [0.3, -0.1], [0.36, -1.2], [0.1, -1.75], [-0.3, -1.3]], 0.16, 0.46 * s); k.front('t', f([[-0.16, -1.35], [0.16, -1.35], [0.13, -1.72], [-0.13, -1.72]]), 0.08, 0, 0, 0.42);
    k.front('j', [[-0.24, -1.88], [0.24, -1.88], [0.3, -2.3], [0.22, -2.55], [-0.22, -2.55], [-0.3, -2.3]], 0.5); for (let i = 0; i < 4; i++) k.front('s', [[-0.055, -2.12], [0.055, -2.12], [0.055, -2.56], [-0.055, -2.56]], 0.16, (i - 1.5) * 0.135, 0, 0.3);
    if (look.plates) k.front('a', [[-0.55, 0.2], [0.55, 0.2], [0.85, -0.5], [0.72, -2.1], [0, -2.9], [-0.72, -2.1], [-0.85, -0.5]], 0.18, 0.72 * s, 0, 0.1, 0, Math.PI / 2 * 0.72 * s).front('t', [[-0.16, -0.3], [0.16, -0.3], [0.16, -1.9], [0, -2.2], [-0.16, -1.9]], 0.26, 0.74 * s, 0, 0.1, 0, Math.PI / 2 * 0.72 * s);
    arm(k, s < 0 ? look.leftHand : look.rightHand, s); k.done(e); return { a, e, s };
  });

  // ---- Legs: long, with flared calves -----------------------------------------------
  const legs = look.noLegs ? [] : [-1, 1].map((s) => {
    const h = part(s * 0.66 * W, -0.35, 0, g), K = look.calf || 1; k = kit(); k.rod('j', 0.3, 2.2 * L, 0, -1.3 * L, 0);
    k.front('a', [[-0.38, -0.1], [0.38, -0.1], [0.42, -0.9], [0.32, -2.2 * L], [-0.32, -2.2 * L], [-0.42, -0.9]], 0.78); k.front('s', [[-0.1, -0.9], [0.1, -0.9], [0.1, -1.7 * L], [-0.1, -1.7 * L]], 0.06, 0.24 * s, 0, 0.4); k.done(h);
    const n = part(0, -2.45 * L, 0, h); k = kit(); k.rod('j', 0.33, 0.78, 0, 0, 0, 0, Math.PI / 2);
    k.front('a', [[-0.28, 0.5], [0.28, 0.5], [0.44, -0.05], [0, -0.72], [-0.44, -0.05]], 0.3, 0, 0, 0.44, 0.1); k.front('t', [[-0.14, 0.24], [0.14, 0.24], [0, -0.2]], 0.08, 0, 0, 0.62, 0.1);
    k.side('a', [[0.36, -0.2], [0.56, -0.95], [0.38, -2.85 * L], [-0.32, -2.85 * L], [-0.95 * K, -1.45], [-0.55, -0.2]], 0.74 * K); k.side('m', [[0.1, -0.6], [0.24, -1.2], [-0.05, -2.3 * L], [-0.78 * K, -1.5], [-0.5, -0.6]], 0.92 * K); k.front('a', [[-0.18, -0.95], [0.18, -0.95], [0.12, -2.4 * L], [-0.12, -2.4 * L]], 0.12, 0, 0, 0.52);
    k.front('a', [[-0.44, -2.45 * L], [0.44, -2.45 * L], [0.58, -3.05 * L], [0, -3.3 * L], [-0.58, -3.05 * L]], 0.3, 0, 0, 0.34, -0.1); const y = -3.0 * L; k.side('r', [[1.28, y - 0.68], [1.16, y - 0.4], [0.3, y + 0.05], [-0.4, y], [-0.72, y - 0.68]], 0.78 * K); k.side('j', [[1.3, y - 0.78], [1.28, y - 0.66], [-0.74, y - 0.66], [-0.74, y - 0.78]], 0.82 * K); k.done(n); return { h, n, s };
  });
  const sole = 0.35 + 2.45 * L + 3.0 * L + 0.78; return { g, body, head, arms, legs, core, sole };
}

// What a hand holds. It points forward when the arm hangs down, and up when the elbow is bent.
function arm(k, kind, s) {
  const y = -2.25, rod = (key, r, a, b, r2 = r) => k.rod(key, r, b - a, 0, y, (a + b) / 2, Math.PI / 2, 0, r2, 8);
  if (kind === 'sword') { rod('j', 0.1, -0.7, 0.55); k.side('t', [[0.5, y - 0.5], [0.72, y - 0.42], [0.72, y + 0.42], [0.5, y + 0.5]], 0.24); k.side('s', [[0.7, y - 0.24], [0.7, y + 0.24], [5.0, y + 0.3], [6.1, y - 0.22], [5.2, y - 0.24]], 0.1); k.side('r', [[0.7, y - 0.09], [0.7, y + 0.09], [4.3, y + 0.07], [4.3, y - 0.07]], 0.15); }
  if (kind === 'rifle') { k.side('j', [[-0.9, y - 0.5], [-1.0, y + 0.1], [-0.3, y + 0.4], [1.9, y + 0.4], [2.2, y + 0.08], [1.5, y - 0.2], [0.5, y - 0.2], [-0.2, y - 0.25]], 0.34); k.side('m', [[0.3, y + 0.05], [0.2, y + 0.5], [1.7, y + 0.5], [1.95, y + 0.1]], 0.42); k.side('j', [[0.7, y - 0.1], [1.15, y - 0.1], [0.95, y - 0.85], [0.55, y - 0.8]], 0.22); rod('s', 0.1, 2.0, 4.0); rod('j', 0.16, 3.8, 4.4); k.side('t', [[0.5, y + 0.55], [1.1, y + 0.55], [1.0, y + 0.75], [0.5, y + 0.75]], 0.16); }
  if (kind === 'axe') { rod('j', 0.11, -1.8, 4.2); k.side('s', [[3.1, y + 0.1], [2.5, y + 1.0], [2.4, y + 1.9], [3.5, y + 1.55], [4.9, y + 1.8], [4.5, y + 0.9], [4.1, y + 0.1]], 0.16); k.side('s', [[3.2, y - 0.1], [3.6, y - 1.2], [4.0, y - 0.1]], 0.14); k.side('m', [[3.0, y - 0.25], [3.0, y + 0.55], [4.2, y + 0.55], [4.2, y - 0.25]], 0.34); }
  if (kind === 'glaive') { rod('j', 0.1, -3.0, 3.2); k.side('s', [[3.1, y - 0.2], [3.1, y + 0.3], [4.4, y + 0.75], [5.9, y + 0.1], [4.5, y + 0.15]], 0.09); k.side('s', [[-2.9, y - 0.3], [-2.9, y + 0.2], [-4.3, y - 0.15], [-5.0, y - 0.75]], 0.09); k.side('t', [[2.9, y - 0.34], [3.2, y - 0.34], [3.2, y + 0.4], [2.9, y + 0.4]], 0.28); }
  if (kind === 'ram') { for (const x of [-0.24, 0, 0.24]) k.side('s', [[0.3, y - 0.16], [0.3, y + 0.16], [1.3, y]], 0.14, x); k.side('j', [[-0.45, y + 1.5], [0.5, y + 1.5], [0.62, y + 0.35], [-0.45, y + 0.35]], 1.05); }
  if (kind === 'claw') for (const x of [-0.3, -0.1, 0.1, 0.3]) k.side('s', [[0.2, y - 0.1], [0.25, y + 0.14], [1.5, y - 0.05], [2.3, y - 0.6], [1.3, y - 0.3]], 0.07, x + 0.05 * s);
}

// Bends the limbs. Angles in radians: arm [forward, out, elbow], leg [forward, out, knee].
export function pose(r, { lean = 0, turn = 0, head = [0, 0], left, right, legL = [0.12, 0.13, 0.12], legR = [-0.06, 0.13, 0.1], drop = 0 } = {}) {
  r.body.rotation.set(lean, turn, 0); r.head.rotation.set(head[0], head[1], 0); [left || [0.1, 0.16, 0.3], right || [0.1, 0.16, 0.3]].forEach(([f, o, e], i) => { const { a, e: el, s } = r.arms[i]; a.rotation.set(-f, 0, s * o); el.rotation.x = -e; });
  [legL, legR].forEach(([f, o, n], i) => { const q = r.legs[i]; if (q) { q.h.rotation.set(-f, 0, q.s * o); q.n.rotation.x = n; } }); r.g.position.y = r.sole - drop; return r;
}

// Freezes a posed robot into three meshes: skin, lines and lights.
export function bake(r, { skin, ink, eye }) {
  const out = new THREE.Group(), solid = [], lines = [], eyes = []; r.g.updateMatrixWorld(true);
  r.g.traverse((o) => { if (!o.geometry) return; const g = flat(o.geometry.clone()).applyMatrix4(o.matrixWorld); if (o.isLineSegments) lines.push(g); else if (o.userData.eye) eyes.push(g); else solid.push(g); });
  const m = new THREE.Mesh(mergeGeometries(solid), skin); m.castShadow = m.receiveShadow = true; out.add(m); if (ink && lines.length) out.add(new THREE.LineSegments(mergeGeometries(lines), ink)); const e = new THREE.Mesh(mergeGeometries(eyes), eye); out.add(e); return out;
}
