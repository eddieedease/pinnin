// Hangar Six: the look. A bright white hangar full of war machines. Your own mech towers over the back and its arms follow the flippers.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Scene, V, UP, sweep, circle, box, shapeOf } from '../scene.js';
import { COLORS as C, GATE, CATAPULT, CHEST } from './layout.js';
import { RIVALS } from './rules.js';
import { Kit, block, tube } from './mech.js';
import { figure, pose, bake } from './figure.js';
import { DIAL, playfieldArt, rampArt, plateArt, capArt, shieldArt, floorArt, skyArt, sparkArt, scoreArt } from './art.js';

const GROUND = -9;
// The five rivals: colours, build and weapons.
export const KITS = [
  { armour: 0x66785a, main: 0x2f3d33, trim: 0xd9a520, eye: 0xff5a1a, look: { crest: 'wedge', shoulder: 'shell', back: 'tank', wide: 1.16, leg: 0.9, calf: 1.2, arm: 1.2, plates: true, rightHand: 'axe' } },
  { armour: 0xf2b21a, main: 0x1d2128, trim: 0xe9edf0, eye: 0xff2a20, look: { crest: 'antenna', shoulder: 'point', back: 'wings', wide: 0.86, leg: 1.16, arm: 0.85, rightHand: 'rifle' } },
  { armour: 0x7768c8, main: 0x2b2454, trim: 0xd5dbe2, eye: 0x6ff6ff, look: { crest: 'hood', shoulder: 'stack', back: 'cape', wide: 0.9, leg: 1.1, rightHand: 'glaive' } },
  { armour: 0xc8301f, main: 0x3a1414, trim: 0xe2d6bd, eye: 0xffc42a, look: { crest: 'horns', shoulder: 'block', back: 'pipes', wide: 1.08, fore: 1.32, calf: 1.15, leftHand: 'ram', rightHand: 'ram' } },
  { armour: 0x262d3a, main: 0x0d1118, trim: 0xd8aa30, accent: 0x8f1230, eye: 0xff1f45, look: { crest: 'crown', shoulder: 'spike', back: 'binders', wide: 1.06, leg: 1.12, skirt: 1.35, leftHand: 'claw', rightHand: 'sword' } },
];
const SIX = { armour: 0xf4f6f8, main: C.blue, trim: C.yellow, eye: 0x49d8ff, look: { crest: 'fin', shoulder: 'wing', back: 'binders' } };
// Where they wait their turn, on the hangar floor.
const BAYS = [[-29, 15], [30, 12], [-30, 37], [31, 35], [-31, 60]];

export class RobotScene extends Scene {
  constructor(renderer, table, physics) {
    super(renderer, table, physics, {
      exposure: 0.9, toneMapping: THREE.NeutralToneMapping, background: 0xcfe2ee, fog: [0xdde8ef, 110, 380], bloom: 0.015,
      film: { vignette: 0.24, grain: 0.012, fringe: 0 }, hemi: [0.62, 0.7, 1.1],
    });
    this.rival = { i: 0, shield: 1, core: 1, rest: 0, warn: 0 }; this.power = 0; this.armour = 1; this.aim = null; this.tall = 21;
  }
  popupArt(label, tier) { return scoreArt(label, [C.blue, 0xd99a00, C.red][tier]); }

  buildSteps() {
    return [
      () => this.buildMaterials(),
      () => { this.buildEnvironment(); this.buildLighting(); },
      () => { this.buildCabinet(); this.buildPlunger(C.red); },
      () => { this.buildWalls(); this.buildRamp(this.table.rails.left); this.buildRamp(this.table.rails.right); this.buildWire(this.table.rails.lift, 20); },
      () => { this.buildToys(); this.buildInserts(); this.buildDial(); this.buildFlippers(this.mat(C.ink), this.mat(C.yellow, { roughness: 0.3 })); },
      () => { this.buildRivals(); this.buildDrones(); this.buildSix(); this.buildSquad(); },
      () => { const from = this.scene.children.length; this.buildHangar(); this.scenery = [...this.scene.children.slice(from), ...this.sentries]; this.buildSparks(); this.buildBolts(); },
    ];
  }

  // Lamps on this bright table are clearly darker while they are off.
  lamp(id, color, extra = {}) { const m = super.lamp(id, color, extra); m.color.multiplyScalar(extra.map ? 0.7 : 0.32); return m; }
  mat(color, o = {}) { return new THREE.MeshStandardMaterial({ color, roughness: 0.42, side: THREE.DoubleSide, ...o }); }
  glow(color, k = 1.6) { return new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: k, roughness: 0.3 }); }

  buildMaterials() {
    this.paint = Object.fromEntries(Object.entries(C).map(([k, v]) => [k, this.mat(v)]));
    this.steel = new THREE.MeshStandardMaterial({ color: 0xaab6c0, metalness: 1, roughness: 0.22 }); this.rubber = this.mat(0x2a333e, { roughness: 0.75 }); this.joint = this.mat(0x3b4654, { roughness: 0.5, metalness: 0.35 });
    this.glass = this.mat(0xbfe2f5, { transparent: true, opacity: 0.26, roughness: 0.08, depthWrite: false });
    this.skin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.36, metalness: 0.12, side: THREE.DoubleSide });
    this.panelLines = new THREE.LineBasicMaterial({ color: 0x33404e, transparent: true, opacity: 0.55 });
  }

  buildEnvironment() {
    // Reflections: a white hall with long light panels and an open door full of sky.
    const env = new THREE.Scene(), put = (x, y, z, w, h, d, col, k = 1) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k) })); m.position.set(x, y, z); env.add(m); };
    env.add(new THREE.Mesh(new THREE.SphereGeometry(20, 24, 16), new THREE.MeshBasicMaterial({ color: 0xc3d2dd, side: THREE.BackSide }))); put(0, -9, 0, 40, 1, 40, 0x7f8d99); put(0, 3, -17, 24, 13, 1, 0xbfe2ff, 1.8);
    for (const x of [-9, 0, 9]) put(x, 13, 0, 2.2, 0.3, 26, 0xffffff, 9); for (const s of [-1, 1]) { put(s * 16, 0, 0, 1, 8, 30, 0x51606e); put(s * 15.6, 4, 0, 1, 0.8, 30, s < 0 ? C.blue : C.red, 1.5); }
    const pm = new THREE.PMREMGenerator(this.renderer); this.scene.environment = pm.fromScene(env, 0.012).texture; this.scene.environmentIntensity = 0.32; pm.dispose(); const sky = skyArt(); sky.mapping = THREE.EquirectangularReflectionMapping; this.scene.background = sky;
  }
  buildLighting() {
    this.hemi = new THREE.HemisphereLight(0xeaf4ff, 0xb9c4cc, 1); this.scene.add(this.hemi);
    const key = this.key = new THREE.SpotLight(0xfff0da, 6400, 0, 0.66, 0.4, 2); key.position.copy(V(-24, 4, 60)); key.target.position.copy(V(1, 23, 0));
    key.castShadow = true; key.shadow.camera.near = 30; key.shadow.camera.far = 120; key.shadow.bias = -0.0006; key.shadow.normalBias = 0.03; this.scene.add(key, key.target);
    const sun = new THREE.DirectionalLight(0xfff0da, 0.85); sun.position.set(-40, 60, 34); this.scene.add(sun); const rim = this.alarm = new THREE.PointLight(0xff3020, 0, 40, 1.6); rim.position.copy(V(GATE.x, 24, 7)); this.scene.add(rim); this.accents.push(rim);
  }

  buildCabinet() {
    const { left, right, bottom, top } = this.table.bounds, w = right - left, h = top - bottom, cx = (left + right) / 2, K = new Kit(this, this.panelLines), P = this.paint;
    this.pf = this.add(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: playfieldArt(this.table.bounds), roughness: 0.55 }), { receive: true }); this.pf.rotation.x = -Math.PI / 2; this.pf.position.copy(V(cx, (top + bottom) / 2, 0));
    // Armoured sides: sloping white shells with a coloured stripe.
    for (const s of [-1, 1]) {
      const x = s < 0 ? left : right, tint = s < 0 ? P.blue : P.red, rail = [[0, 1.5], [s * 0.5, 1.7], [s * 2.1, 1.35], [s * 3.0, 0.2], [s * 2.6, -3.4], [0, -3.4]];
      const shell = (y0, y1, mat, grow = 0) => { const g = new THREE.ExtrudeGeometry(shapeOf(rail.map(([a, b]) => [a + Math.sign(a) * grow, b + (b > 0 ? grow : 0)])), { depth: y1 - y0, bevelEnabled: false }); K.put(mat, g, x, 0, -y1); };
      shell(-1.2, 14, P.white); shell(14, 15.4, tint, 0.05); shell(15.4, 31, P.white); shell(31, 32.2, P.ink, 0.05); shell(32.2, 46, P.white); for (const y of [4, 9, 20, 26, 37, 42]) { K.put(P.pale, box(1.2, 0.12, 3.4), x + s * 1.25, 1.62, -y); this.bolt(x + s * 0.75, y + 2.1, 1.65, 0.15); }
      for (const y of [6.5, 23]) K.put(P.yellow, box(0.9, 0.08, 0.5), x + s * 1.3, 1.62, -y); for (let i = 0; i < 4; i++) K.put(P.ink, box(1.0, 0.1, 0.22), x + s * 1.3, 1.6, -(28.2 + i * 0.5));
      const apron = this.add(new THREE.ExtrudeGeometry(shapeOf([[s * 10, 0.1], [s * 10, 8.3], [s * 2.45, 2.5], [s * 2.45, 0.1]]), { depth: 0.7, bevelEnabled: false }), P.white, { receive: true, cast: true }); apron.rotation.x = -Math.PI / 2;
      const wedge = this.add(new THREE.ShapeGeometry(shapeOf([[s * 9.7, 2.6], [s * 9.7, 7.5], [s * 4.1, 3.25], [s * 4.1, 2.6]])), tint, { receive: true }); wedge.rotation.x = -Math.PI / 2; wedge.position.y = 0.72;
      const card = this.add(new THREE.PlaneGeometry(5.6, 1.25), this.mat(0xffffff, { map: plateArt(s < 0 ? 'NO MERCY' : 'WEAPONS HOT', { w: 573, bar: s < 0 ? '#1f5fd0' : '#e5322d' }) }), { receive: true }); card.rotation.x = -Math.PI / 2; card.position.copy(V(s * 6.8, 1.4, 0.73));
    }
    K.put(P.white, block(w + 6, 4.4, 1.5, { tz: 0.5, oz: -0.2 }), cx, -0.9, 0.95); K.put(P.ink, box(w + 6.04, 0.5, 1.3), cx, -1.6, 1.0); for (const s of [-1, 1]) K.put(P.yellow, box(1.6, 0.52, 1.4), cx + s * 10.5, -1.6, 1.0);
    // Low wall at the back with the sign.
    K.put(P.white, block(w + 6, 5.6, 1.6, { tx: 0.94, tz: 0.6 }), cx, 0.6, -(top + 1.2)); K.put(P.ink, block(15, 2.9, 0.5, { tx: 0.95 }), cx, 1.9, -(top + 0.55)); K.done(this.scene);
    const sign = this.add(new THREE.PlaneGeometry(13.4, 2.3), this.lamp('sign', 0xffffff, { map: plateArt('HANGAR SIX', { w: 1024, h: 176, bg: '#1b2430', ink: '#ffffff' }), roughness: 0.4 })); sign.position.copy(V(cx, top + 0.25, 1.92));
    const under = this.add(new THREE.BoxGeometry(w, 0.4, h), P.slate); under.position.copy(V(cx, 22, -0.4));
  }

  buildWalls() {
    const plates = {}, tops = [];
    for (const w of this.table.walls) { const pts = w.pts.map(([x, y]) => V(x, y, 0)); (plates[w.color] ||= []).push(sweep(pts, [[-w.r, 0], [-w.r, 0], [w.r, 0], [w.r, 0], [w.r, w.h], [w.r, w.h], [-w.r, w.h], [-w.r, w.h]], { caps: true })); tops.push(sweep(pts, circle(w.r * 1.2, 8, 0, w.h), { caps: true })); }
    for (const [k, list] of Object.entries(plates)) this.add(mergeGeometries(list), this.paint[k], { cast: true, receive: true }); this.add(mergeGeometries(tops), this.paint.slate, { cast: true });
    this.add(mergeGeometries(this.table.gates.map((g) => sweep(g.pts.map(([x, y]) => V(x, y, 1.35)), circle(0.05, 6)))), this.steel);
    // Machinery in the closed corners next to the gate.
    const K = new Kit(this, this.panelLines), P = this.paint; for (const s of [-1, 1]) { K.put(P.white, block(1.2, 1.5, 2.2, { tx: 0.8, tz: 0.8 }), s * 7.2, 0.75, -28.4); K.put(s < 0 ? P.blue : P.red, block(0.9, 0.3, 1.7), s * 7.2, 1.6, -28.4); K.put(this.joint, tube(0.34, 1.9), s * 7.2, 0.95, -30.3); }
    K.put(P.white, block(1.4, 1.2, 1.4, { tx: 0.8, tz: 0.8 }), 3.7, 0.6, -30.8); K.put(P.white, block(1.0, 1.1, 2.0, { tx: 0.8 }), -3.1, 0.55, -29.4); K.done(this.scene);
  }

  hoop(s, r, base, u = 0.7) {
    const q = V(...r.at(s)), t = V(...r.tangent(s)); let f = t; for (let k = s; Math.abs(f.y) > 0.95 && k > base; k -= r.ds) f = V(...r.tangent(k)); if (Math.abs(f.y) > 0.95) f = V(...r.tangent(s + 6));
    const side = new THREE.Vector3().crossVectors(f, UP).normalize(), up = new THREE.Vector3().crossVectors(side, t).normalize(), pts = [];
    for (let k = 0; k <= 10; k++) { const a = Math.PI + 0.1 + ((Math.PI - 0.2) * k) / 10; pts.push(q.clone().addScaledVector(side, u * Math.cos(a)).addScaledVector(up, 0.66 + u * Math.sin(a))); } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.055, 6);
  }
  buildWire(r, from, to = r.n) {
    const pts = [], parts = []; for (let i = from; i < to; i += 3) pts.push(V(...r.pts[i])); pts.push(V(...r.pts[to]));
    for (const [u, v] of [[-0.38, 0.03], [0.38, 0.03], [-0.68, 0.62], [0.68, 0.62]]) parts.push(sweep(pts, circle(0.06, 8, u, v), { caps: true })); for (let s = from * r.ds; s < to * r.ds; s += 2.6) parts.push(this.hoop(s, r, from * r.ds)); parts.push(this.hoop(to * r.ds - 0.02, r, from * r.ds));
    this.add(mergeGeometries(parts.map((g) => g.toNonIndexed())), this.steel, { cast: true });
  }
  buildRamp(r) {
    const split = Math.round(r.nearest(r.points[r.rampPoints - 1]) / r.ds), w = r.width, tint = this.paint[r.color], pts = []; for (let i = 0; i < split; i += 3) pts.push(V(...r.pts[i])); pts.push(V(...r.pts[split]));
    this.add(sweep(pts, [[-w, 0], [w, 0]], { closed: false }), this.mat(0xffffff, { map: rampArt(C[r.color]), roughness: 0.35 }), { cast: true, receive: true }); this.add(sweep(pts, [[-w, -0.14], [w, -0.14]], { closed: false }), this.paint.white, { cast: true });
    this.add(mergeGeometries([-w, w].map((u) => sweep(pts, [[u, -0.14], [u, 0.8]], { closed: false }))), this.glass).renderOrder = 4; this.add(mergeGeometries([-w, w].map((u) => sweep(pts, circle(0.1, 8, u, 0.82), { caps: true }))), tint, { cast: true });
    this.buildWire(r, split); const s = r.sAtHeight(2.0), [x, y, z] = r.at(s), g = new THREE.Group(); g.position.copy(V(x, y, z + 1.35)); this.scene.add(g); // name plate over the ramp
    this.add(box(3.0, 0.9, 0.16), this.paint.white, { parent: g, cast: true }); const t = this.add(new THREE.PlaneGeometry(2.8, 0.72), this.mat(0xffffff, { map: plateArt(r.name, { w: 498, bg: r.color === 'blue' ? '#1f5fd0' : '#e5322d', ink: '#ffffff' }) }), { parent: g }); t.position.z = 0.09; g.rotation.x = -0.5; for (const q of [-1, 1]) { const leg = this.add(new THREE.CylinderGeometry(0.07, 0.07, 1.1, 8), this.steel, { cast: true }); leg.position.copy(V(x + q * (w + 0.05), y, z + 0.8)); }
  }

  buildToys() {
    const T = this.table, P = this.paint;
    T.bumpers.forEach((b, i) => {
      const tint = [C.blue, C.yellow, C.red][i], g = new THREE.Group(); g.position.copy(V(b.x, b.y, 0)); this.scene.add(g); const k = new Kit(this, this.panelLines);
      k.put(P.white, new THREE.CylinderGeometry(b.r * 0.84, b.r, 0.95, 8).toNonIndexed(), 0, 0.47, 0); k.put(this.steel, tube(b.r * 0.42, 0.9), 0, 1.3, 0, 0, 0, 0, false); k.put([P.blue, P.yellow, P.red][i], new THREE.CylinderGeometry(b.r * 0.72, b.r * 0.84, 0.34, 8).toNonIndexed(), 0, 1.72, 0); k.done(g);
      const ring = this.add(new THREE.TorusGeometry(b.r * 0.97, 0.12, 10, 40), this.lamp(b.id, tint), { parent: g }); ring.rotation.x = Math.PI / 2; ring.position.y = 0.75; this.bumperRings[b.id] = { ring, t: 0 };
      const top = this.add(new THREE.CircleGeometry(b.r * 0.6, 32), this.mat(0xffffff, { map: capArt('0' + (i + 1), tint, i === 1 ? '#1b2430' : '#ffffff') }), { parent: g }); top.rotation.x = -Math.PI / 2; top.position.y = 1.9;
    });
    const plate = (t, map, h, color) => { const dx = t.b[0] - t.a[0], dy = t.b[1] - t.a[1], face = this.lamp(t.id, color, { map, roughness: 0.35 }), m = this.add(new THREE.BoxGeometry(Math.hypot(dx, dy) - 0.06, h, 0.24), [P.white, P.white, P.white, P.white, face, face], { cast: true }); m.position.copy(V((t.a[0] + t.b[0]) / 2, (t.a[1] + t.b[1]) / 2, h / 2 + 0.04)); m.rotation.y = Math.atan2(dy, dx); return m; };
    const cell = capArt('cell', C.yellow, '#1b2430'), nut = [capArt('bolt', C.blue), capArt('bolt', C.red)]; for (const t of T.targets) { if (t.id.startsWith('cell')) plate(t, cell, 1.15, 0xffffff); if (t.id.startsWith('bolt')) plate(t, nut[t.a[0] < 0 ? 0 : 1], 1.25, 0xffffff); }
    for (const s of T.slings) {
      const left = s.id === 'slingL', m = this.add(new THREE.ExtrudeGeometry(shapeOf([s.a, s.b, s.c]), { depth: 0.16, bevelEnabled: false }), P.white, { cast: true, receive: true }); m.rotation.x = -Math.PI / 2; m.position.y = 0.9; const c = [0, 1].map((k) => (s.a[k] + s.b[k] + s.c[k]) / 3);
      const inner = this.add(new THREE.ShapeGeometry(shapeOf([s.a, s.b, s.c].map((p) => p.map((v, k) => c[k] + (v - c[k]) * 0.66)))), left ? P.blue : P.red, { receive: true }); inner.rotation.x = -Math.PI / 2; inner.position.y = 1.07; for (const q of [s.a, s.b, s.c]) this.bolt(...q, 1.1, 0.19); this.add(sweep([V(...s.a, 0.5), V(...s.b, 0.5)], circle(0.15)), this.lamp(s.id, C.yellow), { cast: true });
    }
    // The catapult: a sled with a fist on it that throws the ball.
    const [cx, cy] = CATAPULT, sled = this.sled = new THREE.Group(); sled.position.copy(V(cx, cy, 0)); this.scene.add(sled); const k = new Kit(this, this.panelLines); k.put(P.yellow, block(1.7, 0.3, 1.5), 0, -0.25, 0); k.put(P.white, block(1.3, 0.9, 0.5, { tx: 0.8 }), 0, 0.35, -0.95); k.done(sled);
    const rails = []; for (const s of [-1, 1]) rails.push(box(0.14, 5.0, 0.14).translate(cx + s * 1.05, 2.5, -(cy + 1.3))); for (let z = 0.8; z < 5; z += 1) rails.push(box(2.2, 0.1, 0.1).translate(cx, z, -(cy + 1.35))); this.add(mergeGeometries(rails), P.yellow, { cast: true }); this.sledZ = 0;
  }

  buildInserts() {
    const flat = (geo, id, color, x, y, rot = 0, extra) => { const m = this.add(geo, this.lamp(id, color, extra), { receive: true }); m.rotation.set(-Math.PI / 2, 0, rot); m.position.copy(V(x, y, 0.035)); return m; }, arrow = new THREE.ShapeGeometry(shapeOf([[-0.6, -0.6], [0, -0.15], [0.6, -0.6], [0.6, 0], [0, 0.65], [-0.6, 0]]));
    for (const [id, color, x, y, rot] of [['shotOrbitL', C.red, -8.5, 23.9, 0.1], ['shotLeft', C.cyan, -4.1, 23.3, 0.12], ['shotGate', C.yellow, GATE.x, 23.5, 0], ['shotCatapult', C.red, 1.95, 24.2, -0.08], ['shotRight', C.cyan, 4.1, 23.3, -0.12], ['shotOrbitR', C.red, 8.5, 23.9, -0.1]]) flat(arrow, id, color, x, y, rot);
    for (const s of this.table.sensors) if (s.kind === 'lane') flat(new THREE.CircleGeometry(0.66, 32), s.id, 0xffffff, s.x, s.y - 0.1, 0, { map: capArt(s.letter, C.blue) }); else if (s.kind !== 'orbit') flat(new THREE.CircleGeometry(0.42, 6), s.id, s.kind === 'outlane' ? C.red : C.cyan, s.x, s.y);
    for (let i = 0; i < 5; i++) flat(new THREE.CircleGeometry(0.44, 6), 'rival' + i, 0xffffff, (i - 2) * 1.12, 7.85, 0, { map: capArt(String(i + 1), [0x6f8f4a, 0xd99a00, 0x7c66d6, 0xd8402f, 0x2b3342][i]) });
    const sh = capArt('shield', C.blue), fi = capArt('fist', C.red); for (let i = 0; i < 4; i++) flat(new THREE.PlaneGeometry(0.72, 0.72), 'armour' + i, 0xffffff, -4.95 + i * 0.1 + (i % 2) * 0, 12.2 + i * 0.92, 0, { map: sh }); for (let i = 0; i < 3; i++) flat(new THREE.PlaneGeometry(0.78, 0.78), 'power' + i, 0xffffff, 4.85 - i * 0.1, 12.5 + i * 1.05, 0, { map: fi });
    flat(new THREE.CircleGeometry(0.8, 32), 'save', 0xffffff, 0, 3.9, 0, { map: capArt('1UP', C.blue) });
  }
  buildDial() {
    const n = this.needle = new THREE.Group(); n.position.copy(V(DIAL.x, DIAL.y, 0.1)); this.scene.add(n); const m = this.add(new THREE.ExtrudeGeometry(shapeOf([[-0.3, 2.9], [0.3, 2.9], [0.08, DIAL.r + 0.1], [-0.08, DIAL.r + 0.1]]), { depth: 0.12, bevelEnabled: false }), this.glow(C.red, 0.7), { parent: n, cast: true }); m.rotation.x = -Math.PI / 2; n.visible = false;
  }

  // ---- Robots ------------------------------------------------------------------
  mech(k, scale, { lite = false, ink = true, ...look } = {}) {
    const eye = this.glow(k.eye, 2), r = figure({ skin: this.skin, ink: ink ? this.panelLines : null, eye, lite }, { a: k.armour, m: k.main, t: k.trim, r: k.accent ?? (k === SIX ? C.red : k.main) }, { ...k.look, ...look });
    const w = new THREE.Group(); w.scale.setScalar(scale); w.add(r.g); this.scene.add(w); return { ...r, w, eye };
  }
  buildRivals() {
    const P = this.paint, [hx] = CHEST;
    this.fighters = KITS.map((k, i) => {
      const r = pose(this.mech(k, 0.72), { legL: [0.3, 0.2, 0.3], legR: [-0.2, 0.2, 0.25], drop: 0.35 }); r.w.visible = i === 0; return r;
    });
    const ring = this.add(new THREE.CylinderGeometry(1.9, 2.15, 0.9, 6), P.slate, { cast: true, receive: true }); ring.position.copy(V(hx, 31.7, 0.05));
    // The shield: two plates in the colour of the rival.
    const gx = GATE.x, face = this.shieldFace = this.lamp('shield', 0xffffff, { map: shieldArt(), roughness: 0.3 }); this.shield = new THREE.Group(); this.scene.add(this.shield);
    for (const s of [-1, 1]) { const len = Math.hypot(GATE.half, 0.6), m = this.add(new THREE.BoxGeometry(len, 2.5, 0.3), [this.joint, this.joint, this.joint, this.joint, face, face], { parent: this.shield, cast: true }); m.position.copy(V(gx + s * GATE.half / 2, GATE.y + 0.12, 1.3)); m.rotation.y = s * Math.atan2(0.6, GATE.half); }
    this.crest = this.add(new THREE.CylinderGeometry(0.5, 0.5, 0.16, 6).rotateX(Math.PI / 2), P.yellow, { parent: this.shield, cast: true }); this.crest.position.copy(V(gx, GATE.y - 0.42, 1.5)); this.sink = 0;
    // The core at the end of the gate.
    const coreMat = this.lamp('core', C.yellow); this.coreBall = this.add(new THREE.IcosahedronGeometry(0.62, 1), coreMat); this.coreBall.position.copy(V(gx, GATE.back - 0.1, 0.85)); const hoop = this.add(new THREE.TorusGeometry(0.86, 0.12, 8, 6), P.red); hoop.position.copy(V(gx, GATE.back - 0.2, 0.9));
    this.lean = 0; this.fall = 0; this.shown = 0; this.beamT = 0; const bm = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 0.7, 0.4), transparent: true, opacity: 0, depthWrite: false, fog: false }); this.beam = this.add(new THREE.CylinderGeometry(0.5, 1.5, 34, 16, 1, true).rotateX(Math.PI / 2), bm); this.beam.position.copy(V(hx, 13.5, 2.9)); this.beam.rotation.x = 0.17; this.beam.visible = false;
  }
  buildDrones() {
    this.drones = this.physics.movers.map((m, i) => {
      const g = new THREE.Group(), K = new Kit(this, this.panelLines), P = this.paint; this.scene.add(g); K.put(P.ink, block(0.95, 0.5, 1.5, { tx: 0.6, tz: 0.7 }), 0, 0.8, 0.05); K.put(P.yellow, block(0.7, 0.26, 1.7, { tx: 0.4, tz: 0.55, oz: -0.2 }), 0, 1.15, 0); for (const s of [-1, 1]) { K.put(P.yellow, block(1.2, 0.1, 0.6, { tx: 0.9, tz: 0.4 }), s * 0.85, 1.0, -0.1, 0, 0, s * 0.18); K.put(P.slate, tube(0.07, 1.0, 8), s * 0.34, 0.55, 0.75, Math.PI / 2); } K.done(g);
      this.add(new THREE.BoxGeometry(0.5, 0.09, 0.1), this.glow(0xff2a20, 2.4), { parent: g }).position.set(0, 0.86, 0.72); const rot = [-1, 1].map((s) => { const q = this.add(new THREE.CylinderGeometry(0.48, 0.48, 0.05, 20), this.glass, { parent: g }); q.position.set(s * 1.15, 1.1, 0); const b = this.add(box(0.9, 0.05, 0.1), P.ink, { parent: g }); b.position.set(s * 1.15, 1.14, 0); return b; }); return { m, g, rot, gone: 1, i };
    });
  }
  // Your robot, Unit Six.
  buildSix() {
    const r = this.six = this.mech(SIX, 3.15, { noLegs: true }); this.sixEye = r.eye; r.g.position.y = 0; r.w.position.copy(V(0.8, 53, -3.2));
    const no = plateArt('06', { w: 200, h: 128, bg: '#f4f6f8', ink: '#e5322d' }); for (const { a, s } of r.arms) { const q = this.add(new THREE.PlaneGeometry(0.56, 0.36), this.mat(0xffffff, { map: no }), { parent: a }); q.position.set(s * 0.45, 0.22, 0.6); }
    this.punch = [0, 0]; this.cheer = 0; this.sway = 0; this.poseSix(0, 0);
  }
  // A squad of small mecha on the table: two gunners on the slings, guards by the ramps and at the plunger end, blades on the bumpers, sentries along the sides.
  buildSquad() {
    const WHITE = { ...SIX, look: { crest: 'fin', shoulder: 'wing' } }, RED = { ...WHITE, armour: C.red, main: 0x232a33, accent: C.ink, trim: C.white }, BLUE = { ...WHITE, main: 0xeef1f4, armour: 0x1b52b8, accent: C.ink }, GOLD = { ...WHITE, armour: C.yellow, main: C.ink, accent: C.ink, trim: C.white };
    const eyes = this.squadEyes = { c: this.glow(0x49d8ff, 2), r: this.glow(0xff2a20, 2) }, STANCE = { legL: [0.42, 0.24, 0.45], legR: [-0.3, 0.26, 0.35], drop: 0.75 };
    const make = (k, look, p, eye) => { const r = pose(this.mech(k, 1, { lite: true, ink: false, ...look }), p); this.scene.remove(r.w); return bake(r, { skin: this.skin, eye }); };
    const aim = { ...STANCE, lean: 0.12, head: [0.1, 0], left: [0.9, -0.1, 0.75], right: [0.75, 0.1, 0.8] }, guard = { ...STANCE, lean: 0.08, head: [0.15, 0], left: [0.2, 0.35, 0.7], right: [0.35, 0.3, 1.5] };
    const T = { gunB: make(BLUE, { rightHand: 'rifle', back: 'wings' }, { ...aim, right: [0.5, 0.1, 0.95] }, eyes.c), gunR: make(RED, { rightHand: 'rifle', back: 'wings', crest: 'antenna' }, { ...aim, right: [0.5, 0.1, 0.95] }, eyes.r), blade: make(WHITE, { rightHand: 'sword', back: 'binders' }, guard, eyes.c), axe: make(RED, { rightHand: 'axe', shoulder: 'spike', crest: 'horns' }, guard, eyes.r), spear: make(BLUE, { rightHand: 'glaive', shoulder: 'point', crest: 'wedge' }, guard, eyes.c), gold: make(GOLD, { rightHand: 'sword', shoulder: 'point', crest: 'antenna' }, guard, eyes.r) };
    const put = (t, x, y, z, k, ry = 0, parent = this.scene) => { const g = T[t].clone(); g.scale.setScalar(k); if (parent === this.scene) g.position.copy(V(x, y, z)); else g.position.set(x, z, -y); g.rotation.y = ry; parent.add(g); return g; };
    put('gunB', -5.95, 11.35, 1.07, 0.24, 2.6); put('gunR', 5.95, 11.35, 1.07, 0.24, -2.6); put('spear', -8.3, 4.6, 0.75, 0.33, 2.5); put('axe', 8.3, 4.6, 0.75, 0.33, -2.5);
    put('blade', -7.35, 28.4, 1.75, 0.23, 0.25); put('blade', 7.35, 28.4, 1.75, 0.23, -0.25); this.capBots = ['spear', 'gold', 'axe'].map((t, i) => { const b = this.table.bumpers[i]; return { g: put(t, b.x, b.y, 1.9, 0.21, [0.5, 0, -0.5][i]), id: b.id }; });
    const { left, right } = this.table.bounds; this.sentries = []; for (const s of [-1, 1]) for (const [i, y] of [2, 11.5, 17.5, 23.6, 34.5, 39.5].entries()) this.sentries.push(put(i % 2 ? 'blade' : s < 0 ? 'gunB' : 'gunR', (s < 0 ? left : right) + s * 1.3, y, 1.62, 0.34, -s * 0.9));
  }
  poseSix(time, dt) {
    const r = this.six, up = this.rival.parade || this.cheer > 0;
    r.arms.forEach(({ a, e, s }, i) => {
      const f = this.physics.flippers[i], want = f && f.pressed ? 1 : 0; this.punch[i] += (want - this.punch[i]) * Math.min(1, dt * (want ? 26 : 10)); const p = this.punch[i], c = up ? 1 : 0, j = this.sixUp = (this.sixUp || 0) + (c - (this.sixUp || 0)) * Math.min(1, dt * 3);
      a.rotation.set((-0.62 - p * 0.42) * (1 - j) - 2.75 * j, 0, -s * (-0.34 * (1 - j) - 0.3 * j)); e.rotation.x = (-1.0 + p * 0.55) * (1 - j) - 0.25 * j - Math.abs(Math.sin(time * 5)) * 0.25 * j;
    });
    r.body.position.y = Math.sin(time * 1.1) * 0.05; r.body.rotation.z = this.sway * 0.16; r.head.rotation.y = Math.sin(time * 0.43) * 0.12 - this.sway * 0.3; const b = this.physics.balls.find((q) => q.x < 10); r.head.rotation.x = b ? 0.42 - Math.min(0.24, b.y * 0.006) : 0.15; if (b) r.head.rotation.y += Math.max(-0.35, Math.min(0.35, b.x * 0.05));
  }

  // ---- The hangar ----------------------------------------------------------------
  buildHangar() {
    const P = this.paint, art = floorArt(); art.wrapS = art.wrapT = THREE.RepeatWrapping; art.repeat.set(3, 3); const floor = this.add(new THREE.PlaneGeometry(300, 300), this.mat(0xffffff, { map: art, roughness: 0.55 }), { receive: true }); this.ground = floor; floor.rotation.x = -Math.PI / 2; floor.position.copy(V(0.8, 60, GROUND));
    const K = new Kit(this, this.panelLines), put = (m, g, x, y, z, ...r) => K.put(m, g, x, z, -y, ...r);
    for (const s of [-1, 1]) {
      const tint = s < 0 ? P.blue : P.red, X = 0.8 + s * 50; put(P.white, box(2, 44, 170), X, 50, 13); put(tint, box(2.1, 3, 170.2), X, 50, 9); put(P.slate, box(2.15, 1, 170.3), X, 50, -6); for (let y = -30; y < 130; y += 16) put(P.pale, block(3.4, 44, 2.2, { tx: 0.7 }), X - s * 1.4, y, 13);
      for (let y = -24; y < 128; y += 16) put(this.sixLight ||= this.glow(0xffffff, 0.9), box(0.3, 1.2, 9), X - s * 1.2, y, 21, 0, 0, 0, false);
      // Table stand.
      for (const y of [3, 42]) put(P.slate, block(2.2, 7, 2.2, { tx: 0.7, tz: 0.7 }), 0.8 + s * 9, y, -5.4);
      // Parts racks and crates close to the table.
      const rx = 0.8 + s * 19.5; for (let i = 0; i < 2; i++) { const y = s < 0 ? [1, 26.5][i] : [25, 47][i]; put(tint, box(3.6, 2.4, 3.2), rx, y, GROUND + 1.2); put(P.white, box(3.7, 0.5, 3.3), rx, y, GROUND + 2.0); put(P.yellow, box(2.4, 1.7, 2.3), rx + s * 0.5, y + 0.2, GROUND + 3.25); } for (let i = 0; i < 3; i++) put(this.rubber, tube(0.9, 2.4), rx + (i - 1) * 2 + s * 1.5, s < 0 ? 45 : 1.5, GROUND + 1.2);
    }
    // Door frame at the far end, open to the sky, with roof beams above.
    put(P.white, box(102, 12, 3), 0.8, 128, 41); for (const s of [-1, 1]) { put(P.white, box(22, 46, 3), 0.8 + s * 41, 128, 14); put(P.yellow, box(1.4, 44, 3.2), 0.8 + s * 29.6, 128, 13); } for (let y = 62; y < 128; y += 16) { put(P.pale, box(100, 1.6, 1.2), 0.8, y, 36); put(this.sixLight, box(60, 0.3, 1.6), 0.8, y + 8, 35, 0, 0, 0, false); }
    // Bays: gantry, platform and number.
    BAYS.forEach(([x, y], i) => {
      const s = Math.sign(x), tint = s < 0 ? P.blue : P.red; put(P.slate, block(9.5, 0.7, 8, { tx: 0.94, tz: 0.94 }), x, y, GROUND + 0.35); put(P.yellow, box(9.1, 0.12, 0.5), x, y - 3.5, GROUND + 0.76); for (const q of [-1, 1]) { put(P.white, block(0.8, 19, 1.2, { tx: 0.75 }), x + q * 5.3, y + 3, GROUND + 9.5); put(tint, box(0.9, 1.2, 1.3), x + q * 5.25, y + 3, GROUND + 15); } put(P.white, box(11.6, 1.5, 1.6), x, y + 3, GROUND + 19);
      const n = this.add(new THREE.PlaneGeometry(6.5, 1.2), this.mat(0xffffff, { map: plateArt(RIVALS[i].name.toUpperCase(), { w: 690, bg: '#1b2430', ink: '#ffffff', bar: '#ffc61a' }) })); n.position.copy(V(x, y + 2.15, GROUND + 19));
    });
    K.done(this.scene);
    this.parked = KITS.map((k, i) => { const r = pose(this.mech(k, 1.42), { legL: [0.25, 0.2, 0.25], legR: [-0.16, 0.2, 0.2], drop: 0.3, left: [0.15, 0.3, 0.45], right: [0.3, 0.3, 1.1] }), [x, y] = BAYS[i]; r.w.position.copy(V(x, y, GROUND + 0.7)); r.w.rotation.y = Math.sign(x) * -0.6; return { ...r, slump: 0 }; });
  }

  buildSparks() {
    const n = 140; this.sparkMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.07, 0.07, 0.42), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), n); this.sparkMesh.frustumCulled = false; this.sparks = Array.from({ length: n }, () => ({ life: 0, p: new THREE.Vector3(), v: new THREE.Vector3() })); for (let i = 0; i < n; i++) this.sparkMesh.setColorAt(i, new THREE.Color([0xffc61a, 0xff8a1a, 0xffffff][i % 3]).multiplyScalar(2.2)); this.scene.add(this.sparkMesh); this.nextSpark = 0; this.dummy = new THREE.Object3D();
    this.smoke = Array.from({ length: 7 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.puff ||= sparkArt(), transparent: true, opacity: 0, depthWrite: false, color: 0xffffff })); s.visible = false; this.scene.add(s); return { s, t: 1, v: new THREE.Vector3() }; });
  }
  burst(at, n, k = 1) { for (let i = 0; i < n; i++) { const s = this.sparks[this.nextSpark++ % this.sparks.length], a = Math.random() * 6.3, q = (3 + Math.random() * 10) * k; s.life = 0.35 + Math.random() * 0.5; s.p.copy(at); s.v.set(Math.cos(a) * q, (2 + Math.random() * 9) * k, Math.sin(a) * q + 4); } }
  clouds(at, r) { this.smoke.forEach((q) => { q.t = 0; q.s.visible = true; q.s.position.copy(at); q.v.randomDirection().multiplyScalar(r); q.v.y = Math.abs(q.v.y) * 0.8 + 0.6; }); }

  onEvent(kind, id) {
    const chest = V(CHEST[0], 29.8, 4.8), gate = V(GATE.x, GATE.y - 0.6, 1.5);
    if (kind === 'hit') { this.lean = Math.min(1.4, 0.45 + id * 0.3); this.burst(this.rival.shield > 0 ? gate : chest, 10 + id * 9); } if (kind === 'break') { this.burst(gate, 50, 1.3); this.clouds(gate, 2.5); }
    if (kind === 'win') { this.fallen = id; this.fall = 0.001; this.burst(chest, 80, 1.5); this.clouds(chest, 5); this.cheer = 2.6; } if (kind === 'blast') { this.beamT = 0.5; } if (kind === 'dodge') this.swayV = id === 'x' ? 1 : (this.swaySide = -(this.swaySide || 1));
    if (kind === 'down') { const d = this.drones[id]; this.burst(d.g.position.clone().add(new THREE.Vector3(0, 0.9, 0)), 34); }
  }

  animate(dt, time) {
    const R = this.rival, warn = R.warn || 0, pulse = 0.5 + 0.5 * Math.sin(time * 14); this.setLamp('sign', true);
    // The rival: recoils when hit, topples when beaten, and the next one rises out of the floor.
    this.lean *= Math.exp(-5 * dt); if (this.fall > 0 && (this.fall += dt) > 1.25) { this.fall = 0; this.shown = 0; } const cur = this.fall > 0 ? this.fallen : R.i; this.shown = Math.min(1, this.shown + dt * 0.8); const up = 1 - (1 - this.shown) ** 3;
    this.fighters.forEach((f, i) => {
      f.w.visible = i === cur && !(R.parade && this.fall <= 0); if (!f.w.visible) return; const t = this.fall > 0 ? Math.min(1, this.fall / 1.1) ** 2 : 0, guard = 1 - this.sink;
      f.w.position.copy(V(CHEST[0], 31.7 + this.lean * 0.35, 0.5 - 8.5 * (1 - up) - 8 * t)); f.w.rotation.set(-this.lean * 0.2 - t * 0.7, 0, t * 0.5); f.body.position.y = Math.sin(time * 1.7) * 0.05; f.head.rotation.set(0.22, Math.sin(time * 0.9) * 0.16, 0);
      for (const { a, e, s } of f.arms) { const armed = s > 0 ? 1 : 0; a.rotation.x = -0.3 - 0.25 * guard - warn * (armed ? 0.9 : 0.4) * (0.85 + 0.15 * pulse); e.rotation.x = -(armed ? 1.25 : 0.7) - 0.3 * guard + warn * 0.25; a.rotation.z = s * (0.34 - 0.12 * guard); if (armed && KITS[i].look.rightHand === 'rifle') { a.rotation.x = -0.25 - warn * 0.35; e.rotation.x = -0.35; } }
      f.eye.emissiveIntensity = 1.5 + warn * 4 * pulse; f.core.scale.setScalar(1 + warn * (0.8 + 0.5 * pulse));
    });
    const k = KITS[R.i]; if (this.tinted !== R.i) { this.tinted = R.i; const c = new THREE.Color(k.armour).lerp(new THREE.Color(0xffffff), 0.15); this.shieldFace.color.copy(c); if (this.shieldFace.userData.cheap) this.shieldFace.userData.cheap.color.copy(c); }
    const down = this.physics.off.has('shield'); this.sink += ((down ? 1 : 0) - this.sink) * Math.min(1, dt * 9); this.shield.position.y = -3.1 * this.sink; this.shield.visible = this.sink < 0.97; this.shield.position.z = -this.lean * 0.3; this.crest.rotation.z = time * 0.6;
    this.coreBall.rotation.set(time * 1.3, time * 1.7, 0); this.coreBall.scale.setScalar((0.75 + 0.35 * (R.core ?? 1)) * (1 + (down ? 0.1 * Math.sin(time * 9) : 0)));
    this.alarm.intensity = warn * 260 * pulse; this.beamT = Math.max(0, this.beamT - dt); this.beam.visible = this.beamT > 0; this.beam.material.opacity = Math.min(0.85, this.beamT * 2.4); const th = 0.4 + this.beamT * 1.6; this.beam.scale.set(th, th, 1);
    for (const c of this.capBots) { const t = this.bumperRings[c.id].t; c.g.position.y = 1.9 - 0.3 * t; } this.squadEyes.r.emissiveIntensity = 2 + warn * 4 * pulse;
    // Drones hover in, and drop away when they are shot.
    for (const d of this.drones) { d.gone += ((d.m.down ? 1 : 0) - d.gone) * Math.min(1, dt * (d.m.down ? 10 : 3)); d.g.visible = d.gone < 0.97; d.g.position.copy(V(d.m.x ?? 0, d.m.y, d.m.down ? -3 * d.gone : 9 * d.gone + Math.sin(time * 4 + d.i * 2) * 0.1)); d.g.rotation.z = -Math.cos(time * d.m.speed) * 0.2; for (const q of d.rot) q.rotation.y += dt * 40; }
    // Unit Six copies your flippers and leans out of the way when you dodge.
    this.cheer = Math.max(0, this.cheer - dt); this.sway += ((this.swayV || 0) - this.sway) * Math.min(1, dt * 8); if (this.swayV) { this.swayV *= Math.exp(-3 * dt); if (this.swaySide) { this.swayV = this.swaySide * Math.abs(this.swayV); } if (Math.abs(this.swayV) < 0.02) this.swayV = 0; } this.poseSix(time, dt); this.sixEye.emissiveIntensity = 1.5 + Math.max(...this.punch) * 1.6 + this.power * 0.4;
    // The needle and the catapult sled.
    this.needle.visible = this.aim !== null; if (this.aim !== null) this.needle.rotation.y = -this.aim * DIAL.swing; const fly = this.physics.balls.find((b) => b.rail?.id === 'lift' && b.s < 8), goal = fly ? Math.min(4.4, Math.max(0, fly.z)) : 0; this.sledZ += (goal - this.sledZ) * Math.min(1, dt * (fly ? 40 : 4)); this.sled.position.y = this.sledZ - 0.15;
    if (this.parked) this.parked.forEach((p, i) => { const beaten = R.parade || i < R.i; p.w.visible = this.ground.visible && (beaten || i !== R.i); p.slump += ((beaten ? 1 : 0) - p.slump) * Math.min(1, dt * 2); p.body.rotation.x = 0.32 * p.slump; p.head.rotation.x = 0.5 * p.slump; p.head.rotation.y = beaten ? 0 : Math.sin(time * 0.5 + i * 2) * 0.3; p.eye.emissiveIntensity = beaten ? 0.08 : 1.3; });
    const o = this.dummy; let live = false; this.sparks.forEach((s, i) => { if (s.life > 0) { live = true; s.life -= dt; s.v.y -= 26 * dt; s.p.addScaledVector(s.v, dt); if (s.p.y < 0.06) { s.p.y = 0.06; s.v.y *= -0.4; } o.position.copy(s.p); o.lookAt(s.p.x + s.v.x, s.p.y + s.v.y, s.p.z + s.v.z); o.scale.setScalar(Math.min(1, s.life * 4)); } else o.scale.setScalar(0); o.updateMatrix(); this.sparkMesh.setMatrixAt(i, o.matrix); }); this.sparkMesh.visible = live; if (live) this.sparkMesh.instanceMatrix.needsUpdate = true;
    for (const q of this.smoke) if (q.t < 1) { q.t += dt * 0.9; q.s.position.addScaledVector(q.v, dt); q.s.scale.setScalar(1.5 + q.t * 5); q.s.material.opacity = 0.55 * Math.max(0, 1 - q.t); q.s.visible = q.t < 1; }
  }
}
