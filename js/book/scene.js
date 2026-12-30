// Once Upon a Tilt: a pop-up book that really opens, folds and turns its pages.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Scene, V, UP, sweep, circle, box, shapeOf } from '../scene.js';
import { rng } from '../canvas.js';
import { mouth } from '../kit.js';
import { COLORS as C, BOOK, FOREST, CASTLE, DRAGON } from './layout.js';
import { cut, tint, solid, merge, puff, leaf, leafy, starShape, disc, tower, wallTop, hills, cloud, flame } from './paper.js';
import * as art from './art.js';

const DESK = -5.7, STAGE = 2.7;
const clamp = (v) => Math.min(1, Math.max(0, v));
const smooth = (u) => u * u * (3 - 2 * u);
const spring = (u) => 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2;   // paper snaps open a little too far

// Light and air of each chapter.
const MOODS = [
  { key: 0xffe8c4, power: 9000, sky: 0xc0ccff, ground: 0x6f8f98, dust: 0xffe38a },
  { key: 0xffe9d2, power: 9200, sky: 0xffd6e0, ground: 0x9a6a86, dust: 0xffb3bd },
  { key: 0xffcf9c, power: 9000, sky: 0xffb39c, ground: 0x8a3f60, dust: 0xff8a3a },
].map((m) => ({ ...m, key: new THREE.Color(m.key), sky: new THREE.Color(m.sky), ground: new THREE.Color(m.ground), dust: new THREE.Color(m.dust) }));

export class BookScene extends Scene {
  constructor(renderer, table, physics) {
    super(renderer, table, physics, {
      exposure: 1, toneMapping: THREE.NeutralToneMapping, background: 0x262a6c, fog: null, bloom: 0.14,
      film: { vignette: 0.55, grain: 0.025, fringe: 0 }, hemi: [1.15, 1.15, 1.7],
    });
    this.spreads = [0, 1, 2].map(() => ({ items: [], open: 0 }));
    this.page = 0; this.goal = 0; this.folding = false; this.leaf = null;
    this.halos = []; this.sway = []; this.mood = { ...MOODS[0], key: MOODS[0].key.clone(), sky: MOODS[0].sky.clone(), ground: MOODS[0].ground.clone(), dust: MOODS[0].dust.clone() };
  }

  popupArt(label, tier) { return art.scoreArt(label, tier); }

  buildSteps() {
    return [
      () => this.buildMaterials(),
      () => { this.buildEnvironment(); this.buildLighting(); },
      ...[0, 1, 2].map((n) => () => { (this.pageMaps ||= [])[n] = art.spreadArt(n); }),
      () => { this.buildCabinet(); this.buildPlunger(C.coral); },
      () => { this.buildPages(); this.buildWalls(); for (const r of Object.values(this.table.rails)) this.buildRail(r); },
      () => { this.buildFixtures(); this.buildFlippers(this.mat(C.cream, { roughness: 0.8 }), this.mat(C.coral, { roughness: 0.5 })); },
      () => this.buildForest(), () => this.buildCastle(), () => this.buildDragon(),
      () => { const from = this.scene.children.length; this.buildSurroundings(); this.scenery = this.scene.children.slice(from); this.buildDust(); this.buildBolts(); this.pose(); },
    ];
  }

  mat(color, o = {}) { return new THREE.MeshStandardMaterial({ color, roughness: 0.9, side: THREE.DoubleSide, bumpMap: this.grain, bumpScale: 0.6, ...o }); }

  buildMaterials() {
    this.grain = art.grainArt();
    this.paper = this.mat(0xffffff, { map: art.grainArt(true), vertexColors: true });
    this.paint = Object.fromEntries(Object.entries(C).map(([k, v]) => [k, this.mat(v)]));
    this.gold = new THREE.MeshStandardMaterial({ color: 0xe8b04a, metalness: 0.9, roughness: 0.3 });
    this.steel = this.gold;   // all metal here is brass
    this.rubber = this.paint.cream;
    this.glow = art.glowArt();
  }

  buildEnvironment() {
    // What the ball mirrors: a dusky sky, a lamp, and warm wood.
    const env = new THREE.Scene(), g = new THREE.SphereGeometry(20, 32, 24), p = g.attributes.position, c = [];
    const stops = [[-1, 0x5a2f35], [-0.1, 0xa8615c], [0, 0xffc79a], [0.15, 0xb8638f], [0.5, 0x3a3d8a], [1, 0x171a48]].map(([a, k]) => [a, new THREE.Color(k)]);
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i) / 20, k = Math.max(1, stops.findIndex(([a]) => a >= y)), [a, ca] = stops[k - 1], [b, cb] = stops[k], q = ca.clone().lerp(cb, clamp((y - a) / (b - a)));
      c.push(q.r * 1.3, q.g * 1.3, q.b * 1.3);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    env.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
    const lamp = (x, y, z, r, k) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(18 * k, 14 * k, 9 * k) })); m.position.set(x, y, z); env.add(m); };
    lamp(-10, 13, 2, 1.8, 1.5); lamp(9, 12, -8, 1.3, 1);
    const pm = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pm.fromScene(env, 0.01).texture; this.scene.environmentIntensity = 0.35;
    pm.dispose();
  }

  buildLighting() {
    this.hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 1); this.scene.add(this.hemi);
    const key = this.key = new THREE.SpotLight(0xffffff, 7000, 0, 0.56, 0.5, 2);
    key.position.copy(V(-25, 10, 54)); key.target.position.copy(V(0.8, 23, 0));
    key.castShadow = true; key.shadow.camera.near = 25; key.shadow.camera.far = 110; key.shadow.bias = -0.0006; key.shadow.normalBias = 0.04; key.shadow.radius = 3;
    this.scene.add(key, key.target);
    this.fill = new THREE.DirectionalLight(0xffb48c, 1.1); this.fill.position.set(-30, 40, 30); this.scene.add(this.fill);
  }

  // ---- Pop-up mechanics -----------------------------------------------------
  // hinge: falls flat, away from the player.  wing: falls outward to one side.  grow: rises from the page.
  pop(n, object, { kind = 'grow', delay = 0, lean = 0, side = 1 } = {}) {
    this.spreads[n].items.push({ object, kind, delay, lean, side });
    return object;
  }
  // Merge paper pieces into one pop-up at a table position.
  stand(n, pieces, x, y, z = 0, o = {}) {
    const g = new THREE.Group(); g.position.copy(V(x, y, z)); this.scene.add(g);
    this.add(merge(pieces), this.paper, { cast: true, receive: true, parent: g });
    return n === null ? g : this.pop(n, g, { kind: 'hinge', ...o });
  }
  pose() {
    for (const s of this.spreads) for (const it of s.items) {
      const u = clamp(s.open * 1.6 - it.delay * 0.6), k = u === 0 ? 0 : u === 1 ? 1 : this.folding || this.goal !== this.page ? smooth(u) : spring(u), o = it.object;
      o.visible = u > 0.001;
      if (it.kind === 'hinge') o.rotation.x = -1.56 * (1 - k) - it.lean * k;
      else if (it.kind === 'wing') o.rotation.z = it.side * (-1.56 * (1 - k) - it.lean * k);
      else o.scale.y = Math.max(0.004, k);
    }
  }
  fold() { this.folding = true; }
  // Turn to a page. Its story depends on what happened before, so it is written just in time.
  turnTo(n, story) {
    this.goal = n; this.folding = false;
    if (this.told[n] !== story) { this.told[n] = story; art.tellStory(this.pageMaps[n], n, story); }
    this.rampArrows[0].visible = n !== FOREST; this.rampArrows[1].visible = n !== CASTLE;
  }

  animatePages(dt) {
    const s = this.spreads[this.page], before = s.open;
    if (this.leaf) {
      const l = this.leaf; l.t = Math.min(1, l.t + dt / 1.15);
      this.bendLeaf(l.forward ? smooth(l.t) : 1 - smooth(l.t));
      if (l.t === 1) { this.showPages(l.to, l.to); this.leafMeshes.forEach((q) => q.forEach((m) => (m.visible = false))); this.page = l.to; this.leaf = null; }
    } else if (this.folding || this.goal !== this.page) {
      s.open = Math.max(0, s.open - dt / 0.95);
      if (s.open === 0 && this.goal !== this.page) {
        // The leaf in the air carries the old page on one side and the new one on the other.
        const a = this.page, b = this.goal, forward = b > a;
        this.leaf = { t: 0, to: b, forward };
        if (forward) this.showPages(a, b); else this.showPages(b, a);
        this.leafMeshes[Math.min(a, b)][1].visible = this.leafMeshes[Math.max(a, b)][0].visible = true;
        this.bendLeaf(forward ? 0 : 1);
      }
    } else if (s.open < 1) s.open = Math.min(1, s.open + dt / 1.25);
    if (s.open !== before || this.leaf) { this.pose(); this.renderer.shadowMap.needsUpdate = true; }
  }

  showPages(left, right) { this.pages.forEach(([l, r], i) => { l.visible = i === left; r.visible = i === right; }); }

  buildPages() {
    const w = BOOK.w, h = BOOK.y1 - BOOK.y0, y = (BOOK.y0 + BOOK.y1) / 2, mats = this.pageMaps.map((q) => q.map((map) => this.mat(0xffffff, { map, side: THREE.FrontSide, roughness: 0.75 })));
    this.pages = mats.map((m) => [-1, 1].map((s, k) => { const p = this.add(new THREE.PlaneGeometry(w, h), m[k], { receive: true }); p.rotation.x = -Math.PI / 2; p.position.copy(V((s * w) / 2, y, 0.02)); return p; }));
    // The turning leaf: one bending sheet, printed on both sides.
    const seg = this.leafSeg = 30, pos = new THREE.BufferAttribute(new Float32Array((seg + 1) * 6), 3), nor = new THREE.BufferAttribute(new Float32Array((seg + 1) * 6), 3), idx = [];
    for (let i = 0; i < seg; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    this.leafGeo = [0, 1].map((back) => {
      const g = new THREE.BufferGeometry(), uv = [];
      for (let i = 0; i <= seg; i++) { const u = back ? 1 - i / seg : i / seg; uv.push(u, 0, u, 1); }
      g.setAttribute('position', pos); g.setAttribute('normal', nor); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
    });
    // Index 0: the back of the sheet (a left-hand page). Index 1: the front (a right-hand page).
    this.leafMeshes = this.pageMaps.map(([left, right]) => [
      this.add(this.leafGeo[1], this.mat(0xffffff, { map: left, side: THREE.BackSide, roughness: 0.75 }), { cast: true, receive: true }),
      this.add(this.leafGeo[0], this.mat(0xffffff, { map: right, side: THREE.FrontSide, roughness: 0.75 }), { cast: true, receive: true }),
    ]);
    for (const q of this.leafMeshes) for (const m of q) { m.frustumCulled = false; m.visible = false; }
    this.showPages(0, 0);
  }

  bendLeaf(t) {
    const { position: P, normal: N } = this.leafGeo[0].attributes, seg = this.leafSeg, ds = BOOK.w / seg, lift = Math.sin(t * Math.PI);
    let x = 0, y = 0.07;
    for (let i = 0; i <= seg; i++) {
      const a = t * Math.PI + lift * (0.55 - 1.25 * (i / seg)) * (t < 0.5 ? -1 : -0.6);
      if (i) { x += Math.cos(a) * ds; y = Math.max(0.07, y + Math.sin(a) * ds); }
      for (const [k, ty] of [[0, BOOK.y0], [1, BOOK.y1]]) { P.setXYZ(i * 2 + k, x, y, -ty); N.setXYZ(i * 2 + k, -Math.sin(a), Math.cos(a), 0); }
    }
    P.needsUpdate = N.needsUpdate = true;
  }

  // ---- The machine: a big closed book holding an open one -------------------
  buildCabinet() {
    const { left, right, bottom, top } = this.table.bounds, w = right - left, h = top - bottom, cx = (left + right) / 2;
    this.pf = this.add(new THREE.PlaneGeometry(w, h), this.mat(0xffffff, { map: art.tableArt(this.table.bounds), roughness: 0.6 }), { receive: true });
    this.pf.rotation.x = -Math.PI / 2; this.pf.position.copy(V(cx, (top + bottom) / 2, 0));
    const pages = this.mat(0xffffff, { map: art.edgeArt() }), cloth = this.mat(0xffffff, { map: art.clothArt(), roughness: 0.7 });
    const block = (x, y, z, sx, sy, sz, mat) => { const m = this.add(box(sx, sz, sy), mat, { receive: true, cast: true }); m.position.copy(V(x, y, z)); return m; };
    for (const x of [left - 0.4, right + 0.4]) {
      const side = this.add(new THREE.ExtrudeGeometry(shapeOf([[bottom - 0.8, -4.8], [top + 0.8, -4.8], [top + 0.8, 5], [bottom - 0.8, 2]]), { depth: 0.8, bevelEnabled: false }), pages, { receive: true });
      side.rotation.y = Math.PI / 2; side.position.x = x - 0.4;
      const z = (y) => 2.1 + ((y - bottom + 0.8) / (h + 1.6)) * 3;
      this.add(sweep([V(x, bottom - 0.8, z(bottom - 0.8)), V(x, top + 0.8, z(top + 0.8))], [[-0.55, -0.1], [0.55, -0.1], [0.55, 0.14], [-0.55, 0.14]], { caps: true }), cloth, { receive: true });
      this.add(sweep([V(x, bottom - 0.8, z(bottom - 0.8) + 0.16), V(x, top + 0.8, z(top + 0.8) + 0.16)], circle(0.07, 6)), this.gold);
    }
    block(cx, bottom - 0.4, -1.4, w + 1.6, 0.8, 6.8, pages); block(cx, bottom - 0.45, 2.15, w + 1.7, 1.1, 0.28, cloth);
    block(cx, bottom + 22, -5.2, w + 4, h + 5, 0.7, cloth);
    // The paper theatre at the back.
    block(cx, top + 3.8, -1.1, w + 4, 6, 7.3, cloth); block(cx, top + 3.8, STAGE - 0.05, w + 4.4, 6.2, 0.3, this.paint.gold);
    const face = this.lamp('sign', 0xffe0a0, { map: art.cardArt('Once Upon a Tilt', { w: 1024, h: 200, bg: '#2d3278', ink: '#ffe2a0', frame: '#f0b445', size: 0.56 }) });
    const sign = this.add(new THREE.PlaneGeometry(10.2, 2), face, { receive: true }); sign.position.copy(V(cx, top + 0.35, 1.7)); sign.rotation.x = -0.35;

    // Book corners around the drain, each with a little card.
    for (const s of [-1, 1]) {
      const m = this.add(new THREE.ExtrudeGeometry(shapeOf([[s * 10, 0.1], [s * 10, 8.3], [s * 2.45, 2.5], [s * 2.45, 0.1]]), { depth: 0.7, bevelEnabled: false }), cloth, { receive: true }); m.rotation.x = -Math.PI / 2;
      this.add(sweep([V(s * 9.5, 7.3, 0.74), V(s * 2.95, 2.35, 0.74), V(s * 2.95, 0.5, 0.74), V(s * 9.5, 0.5, 0.74), V(s * 9.5, 7.3, 0.74)], circle(0.06, 6)), this.gold);
      const card = this.add(new THREE.PlaneGeometry(5.4, 1.5), this.mat(0xffffff, { map: art.cardArt(s < 0 ? 'A tale in three pages' : 'Please feed the dragon') }), { receive: true });
      card.rotation.set(-Math.PI / 2, 0, s * -0.03); card.position.copy(V(s * 6.4, 1.6, 0.76));
      const q = this.add(cut(starShape(0.6, 0.4, 8), C.gold, { d: 0.12 }), this.paper, { receive: true }); q.rotation.x = -Math.PI / 2; q.position.copy(V(s * 8.4, 4.6, 0.72));
    }
  }

  buildWalls() {
    const groups = new Map();
    for (const w of this.table.walls) {
      const key = w.page ?? null; if (!groups.has(key)) groups.set(key, []);
      const pts = w.pts.map(([x, y]) => V(x, y, 0)), list = groups.get(key);
      list.push(tint(sweep(pts, [[-w.r, 0], [-w.r, 0], [w.r, 0], [w.r, 0], [w.r, w.h], [w.r, w.h], [-w.r, w.h], [-w.r, w.h]], { caps: true }), C[w.color]));
      list.push(tint(sweep(pts, [[-w.r * 1.25, w.h], [w.r * 1.25, w.h], [w.r * 1.25, w.h + 0.09], [-w.r * 1.25, w.h + 0.09]], { caps: true }), C.cream));
    }
    for (const [page, list] of groups) { const m = this.add(merge(list), this.paper, { cast: true, receive: true }); if (page !== null) this.pop(page, m); }
    this.add(mergeGeometries(this.table.gates.map((g) => sweep(g.pts.map(([x, y]) => V(x, y, 1.35)), circle(0.05, 6)))), this.gold);
  }

  buildRail(r) {
    const at = (a, b) => { const o = []; for (let i = a; i < b; i += 3) o.push(V(...r.pts[i])); o.push(V(...r.pts[b])); return o; };
    if (r.entry === 'ramp') {
      // Folded paper: pleated floor, scalloped sides, gold thread along the top.
      const pts = at(0, r.n), w = r.width, kind = r.page === FOREST ? 'river' : r.page === CASTLE ? 'stair' : 'wing', g = new THREE.Group(); this.scene.add(g); this.pop(r.page, g, { delay: 0.25 });
      this.rampMats ||= {}; const floor = (this.rampMats[kind] ||= this.mat(0xffffff, { map: art.rampArt(kind) }));
      this.add(sweep(pts, [[-w, 0], [w, 0]], { closed: false }), floor, { cast: true, receive: true, parent: g });
      const side = (u) => sweep(pts, [[u - 0.05, -0.12], [u - 0.05, -0.12], [u + 0.05, -0.12], [u + 0.05, -0.12], [u + 0.05, 0.5], [u + 0.05, 0.5], [u - 0.05, 0.5], [u - 0.05, 0.5]], { caps: true });
      this.add(merge([-w, w].map((u) => tint(side(u), { river: 0x5a93cf, stair: C.rose, wing: C.red }[kind]))), this.paper, { cast: true, receive: true, parent: g });
      this.add(mergeGeometries([-w, w].map((u) => sweep(pts, circle(0.06, 6, u, 0.56)))), this.gold, { parent: g });
      return;
    }
    // Satin ribbon between two brass wires.
    const from = r.id === 'lift' ? 8 : 0, pts = at(from, r.n);
    this.ribbonMat ||= this.mat(0xffffff, { map: art.ribbonArt(), transparent: true, depthWrite: false, bumpMap: null, roughness: 0.4 });
    if (r.id !== 'lift') this.add(sweep(pts, [[-0.66, 0.2], [-0.35, 0.02], [0.35, 0.02], [0.66, 0.2]], { closed: false }), this.ribbonMat, { receive: true }).renderOrder = 5;
    const wires = [[-0.68, 0.28], [0.68, 0.28]].map(([u, v]) => sweep(pts, circle(0.065, 8, u, v)));
    for (let s = from * r.ds + 0.6; s < r.length; s += 3.2) {
      const q = V(...r.at(s)), t = V(...r.tangent(s)), flat = Math.abs(t.y) < 0.95 ? t : new THREE.Vector3(1, 0, 0), side = new THREE.Vector3().crossVectors(flat, UP).normalize(), up = new THREE.Vector3().crossVectors(side, t).normalize(), hoop = [];
      for (let k = 0; k <= 8; k++) { const a = Math.PI + 0.45 + ((Math.PI - 0.9) * k) / 8; hoop.push(q.clone().addScaledVector(side, 0.76 * Math.cos(a)).addScaledVector(up, 0.62 + 0.74 * Math.sin(a))); }
      wires.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hoop), 10, 0.045, 6));
    }
    this.add(mergeGeometries(wires), this.gold, { cast: true });
  }

  halo(id, x, y, z, size, color = 0xffc861, parent = this.scene) {
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow, color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 }));
    m.position.set(x, z, -y); m.scale.setScalar(size); m.renderOrder = 6; parent.add(m); this.halos.push({ m, id }); return m;
  }

  // ---- Pieces that stay through the whole story -----------------------------
  buildFixtures() {
    const flat = (geo, id, color, x, y, rot = 0, extra) => { const m = this.add(geo, this.lamp(id, color, extra), { receive: true }); m.rotation.set(-Math.PI / 2, 0, rot); m.position.copy(V(x, y, 0.045)); return m; };
    const arrow = new THREE.ShapeGeometry(shapeOf([[-0.5, -0.6], [0, -0.3], [0.5, -0.6], [0, 0.65]])), face = art.starArt();
    for (const s of this.table.sensors) {
      if (s.kind === 'star') { flat(new THREE.ShapeGeometry(shapeOf(starShape(0.95, 0.5))), s.id, C.gold, s.x, s.y); this.halo(s.id, s.x, s.y, 0.5, 4.4); }
      else if (s.kind !== 'orbit') flat(new THREE.CircleGeometry(0.42, 24), s.id, s.kind === 'outlane' ? C.coral : C.gold, s.x, s.y);
    }
    for (const s of [-1, 1]) flat(arrow, s < 0 ? 'shotOrbitL' : 'shotOrbitR', C.peach, s * 8.85, 22, 0);
    this.told = []; this.rampArrows = [-1, 1].map((s) => flat(arrow, s < 0 ? 'shotRampL' : 'shotRampR', C.gold, s * 4.35, 19.95, s * -0.3));
    for (const a of this.rampArrows) a.scale.setScalar(0.72);
    flat(arrow, 'shotBook', C.coral, 0, 29.2); flat(arrow, 'shotBook2', C.coral, 0, 21.4);
    [0, 1, 2].forEach((i) => flat(new THREE.CircleGeometry(0.62, 32), 'chapter' + i, 0xffffff, (i - 1) * 1.6, 12.4, 0, { map: art.iconArt(i) }));
    flat(new THREE.CircleGeometry(0.75, 32), 'save', 0xffffff, 0, 3.4, 0, { map: art.iconArt(3) });

    for (const s of this.table.slings) {
      const m = this.add(new THREE.ExtrudeGeometry(shapeOf([s.a, s.b, s.c]), { depth: 0.14, bevelEnabled: false }), this.paint.indigo, { cast: true, receive: true }); m.rotation.x = -Math.PI / 2; m.position.y = 0.9;
      const cx = (s.a[0] + s.b[0] + s.c[0]) / 3, cy = (s.a[1] + s.b[1] + s.c[1]) / 3, moon = this.add(cut(starShape(0.62, 0.45, 6), C.gold, { d: 0.08 }), this.paper, { cast: true }); moon.rotation.x = -Math.PI / 2; moon.position.copy(V(cx, cy, 1.05));
      for (const q of [s.a, s.b, s.c]) this.bolt(...q, 1.1, 0.2);
      this.add(sweep([V(...s.a, 0.5), V(...s.b, 0.5)], circle(0.15)), this.lamp(s.id, C.cream), { cast: true });
    }

    // Bookmark: a hole in the spine under a red ribbon with a brass clasp.
    const { x, y } = this.table.scoop, hole = this.add(new THREE.CircleGeometry(0.78, 32), new THREE.MeshBasicMaterial({ color: 0x140f30 })); hole.rotation.x = -Math.PI / 2; hole.position.copy(V(x, y, 0.05));
    const rim = this.add(new THREE.TorusGeometry(0.82, 0.09, 10, 36), this.lamp('bookmark', C.gold)); rim.rotation.x = Math.PI / 2; rim.position.copy(V(x, y, 0.09)); this.halo('bookmark', x, y, 0.8, 5.4, 0xff9a5a);
    const tag = this.stand(null, [cut([[-1.35, 0], [1.35, 0], [1.35, 1.25], [0, 1.9], [-1.35, 1.25]], C.coral, { d: 0.14, y: 1 }), cut(starShape(0.42), C.gold, { d: 0.06, y: 1.95, z: 0.14 })], 0, 35.7); tag.rotation.x = -0.25;

    // Pinwheel at the mouth of the right orbit.
    const w = this.table.spinners[0], arms = [];
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; arms.push(cut([[0, 0], [0.86, 0.1], [0.5, 0.55]], [C.rose, C.gold, C.teal][i % 3], { d: 0.04, rz: a, ry: 0 })); }
    arms.push(cut(disc(0.14, 12), C.cream, { d: 0.16 }));
    this.pinwheel = this.stand(null, arms, w.x, w.y, 1.15); this.pinwheel.rotation.x = -0.35;
    this.add(mergeGeometries([-1, 1].map((s) => new THREE.CylinderGeometry(0.06, 0.06, 1.3, 8).translate(w.x + s * 0.86, 0.65, -w.y))), this.gold);
    this.add(new THREE.CylinderGeometry(0.035, 0.035, 1.75, 6).rotateZ(Math.PI / 2).translate(w.x, 1.15, -w.y - 0.03), this.gold);
  }

  bumperBase(n, b, color, make) {
    const g = new THREE.Group(); g.position.copy(V(b.x, b.y, 0)); this.scene.add(g); this.pop(n, g, { delay: 0.35 });
    const skirt = this.add(new THREE.TorusGeometry(b.r * 0.96, 0.13, 10, 36), this.lamp(b.id, color), { parent: g }); skirt.rotation.x = Math.PI / 2; skirt.position.y = 0.75;
    this.bumperRings[b.id] = { ring: skirt, t: 0 }; make(g, b.r); return g;
  }

  // ---- Chapter one ----------------------------------------------------------
  buildForest() {
    const T = this.table, n = FOREST;
    this.trees = T.bumpers.filter((b) => b.page === n).map((b, i) => {
      const g = this.bumperBase(n, b, C.mint, (at, r) => {
        const parts = [solid(new THREE.CylinderGeometry(r * 0.86, r * 0.86, 0.5, 28), 0x7a4a3a, { y: 0.3 })];
        // A trunk under honeycomb paper balls. One tree in blossom, one in leaf, one in its autumn coat.
        const [deep, mid, pale] = [[0xc9607f, C.blossom, 0xffdfe0], [0x2f7f74, C.leaf, 0xd3e8a0], [0xd9743f, C.apricot, 0xffe6a6]][i];
        parts.push(solid(new THREE.CylinderGeometry(0.17, 0.26, 1.5, 10), 0x7a5148, { tip: 0xa87a62, y: 1.2 }));
        for (const [x, y, z, q, turn] of [[0, 2.5, 0, 0.98, 0], [-0.5, 2.15, 0.42, 0.55, 0.5], [0.55, 2.3, 0.35, 0.5, 1], [0.12, 3.3, 0.05, 0.6, 1.5]]) parts.push(solid(puff(r * q, 0.86), q > 0.9 ? deep : mid, { tip: q > 0.9 ? mid : pale, x: x * r, y, z: z * r, ry: turn + i }));
        this.add(merge(parts), this.paper, { parent: at, cast: true, receive: true });
      });
      return { g, id: b.id };
    });
    for (const t of T.targets.filter((q) => q.page === n)) this.lantern(t);

    // Woods along both sides and on the stage: leaf green, teal, blossom and apricot side by side.
    const q = rng(17), coat = [[0x2a7a78, 0x8fd0b4], [C.leaf, 0xd3e8a0], [0xc9708c, 0xffd3d6], [0x3f8f86, 0xaadcc0], [0xdc8a4c, 0xffdf9c], [0x5a6fae, 0xb9c6ee]];
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) {
      const y = 9 + i * 3.9, h = 4.2 + q() * 2.2, x = (s < 0 ? -11.6 : 13.2) + s * (i % 2) * 1.3, z = 2.1 + ((y + 0.8) / 46) * 3, k = i + (s > 0 ? 3 : 0);
      this.stand(n, [...leafy(h, ...coat[k % 6], { turn: i }), ...leafy(h * 0.6, ...coat[(k + 3) % 6], { x: s * -0.75, z: 0.4, slim: 0.9, turn: i + 2 })], x, y, i % 2 ? z - 1.5 : z, { delay: 0.1 + q() * 0.5, lean: 0.08 });
    }
    const row = (y, count, h0, coats, slim, seed, delay) => { const p = [], r = rng(seed); for (let i = 0; i < count; i++) p.push(...leafy(h0 * (0.75 + r() * 0.5), ...coats[i % coats.length], { x: -12 + (24 * (i + 0.5)) / count + (r() - 0.5), z: (i % 2) * 0.2, slim, turn: i })); this.stand(n, p, 0.8, y, STAGE + 0.1, { delay }); };
    row(49.6, 9, 8.5, [[0x3a4a8c, 0x7f93cf], [0x4c4a92, 0xa394cf]], 0.5, 3, 0.5); row(47.6, 9, 6, [coat[0], coat[2], coat[3]], 0.75, 5, 0.3); row(46, 11, 3.2, [coat[1], coat[4], coat[0], coat[2]], 0.95, 9, 0.1);
    // Toadstools along the front of the stage.
    const caps = []; for (let i = 0; i < 9; i++) { const x = -11 + i * 2.9 + q(), h = 0.7 + q() * 0.7, w = 0.7 + q() * 0.4; caps.push(cut([[-0.13, 0], [0.13, 0], [0.1, h], [-0.1, h]], C.cream, { x }), cut(Array.from({ length: 13 }, (_, k) => [Math.cos((k / 12) * Math.PI) * w, Math.sin((k / 12) * Math.PI) * w * 0.8]), [C.plum, C.coral, C.teal][i % 3], { x, y: h * 0.9, z: 0.05, tip: C.peach })); }
    this.stand(n, caps, 0.8, 44.6, STAGE + 0.1, { delay: 0.05 });
    // An owl keeps watch from the stage.
    const owl = [cut([[-0.9, 0], [0.9, 0], [1.1, 1.2], [0.95, 2.1], [1.0, 2.7], [0.5, 2.35], [-0.5, 2.35], [-1.0, 2.7], [-0.95, 2.1], [-1.1, 1.2]], 0x8a5a4a, { tip: 0xb98260 }), cut([[-0.55, 0.15], [0.55, 0.15], [0.6, 1.2], [0, 1.5], [-0.6, 1.2]], C.peach, { z: 0.1, d: 0.06 })];
    for (const s of [-1, 1]) owl.push(cut(disc(0.42, 20), C.cream, { x: s * 0.42, y: 1.82, z: 0.12, d: 0.06 }), cut(disc(0.2, 14), 0x2a1a3a, { x: s * 0.42, y: 1.8, z: 0.2, d: 0.04 }));
    owl.push(cut([[-0.14, 1.65], [0.14, 1.65], [0, 1.35]], C.gold, { z: 0.24, d: 0.05 })); for (const s of [-1, 1]) owl.push(cut([[s * 1.1, 1.5], [s * 1.35, 0.7], [s * 0.75, 0.3]], 0x6e4038, { z: 0.08, d: 0.05 }));
    this.owl = this.stand(n, owl, -5.4, 45.3, STAGE + 0.1, { delay: 0.6 });
  }

  lantern(t) {
    const g = new THREE.Group(), x = (t.a[0] + t.b[0]) / 2, y = (t.a[1] + t.b[1]) / 2, len = Math.hypot(t.b[0] - t.a[0], t.b[1] - t.a[1]); g.position.copy(V(x, y, 0)); g.rotation.y = Math.atan2(t.b[1] - t.a[1], t.b[0] - t.a[0]); this.scene.add(g); this.pop(t.page, g, { delay: 0.45 });
    this.lanternMap ||= art.lanternArt();
    const body = this.add(new THREE.BoxGeometry(len, 1.15, 0.5), this.lamp(t.id, 0xffffff, { map: this.lanternMap }), { parent: g, cast: true }); body.position.y = 0.75;
    const roof = new THREE.ConeGeometry(len * 0.66, 0.55, 4).rotateY(Math.PI / 4).scale(1, 1, 0.7);
    this.add(merge([solid(roof, C.plum, { y: 1.6 }), solid(new THREE.BoxGeometry(len * 1.06, 0.14, 0.6), C.gold, { y: 0.14 }), solid(new THREE.TorusGeometry(0.16, 0.04, 6, 14), C.gold, { y: 1.98 })]), this.paper, { parent: g, cast: true });
    this.halo(t.id, 0, 0, 0.9, 5.2, 0xffb84d, g);
  }

  // ---- Chapter two ----------------------------------------------------------
  buildCastle() {
    const T = this.table, n = CASTLE, stone = 0xb98fb8, pale = 0xf1cfd0;
    for (const s of [-1, 1]) {
      const g = new THREE.Group(); g.position.copy(V(s * 2.68, 25.9, 0)); this.scene.add(g); this.pop(n, g, { delay: 0.2 });
      const parts = [solid(new THREE.CylinderGeometry(0.74, 0.8, 2.1, 8), stone, { tip: pale, y: 1.05 }), solid(new THREE.CylinderGeometry(0.92, 0.74, 0.34, 8), C.cream, { y: 2.2 }), solid(new THREE.ConeGeometry(0.98, 1.35, 8), C.red, { tip: 0xf08a7a, y: 3.05 }), solid(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 6), C.gold, { y: 4.0 }), cut([[0, 0], [s * 0.85, 0.2], [0, 0.42]], C.gold, { y: 4.0, d: 0.04 })];
      for (const [x, y] of [[-0.3, 1.45], [0.3, 0.95]]) parts.push(cut([[-0.13, 0], [0.13, 0], [0.13, 0.3], [0, 0.44], [-0.13, 0.3]], 0x4a2f63, { x, y, z: 0.7, d: 0.06, edge: C.gold }));
      this.add(merge(parts.map((p) => p.computeVertexNormals() || p)), this.paper, { parent: g, cast: true, receive: true });
    }
    // Three planks of the gate, which drop into the page.
    const wood = art.gateArt(), side = this.mat(0x5a3328);
    this.dropMeshes = T.drops.map((t) => {
      const g = new THREE.Group(); this.scene.add(g); this.pop(n, g, { delay: 0.5 });
      const face = this.lamp(t.id, 0xffffff, { map: wood }), m = this.add(new THREE.BoxGeometry(t.b[0] - t.a[0], 1.2, 0.22), [side, side, side, side, face, face], { parent: g, cast: true });
      m.position.copy(V((t.a[0] + t.b[0]) / 2, t.a[1], 0.6)); return { id: t.id, mesh: m };
    });
    const drum = art.drumArt();
    this.drums = T.bumpers.filter((b) => b.page === n).map((b) => {
      const g = this.bumperBase(n, b, C.gold, (at, r) => {
        const m = this.add(new THREE.CylinderGeometry(r * 0.84, r * 0.84, 1.2, 32, 1, true), this.mat(0xffffff, { map: drum }), { parent: at, cast: true }); m.position.y = 0.7;
        this.add(merge([solid(new THREE.CylinderGeometry(r * 0.88, r * 0.88, 0.14, 32), C.cream, { y: 1.34 }), solid(new THREE.TorusGeometry(r * 0.88, 0.07, 8, 32).rotateX(Math.PI / 2), C.gold, { y: 1.36 })]), this.paper, { parent: at, cast: true, receive: true });
        const sticks = this.add(merge([-1, 1].flatMap((s) => [solid(new THREE.CylinderGeometry(0.05, 0.05, 1.5, 6).rotateZ(s * 1.15), 0x9a5a3a, { x: s * 0.45, y: 1.75 }), solid(new THREE.SphereGeometry(0.15, 10, 8), C.red, { x: s * -0.22, y: 1.5 })])), this.paper, { parent: at, cast: true }); at.sticks = sticks;
      });
      return { g, id: b.id };
    });
    const map = art.shieldArt();
    for (const t of T.targets.filter((q) => q.page === n)) {
      const g = new THREE.Group(); g.position.copy(V((t.a[0] + t.b[0]) / 2, (t.a[1] + t.b[1]) / 2, 0)); g.rotation.y = Math.atan2(t.b[1] - t.a[1], t.b[0] - t.a[0]); this.scene.add(g); this.pop(n, g, { delay: 0.5 });
      const m = this.add(new THREE.BoxGeometry(1.2, 1.2, 0.2), this.lamp(t.id, 0xffffff, { map }), { parent: g, cast: true }); m.position.y = 0.65;
    }
    // Battlements along the sides, a skyline on the stage.
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) {
      const y = 10 + i * 6, z = 2.1 + ((y + 0.8) / 46) * 3, h = 3.6 + (i % 2) * 1.4, x = s < 0 ? -11.6 : 13.2;
      const p = i % 2 ? [cut(tower(1.9, h, 2.0), stone, { tip: pale }), cut([[-1.25, 0], [1.25, 0], [0, 2.1]], C.red, { y: h, z: 0.12, tip: 0xf08a7a }), cut([[0, 0], [1.2, 0.28], [0, 0.56]], C.gold, { y: h + 2.0 })] : [cut(wallTop(3.4, 2.6, 4), 0x9f7fae, { tip: pale }), cut(disc(0.55, 20), C.gold, { y: 1.2, z: 0.12 })];
      this.stand(n, p, x, y, z, { delay: 0.1 + i * 0.09, lean: 0.06 });
    }
    const keep = [], house = (x, w, h, roof, z, body, top) => { keep.push(cut(tower(w, h, 0), body, { tip: pale, x, z }), cut([[-w * 0.72, 0], [w * 0.72, 0], [0, roof]], top, { x, y: h * 1.02, z: z + 0.12, tip: 0xffc0a0 })); for (let k = 0; k < Math.floor(h / 1.6); k++) keep.push(cut([[-0.16, 0], [0.16, 0], [0.16, 0.42], [0, 0.6], [-0.16, 0.42]], 0xffd77a, { x, y: 0.8 + k * 1.5, z: z + 0.1, d: 0.04, edge: C.gold })); };
    this.stand(n, [cut(hills(25, 5.4, 1, 0.4), 0x9a6cb0, { tip: 0xd99ab8 })], 0.8, 49.8, STAGE + 0.1, { delay: 0.55 });
    house(-6, 1.8, 4.4, 2.2, 0, 0xa782b4, 0x8c3f6c); house(-3.4, 2.4, 6.2, 2.8, 0.1, stone, C.red); house(0, 3.2, 5.0, 2.4, 0.2, 0xcaa0bd, C.plum); house(3.4, 2.2, 7.0, 3.0, 0.1, stone, C.red); house(6.2, 1.7, 4.0, 2.0, 0, 0xa782b4, 0x8c3f6c);
    keep.push(cut(wallTop(17, 2.2, 13), 0xb98fb8, { tip: pale, z: 0.4 })); this.stand(n, keep, 0.8, 47.8, STAGE + 0.1, { delay: 0.3 });
    const roses = []; const q = rng(8); for (let i = 0; i < 26; i++) { const x = -12 + i * 0.96; roses.push(cut(disc(0.8 + q() * 0.3, 14), 0x3f7a5e, { x, y: 0.5, tip: 0x7fbf9c, z: (i % 2) * 0.12 }), cut(starShape(0.34, 0.7, 6), [C.red, C.rose, C.peach][i % 3], { x: x + (q() - 0.5), y: 0.9 + q() * 0.5, z: 0.28, d: 0.06 })); } this.stand(n, roses, 0.8, 46, STAGE, { delay: 0.1 });
  }

  // ---- Chapter three --------------------------------------------------------
  buildDragon() {
    const n = DRAGON, dark = 0x7d1838, mid = C.red, light = 0xe8654a;
    // Humps of the body, where the two posts are.
    for (const p of this.table.posts.filter((q) => q.page === n)) {
      const parts = [], r = p.r; for (let i = 0; i < 4; i++) { const k = 1 - Math.abs(i - 1.5) * 0.16, h = 2.0 * k; parts.push(cut([[-r * k, 0], [r * k, 0], [r * k, h * 0.5], [r * 0.7 * k, h * 0.85], [0.18, h], [0, h + 0.5], [-0.18, h], [-r * 0.7 * k, h * 0.85], [-r * k, h * 0.5]], i % 2 ? mid : dark, { tip: light, z: 0.55 - i * 0.36 })); }
      this.pop(n, this.stand(null, parts, p.x, p.y), { delay: 0.2 });
    }
    // Neck: a string of paper scales that follows the head.
    this.neckRig = new THREE.Group(); this.scene.add(this.neckRig); this.pop(n, this.neckRig, { delay: 0.35 });
    this.scales = Array.from({ length: 9 }, (_, i) => { const r = 0.5 + i * 0.045, m = this.add(merge([cut(disc(r, 10), i % 2 ? mid : dark, { d: 0.14, tip: light }), cut([[-0.2, r * 0.85], [0.2, r * 0.85], [0, r + 0.45]], C.gold, { d: 0.1 })]), this.paper, { parent: this.neckRig, cast: true, receive: true }); return m; });

    // Head, in stacked layers that lean back to face the player.
    const face = new THREE.Group(), L = (pts, color, z, o = {}) => cut(pts, color, { z, d: 0.12, ...o }), sym = (half) => [...half, ...half.slice().reverse().map(([x, y]) => [-x, y])];
    this.head3d = new THREE.Group(); this.scene.add(this.head3d); this.pop(n, this.head3d, { delay: 0.5 }); this.head3d.add(face); face.rotation.x = -0.72; face.position.y = 1.35; this.dragonFace = face;
    const layers = [L(starShape(2.35, 0.62, 11), C.gold, -0.5, { tip: light }), L(starShape(1.95, 0.7, 11), dark, -0.36)];
    for (const s of [-1, 1]) layers.push(L([[s * 0.55, 0.7], [s * 1.05, 0.6], [s * 1.6, 1.4], [s * 1.75, 2.5], [s * 1.2, 1.75]], C.cream, -0.2, { tip: C.peach }), L([[s * 1.0, 0.35], [s * 2.25, 0.85], [s * 1.95, 0.2], [s * 2.1, -0.35], [s * 1.0, -0.15]], light, -0.16, { tip: C.gold }));
    layers.push(L(sym([[0, 1.1], [0.55, 1.3], [1.2, 0.95], [1.32, 0.2], [0.95, -0.5], [0.85, -1.2], [0.45, -1.65], [0, -1.75]]), mid, 0, { tip: light }), L(sym([[0, 0.75], [0.25, 1.0], [0.35, 0.2], [0.62, -0.55], [0.66, -1.1], [0.35, -1.45], [0, -1.5]]), light, 0.16, { tip: C.peach }));
    for (let i = 0; i < 3; i++) layers.push(L([[-0.14, 0], [0.14, 0], [0, 0.42]], C.gold, 0.3, { y: 0.85 - i * 0.5, d: 0.08 }));
    for (const s of [-1, 1]) {
      layers.push(L(disc(0.12, 12), dark, 0.32, { x: s * 0.3, y: -1.05, d: 0.05 }), L([[s * 0.3, 0.72], [s * 1.2, 0.98], [s * 1.12, 0.62]], dark, 0.34, { d: 0.08 }));
      for (const x of [0.25, 0.58]) layers.push(L([[s * (x - 0.12), -1.5 + x * 0.35], [s * (x + 0.12), -1.45 + x * 0.35], [s * x, -1.95 + x * 0.35]], C.cream, 0.1, { d: 0.08 }));
    }
    this.add(merge(layers), this.paper, { parent: face, cast: true, receive: true });
    const eye = this.lamp('eyes', 0xffd23a), slit = new THREE.MeshBasicMaterial({ color: 0x2a0a1e });
    for (const s of [-1, 1]) { const e = this.add(new THREE.ExtrudeGeometry(shapeOf([[s * 0.36, 0.42], [s * 0.7, 0.72], [s * 1.08, 0.6], [s * 0.78, 0.28]]), { depth: 0.1, bevelEnabled: false }), eye, { parent: face }); e.position.z = 0.28; const p = this.add(new THREE.PlaneGeometry(0.1, 0.36), slit, { parent: face }); p.position.set(s * 0.73, 0.5, 0.4); }
    // Fire, for when it has been hit.
    this.fire = this.add(merge([cut(flame(1.5, 2.6), 0xf2622e, { tip: C.gold, edge: C.gold, rz: Math.PI, z: 0 }), cut(flame(0.9, 1.7), C.gold, { tip: C.cream, edge: C.cream, rz: Math.PI, z: 0.16 })]), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), { parent: face }); this.fire.position.set(0, -1.6, 0.2); this.fire.visible = false;
    this.roar = 0; this.bow = 0;

    // Two great wings unfold along the sides of the table.
    const rim = [[0, 0], [30, 0], [31, 3.2], [27.5, 2.6], [25.5, 6.2], [21.5, 4.2], [18, 8.4], [14, 5.0], [9.5, 8.8], [6.5, 4.4], [2, 5.6]];
    for (const s of [-1, 1]) {
      const g = new THREE.Group(); g.position.copy(V(s < 0 ? -11.1 : 12.7, 9, 2.7)); this.scene.add(g);
      const parts = [cut(rim, dark, { tip: 0xd9503f, d: 0.1 })];
      for (const [x, y] of [[31, 3.2], [25.5, 6.2], [18, 8.4], [9.5, 8.8], [2, 5.6]]) { const l = Math.hypot(x - 15, y), a = Math.atan2(y, x - 15); for (const z of [0.1, -0.1]) parts.push(cut([[0, -0.2], [l, -0.06], [l, 0.06], [0, 0.2]], C.gold, { rz: a, x: 15, z, d: 0.1 })); }
      const m = this.add(merge(parts), this.paper, { parent: g, cast: true, receive: true }); m.rotation.y = Math.PI / 2; g.rotation.x = 0.055;
      this.pop(n, g, { kind: 'wing', side: s, lean: 0.62, delay: 0.3 });
    }
    // Fire on the stage, under a paper sun.
    const sun = [cut(starShape(5.4, 0.72, 16), 0xf2622e, { tip: C.gold }), cut(disc(3.6, 40), C.gold, { z: 0.14, tip: C.peach })]; this.stand(n, sun, 0.8, 50, STAGE + 3.4, { delay: 0.5 });
    for (const [y, count, h, c, tip, seed, delay] of [[48.6, 9, 5.4, 0x9c2140, 0xe8622f, 4, 0.35], [47.2, 12, 3.8, 0xd9402f, C.gold, 7, 0.2], [45.9, 15, 2.3, 0xf2822e, 0xffe08a, 2, 0.05]]) { const q = rng(seed), p = []; for (let i = 0; i < count; i++) p.push(cut(flame(2.6 * (0.8 + q() * 0.4), h * (0.7 + q() * 0.6)), c, { tip, edge: tip, x: -12 + (24 * (i + 0.5)) / count, z: (i % 2) * 0.13 })); (this.flames ||= []).push(this.stand(n, p, 0.8, y, STAGE, { delay })); }
  }

  // ---- The desk and the paper sky -------------------------------------------
  buildSurroundings() {
    const put = (geo, mat, x, y, z, ry = 0, cast = true) => { const m = this.add(geo, mat, { cast, receive: true }); m.position.copy(V(x, y, z)); m.rotation.y = ry; return m; };
    const desk = put(new THREE.PlaneGeometry(250, 120), this.mat(0xffffff, { map: art.deskArt(), roughness: 0.55, bumpMap: null }), 0, 26, DESK, 0, false); desk.rotation.x = -Math.PI / 2;
    const sky = this.add(new THREE.PlaneGeometry(420, 200), new THREE.MeshBasicMaterial({ map: art.skyArt() })); sky.position.copy(V(0, 150, 62));
    // Layers of card behind the desk, each a little paler than the one in front.
    const far = [[130, 34, 0x8a5f9c, 0xd98fa6, 1], [116, 25, 0x5d4a96, 0xa8709c, 3], [102, 17, 0x3a3d86, 0x6f5fa4, 5], [90, 10, 0x262a6c, 0x4a4790, 8]];
    for (const [y, h, c, tip, seed] of far) this.stand(null, [cut(hills(280, h, seed, 0.42, 90), c, { tip, d: 0.8 })], 0, y, DESK - 3);
    this.moon = put(merge([cut(disc(8.6, 60), C.cream, { d: 0.5 })]), this.paper, 17, 86, 18, 0, false); this.moon.scale.setScalar(0.72);
    const face = this.add(new THREE.CircleGeometry(8.2, 60), new THREE.MeshBasicMaterial({ map: art.moonArt() }), { parent: this.moon }); face.position.z = 0.6;
    const ring = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow, color: 0xffc98a, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false })); ring.scale.setScalar(44); ring.position.z = -0.5; this.moon.add(ring);
    // Clouds and stars on threads.
    const thread = new THREE.MeshBasicMaterial({ color: 0xe8c890 }), hang = (geo, x, y, z, amount) => { const g = new THREE.Group(); g.position.copy(V(x, y, z + 28)); this.scene.add(g); const m = this.add(geo, this.paper, { parent: g }); m.position.y = -40; this.add(new THREE.CylinderGeometry(0.05, 0.05, 40, 4), thread, { parent: g }).position.y = -20; this.sway.push({ g, amount, at: x * 0.7 + y }); };
    for (const [x, y, z, s] of [[-46, 86, 32, 3.4], [44, 92, 40, 4.2], [20, 98, 54, 3], [-12, 94, 58, 2.6], [70, 88, 30, 4], [-74, 90, 44, 4.4]]) hang(merge([cut(cloud(s), 0xf6d2cf, { tip: C.cream, d: 0.3 }), cut(cloud(s * 0.7), C.cream, { x: s * 0.7, y: -s * 0.35, z: 0.5, d: 0.3 })]), x, y, z, 0.02);
    for (const [x, y, z, s] of [[-19, 62, 24, 1.1], [23, 64, 27, 1.3], [33, 70, 33, 1.6], [-30, 68, 34, 1.5], [9, 72, 37, 1.2], [-8, 70, 40, 1.4], [50, 76, 24, 1.8], [-52, 74, 26, 1.8]]) hang(cut(starShape(s, 0.48), C.gold, { d: 0.2, tip: 0xffe9a8 }), x, y, z, 0.05);

    // On the desk: books, an inkwell with a quill, pencils in a mug, scissors and scraps.
    const cloth = [C.teal, C.gold, C.plum, C.rose, C.indigo], page = this.mat(0xffffff, { map: art.edgeArt() });
    const book = (x, y, z, w, d, h, ry, c) => { const g = new THREE.Group(); g.position.copy(V(x, y, z)); g.rotation.y = ry; this.scene.add(g); this.add(box(w * 0.96, h * 0.8, d * 0.94), page, { parent: g, receive: true }); for (const s of [-1, 1]) this.add(box(w, h * 0.12, d), this.mat(c), { parent: g, cast: true, receive: true }).position.y = s * h * 0.45; this.add(box(w * 0.05, h, d), this.mat(c), { parent: g, cast: true }).position.x = -w / 2; };
    [[0, 15, 11, 2.6, 0.2], [0.6, 14, 10, 2, -0.1], [-0.4, 12.5, 9.5, 3, 0.35], [0.3, 11, 8, 1.7, 0.05]].reduce((z, [dx, w, d, h, ry], i) => { book(-26 + dx, 36, z + h / 2, w, d, h, ry, cloth[i]); return z + h; }, DESK);
    [[0, 14, 11, 2.4, -0.25], [0.5, 12, 9, 2.2, 0.15]].reduce((z, [dx, w, d, h, ry], i) => { book(29 + dx, 50, z + h / 2, w, d, h, ry, cloth[i + 3]); return z + h; }, DESK);
    const glass = this.mat(0x232a6a, { roughness: 0.12, bumpMap: null }); put(new THREE.CylinderGeometry(2.6, 3.1, 3.6, 8), glass, 25, 22, DESK + 1.8); put(new THREE.CylinderGeometry(1.3, 1.5, 1.1, 20), this.gold, 25, 22, DESK + 4.1);
    const vane = [[0, 0], [0.5, 2], [1.7, 5], [2.0, 9], [1.1, 13], [0, 15.5], [-0.6, 12], [-0.9, 7], [-0.5, 3]]; const quill = this.stand(null, [cut(vane, C.cream, { tip: C.rose, d: 0.12 }), cut([[-0.08, -3], [0.08, -3], [0.1, 15], [-0.04, 15]], C.gold, { z: 0.1, d: 0.1 })], 25, 22, DESK + 5); quill.rotation.set(-0.15, 0.3, -0.45);
    const mug = put(new THREE.CylinderGeometry(3.2, 2.9, 6.6, 28, 1, true), this.paint.rose, -24, 17, DESK + 3.3); mug.material.side = THREE.DoubleSide;
    [[0.35, 0.1, C.gold], [-0.3, 0.2, C.teal], [0.1, -0.25, C.red], [-0.12, -0.05, C.sky], [0.28, -0.2, C.plum]].forEach(([a, b, c], i) => { const l = 12 + i * 0.7, m = this.add(merge([solid(new THREE.CylinderGeometry(0.42, 0.42, l, 6), c, { y: l / 2 }), solid(new THREE.ConeGeometry(0.42, 1.2, 6), 0xf0cfa0, { y: l + 0.6 }), solid(new THREE.ConeGeometry(0.15, 0.42, 6), c, { y: l + 1.02 })]), this.paper, { cast: true }); m.position.copy(V(-24 + a * 2, 17 + b * 2, DESK + 0.4)); m.rotation.set(-b, 0, -a); });
    // Off-cuts lying about.
    const scraps = [], q = rng(44); for (let i = 0; i < 46; i++) { const s = 0.5 + q() * 1.1, left = q() > 0.5; scraps.push(cut([starShape(s), [[0, 0], [s * 2, 0.2], [s, s * 1.5]], disc(s * 0.8, 16), leaf(s * 1.1, s * 2.2)][i % 4], [C.gold, C.rose, C.teal, C.mint, C.peach, C.cream, C.sky][i % 7], { d: 0.08, rx: -Math.PI / 2, ry: q() * 6, x: (left ? -14 : 15.5) + (left ? -1 : 1) * q() * 24, y: DESK + 0.05 + (i % 3) * 0.05, z: -(q() * 56 - 6) })); } this.add(merge(scraps), this.paper, { receive: true, cast: true });
    // Origami cranes circling over the theatre.
    this.cranes = [C.cream, C.rose, C.sky].map((c, i) => {
      const g = new THREE.Group(); this.scene.add(g);
      const fold = (pts, tone) => { const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); m.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pts.length / 3) * 2), 2)); m.computeVertexNormals(); return tint(m, tone); };
      const deep = new THREE.Color(c).multiplyScalar(0.8).getHex();
      this.add(merge([fold([0, 0, 1, 0.45, 0.1, 0, 0, 0.6, -0.2, 0, 0, 1, 0, 0.6, -0.2, -0.45, 0.1, 0], c), fold([0, 0, 1, 0, 0.25, 0.7, 0, 1.6, 2.1, 0, 1.6, 2.1, 0.08, 1.35, 2.2, 0, 1.2, 2.9], c), fold([0.2, 0.1, 0, 0, 0.5, -0.2, 0, 1.5, -2.6, -0.2, 0.1, 0, 0, 0.5, -0.2, 0, 1.5, -2.6], deep)]), this.paper, { parent: g });
      g.wings = [-1, 1].map((s) => this.add(fold([0, 0.35, 0.7, 0, 0.35, -0.7, s * 3, 0.5, -0.3], s < 0 ? deep : c), this.paper, { parent: g })); g.scale.setScalar(1.25 - i * 0.12); return g;
    });
  }

  // Fireflies, petals or embers, depending on the chapter.
  buildDust() {
    const n = 90, q = rng(77), p = new Float32Array(n * 3); this.dustSeeds = Array.from({ length: n }, () => [q() * 26 - 12.4, q() * 46 + 2, q() * 9 + 1, q() * 6.28, 0.5 + q()]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    this.dust = new THREE.Points(g, new THREE.PointsMaterial({ map: this.glow, size: 0.75, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 })); this.dust.frustumCulled = false; this.dust.renderOrder = 7; this.scene.add(this.dust); this.accents.push(this.dust);
    // Paper confetti for the big moments.
    this.confetti = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.42, 0.28), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), 160); this.confetti.frustumCulled = false; this.confetti.visible = false; this.bits = Array.from({ length: 160 }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Vector3() })); this.confettiT = 9;
    const c = new THREE.Color(); this.bits.forEach((_, i) => this.confetti.setColorAt(i, c.set([C.gold, C.rose, C.cream, C.teal, C.peach, C.sky][i % 6]))); this.scene.add(this.confetti);
  }
  celebrate(x = 0, y = 27, z = 1) {
    this.confettiT = 0; this.confetti.visible = true;
    for (const b of this.bits) { const a = Math.random() * 6.28, r = 2 + Math.random() * 11; b.p.copy(V(x, y, z)); b.v.set(Math.cos(a) * r, 13 + Math.random() * 15, Math.sin(a) * r); b.r.set(Math.random() * 6, Math.random() * 6, Math.random() * 6); }
  }

  hitDragon() { this.roar = 1; }

  animate(dt, time) {
    this.animatePages(dt);
    const P = this.physics, m = this.mood, goal = MOODS[this.goal], k = Math.min(1, dt * 1.6);
    for (const c of ['key', 'sky', 'ground', 'dust']) m[c].lerp(goal[c], k); m.power += (goal.power - m.power) * k;
    this.key.color.copy(m.key); this.key.intensity = m.power; this.hemi.color.copy(m.sky); this.hemi.groundColor.copy(m.ground);
    this.setLamp('sign', true);

    // Dragon: the head follows the physics, the neck follows the head.
    const d = P.movers[0];
    if (this.spreads[DRAGON].open > 0) {
      this.bow += ((d.down ? 1 : 0) - this.bow) * Math.min(1, dt * 3); this.roar = Math.max(0, this.roar - dt * 1.4);
      const b = this.bow, x = d.x, z = 0.1 * Math.sin(time * 2.1) - b * 0.9;
      this.head3d.position.copy(V(x, d.y, z)); this.dragonFace.rotation.set(-0.72 - b * 0.5 + this.roar * 0.45 * Math.sin(this.roar * 9), 0, Math.cos(time * 1.15) * -0.12 + Math.sin(this.roar * 30) * this.roar * 0.16);
      this.fire.visible = this.roar > 0.15 && !d.down; this.fire.scale.set(1, 0.5 + this.roar * 0.8 + Math.sin(time * 40) * 0.1, 1);
      const a = V(-3.9, 29.2, 1.5), e = V(x, d.y + 0.9, 1.4 + z), c = a.clone().lerp(e, 0.45); c.y += 2.5 - b * 1.6; c.z -= 1.2;
      this.scales.forEach((s, i) => { const u = (i + 0.4) / 9, v = 1 - u; s.position.set(0, 0, 0).addScaledVector(a, v * v).addScaledVector(c, 2 * u * v).addScaledVector(e, u * u); s.rotation.set(-0.5, Math.sin(time * 1.6 + i * 0.6) * 0.12 - 0.35 * v, Math.sin(time * 1.6 - i * 0.5) * 0.16); });
      this.flames.forEach((f, i) => { f.scale.x = 1 + Math.sin(time * (2.2 + i) + i) * 0.012; f.children[0].scale.y = 1 + Math.sin(time * (5 + i * 1.7)) * 0.05; });
    }
    for (const { g, id } of this.trees) g.rotation.z = Math.sin(this.bumperRings[id].t * 12) * 0.12 * this.bumperRings[id].t;
    for (const { g, id } of this.drums) g.sticks.position.y = Math.abs(Math.sin(this.bumperRings[id].t * 14)) * 0.4;
    this.owl.rotation.z = Math.sin(time * 0.7) * 0.05;
    this.spin *= Math.exp(-1.1 * dt); this.pinwheel.rotation.z += (this.spin + 0.5) * dt;
    for (const h of this.halos) { const l = this.lights[h.id]; h.m.material.opacity = Math.min(0.85, l.level * (0.5 + 0.06 * Math.sin(time * 7 + h.m.id)) + l.flash * 0.4); h.m.visible = h.m.material.opacity > 0.01; }
    for (const s of this.sway) s.g.rotation.z = Math.sin(time * 0.5 + s.at) * s.amount;
    this.moon.rotation.z = Math.sin(time * 0.25) * 0.05;
    this.cranes.forEach((g, i) => { const a = time * 0.22 + i * 2.1; g.position.copy(V(Math.cos(a) * 19, 64 + Math.sin(a) * 9, 11 + i * 3 + Math.sin(time * 0.8 + i) * 1.4)); g.rotation.set(0, Math.PI / 2 - a + Math.PI, 0); g.rotation.y = a; g.wings.forEach((w, s) => (w.rotation.z = (s ? 1 : -1) * (0.25 + 0.45 * Math.sin(time * 3.4 + i)))); });

    if (this.dust.visible) {
      const p = this.dust.geometry.attributes.position, page = this.goal; this.dust.material.color.copy(m.dust);
      this.dustSeeds.forEach(([x, y, z, a, s], i) => { const u = time * s; let h = z + Math.sin(u * 0.9 + a) * 0.9; if (page === CASTLE) h = 10 - ((time * s * 0.8 + z) % 9); if (page === DRAGON) h = 0.6 + ((time * s * 1.6 + z) % 9.5); p.setXYZ(i, x + Math.sin(u * 0.6 + a) * 1.4, h, -(y + Math.cos(u * 0.5 + a) * 1.4)); }); p.needsUpdate = true;
      this.dust.material.size = 0.62 + 0.14 * Math.sin(time * 3);
    }
    if (this.confetti.visible) {
      const o = (this.helper ||= new THREE.Object3D()); this.confettiT += dt; if (this.confettiT > 4) this.confetti.visible = false;
      this.bits.forEach((b, i) => { b.v.y -= 16 * dt; b.v.multiplyScalar(Math.exp(-1.1 * dt)); if (b.p.y > 0.12) { b.p.addScaledVector(b.v, dt); b.r.x += dt * 7; b.r.y += dt * 4; } else b.p.y = 0.12; o.position.copy(b.p); o.rotation.set(b.p.y > 0.13 ? b.r.x : -1.57, b.r.y, b.r.z); o.scale.setScalar(Math.min(1, (4 - this.confettiT) * 1.5)); o.updateMatrix(); this.confetti.setMatrixAt(i, o.matrix); }); this.confetti.instanceMatrix.needsUpdate = true;
    }
  }
}
