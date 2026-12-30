// Papercraft toolkit: cut-out shapes with pale cut edges, coloured per corner so that
// a whole pop-up piece can be merged into one mesh.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { shapeOf } from '../scene.js';

const EDGE = 0xfff3dc, col = new THREE.Color(), low = new THREE.Color(), high = new THREE.Color();

// Give a geometry its colour. With `tip`, it fades from the lowest to the highest point.
export function tint(geo, color, { tip = color, edge = color } = {}) {
  const groups = geo.groups.map((q) => ({ ...q }));
  let g = geo.index ? geo.toNonIndexed() : geo;
  const p = g.attributes.position, c = new Float32Array(p.count * 3);
  g.computeBoundingBox();
  const { min, max } = g.boundingBox, h = max.y - min.y || 1, side = groups.find((q) => q.materialIndex === 1);
  low.set(color); high.set(tip);
  for (let i = 0; i < p.count; i++) {
    if (side && i >= side.start && i < side.start + side.count) col.set(edge); else col.copy(low).lerp(high, (p.getY(i) - min.y) / h);
    col.toArray(c, i * 3);
  }
  const out = new THREE.BufferGeometry();
  for (const k of ['position', 'normal', 'uv']) out.setAttribute(k, g.attributes[k]);
  out.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return out;
}

// A cut-out standing upright and facing the player. `d` is the thickness of the card.
export function cut(pts, color, { d = 0.09, tip, edge = EDGE, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1, holes = [] } = {}) {
  const shape = pts instanceof THREE.Shape ? pts : shapeOf(pts);
  for (const h of holes) shape.holes.push(new THREE.Path(h.map((p) => new THREE.Vector2(...p))));
  const g = tint(new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false, curveSegments: 10 }), color, { tip, edge });
  return place(g, { x, y, z, rx, ry, rz, s });
}
export function place(g, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1 }) {
  if (s !== 1) g.scale(s, s, s);
  if (rz) g.rotateZ(rz); if (rx) g.rotateX(rx); if (ry) g.rotateY(ry);
  return g.translate(x, y, z);
}
export const solid = (geo, color, o = {}) => place(tint(geo, color, o), o);
export const merge = (list) => mergeGeometries(list);

// Pleated paper cone, like a folded party hat: `n` sharp folds.
export function pleat(r, h, n = 11, deep = 0.72) {
  const p = [], at = (i) => { const a = (i / (n * 2)) * Math.PI * 2, q = i % 2 ? r * deep : r; return [Math.cos(a) * q, i % 2 ? h * 0.1 : 0, Math.sin(a) * q]; };
  for (let i = 0; i < n * 2; i++) p.push(0, h, 0, ...at(i + 1), ...at(i));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((p.length / 3) * 2), 2)); g.computeVertexNormals();
  return g;
}

// ---- Outlines ---------------------------------------------------------------
const both = (half) => [...half, ...half.slice().reverse().filter(([x]) => x > 0).map(([x, y]) => [-x, y])];
export const pine = (w, h, tiers = 4) => {
  const o = [[w * 0.07, 0], [w * 0.07, h * 0.14]];
  for (let i = 0; i < tiers; i++) { const u = i / tiers, r = (1 - u * 0.82) * w * 0.5, y = h * (0.12 + u * 0.8); o.push([r, y], [r * 0.52, y + (h * 0.84) / tiers]); }
  return both([...o, [0, h]]);
};
export const starShape = (r, k = 0.42, n = 5) => Array.from({ length: n * 2 }, (_, i) => { const a = (i / (n * 2)) * Math.PI * 2 + Math.PI / 2, q = i % 2 ? r * k : r; return [Math.cos(a) * q, Math.sin(a) * q]; });
export const disc = (r, n = 32) => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * Math.PI * 2) * r, Math.sin((i / n) * Math.PI * 2) * r]);
export const tower = (w, h, roof) => both([[w / 2, 0], [w / 2, h * 0.94], [w * 0.62, h * 0.94], [w * 0.62, h], ...(roof ? [[w * 0.66, h], [0, h + roof]] : [[w * 0.62, h * 1.08], [w * 0.36, h * 1.08], [w * 0.36, h], [w * 0.14, h], [w * 0.14, h * 1.08], [0, h * 1.08]])]);
export const wallTop = (w, h, n) => { const o = [[-w / 2, 0], [w / 2, 0]], s = w / (n * 2 - 1); for (let i = n * 2 - 2; i >= 0; i--) { const y = i % 2 ? h * 0.82 : h, x = -w / 2 + i * s; o.push([x + s, y], [x, y]); } return o; };
// Rolling edge along the top, flat along the bottom.
export const hills = (w, h, seed, rough = 0.3, n = 40) => { const o = [[w / 2, -2], [-w / 2, -2]]; for (let i = 0; i <= n; i++) { const x = -w / 2 + (w * i) / n, u = (i / n) * 6.28; o.push([x, h * (1 - rough + rough * (Math.sin(u * 1.7 + seed) * 0.55 + Math.sin(u * 3.9 + seed * 2.3) * 0.3 + Math.sin(u * 8.3 + seed * 5) * 0.15))]); } return o; };
export const cloud = (s = 1) => { const p = new THREE.Shape(); p.moveTo(-2 * s, 0); p.bezierCurveTo(-2.7 * s, 0.1 * s, -2.6 * s, 1.0 * s, -1.7 * s, 0.9 * s); p.bezierCurveTo(-1.6 * s, 1.8 * s, -0.3 * s, 1.9 * s, -0.1 * s, 1.3 * s); p.bezierCurveTo(0.4 * s, 1.9 * s, 1.5 * s, 1.6 * s, 1.4 * s, 0.9 * s); p.bezierCurveTo(2.4 * s, 1.0 * s, 2.5 * s, 0.1 * s, 1.9 * s, 0); p.closePath(); return p; };
export const flame = (w, h) => { const p = new THREE.Shape(); p.moveTo(-w * 0.35, 0); p.bezierCurveTo(-w * 0.75, h * 0.35, -w * 0.1, h * 0.45, -w * 0.15, h); p.bezierCurveTo(w * 0.15, h * 0.8, w * 0.2, h * 0.65, w * 0.18, h * 0.5); p.bezierCurveTo(w * 0.45, h * 0.6, w * 0.7, h * 0.3, w * 0.35, 0); p.closePath(); return p; };
