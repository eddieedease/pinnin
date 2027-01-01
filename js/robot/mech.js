// Machinery built from tapered armour blocks with thin panel lines, like a model kit.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { shapeOf } from '../scene.js';

// A block that gets narrower towards the top (tx, tz) and can lean (ox, oz).
export function block(w, h, d, { tx = 1, tz = 1, ox = 0, oz = 0 } = {}) {
  const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { p.setX(i, p.getX(i) * tx + ox); p.setZ(i, p.getZ(i) * tz + oz); }
  g.computeVertexNormals(); return g;
}
// An armour plate cut from a flat outline, facing the player.
export const slab = (pts, d) => new THREE.ExtrudeGeometry(shapeOf(pts), { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2);
export const tube = (r, h, n = 20, r2 = r) => new THREE.CylinderGeometry(r2, r, h, n).toNonIndexed();

// Collects parts per material and merges them, with their edges drawn as panel lines.
export class Kit {
  constructor(view, lines) { this.view = view; this.lines = lines; this.bags = new Map(); this.edges = []; }
  put(mat, g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, edge = true) {
    if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); if (ry) g.rotateY(ry); g.translate(x, y, z);
    if (!this.bags.has(mat)) this.bags.set(mat, []); this.bags.get(mat).push(g.index ? g.toNonIndexed() : g);
    if (edge && this.lines) this.edges.push(new THREE.EdgesGeometry(g, 35)); return this;
  }
  both(mat, make, x, y, z, rx = 0, ry = 0, rz = 0, edge = true) { for (const s of [-1, 1]) this.put(mat, make(s), s * x, y, z, rx, s * ry, s * rz, edge); return this; }
  done(parent, cast = true) {
    for (const [mat, list] of this.bags) this.view.add(mergeGeometries(list), mat, { cast, receive: true, parent });
    if (this.edges.length) parent.add(new THREE.LineSegments(mergeGeometries(this.edges), this.lines));
  }
}
