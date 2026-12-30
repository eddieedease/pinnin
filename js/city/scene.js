// Halo City: the look. White towers, blue glass and gardens on a platform high above the rest of town.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Scene, V, UP, sweep, circle, box, shapeOf } from '../scene.js';
import { COLORS as C, HALO, TOWER, STOPS } from './layout.js';
import { DISTRICTS } from './rules.js';
import { rng } from '../canvas.js';
import { playfieldArt, haloArt, facadeArt, rampArt, plateArt, capArt, panelArt, groundArt, sparkArt, scoreArt } from './art.js';

const GROUND = -46, BLOCK = 14;
// Colours by day and on festival night: sun, sky, bounce, background.
const DAY = [0xfff3dd, 0xe6f4ff, 0xc3d3d8, 0xcdeaf8].map((c) => new THREE.Color(c)), NIGHT = [0x9db8ff, 0x5a74c8, 0x2a2f62, 0x0b1430].map((c) => new THREE.Color(c));
// Where each district's tower rises, on the borders of the table.
const PLOTS = { homes: [-13.2, 13.5], energy: [-13.3, 24], transit: [14.8, 12], parks: [14.8, 21.5], port: [14.9, 31.5] };
export const TINT = { homes: C.orange, transit: C.sky, energy: C.sun, parks: C.lime, port: C.violet };
const FLOOR = 2.7;

export class CityScene extends Scene {
  constructor(renderer, table, physics) {
    super(renderer, table, physics, {
      exposure: 0.92, toneMapping: THREE.NeutralToneMapping, background: 0xcdeaf8, fog: [0xcdeaf8, 90, 330], bloom: 0.03,
      film: { vignette: 0.22, grain: 0.015, fringe: 0 }, hemi: [0.62, 0.62, 1.15],
    });
    this.levels = [0, 0, 0, 0, 0]; this.night = false; this.stop = 0; this.dark = 0; this.tall = 15;
  }

  popupArt(label, tier) { return scoreArt(label, [0x0c7f9c, 0x0a9c84, C.orange][tier]); }

  buildSteps() {
    return [
      () => this.buildMaterials(),
      () => { this.buildEnvironment(); this.buildLighting(); },
      () => { this.buildCabinet(); this.buildPlunger(C.orange); this.buildHalo(); },
      () => { this.buildWalls(); for (const id of ['helix', 'bridge']) this.buildRamp(this.table.rails[id]); this.buildWire(this.table.rails.garden, 26); },
      () => { this.buildElevator(); this.buildTrain(); this.buildToys(); this.buildInserts(); this.buildFlippers(this.mat(C.ink), this.mat(C.orange, { roughness: 0.3 })); },
      () => { this.buildBorders(); this.buildDistricts(); this.buildLandmark(); },
      () => { const from = this.scene.children.length; this.buildSurroundings(); this.scenery = this.scene.children.slice(from); this.buildFireworks(); this.buildBolts(); },
    ];
  }

  // Lamps on this bright table are clearly darker while they are off.
  lamp(id, color, extra = {}) { const m = super.lamp(id, color, extra); m.color.multiplyScalar(extra.map ? 0.72 : 0.3); return m; }

  mat(color, o = {}) { return new THREE.MeshStandardMaterial({ color, roughness: 0.45, side: THREE.DoubleSide, ...o }); }

  buildMaterials() {
    this.paint = Object.fromEntries(Object.entries(C).map(([k, v]) => [k, this.mat(v)]));
    this.steel = new THREE.MeshStandardMaterial({ color: 0xa3b9c6, metalness: 1, roughness: 0.2 });
    this.rubber = this.mat(C.white, { roughness: 0.7 });
    this.glass = this.mat(0xbfe8f5, { transparent: true, opacity: 0.32, roughness: 0.08, depthWrite: false });
    this.nights = [];   // materials that light up after dark
    const front = (seed, glass) => { const a = facadeArt(seed, glass), m = this.mat(0xffffff, { map: a.map, emissive: 0xffffff, emissiveMap: a.night, emissiveIntensity: 0, roughness: 0.22, metalness: 0.1 }); this.nights.push([m, 1.1]); return m; };
    this.fronts = [front(3), front(8, '#7fc4dd'), front(15, '#a9e0d6')];
    this.leaves = this.mat(0x6aa552, { roughness: 0.95 });
  }

  buildEnvironment() {
    // What chrome and glass reflect: a bright, soft sky with two long windows of light.
    const env = new THREE.Scene(), g = new THREE.SphereGeometry(20, 32, 24), p = g.attributes.position, col = [];
    const stops = [[-1, 0x7d93a0], [-0.1, 0xb9cbd4], [0, 0xffffff], [0.2, 0xd2ebf6], [0.6, 0x7fbbe0], [1, 0x3f86c4]].map(([a, c]) => [a, new THREE.Color(c)]);
    for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 20, k = Math.max(1, stops.findIndex(([a]) => a >= y)), [a, ca] = stops[k - 1], [b, cb] = stops[k], c = ca.clone().lerp(cb, Math.min(1, Math.max(0, (y - a) / (b - a)))); col.push(c.r, c.g, c.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); env.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
    for (const [x, y, z, w, h, l] of [[-10, 13, -4, 3, 12, 14], [11, 12, 2, 2, 12, 9]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.3, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(l, l, l) })); m.position.set(x, y, z); env.add(m); }
    // A dark skyline all around, so chrome has something to hold on to.
    for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283, m = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3 + (i * 37 % 11) * 0.6, 1), new THREE.MeshBasicMaterial({ color: i % 3 ? 0x5d7f92 : 0x1d4355 })); m.position.set(Math.cos(a) * 17, 0.4, Math.sin(a) * 17); m.lookAt(0, 0, 0); env.add(m); }
    const pm = new THREE.PMREMGenerator(this.renderer); this.scene.environment = pm.fromScene(env, 0.01).texture; this.scene.environmentIntensity = 0.36; pm.dispose();
  }

  buildLighting() {
    this.hemi = new THREE.HemisphereLight(0xe6f4ff, 0xc3d3d8, 1); this.scene.add(this.hemi);
    const key = this.key = new THREE.SpotLight(0xfff6e6, 7000, 0, 0.56, 0.35, 2); key.position.copy(V(-24, 6, 60)); key.target.position.copy(V(1, 23, 0));
    key.castShadow = true; key.shadow.camera.near = 30; key.shadow.camera.far = 110; key.shadow.bias = -0.0006; key.shadow.normalBias = 0.03; this.scene.add(key, key.target);
    this.sun = new THREE.DirectionalLight(0xfff6e6, 1.15); this.sun.position.set(-40, 60, 30); this.scene.add(this.sun);
  }

  // ---- Parts of buildings, gathered by material and merged at the end -------
  gather() {
    const bags = new Map(), put = (mat, g) => { if (!bags.has(mat)) bags.set(mat, []); bags.get(mat).push(g.index ? g.toNonIndexed() : g); };
    return { put, done: (parent = this.scene, cast = true) => { for (const [mat, list] of bags) this.add(mergeGeometries(list), mat, { cast, receive: true, parent }); } };
  }

  // A tower at x, y from height z: 'slab', 'round', 'twist', 'steps' or 'sail'.
  tower(put, kind, x, y, w, d, h, { front = this.fronts[0], z = 0, green = true } = {}) {
    const at = (g, lift, turn = 0, dx = 0, dz = 0) => g.rotateY(turn).translate(x + dx, z + lift, -y + dz), white = this.paint.white;
    const roof = (rw, rd, top, turn = 0) => { put(white, at(box(rw + 0.14, 0.14, rd + 0.14), top + 0.07, turn)); if (green) put(this.leaves, at(box(rw * 0.7, 0.12, rd * 0.7), top + 0.18, turn)); };
    if (kind === 'slab') {
      put(front, at(box(w, h, d), h / 2)); for (const s of [-1, 1]) put(white, at(box(0.12, h + 0.3, d + 0.12), h / 2 + 0.15, 0, (s * w) / 2)); roof(w - 0.1, d, h);
    } else if (kind === 'round') {
      const c = new THREE.CylinderGeometry(w / 2, w / 2, h, 28, 1), uv = c.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w * 3.14, uv.getY(i) * h);
      put(front, at(c, h / 2)); for (let k = 1; k <= h / 1.1; k++) put(white, at(new THREE.CylinderGeometry(w / 2 + 0.1, w / 2 + 0.1, 0.09, 28), k * 1.1)); put(white, at(new THREE.CylinderGeometry(w * 0.36, w / 2 + 0.1, 0.35, 28), h + 0.17));
      if (green) put(this.leaves, at(new THREE.SphereGeometry(w * 0.3, 14, 8, 0, 7, 0, 1.57), h + 0.3));
    } else if (kind === 'twist') {
      const n = Math.max(3, Math.round(h / 0.5)); for (let k = 0; k < n; k++) { const t = (k / n) * 1.5, s = 1 - (k / n) * 0.25; put(front, at(box(w * s, h / n - 0.08, d * s), ((k + 0.5) * h) / n, t)); put(white, at(box(w * s + 0.12, 0.08, d * s + 0.12), ((k + 1) * h) / n, t)); }
    } else if (kind === 'steps') {
      const n = 4; for (let k = 0; k < n; k++) { const s = 1 - k * 0.2, hh = h / n; put(front, at(box(w * s, hh, d * s), (k + 0.5) * hh)); put(white, at(box(w * s + 0.12, 0.1, d * s + 0.12), (k + 1) * hh)); put(this.leaves, at(box(w * s, 0.1, d * s), (k + 1) * hh + 0.08)); }
    } else {
      // A sail: one straight side, one long curve.
      const pts = [[-w / 2, 0], [w / 2, 0]]; for (let k = 1; k <= 12; k++) { const u = k / 12; pts.push([w / 2 - w * 0.95 * u * u, h * u]); } pts.push([-w / 2, h]);
      put(front, at(new THREE.ExtrudeGeometry(shapeOf(pts), { depth: d, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -d / 2), 0)); put(white, at(box(0.14, h + 0.8, 0.14), h / 2 + 0.4, 0, -w / 2)); for (const s of [-1, 1]) put(white, at(new THREE.ExtrudeGeometry(shapeOf([...pts.slice(1), ...pts.slice(1).reverse().map(([a, b]) => [a - 0.16, b])]), { depth: 0.06, bevelEnabled: false }), 0, 0, 0, s * (d / 2 + 0.03)));
    }
  }

  buildCabinet() {
    const { left, right, bottom, top } = this.table.bounds, w = right - left, h = top - bottom, cx = (left + right) / 2;
    this.pf = this.add(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: playfieldArt(this.table.bounds), roughness: 0.5 }), { receive: true }); this.pf.rotation.x = -Math.PI / 2; this.pf.position.copy(V(cx, (top + bottom) / 2, 0));
    // The platform the whole district stands on, with gardens along the edge.
    const deck = (inset, depth, z, mat) => { const s = shapeOf([[-17 + inset, -1.6], [18.6 - inset, -1.6], [18.6 - inset, 49], [15, 52.5 - inset], [-13.4, 52.5 - inset], [-17 + inset, 49]]); s.holes.push(new THREE.Path([[left, bottom], [right, bottom], [right, top], [left, top]].map((p) => new THREE.Vector2(...p)))); const m = this.add(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }), mat, { receive: true }); m.rotation.x = -Math.PI / 2; m.position.y = z; return m; };
    deck(0, 0.5, -0.45, this.paint.white); deck(0.5, 0.08, 0.06, this.leaves); deck(0.8, 1.8, -2.3, this.paint.mist);
    const under = this.add(new THREE.BoxGeometry(w, 0.4, h), this.paint.slate); under.position.copy(V(cx, 22, -0.4));
    const glow = this.add(sweep([[-17.05, -1.65], [18.65, -1.65], [18.65, 49], [15, 52.55], [-13.4, 52.55], [-17.05, 49], [-17.05, -1.65]].map(([x, y]) => V(x, y, -0.2)), circle(0.13, 6)), this.lamp('edge', C.jade)); glow.castShadow = false;
    // Lower corners: two quiet squares.
    for (const s of [-1, 1]) {
      const m = this.add(new THREE.ExtrudeGeometry(shapeOf([[s * 10, 0.1], [s * 10, 8.3], [s * 2.45, 2.5], [s * 2.45, 0.1]]), { depth: 0.7, bevelEnabled: false }), this.paint.white, { receive: true, cast: true }); m.rotation.x = -Math.PI / 2;
      const lawn = this.add(new THREE.ShapeGeometry(shapeOf([[s * 9.7, 0.3], [s * 9.7, 7.6], [s * 3.4, 2.8], [s * 3.4, 0.3]])), this.leaves, { receive: true }); lawn.rotation.x = -Math.PI / 2; lawn.position.y = 0.72;
      const card = this.add(new THREE.PlaneGeometry(4.8, 1.2), this.mat(0xffffff, { map: plateArt(s < 0 ? 'POPULATION: RISING' : 'MIND THE TRAIN', { h: 128 }) }), { receive: true }); card.rotation.x = -Math.PI / 2; card.position.copy(V(s * 6.9, 1.5, 0.75));
      for (let i = 0; i < 7; i++) this.tree(s * (4.6 + i * 0.78), 2.9 + i * 0.56, 0.7, 0.32 + (i % 3) * 0.06);
    }
  }

  // Round street trees, all in one instanced mesh.
  tree(x, y, z, r) { (this.trees ||= []).push([x, y, z, r]); }
  growTrees() {
    const n = this.trees.length, o = new THREE.Object3D(), col = new THREE.Color(), crown = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), this.mat(0xffffff, { roughness: 0.95 }), n), stem = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.15, 1, 6), this.paint.slate, n);
    this.trees.forEach(([x, y, z, r], i) => { o.position.copy(V(x, y, z + r * 1.7)); o.scale.set(r, r * 1.1, r); o.updateMatrix(); crown.setMatrixAt(i, o.matrix); crown.setColorAt(i, col.set([0x5f9f45, 0x7cb84f, 0x4a8f55, 0x93c95d][i % 4])); o.position.copy(V(x, y, z + r * 0.5)); o.scale.setScalar(r * 1.2); o.updateMatrix(); stem.setMatrixAt(i, o.matrix); });
    crown.castShadow = crown.receiveShadow = true; this.scene.add(crown, stem);
  }

  // ---- The Halo -------------------------------------------------------------
  buildHalo() {
    this.halo = new THREE.Group(); this.halo.position.copy(V(HALO.x, HALO.y, 0)); this.scene.add(this.halo);
    const disc = this.add(new THREE.CircleGeometry(HALO.r, 72), this.mat(0xffffff, { map: haloArt(), roughness: 0.4 }), { parent: this.halo, receive: true }); disc.rotation.x = -Math.PI / 2; disc.position.y = 0.03;
    const rim = this.add(new THREE.RingGeometry(HALO.r + 0.03, HALO.r + 0.24, 96), this.lamp('halo', C.jade)); rim.rotation.x = -Math.PI / 2; rim.position.copy(V(HALO.x, HALO.y, 0.04));
    // Three pavilions ride on it.
    this.kiosks = this.physics.movers.map((m, i) => {
      const g = new THREE.Group(), tint = [C.orange, C.sky, C.lime][i]; this.scene.add(g);
      this.add(new THREE.CylinderGeometry(m.r * 0.86, m.r * 0.86, 1.1, 24), this.fronts[i], { parent: g, cast: true }).position.y = 0.55;
      for (const z of [0.05, 0.55, 1.1]) this.add(new THREE.CylinderGeometry(m.r, m.r, 0.1, 24), this.paint.white, { parent: g, cast: true }).position.y = z;
      this.add(new THREE.SphereGeometry(m.r * 0.8, 20, 10, 0, 7, 0, 1.57), this.mat(tint, { roughness: 0.25 }), { parent: g, cast: true }).position.y = 1.14;
      this.add(new THREE.CylinderGeometry(0.025, 0.025, 0.7, 6), this.steel, { parent: g }).position.y = 1.8; return { m, g, sink: 0 };
    });
  }

  buildWalls() {
    const plates = {}, tops = [];
    for (const w of this.table.walls) {
      const pts = w.pts.map(([x, y]) => V(x, y, 0));
      (plates[w.color] ||= []).push(sweep(pts, [[-w.r, 0], [-w.r, 0], [w.r, 0], [w.r, 0], [w.r, w.h], [w.r, w.h], [-w.r, w.h], [-w.r, w.h]], { caps: true }));
      tops.push(sweep(pts, circle(w.r * 1.25, 8, 0, w.h), { caps: true }));
    }
    for (const [k, list] of Object.entries(plates)) this.add(mergeGeometries(list), this.paint[k], { cast: true, receive: true });
    this.add(mergeGeometries(tops), this.rubber, { cast: true });
    this.add(mergeGeometries(this.table.gates.map((g) => sweep(g.pts.map(([x, y]) => V(x, y, 1.35)), circle(0.05, 6)))), this.steel);
    // Low buildings fill the closed blocks behind the shots.
    const { put, done } = this.gather();
    for (const [kind, x, y, w, d, h, f] of [['slab', -2.25, 28.3, 0.9, 1.5, 1.5, 1], ['round', -2.2, 30.9, 1.1, 1.1, 2.3, 0], ['steps', 2.75, 28.9, 1.3, 1.6, 2.0, 2], ['round', 3.3, 31.2, 1.1, 1.1, 1.5, 0], ['slab', 1.4, 31.4, 1.5, 0.9, 1.9, 1], ['twist', 7.2, 28.2, 0.8, 0.8, 3.0, 0], ['slab', 7.1, 30.2, 0.8, 1.2, 1.3, 2]]) this.tower(put, kind, x, y, w, d, h, { front: this.fronts[f] });
    done(); for (const [x, y] of [[-7.3, 27.2], [-7.1, 28.1], [6.9, 26.6], [2.2, 26.9], [-1.95, 26.9], [2.4, 32.3], [-0.6, 31.2], [-3.4, 32.0]]) this.tree(x, y, 0, 0.36);
  }

  hoop(s, r, base, u = 0.7) {
    const q = V(...r.at(s)), t = V(...r.tangent(s)); let f = t; for (let k = s; Math.abs(f.y) > 0.95 && k > base; k -= r.ds) f = V(...r.tangent(k)); if (Math.abs(f.y) > 0.95) f = V(...r.tangent(s + 6));
    const side = new THREE.Vector3().crossVectors(f, UP).normalize(), up = new THREE.Vector3().crossVectors(side, t).normalize(), pts = [];
    for (let k = 0; k <= 10; k++) { const a = Math.PI + 0.1 + ((Math.PI - 0.2) * k) / 10; pts.push(q.clone().addScaledVector(side, u * Math.cos(a)).addScaledVector(up, 0.66 + u * Math.sin(a))); }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.055, 6);
  }
  buildWire(r, from, to = r.n) {
    const pts = [], parts = []; for (let i = from; i < to; i += 3) pts.push(V(...r.pts[i])); pts.push(V(...r.pts[to]));
    for (const [u, v] of [[-0.38, 0.03], [0.38, 0.03], [-0.68, 0.62], [0.68, 0.62]]) parts.push(sweep(pts, circle(0.06, 8, u, v), { caps: true }));
    for (let s = from * r.ds; s < to * r.ds; s += 2.6) parts.push(this.hoop(s, r, from * r.ds)); parts.push(this.hoop(to * r.ds - 0.02, r, from * r.ds));
    this.add(mergeGeometries(parts.map((g) => g.toNonIndexed())), this.steel, { cast: true });
  }

  buildRamp(r) {
    const split = Math.round(r.nearest(r.points[r.rampPoints - 1]) / r.ds), w = r.width, tint = r.id === 'helix' ? C.orange : C.sky, pts = []; for (let i = 0; i < split; i += 3) pts.push(V(...r.pts[i])); pts.push(V(...r.pts[split]));
    // Arrows on the way up, a plain road once it starts to wind.
    const bend = r.id === 'helix' ? Math.round(pts.length * 0.27) : pts.length - 1, road = [[-w, 0], [w, 0]], art = (o) => this.mat(0xffffff, { map: rampArt(tint, o), roughness: 0.4 });
    this.add(sweep(pts.slice(0, bend + 1), road, { closed: false }), art(), { cast: true, receive: true });
    if (bend < pts.length - 1) this.add(sweep(pts.slice(bend), road, { closed: false }), art(true), { cast: true, receive: true });
    this.add(sweep(pts, [[-w, -0.12], [w, -0.12]], { closed: false }), this.paint.white, { cast: true });
    this.add(mergeGeometries([-w, w].map((u) => sweep(pts, [[u, -0.12], [u, 0.75]], { closed: false }))), this.glass).renderOrder = 4;
    this.add(mergeGeometries([-w, w].map((u) => sweep(pts, circle(0.075, 8, u, 0.78), { caps: true }))), this.paint[r.id === 'helix' ? 'orange' : 'sky'], { cast: true });
    this.add(mergeGeometries([-w, w].map((u) => sweep(pts, circle(0.07, 6, u, -0.1), { caps: true }))), this.paint.white);
    this.buildWire(r, split);
    if (r.id !== 'helix') return;
    // The apartment tower inside the spiral.
    const { put, done } = this.gather(); this.tower(put, 'round', -6, 30.4, 1.45, 1.45, 7.6, { front: this.fronts[2] }); done();
  }

  // ---- Elevator tower -------------------------------------------------------
  buildElevator() {
    const [x, y] = TOWER, cy = y + 0.35, H = 8.6, g = this.gather(), ring = (z, r, t) => new THREE.TorusGeometry(r, t, 10, 40).rotateX(Math.PI / 2).translate(x, z, -cy);
    const hole = this.add(new THREE.CircleGeometry(1.0, 36), new THREE.MeshBasicMaterial({ color: 0x10303f })); hole.rotation.x = -Math.PI / 2; hole.position.copy(V(x, y, 0.02));
    for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283 + 0.52; if (Math.sin(a) > 0.9) continue; g.put(this.paint.white, new THREE.CylinderGeometry(0.07, 0.07, H, 8).translate(x + Math.cos(a) * 1.22, H / 2, -cy + Math.sin(a) * 1.22)); }
    for (let z = 2; z < H; z += 1.1) g.put(this.paint.white, ring(z, 1.22, 0.035));
    g.put(this.paint.white, new THREE.CylinderGeometry(1.7, 1.25, 0.4, 40).translate(x, H + 0.1, -cy)); g.put(this.leaves, new THREE.CylinderGeometry(1.5, 1.5, 0.12, 40).translate(x, H + 0.34, -cy)); g.put(this.steel, new THREE.CylinderGeometry(0.03, 0.07, 2.4, 8).translate(x, H + 1.5, -cy)); g.done();
    this.add(new THREE.CylinderGeometry(1.2, 1.2, H - 1.9, 40, 1, true).translate(x, 1.9 + (H - 1.9) / 2, -cy), this.glass).renderOrder = 6;
    // One light ring and number per floor, stepping up the front.
    STOPS.forEach((z, i) => {
      const lit = this.lamp('stop' + i, [C.lime, C.jade, C.orange][i]); this.add(ring(Math.max(1.9, z + 0.2), 1.27, 0.1), lit);
      const n = this.add(new THREE.PlaneGeometry(1.9, 0.62), this.lamp('stopName' + i, 0xffffff, { map: plateArt(['PLAZA', 'GARDEN', 'TRAIN'][i], { w: 392, h: 128, bg: ['#7fae2c', '#0f9c83', '#ff6b35'][i], ink: '#ffffff' }) })); n.position.set(x, Math.max(1.55, z + 0.75), -cy + 1.36); n.rotation.x = -0.35;
    });
    this.cabin = new THREE.Group(); this.scene.add(this.cabin); this.cabin.position.set(x, 0, -cy + 0.3);
    for (const z of [-0.06, 1.3]) this.add(new THREE.CylinderGeometry(0.85, 0.85, 0.1, 30), this.paint.white, { parent: this.cabin, cast: true }).position.y = z;
    this.add(new THREE.CylinderGeometry(0.82, 0.82, 1.3, 30, 1, true), this.glass, { parent: this.cabin }).position.y = 0.62; this.cabinZ = 0;
  }

  // ---- Skytrain -------------------------------------------------------------
  buildTrain() {
    const r = this.table.rails.train, from = r.pts.findIndex((p, i) => i > 20 && p[2] > 7.05), pts = []; for (let i = from; i <= r.n; i += 3) pts.push(V(...r.pts[i]));
    this.add(sweep(pts, [[-0.2, -0.5], [0.2, -0.5], [0.34, -0.1], [-0.34, -0.1]], { caps: true }), this.paint.white, { cast: true, receive: true });
    this.add(mergeGeometries([-0.36, 0.36].map((u) => sweep(pts, circle(0.05, 6, u, -0.1)))), this.lamp('track', C.jade));
    const legs = []; for (const s of [16, 21, 26.5, 32, 38, 44, 51]) { if (s > r.length - 6) continue; const [x, y, z] = r.at(s), out = 1; legs.push(new THREE.CylinderGeometry(0.13, 0.2, z - 0.4, 10).translate(x, (z - 0.4) / 2, -y)); legs.push(new THREE.CylinderGeometry(0.42, 0.13, 0.5, 10).translate(x, z - 0.6, -y)); void out; }
    this.add(mergeGeometries(legs), this.paint.white, { cast: true });
    // Glass carriages. The ball rides in the first one.
    const L = 1.9, body = new THREE.CapsuleGeometry(0.66, L - 1.1, 8, 20).rotateX(Math.PI / 2);
    this.cars = [0, 1, 2].map((i) => {
      const g = new THREE.Group(); this.scene.add(g);
      this.add(body, i ? this.mat(0xffffff, { roughness: 0.25 }) : this.glass, { parent: g, cast: i > 0 }).position.y = 0.6;
      this.add(box(1.0, 0.18, L - 0.3), this.paint.white, { parent: g, cast: true }).position.y = 0.02;
      if (i) { this.add(box(1.36, 0.34, L - 1.0), this.paint.ink, { parent: g }).position.y = 0.78; } this.add(box(1.4, 0.09, L - 0.9), this.paint.orange, { parent: g }).position.y = 0.45; return g;
    });
    this.dock = from * r.ds + 5.4; this.trainS = this.dock;
  }
  moveTrain(dt) {
    const r = this.table.rails.train, b = this.physics.balls.find((q) => q.rail === r);
    if (b) this.trainS = Math.max(this.dock - 5.4, b.s); else this.trainS += Math.max(-26 * dt, Math.min(8 * dt, this.dock - this.trainS));
    this.cars.forEach((g, i) => { const s = this.trainS - i * 1.95; g.visible = s > this.dock - 5.6; const p = V(...r.at(s)), t = V(...r.tangent(s)); g.position.copy(p); g.lookAt(p.add(t)); });
  }

  buildToys() {
    const T = this.table;
    // Landing pads for bumpers, with a drone hovering over each.
    this.drones = T.bumpers.map((b, i) => {
      const tint = [C.orange, C.jade, C.sky][i], g = new THREE.Group(); g.position.copy(V(b.x, b.y, 0)); this.scene.add(g);
      this.add(new THREE.CylinderGeometry(b.r * 0.92, b.r, 0.95, 36), this.paint.white, { parent: g, cast: true, receive: true }).position.y = 0.47;
      const ring = this.add(new THREE.TorusGeometry(b.r * 0.97, 0.12, 10, 40), this.lamp(b.id, tint), { parent: g }); ring.rotation.x = Math.PI / 2; ring.position.y = 0.75; this.bumperRings[b.id] = { ring, t: 0 };
      const top = this.add(new THREE.CircleGeometry(b.r * 0.86, 36), this.mat(0xffffff, { map: capArt('H', tint) }), { parent: g, receive: true }); top.rotation.x = -Math.PI / 2; top.position.y = 0.97;
      const d = this.flyer(tint, 0.62); g.add(d); d.position.y = 1.5; return d;
    });
    const plate = (t, map, h = 1.15, color = 0xffffff) => {
      const dx = t.b[0] - t.a[0], dy = t.b[1] - t.a[1], face = this.lamp(t.id, color, { map, roughness: 0.3 }), m = this.add(new THREE.BoxGeometry(Math.hypot(dx, dy) - 0.06, h, 0.2), [this.rubber, this.rubber, this.rubber, this.rubber, face, face], { cast: true });
      m.position.copy(V((t.a[0] + t.b[0]) / 2, (t.a[1] + t.b[1]) / 2, h / 2 + 0.04)); m.rotation.y = Math.atan2(dy, dx); return m;
    };
    const panel = panelArt(); for (const t of T.targets) if (t.id.startsWith('solar')) plate(t, panel, 1.15, 0x9fd0ff); else plate(t, capArt(t.letter, C.sun, '#10303f'), 1.2);
    for (const s of T.slings) {
      const m = this.add(new THREE.ExtrudeGeometry(shapeOf([s.a, s.b, s.c]), { depth: 0.14, bevelEnabled: false }), this.paint.white, { cast: true, receive: true }); m.rotation.x = -Math.PI / 2; m.position.y = 0.9;
      const c = [0, 1].map((k) => (s.a[k] + s.b[k] + s.c[k]) / 3), lawn = this.add(new THREE.ShapeGeometry(shapeOf([s.a, s.b, s.c].map((p) => p.map((v, k) => c[k] + (v - c[k]) * 0.72)))), this.leaves, { receive: true }); lawn.rotation.x = -Math.PI / 2; lawn.position.y = 1.05;
      for (const q of [s.a, s.b, s.c]) this.bolt(...q, 1.1, 0.18); this.add(sweep([V(...s.a, 0.5), V(...s.b, 0.5)], circle(0.15)), this.lamp(s.id, C.jade), { cast: true });
      this.tree(c[0], c[1], 1.02, 0.3); this.tree(c[0] * 1.06, c[1] + 0.9, 1.02, 0.24);
    }
  }

  // Small hover car.
  flyer(tint, k = 1) {
    const g = new THREE.Group(), q = new THREE.Group(); g.add(q); q.scale.setScalar(k);
    const body = this.add(new THREE.CapsuleGeometry(0.42, 1.0, 6, 16).rotateZ(Math.PI / 2).scale(1, 0.55, 1), this.mat(tint, { roughness: 0.25 }), { parent: q, cast: true }); body.position.y = 0.1;
    this.add(new THREE.SphereGeometry(0.36, 16, 10).scale(1.3, 0.75, 0.9), this.paint.ink, { parent: q }).position.set(0.08, 0.3, 0); for (const s of [-1, 1]) this.add(box(0.5, 0.06, 0.34), this.paint.white, { parent: q }).position.set(-0.35, 0.12, s * 0.5); return g;
  }

  buildInserts() {
    const flat = (geo, id, color, x, y, rot = 0, extra) => { const m = this.add(geo, this.lamp(id, color, extra), { receive: true }); m.rotation.set(-Math.PI / 2, 0, rot); m.position.copy(V(x, y, 0.035)); return m; };
    const arrow = new THREE.ShapeGeometry(shapeOf([[-0.5, -0.55], [0, -0.1], [0.5, -0.55], [0.5, 0.05], [0, 0.6], [-0.5, 0.05]]));
    for (const [id, color, x, y, rot] of [['shotOrbitL', TINT.port, -8.6, 19.4, 0.16], ['shotHelix', TINT.homes, -3.15, 23.2, 0.12], ['shotLift', C.jade, 0.2, 23.4, 0], ['shotBridge', TINT.transit, 3.45, 23.2, -0.12], ['shotOrbitR', TINT.port, 8.2, 22.6, -0.16]]) flat(arrow, id, color, x, y, rot);
    for (const s of this.table.sensors) if (s.kind === 'lane') flat(new THREE.CircleGeometry(0.64, 32), s.id, 0xffffff, s.x, s.y - 0.1, 0, { map: capArt(s.letter, C.jade) }); else if (s.kind !== 'orbit') flat(new THREE.CircleGeometry(0.42, 28), s.id, s.kind === 'outlane' ? C.orange : C.jade, s.x, s.y);
    // Your skyline in lights: five columns of three floors.
    DISTRICTS.forEach((d, i) => { for (let k = 0; k < 3; k++) flat(new THREE.PlaneGeometry(0.72, 0.5), 'floor' + (i * 3 + k), TINT[d.id], (i - 2) * 0.98, 8.55 + k * 0.72); });
    flat(new THREE.CircleGeometry(0.8, 32), 'save', 0xffffff, 0, 3.9, 0, { map: capArt('1UP', C.sky) });
  }

  // ---- Borders: a street of buildings on every side --------------------------
  buildBorders() {
    const { put, done } = this.gather(), r = rng(41), f = this.fronts, T = this.table.bounds;
    // Low front row right against the glass, taller ones behind it. Heights rise towards the back.
    const kinds = ['slab', 'round', 'steps', 'slab', 'twist'], taken = Object.values(PLOTS);
    for (const s of [-1, 1]) {
      const edge = s < 0 ? T.left : T.right;
      for (let y = 1, i = 0; y < 44; i++) { const d = 1.5 + r() * 1.1, h = 1.7 + (y / 44) * 3 + r() * 1.4, w = 1.3 + r() * 0.4; const clear = taken.every(([px, py]) => Math.sign(px) !== s || Math.abs(py - y - d / 2) > 2.3 + d / 2); if (clear && !(s < 0 && y > 14.5 && y < 38 && h > 4.6)) this.tower(put, kinds[i % 4], edge + s * (0.35 + w / 2), y + d / 2, w, d, h, { front: f[i % 3] }); y += d + 0.35; }
      for (let y = 2.4, i = 0; y < 46; i++) { const d = 2.2 + r() * 1.2, h = 4 + (y / 46) * 6 + r() * 2.5; if (taken.every(([px, py]) => Math.sign(px) !== s || Math.abs(py - y - d / 2) > 2.4 + d / 2)) this.tower(put, kinds[(i * 3 + 1) % 5], edge + s * 3.7, y + d / 2, 2.1, d, h, { front: f[(i + 1) % 3] }); else this.tree(edge + s * 5.1, y + d / 2, 0.1, 0.5); y += d + 0.5; }
    }
    // The skyline at the back.
    for (let x = -12.5, i = 0; x < 14.5; i++) { const w = 2 + r() * 1.3, mid = Math.abs(x + w / 2 - 0.8) < 6.4; this.tower(put, ['sail', 'slab', 'twist', 'round', 'steps'][i % 5], x + w / 2, 46 + r() * 0.8, w, 2, mid ? 3.4 + r() * 1.6 : 9 + r() * 4, { front: f[i % 3] }); x += w + 0.45; }
    done();
    for (let i = 0; i < 26; i++) { this.tree(-16.3 + (i % 2) * 0.3, i * 1.9, 0.1, 0.42 + (i % 3) * 0.07); this.tree(17.9 - (i % 2) * 0.3, i * 1.9, 0.1, 0.42 + ((i + 1) % 3) * 0.07); }
    this.growTrees();
  }

  // Five plots with a hologram of the plan; three floors rise on each as the player builds.
  buildDistricts() {
    this.plots = DISTRICTS.map(({ id }) => {
      const [x, y] = PLOTS[id], tint = TINT[id], g = new THREE.Group(); g.position.copy(V(x, y, 0.1)); g.scale.set(1.25, 1.12, 1.25); this.scene.add(g);
      this.add(new THREE.CylinderGeometry(1.85, 1.95, 0.35, 40), this.paint.white, { parent: g, receive: true, cast: true }).position.y = 0.17; const ring = this.add(new THREE.TorusGeometry(1.8, 0.09, 8, 48), this.lamp('plot' + id, tint), { parent: g }); ring.rotation.x = Math.PI / 2; ring.position.y = 0.37;
      const plan = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.9, FLOOR * 3, 1.9, 1, 3, 1)), new THREE.LineBasicMaterial({ color: tint, transparent: true, opacity: 0.4 })); plan.position.y = 0.4 + FLOOR * 1.5; g.add(plan);
      const floors = [0, 1, 2].map((k) => { const p = new THREE.Group(), bag = this.gather(); p.position.y = 0.4 + k * FLOOR; p.visible = false; g.add(p); this.storey(id, k, bag.put); bag.done(p); return { p, up: 0 }; });
      return { id, g, plan, floors };
    });
    this.rotor = new THREE.Group(); const e = this.plots[2]; e.floors[2].p.add(this.rotor); this.rotor.position.y = FLOOR + 1.3;
    for (let i = 0; i < 3; i++) { const b = this.add(box(0.26, 1.7, 0.06), this.paint.white, { parent: this.rotor, cast: true }), a = (i / 3) * 6.283; b.position.set(Math.sin(a) * 0.9, Math.cos(a) * 0.9, 0.2); b.rotation.z = -a; }
    const pad = this.plots[4].floors[2].p, f = this.portCar = this.flyer(C.orange, 0.9); pad.add(f); f.position.y = FLOOR + 1;
  }
  // One floor block of a district tower, FLOOR inches high, around the origin.
  storey(id, k, put) {
    const F = FLOOR, tint = this.paint[{ homes: 'orange', transit: 'sky', energy: 'sun', parks: 'lime', port: 'violet' }[id]], W = this.paint.white, L = this.leaves, f = this.fronts, cyl = (a, b, h, z, n = 32) => new THREE.CylinderGeometry(a, b, h, n).translate(0, z, 0), wrap = (g, w, h) => { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w, uv.getY(i) * h); return g; };
    if (id === 'homes') for (let i = 0; i < 4; i++) { const t = (k * 4 + i) * 0.16, h = F / 4; put(f[2], box(1.9, h - 0.1, 1.9).rotateY(t).translate(0, (i + 0.5) * h, 0)); put(W, box(2.35, 0.1, 2.35).rotateY(t).translate(0, (i + 1) * h - 0.05, 0)); put(i % 2 ? tint : L, box(2.1, 0.14, 0.22).translate(0, 0, 1.02).rotateY(t).translate(0, (i + 1) * h + 0.05, 0)); }
    if (id === 'transit') { put(f[1], wrap(cyl(0.95 - k * 0.12, 1.05 - k * 0.12, F, F / 2), 6, F)); put(W, new THREE.TorusGeometry(1.45 - k * 0.2, 0.2, 10, 40).rotateX(Math.PI / 2).translate(0, F * 0.75, 0)); put(tint, new THREE.TorusGeometry(1.66 - k * 0.2, 0.06, 8, 40).rotateX(Math.PI / 2).translate(0, F * 0.75, 0)); if (k === 2) put(W, new THREE.ConeGeometry(0.6, 1.8, 24).translate(0, F + 0.9, 0)); }
    if (id === 'energy') { put(f[0], box(1.5, F, 1.5).translate(0, F / 2, 0)); put(W, box(1.7, 0.12, 1.7).translate(0, F - 0.06, 0)); const sun = this.panels ||= this.mat(0xffffff, { map: panelArt(), roughness: 0.2, metalness: 0.3 }); for (const s of [-1, 1]) put(sun, new THREE.PlaneGeometry(1.5, 1.7).rotateX(-0.9).translate(0, F * 0.5, 1.15).rotateY(s * 0.9)); if (k === 2) put(W, new THREE.CylinderGeometry(0.06, 0.1, 1.4, 10).translate(0, F + 0.7, 0)); }
    if (id === 'parks') { const w = 1.45 - k * 0.22; put(W, cyl(w, w, 0.2, F - 0.1)); put(L, cyl(w - 0.1, w - 0.1, 0.14, F + 0.03)); put(f[2], wrap(cyl(0.55, 0.55, F - 0.2, F / 2 - 0.1), 3.4, F)); for (let i = 0; i < 6; i++) { const a = i * 1.047 + k; put(i % 2 ? tint : L, new THREE.IcosahedronGeometry(0.34 + (i % 3) * 0.06, 1).translate(Math.cos(a) * (w - 0.35), F + 0.35, Math.sin(a) * (w - 0.35))); } }
    if (id === 'port') { put(W, cyl(0.5, 0.62, F, F / 2)); put(f[1], wrap(cyl(0.95 + k * 0.12, 0.6, 0.7, F * 0.45), 6, 0.7)); if (k === 2) { put(W, cyl(1.65, 1.2, 0.25, F + 0.12, 40)); put(tint, new THREE.TorusGeometry(1.6, 0.08, 8, 40).rotateX(Math.PI / 2).translate(0, F + 0.26, 0)); } }
  }

  // The city's landmark: a great ring that turns behind the skyline.
  buildLandmark() {
    const g = this.wheel = new THREE.Group(); g.position.copy(V(0.8, 48.6, 9.2)); g.rotation.x = -0.2; this.scene.add(g); const spin = this.wheelSpin = new THREE.Group(); g.add(spin);
    this.add(new THREE.TorusGeometry(6.2, 0.42, 16, 96), this.paint.white, { parent: spin, cast: true }); this.add(new THREE.TorusGeometry(5.72, 0.09, 8, 96), this.lamp('wheel', C.jade), { parent: spin });
    const pods = [], bands = []; for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283, p = [Math.cos(a) * 6.75, Math.sin(a) * 6.75, 0]; pods.push(new THREE.SphereGeometry(0.42, 16, 12).translate(...p)); bands.push(new THREE.TorusGeometry(0.43, 0.06, 6, 20).translate(...p)); }
    this.add(mergeGeometries(pods), this.fronts[1], { parent: spin, cast: true }); this.add(mergeGeometries(bands), this.paint.orange, { parent: spin });
    const sign = this.add(new THREE.PlaneGeometry(9, 1.7), this.lamp('sign', 0xffffff, { map: plateArt('HALO CITY', { w: 1024, h: 196, bg: '#10303f', ink: '#ffffff', space: 26 }), roughness: 0.4 }), { parent: g }); sign.position.set(0, -3.1, 0.9);
    this.add(box(9.3, 2.0, 0.3), this.paint.white, { parent: g, cast: true }).position.set(0, -3.1, 0.7); for (const s of [-1, 1]) this.add(box(0.7, 8, 1.2), this.paint.white, { parent: g, cast: true }).position.set(s * 6.2, -5.4, 0);
  }

  // ---- The rest of town, far below ------------------------------------------
  buildSurroundings() {
    const art = groundArt(), size = BLOCK * 8; for (const t of [art.map, art.night]) t.repeat.set(4, 4);
    const gm = this.mat(0xffffff, { map: art.map, emissive: 0xffffff, emissiveMap: art.night, emissiveIntensity: 0, roughness: 0.95, envMapIntensity: 0.3 }); this.nights.push([gm, 1.2]);
    const ground = this.add(new THREE.PlaneGeometry(size * 4, size * 4), gm); ground.rotation.x = -Math.PI / 2; ground.position.copy(V(0, 40, GROUND));
    const { put, done } = this.gather(), r = rng(63), kinds = ['slab', 'round', 'steps', 'slab', 'twist', 'sail'];
    for (let i = -8; i < 8; i++) for (let j = -3; j < 9; j++) {
      const x = (i + 0.5) * BLOCK, y = 40 + (j - 3 + 0.5) * BLOCK, near = Math.abs(x) < 26 && y > -12 && y < 60; if (r() < 0.2 || (near && r() < 0.5)) continue;
      const w = 5 + r() * 4, h = near ? 6 + r() * 12 : 10 + r() * (y > 60 ? 46 : 28);
      this.tower(put, kinds[Math.floor(r() * 6)], x, y, w, 5 + r() * 4, h, { z: GROUND, front: this.bigFronts()[Math.floor(r() * 3)] });
    }
    done(this.scene, false);
    // Hover traffic in lanes above the streets.
    const n = 90, o = new THREE.Object3D(), col = new THREE.Color(), m = this.traffic = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.55, 1.6, 4, 10).rotateZ(Math.PI / 2).scale(1, 0.6, 1), this.mat(0xffffff, { roughness: 0.3 }), n);
    this.lanes = Array.from({ length: n }, (_, i) => { m.setColorAt(i, col.set([C.white, C.orange, C.white, C.sky, C.sun, C.ink][i % 6])); return { along: i % 2, lane: Math.round((r() - 0.5) * 9) * BLOCK + (i % 4 < 2 ? 1.6 : -1.6), z: GROUND + 14 + (i % 3) * 7, at: r() * 200, v: (i % 4 < 2 ? 1 : -1) * (9 + r() * 7) }; });
    m.frustumCulled = false; this.scene.add(m); this.dummy = o;
  }
  // Facades for the big towers below: the same art, drawn larger.
  bigFronts() {
    return (this.big ||= this.fronts.map((f) => { const m = f.clone(); m.map = f.map.clone(); m.emissiveMap = f.emissiveMap.clone(); for (const t of [m.map, m.emissiveMap]) { t.repeat.set(0.1, 0.1); t.needsUpdate = true; } this.nights.push([m, 1.1]); return m; }));
  }

  buildFireworks() {
    const n = 70, map = sparkArt();
    this.bursts = [0, 1, 2, 3].map((k) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); const m = new THREE.Points(g, new THREE.PointsMaterial({ map, color: 0xffffff, size: 0.9, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); m.visible = false; m.frustumCulled = false; this.scene.add(m); return { m, t: -k * 0.6, v: Array.from({ length: n }, () => new THREE.Vector3().randomDirection()) }; });
  }

  // ---- Motion ---------------------------------------------------------------
  onEvent(kind, id) { if (kind === 'build') this.flash('plot' + DISTRICTS[id].id, 2); }

  animate(dt, time) {
    // Night falls when the festival starts.
    this.dark = Math.min(1, Math.max(0, this.dark + (this.night ? dt : -dt) / 4)); const d = this.dark;
    [this.key.color, this.hemi.color, this.hemi.groundColor, this.scene.background].forEach((c, i) => c.copy(DAY[i]).lerp(NIGHT[i], d)); this.sun.color.copy(this.key.color); this.scene.fog.color.copy(this.scene.background);
    this.key.intensity = 7000 - 4000 * d; this.sun.intensity = 1.15 - 0.95 * d; this.scene.environmentIntensity = 0.36 - 0.18 * d;
    if (this.wasDark !== d) { this.wasDark = d; for (const [m, k] of this.nights) { m.emissiveIntensity = k * d; if (m.userData.cheap) m.userData.cheap.emissiveIntensity = k * d; } }
    for (const id of ['sign', 'wheel', 'edge', 'track']) this.setLamp(id, true); for (let i = 0; i < 3; i++) this.setLamp('stopName' + i, this.lights['stop' + i].on);

    this.halo.rotation.y = this.physics.discs[0].angle;
    for (const k of this.kiosks) { k.sink += ((k.m.down ? 1 : 0) - k.sink) * Math.min(1, dt * 9); k.g.position.copy(V(k.m.x, k.m.y, -2.4 * k.sink)); k.g.visible = k.sink < 0.98; k.g.rotation.y = this.physics.discs[0].angle; }
    // The cabin carries a waiting ball, or goes back down for the next one.
    const ball = this.physics.balls.find((b) => b.held > 0), going = this.physics.balls.find((b) => b.rail && ['garden', 'train', 'lift'].includes(b.rail.id) && b.s < b.rail.nearest([...TOWER, 9]) + 0.4);
    const goal = ball ? Math.max(0, ball.z) : going ? Math.max(0, going.z) : 0; this.cabinZ += (goal - this.cabinZ) * Math.min(1, dt * (ball || going ? 24 : 4)); this.cabin.position.y = this.cabinZ;
    this.moveTrain(dt);
    this.drones.forEach((q, i) => { const t = this.bumperRings['pad' + i].t; q.position.y = 1.55 + Math.sin(time * 1.6 + i * 2) * 0.12 + t * 0.9; q.rotation.y += dt * (0.3 + t * 7); });
    this.plots.forEach((p, i) => {
      p.floors.forEach((f, k) => { const up = this.levels[i] > k; f.up = Math.min(1, Math.max(0, f.up + (up ? dt : -dt) * 1.3)); f.p.visible = f.up > 0.01; const e = 1 - (1 - f.up) ** 3; f.p.scale.set(1, Math.max(0.01, e + Math.sin(f.up * Math.PI) * 0.12), 1); });
      p.plan.visible = this.levels[i] < 3; p.plan.material.opacity = 0.35 + Math.sin(time * 2 + i) * 0.15; const l = this.lights['shot' + { homes: 'Helix', transit: 'Bridge', port: 'OrbitL' }[p.id]] || this.lights[p.id === 'energy' ? 'solar0' : 'halo']; this.setLamp('plot' + p.id, true, l.blink);
    });
    this.rotor.rotation.z += dt * 2.2; this.portCar.position.y = FLOOR + 0.75 + Math.abs(Math.sin(time * 0.5)) * 1.3; this.portCar.rotation.y = time * 0.3; this.wheelSpin.rotation.z -= dt * (0.08 + d * 0.15);
    if (this.traffic.visible) { this.lanes.forEach((l, i) => { const q = ((l.at + time * l.v) % 200 + 200) % 200 - 100, o = this.dummy; o.position.copy(l.along ? V(l.lane, q + 40, l.z) : V(q, l.lane + 40, l.z)); o.rotation.y = l.along ? Math.PI / 2 : 0; o.updateMatrix(); this.traffic.setMatrixAt(i, o.matrix); }); this.traffic.instanceMatrix.needsUpdate = true; }
    for (const b of this.bursts) {
      b.t += dt; if (b.t < 0) continue;
      if (b.t > 2.2) { b.t = -Math.random(); b.m.visible = false; continue; }
      if (!b.m.visible) { if (d < 0.7) { b.t = -0.3; continue; } b.m.visible = true; b.m.position.copy(V((Math.random() - 0.5) * 26, 40 + Math.random() * 12, 9 + Math.random() * 7)); b.m.material.color.set([C.orange, C.jade, C.sun, C.violet, 0xff7ab0][Math.floor(Math.random() * 5)]); }
      const p = b.m.geometry.attributes.position, e = (1 - Math.exp(-b.t * 3)) * 4.5; b.v.forEach((v, i) => p.setXYZ(i, v.x * e, v.y * e - b.t * b.t * 0.9, v.z * e)); p.needsUpdate = true; b.m.material.opacity = Math.max(0, 1 - b.t / 2.1);
    }
  }
}
