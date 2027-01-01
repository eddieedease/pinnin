// Rust District: the look. A scrapyard at sunset, with a crane that reaches over the table.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Scene, V, UP, sweep, circle, box, shapeOf } from '../scene.js';
import { COLORS as C, PLATFORM_Z, CRANE_Y, PARTS } from './layout.js';
import { playfieldArt, platformArt, plateArt, capArt, smokeArt, wornMetal, greaseMap, scoreArt, partArt, rampArt, iconArt, skyArt, sandArt, CAR_BOX, PART_ORDER } from './art.js';

const LAMP = new THREE.Color(0xffd6a0), HAZE = new THREE.Color(0xbfd4e6), SIREN = new THREE.Color(0xff3a1c);
const GROUND = -9, MAST = [-14.4, 25.5], BOOM = 9.2;   // the yard floor, the crane's foot, and how high its arm is

export class RustScene extends Scene {
  constructor(renderer, table, physics) {
    super(renderer, table, physics, {
      exposure: 1, toneMapping: THREE.NeutralToneMapping, background: 0xe0935a, fog: [0xdd8f58, 75, 260], bloom: 0.1,
      film: { vignette: 0.42, grain: 0.03, fringe: 0.001 }, hemi: [1.5, 1.7, 2.3],
    });
  }

  popupArt(label, tier) { return scoreArt(label, [C.bone, C.hazard, 0xe8562f][tier]); }

  animate(dt, time) {
    this.moveCrane(dt, time); this.moveCar(dt, time);
    this.fans.forEach((f, i) => { f.rotation.z -= dt * (i ? 1.1 : 2.6); });
    this.smoke.forEach((s, i) => { const u = (time * 0.025 + i / 8) % 1; s.position.y = GROUND + u * 30; s.material.opacity = 0.16 * Math.sin(u * Math.PI); s.material.rotation = i + time * 0.03; });
    // Hot loot: the whole alley pulses red.
    this.heat = (this.heat || 0) + ((this.alarm ? 0.55 + 0.45 * Math.sin(time * 5) : 0) - (this.heat || 0)) * Math.min(1, dt * 7);
    this.key.color.copy(LAMP).lerp(SIREN, this.heat * 0.75); this.hemi.color.copy(HAZE).lerp(SIREN, this.heat);
  }

  // Building the table takes a moment, so it runs in slices between loading bar updates.
  buildSteps() {
    return [
      () => this.buildMaterials(),
      () => { this.buildEnvironment(); this.buildLighting(); },
      () => { this.buildCabinet(); this.buildPlunger(C.blood); },
      () => { this.buildWalls(); this.buildPlatform(); this.buildCar(); },
      () => { for (const r of Object.values(this.table.rails)) this.buildRail(r); },
      () => { this.buildToys(); this.buildInserts(); 
        this.buildFlippers(this.rubber, new THREE.MeshStandardMaterial({ color: C.hazard, roughness: 0.32, metalness: 0.15 }));
      },
      () => { const from = this.scene.children.length; this.buildYard(); this.scenery = this.scene.children.slice(from).filter((o) => !this.smoke.includes(o)); this.accents.push(...this.smoke); this.buildCrane(); this.buildBolts(); },
    ];
  }

  buildMaterials() {
    const mat = (o, extra) => new THREE.MeshStandardMaterial({ ...wornMetal({ dirt: 0.3, repeat: 1 / 12, ...o }), bumpScale: 0.6, side: THREE.DoubleSide, ...extra });
    // Good enamel in strong colours, chipped at the edges only.
    this.paint = Object.fromEntries(['teal', 'blood', 'hazard', 'steel', 'olive', 'rust'].map((k, i) => [k, mat({ paint: C[k], shift: i, wear: k === 'rust' ? 0.44 : 0.25 })]));
    this.paint.bone = mat({ paint: C.bone, wear: 0.26, shift: 7 }); this.paint.petrol = mat({ paint: 0x1b4a53, wear: 0.24, shift: 8 });
    this.dark = mat({ paint: 0x22343a, wear: 0.24, shift: 3 });
    this.stripes = mat({ paint: C.hazard, wear: 0.24, stripes: 4, repeat: 1 / 7, shift: 2 });
    this.steel = new THREE.MeshStandardMaterial({ color: 0xcfc6b6, metalness: 1, roughness: 0.26 });
    this.wire = this.steel; this.rubber = new THREE.MeshStandardMaterial({ color: 0x14181b, roughness: 0.8 });
    this.glass = new THREE.MeshStandardMaterial({ color: 0xffd9a0, transparent: true, opacity: 0.22, roughness: 0.1, depthWrite: false, side: THREE.DoubleSide });
  }

  buildEnvironment() {
    // Reflections: the same evening sky, with the sun just above the wrecks.
    const env = new THREE.Scene(), sky = this.skyMap = skyArt(), dome = new THREE.Mesh(new THREE.SphereGeometry(20, 32, 20), new THREE.MeshBasicMaterial({ map: sky, side: THREE.BackSide })); env.add(dome);
    for (const [x, y, z, r, l, col] of [[-15, 4.5, -7, 2.4, 22, 0xffc070], [4, 15, 5, 3, 5, 0xfff0d8], [13, 9, 6, 2, 4, 0x9fd0e0]]) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(l) })); m.position.set(x, y, z); env.add(m); }
    const pm = new THREE.PMREMGenerator(this.renderer); this.scene.environment = pm.fromScene(env, 0.015).texture; this.scene.environmentIntensity = 0.5; pm.dispose();
    this.scene.background = sky; sky.mapping = THREE.EquirectangularReflectionMapping;
  }

  buildLighting() {
    this.hemi = new THREE.HemisphereLight(0xd6e4ee, 0xb98a68, 1); this.scene.add(this.hemi);
    // Low sun from the left: long shadows over the whole yard.
    const key = this.key = new THREE.SpotLight(0xffe4c4, 21500, 0, 0.72, 0.5, 2); key.position.copy(V(-38, 34, 50)); key.target.position.copy(V(1, 22, 0));
    key.castShadow = true; key.shadow.camera.near = 30; key.shadow.camera.far = 120; key.shadow.bias = -0.0006; key.shadow.normalBias = 0.03; this.scene.add(key, key.target);
    for (const [col, x, y, z, i] of [[0xff9a58, -14, 44, 12, 200], [0x8fd0e0, 20, 20, 16, 380]]) { const l = new THREE.PointLight(col, i, 60, 1.9); l.position.copy(V(x, y, z)); this.scene.add(l); this.accents.push(l); }
  }

  buildCabinet() {
    const { left, right, bottom, top } = this.table.bounds, w = right - left, h = top - bottom, cx = (left + right) / 2;
    const art = playfieldArt(this.table.bounds, C);
    const pf = this.pf = this.add(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({
      map: art, roughnessMap: greaseMap(), metalness: 0.05, roughness: 1,
    }), { receive: true });
    pf.rotation.x = -Math.PI / 2; pf.position.copy(V(cx, (top + bottom) / 2, 0));
    const block = (x, y, z, sx, sy, sz, mat = this.dark) => {
      const m = this.add(box(sx, sz, sy), mat, { receive: true, cast: true }); m.position.copy(V(x, y, z)); return m;
    };
    block(cx, 22, -2.2, w + 1.6, h + 1.6, 4);
    // Welded side rails, capped with angle iron and striped at the player's end.
    for (const x of [left - 0.4, right + 0.4]) {
      const g = new THREE.ExtrudeGeometry(shapeOf([[bottom - 0.8, -4], [top + 0.8, -4], [top + 0.8, 5.5], [bottom - 0.8, 2.2]]), { depth: 0.8, bevelEnabled: false });
      const m = this.add(g, this.paint.petrol, { receive: true, cast: true }); m.rotation.y = Math.PI / 2; m.position.set(x - 0.4, 0, 0);
      const cap = (y0, y1, mat) => { const z = (y) => 2.3 + ((y - bottom + 0.8) / (h + 1.6)) * 3.3; this.add(sweep([V(x, y0, z(y0)), V(x, y1, z(y1))], [[-0.55, -0.12], [0.55, -0.12], [0.55, 0.12], [-0.55, 0.12]], { caps: true }), mat, { receive: true }); for (let y = y0 + 1; y < y1; y += 3.1) this.bolt(x, y, z(y) + 0.17, 0.17); };
      cap(bottom - 0.8, 9, this.stripes); cap(9, top + 0.8, this.paint.blood);
    }
    block(cx, top + 0.4, 1.5, w, 0.8, 7, this.paint.petrol); block(cx, bottom - 0.4, 0, w + 1.6, 0.8, 4.8, this.stripes);

    // Backboard: a painted sign with light bulbs all around, between two extractor fans.
    const back = block(cx, top + 2.2, 7, w + 5, 1, 8, this.paint.blood); back.rotation.x = -0.12;
    const face = new THREE.MeshStandardMaterial({ map: plateArt('RUST DISTRICT', { bg: C.hazard, w: 1024, h: 246 }), roughness: 0.5 }), sign = this.add(new THREE.PlaneGeometry(15, 3.6), face, { receive: true }); sign.position.copy(V(cx, top + 1.5, 8)); sign.rotation.x = -0.12;
    this.add(box(15.7, 4.3, 0.3), this.paint.bone, { cast: true }).position.copy(V(cx, top + 1.72, 8)); this.scene.children.at(-1).rotation.x = -0.12;
    const bulb = new THREE.SphereGeometry(0.17, 12, 8), rows = [[], []]; for (let i = 0; i < 46; i++) { const u = i < 18 ? [-7.6 + i * 0.894, 2] : i < 23 ? [7.6, 1.2 - (i - 18) * 0.8] : i < 41 ? [7.6 - (i - 23) * 0.894, -2] : [-7.6, -1.2 + (i - 41) * 0.8]; rows[i % 2].push(bulb.clone().translate(u[0], u[1], 0.25)); }
    rows.forEach((q, i) => { const m = this.add(mergeGeometries(q), this.lamp('bulb' + i, 0xffc873)); m.position.copy(V(cx, top + 1.6, 8)); m.rotation.x = -0.12; });
    this.fans = [-1, 1].map((s) => {
      const f = new THREE.Group(); f.position.copy(V(cx + s * 10.4, top + 1.5, 7.6)); f.rotation.x = -0.12; this.scene.add(f);
      this.add(new THREE.TorusGeometry(2.1, 0.24, 10, 40), this.paint.bone, { parent: f }); const hole = this.add(new THREE.CircleGeometry(2, 32), new THREE.MeshBasicMaterial({ color: 0x0c1a1e }), { parent: f }); hole.position.z = 0.04;
      const rotor = new THREE.Group(); f.add(rotor); rotor.position.z = 0.25; for (let k = 0; k < 5; k++) { const b = this.add(box(0.75, 1.7, 0.06), this.paint.hazard, { parent: rotor }), a = (k * Math.PI * 2) / 5; b.position.set(Math.sin(a) * 0.98, Math.cos(a) * 0.98, 0); b.rotation.set(0, 0.5, -a, 'ZYX'); }
      for (let k = -2; k <= 2; k++) this.add(new THREE.CylinderGeometry(0.05, 0.05, 2 * Math.sqrt(4.2 - k * k * 0.72), 6), this.steel, { parent: f }).position.set(k * 0.85, 0, 0.5); return rotor;
    });

    // Apron plates.
    for (const s of [-1, 1]) {
      const m = this.add(new THREE.ExtrudeGeometry(shapeOf([[s * 10, 0.1], [s * 10, 8.3], [s * 2.45, 2.5], [s * 2.45, 0.1]]), { depth: 0.8, bevelEnabled: false }), this.paint[s < 0 ? 'teal' : 'blood'], { receive: true, cast: true });
      m.rotation.x = -Math.PI / 2;
      const card = this.add(new THREE.PlaneGeometry(5.4, 1.6), new THREE.MeshStandardMaterial({ map: plateArt(s < 0 ? 'NO REFUNDS' : 'INSERT CREDIT', { w: 512, h: 152, seed: 9 + s }), roughness: 0.8 }), { receive: true });
      card.rotation.set(-Math.PI / 2, 0, s * -0.04); card.position.copy(V(s * 6.8, 1.6, 0.84));
      for (const [bx, by] of [[9.5, 7.3], [9.5, 0.6], [3, 0.6], [3, 2.5], [6.4, 4.9]]) this.bolt(s * bx, by, 0.86, 0.17);
    }
  }

  buildWalls() {
    const plates = {}, tops = [];
    for (const w of this.table.walls) {
      const z = w.layer ? PLATFORM_Z : 0, pts = w.pts.map(([x, y]) => V(x, y, z));
      (plates[w.color] ||= []).push(sweep(pts, [[-w.r, 0], [-w.r, 0], [w.r, 0], [w.r, 0], [w.r, w.h], [w.r, w.h], [-w.r, w.h], [-w.r, w.h]], { caps: true }));
      // A bare steel bar welded on top keeps edges readable against the grime.
      tops.push(sweep(pts, circle(w.r * 1.15, 8, 0, w.h), { caps: true }));
      for (let i = 0, d = 0; i < w.pts.length; i++) {
        if (i) d += Math.hypot(w.pts[i][0] - w.pts[i - 1][0], w.pts[i][1] - w.pts[i - 1][1]);
        if (!i || d > 2.6 || i === w.pts.length - 1) { this.bolt(...w.pts[i], z + w.h + w.r * 1.2, 0.17); d = 0; }
      }
    }
    for (const g of this.table.gates) tops.push(sweep(g.pts.map(([x, y]) => V(x, y, 1.35)), circle(0.05, 6)));
    for (const [k, list] of Object.entries(plates)) this.add(mergeGeometries(list), this.paint[k], { cast: true, receive: true });
    this.add(mergeGeometries(tops), this.steel, { cast: true });
    for (const p of this.table.posts) {
      const m = this.add(new THREE.CylinderGeometry(p.r, p.r, p.h, 12), this.steel, { cast: true });
      m.position.copy(V(p.x, p.y, p.h / 2));
    }
  }

  buildPlatform() {
    const pts = [[-5.3, 30.9], [-5.3, 40], [-3.6, 41.8], [4.1, 41.8], [5.3, 40.6], [5.3, 30.9]];
    const g = new THREE.ShapeGeometry(shapeOf(pts));
    const uv = g.attributes.uv, p = g.attributes.position;
    for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + 5.3) / 10.6, (p.getY(i) - 30.4) / 11.4);
    g.rotateX(-Math.PI / 2);
    const glass = this.add(g, new THREE.MeshStandardMaterial({ map: platformArt(C), transparent: true, roughness: 0.16, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false }), { receive: true });
    glass.position.y = PLATFORM_Z; glass.renderOrder = 1;
    this.add(sweep([...pts, pts[0]].map(([x, y]) => V(x, y, PLATFORM_Z)), [[-0.16, -0.4], [-0.16, -0.4], [0.16, -0.4], [0.16, -0.4], [0.16, -0.03], [0.16, -0.03], [-0.16, -0.03], [-0.16, -0.03]]), this.paint.hazard, { cast: true });
    for (const x of [-4.9, -2.5, 0, 2.5, 4.9]) this.bolt(x, 31.05, PLATFORM_Z + 0.05, 0.16);
  }

  buildRail(r) {
    const split = r.rampPoints ? Math.min(r.n, Math.round((r.rampPoints < r.points.length ? r.nearest(r.points[r.rampPoints - 1]) : r.length) / r.ds)) : 0, tint = this.paint[r.color];
    const pick = (a, b) => { const o = []; for (let i = a; i < b; i += 3) o.push(V(...r.pts[i])); o.push(V(...r.pts[b])); return o; };
    if (split) {
      // Enamel floor with chevrons, glass sides and a painted tube on top.
      const pts = pick(0, split), w = r.width, uv = (q) => q;
      this.add(uv(sweep(pts, [[-w, 0], [w, 0]], { closed: false })), new THREE.MeshStandardMaterial({ map: rampArt(C[r.color]), roughness: 0.35, side: THREE.DoubleSide }), { cast: true, receive: true });
      this.add(sweep(pts, [[-w, -0.14], [w, -0.14]], { closed: false }), this.dark, { cast: true });
      this.add(mergeGeometries([-w, w].map((u) => sweep(pts, [[u, -0.14], [u, 0.85]], { closed: false }))), this.glass).renderOrder = 4;
      this.add(mergeGeometries([-w, w].map((u) => sweep(pts, circle(0.12, 10, u, 0.88), { caps: true }))), tint, { cast: true });
    }
    if (split < r.n) {
      const pts = pick(split, r.n), parts = []; for (const [u, v] of [[-0.38, 0.03], [0.38, 0.03], [-0.68, 0.62], [0.68, 0.62]]) parts.push(sweep(pts, circle(0.068, 8, u, v)));
      for (let s = split * r.ds + 0.4; s < r.length; s += 2.6) {
        const q = V(...r.at(s)), t = V(...r.tangent(s)), flat = Math.abs(t.y) < 0.95 ? t : new THREE.Vector3(1, 0, 0), side = new THREE.Vector3().crossVectors(flat, UP).normalize(), up = new THREE.Vector3().crossVectors(side, t).normalize(), hoop = [];
        for (let k = 0; k <= 10; k++) { const a = Math.PI + 0.2 + ((Math.PI - 0.4) * k) / 10; hoop.push(q.clone().addScaledVector(side, 0.74 * Math.cos(a)).addScaledVector(up, 0.68 + 0.74 * Math.sin(a))); } parts.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hoop), 12, 0.055, 6));
      }
      this.add(mergeGeometries(parts), this.steel, { cast: true });
    }
  }

  // ---- The getaway car ---------------------------------------------------------
  // Each part is a layer of print over the ghost on the playfield.
  buildCar() {
    const { x0, x1, y0, y1 } = CAR_BOX; this.parts = [];
    this.carParts = PART_ORDER.map((id, i) => { const m = this.add(new THREE.PlaneGeometry(x1 - x0, y1 - y0), new THREE.MeshStandardMaterial({ map: partArt(id), transparent: true, depthWrite: false, roughness: 0.28, metalness: 0.15, opacity: 0 }), { receive: true }); m.rotation.x = -Math.PI / 2; m.position.copy(V((x0 + x1) / 2, (y0 + y1) / 2, 0.012 + i * 0.005)); m.renderOrder = 1; return { id, m, k: 0 }; });
    // Headlights and grille glow once it runs.
    this.beams = [-4.1, 4.1].map((x, i) => { const m = this.add(new THREE.CircleGeometry(0.62, 28), this.lamp('beam' + i, 0xffe2a0, { transparent: true, opacity: 0, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.copy(V(x, 13.55, 0.035)); m.renderOrder = 2; return m; }); this.rev = 0;
  }
  moveCar(dt, time) {
    for (const p of this.carParts) { const want = this.parts.includes(p.id) ? 1 : 0; p.k += (want - p.k) * Math.min(1, dt * (want ? 2.6 : 1.2)); const o = p.m.material; o.opacity = p.k; if (o.userData.cheap) o.userData.cheap.opacity = p.k; p.m.visible = p.k > 0.01; }
    const all = this.parts.length === PARTS.length; this.rev = Math.max(0, this.rev - dt * 0.5);
    this.beams.forEach((m, i) => { m.visible = all; m.material.opacity = 0.85; if (m.material.userData.cheap) m.material.userData.cheap.opacity = 0.85; this.setLamp('beam' + i, all, this.rev > 0); });
    for (const p of this.carParts) p.m.position.x = (CAR_BOX.x0 + CAR_BOX.x1) / 2 + (all ? Math.sin(time * 46) * (0.012 + this.rev * 0.06) : 0);
    for (const i of [0, 1]) this.setLamp('bulb' + i, Math.floor(time * (this.alarm ? 7 : 2)) % 2 === i);
  }
  onEvent(kind, id) {
    if (kind === 'part') this.spark(V(PARTS.find((p) => p.id === id).x, CRANE_Y, 0.6), 46);
    if (kind === 'car' || kind === 'getaway') { this.rev = 1; this.spark(V(-3.8, 18, 1), 40); this.spark(V(3.8, 18, 1), 40); }
  }

  // ---- The crane ------------------------------------------------------------------
  buildCrane() {
    const P = this.paint, H = BOOM - GROUND, mast = new THREE.Group(), lattice = (len, w, r = 0.09) => { const out = [], rod = (a, b) => { const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r, r, d.length(), 6); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize())); const m = a.clone().add(b).multiplyScalar(0.5); out.push(g.translate(m.x, m.y, m.z)); }, at = (x, k) => new THREE.Vector3(x, [0, 0, w][k], [-w / 2, w / 2, 0][k]); for (let k = 0; k < 3; k++) rod(at(0, k), at(len, k)); const n = Math.round(len / w); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) rod(at((i * len) / n, k), at(((i + 1) * len) / n, (k + 1) % 3)); return mergeGeometries(out); };
    mast.position.copy(V(...MAST, GROUND)); this.scene.add(mast); const tower = this.add(lattice(H, 1.9, 0.14), P.hazard, { parent: mast, cast: true }); tower.rotation.z = Math.PI / 2; tower.position.x = 0.8; this.add(box(5.4, 1.1, 5.4), this.dark, { parent: mast, cast: true }).position.y = 0.5;
    const top = this.craneTop = new THREE.Group(); top.position.copy(V(...MAST, BOOM)); this.scene.add(top);
    this.add(new THREE.CylinderGeometry(1.35, 1.5, 0.6, 24), this.dark, { parent: top, cast: true }); this.add(box(2.3, 2.1, 2.1), P.hazard, { parent: top, cast: true }).position.set(-0.4, 1.3, 0); this.add(box(0.1, 1.1, 1.7), this.glass, { parent: top }).position.set(0.8, 1.55, 0); this.add(box(2.6, 1.5, 1.9), this.dark, { parent: top, cast: true }).position.set(-3.4, 0.9, 0); this.add(box(2.66, 0.4, 1.96), this.stripes, { parent: top }).position.set(-3.4, 0.9, 0);
    // The arm is a yard of lattice that stretches to where the magnet is.
    this.boom = this.add(lattice(22, 0.85, 0.07), P.hazard, { parent: top, cast: true }); this.boom.position.set(0.8, 0.5, 0); const tip = this.boomTip = new THREE.Group(); top.add(tip); this.add(new THREE.CylinderGeometry(0.5, 0.5, 0.5, 20).rotateX(Math.PI / 2), this.steel, { parent: tip, cast: true }); this.beacon = this.add(new THREE.SphereGeometry(0.2, 14, 10), this.lamp('beacon', 0xff5a20), { parent: top }); this.beacon.position.set(-0.4, 2.55, 0);
    const mag = this.magnetMesh = new THREE.Group(); this.scene.add(mag); this.add(new THREE.CylinderGeometry(1.2, 1.2, 0.62, 40), P.blood, { parent: mag, cast: true }).position.y = 0.55; this.add(new THREE.CylinderGeometry(0.72, 1.02, 0.34, 32), P.hazard, { parent: mag, cast: true }).position.y = 1.02; this.add(new THREE.CylinderGeometry(1.22, 1.22, 0.16, 40), this.steel, { parent: mag }).position.y = 0.2;
    for (let i = 0; i < 3; i++) { const q = this.add(new THREE.TorusGeometry(1.22, 0.1, 8, 22, 1.7), this.lamp('charge' + i, 0x9fe8ff), { parent: mag }); q.rotation.set(Math.PI / 2, 0, i * 2.094); q.position.y = 0.58; } for (let i = 0; i < 3; i++) { const q = this.add(new THREE.CylinderGeometry(0.045, 0.045, 1.25, 6), this.steel, { parent: mag }); q.position.set(Math.cos(i * 2.094) * 0.36, 1.6, Math.sin(i * 2.094) * 0.36); q.rotation.set(-Math.sin(i * 2.094) * 0.6, 0, Math.cos(i * 2.094) * 0.6); }
    this.rope = this.add(new THREE.CylinderGeometry(0.06, 0.06, 1, 8), this.rubber, { cast: true }); this.hang = { x: 0, z: 0.1, lean: 0, v: 0, out: 1 };
    // Sparks for welding.
    const n = 120; this.sparkMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 0.05, 0.3), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 1.9, 0.7), fog: false }), n); this.sparkMesh.frustumCulled = false; this.scene.add(this.sparkMesh); this.sparks = Array.from({ length: n }, () => ({ life: 0, p: new THREE.Vector3(), v: new THREE.Vector3() })); this.nextSpark = 0; this.dummy = new THREE.Object3D();
  }
  spark(at, n) { for (let i = 0; i < n; i++) { const s = this.sparks[this.nextSpark++ % this.sparks.length], a = Math.random() * 6.3; s.life = 0.4 + Math.random() * 0.6; s.p.copy(at); s.v.set(Math.cos(a) * (3 + Math.random() * 9), 3 + Math.random() * 11, Math.sin(a) * (3 + Math.random() * 9)); } }
  moveCrane(dt, time) {
    const c = this.crane || { x: 0, v: 0, z: 0, grip: false, away: true }, h = this.hang, k = Math.min(1, dt * (c.grip ? 14 : 3.5));
    // Out of the way means up and over to the side.
    h.x += ((c.away ? -8.6 : c.x) - h.x) * (c.grip || (!c.away && Math.abs(h.x - c.x) < 0.3) ? 1 : k); h.z += ((c.grip ? c.z + 1.02 : c.away ? 6.6 : 0.1) - h.z) * k;
    const acc = (c.grip ? -c.v * 0.05 : 0) + Math.sin(time * 1.3) * 0.02; h.v += ((acc - h.lean) * 30 - h.v * 3) * dt; h.lean += h.v * dt;
    const m = this.magnetMesh, tip = V(h.x, CRANE_Y, BOOM + 0.2), len = tip.y - h.z - 2; m.position.set(h.x + Math.sin(h.lean) * len, h.z, tip.z); m.rotation.z = h.lean;
    const from = V(...MAST, BOOM), dx = tip.x - from.x, dz = tip.z - from.z, reach = Math.hypot(dx, dz); this.craneTop.rotation.y = Math.atan2(-dz, dx); this.boom.scale.x = (reach - 0.8) / 22; this.boomTip.position.set(reach, 0.3, 0);
    const a = tip, b = m.position.clone().add(new THREE.Vector3(-Math.sin(h.lean) * 2.1, 2.1, 0)), d = a.clone().sub(b); this.rope.position.copy(a).add(b).multiplyScalar(0.5); this.rope.scale.y = d.length(); this.rope.quaternion.setFromUnitVectors(UP, d.normalize()); this.setLamp('beacon', true, c.grip);
    if (c.grip && Math.random() < dt * 9) this.spark(m.position.clone(), 2);
    const o = this.dummy; this.sparks.forEach((s, i) => { if (s.life > 0) { s.life -= dt; s.v.y -= 30 * dt; s.p.addScaledVector(s.v, dt); if (s.p.y < 0.05) { s.p.y = 0.05; s.v.y *= -0.4; } o.position.copy(s.p); o.lookAt(s.p.x + s.v.x, s.p.y + s.v.y, s.p.z + s.v.z); o.scale.setScalar(Math.min(1, s.life * 3)); } else o.scale.setScalar(0); o.updateMatrix(); this.sparkMesh.setMatrixAt(i, o.matrix); }); this.sparkMesh.instanceMatrix.needsUpdate = true;
  }

  buildToys() {
    const T = this.table;
    T.bumpers.forEach((b, i) => {
      const z = b.layer ? PLATFORM_Z : 0, g = new THREE.Group(); g.position.copy(V(b.x, b.y, z)); this.scene.add(g);
      const tyre = this.add(new THREE.TorusGeometry(b.r * 0.72, b.r * 0.34, 16, 40).scale(1, 1, 1.1), this.rubber, { parent: g, cast: true }); tyre.rotation.x = Math.PI / 2; tyre.position.y = 0.42;
      const tread = []; for (let k = 0; k < 22; k++) { const a = (k / 22) * 6.2832; tread.push(box(0.12, 0.5, 0.2).translate(b.r * 1.02, 0.42, 0).rotateY(a)); } this.add(mergeGeometries(tread), this.rubber, { parent: g });
      const ring = this.add(new THREE.TorusGeometry(b.r * 0.98, 0.12, 10, 36), this.lamp(b.id, C.amber), { parent: g }); ring.rotation.x = Math.PI / 2; ring.position.y = 0.75; this.bumperRings[b.id] = { ring, t: 0 };
      const color = b.layer ? C.hazard : [C.teal, C.blood, C.hazard][i], cap = this.add(new THREE.CylinderGeometry(b.r * 0.62, b.r * 0.7, 0.3, 32), this.paint[b.layer ? 'bone' : ['teal', 'blood', 'hazard'][i]], { parent: g, cast: true }); cap.position.y = 1.0; void color;
      const spokes = []; for (let k = 0; k < 5; k++) spokes.push(box(b.r * 0.52, 0.12, 0.16).translate(b.r * 0.3, 0, 0).rotateY(k * 1.2566)); spokes.push(new THREE.CylinderGeometry(b.r * 0.17, b.r * 0.2, 0.34, 20), new THREE.TorusGeometry(b.r * 0.6, 0.07, 8, 32).rotateX(Math.PI / 2)); this.add(mergeGeometries(spokes.map((q) => q.toNonIndexed())), this.steel, { parent: g, cast: true }).position.y = 1.18;
    });
    const plate = (t, z, h, label, bg) => {
      const dx = t.b[0] - t.a[0], dy = t.b[1] - t.a[1];
      const face = this.lamp(t.id, C.amber, { map: capArt(label, bg, { seed: 30 + label.charCodeAt(0) }) });
      const g = new THREE.BoxGeometry(Math.hypot(dx, dy), h, 0.22);
      const m = this.add(g, [this.dark, this.dark, this.steel, this.dark, face, face], { cast: true });
      m.position.copy(V((t.a[0] + t.b[0]) / 2, (t.a[1] + t.b[1]) / 2, z + h / 2 + 0.05)); m.rotation.y = Math.atan2(dy, dx);
      return m;
    };
    for (const t of T.targets) plate(t, t.layer ? PLATFORM_Z : 0, 1.05, t.id.startsWith('nose') ? '!' : t.layer ? '$' : t.id.startsWith('hack') ? '>' : 'X', t.layer ? C.blood : t.id.startsWith('hackR') ? C.blood : C.hazard);
    this.dropMeshes = T.drops.map((t, i) => ({ id: t.id, mesh: plate(t, 0, 1.15, 'ICE'[i], C.bone) }));

    // Slingshot plates with a dirty rubber band on the kicking face.
    for (const s of T.slings) {
      const m = this.add(new THREE.ExtrudeGeometry(shapeOf([s.a, s.b, s.c]), { depth: 0.14, bevelEnabled: false }), this.paint[s.id === 'slingL' ? 'teal' : 'blood'], { cast: true, receive: true });
      m.rotation.x = -Math.PI / 2; m.position.y = 0.95; const at = [0, 1].map((k) => (s.a[k] + s.b[k] + s.c[k]) / 3), gear = this.add(new THREE.CircleGeometry(0.6, 32), new THREE.MeshStandardMaterial({ map: iconArt('wheels', C.bone), roughness: 0.5 })); gear.rotation.x = -Math.PI / 2; gear.position.copy(V(...at, 1.11));
      for (const q of [s.a, s.b, s.c]) this.bolt(...q, 1.15, 0.22);
      this.add(sweep([V(...s.a, 0.55), V(...s.b, 0.55)], circle(0.15)), this.lamp(s.id, 0xb9ad92), { cast: true });
    }

    const sp = T.spinners[0];
    this.spinner = this.add(box(1.45, 1, 0.06), this.stripes, { cast: true });
    this.spinner.position.copy(V(sp.x, sp.y, 0.95));

    const hole = this.add(new THREE.CircleGeometry(0.72, 32), new THREE.MeshBasicMaterial({ color: 0x020201 }));
    hole.rotation.x = -Math.PI / 2; hole.position.copy(V(T.scoop.x, T.scoop.y, 0.02));
    const rim = this.add(new THREE.TorusGeometry(0.8, 0.12, 8, 32), this.lamp('scoop', C.amber)); rim.rotation.x = Math.PI / 2; rim.position.copy(V(T.scoop.x, T.scoop.y, 0.05));

    // The lift: a small goods hoist over the hole.
    const lift = []; for (const x of [-1.05, 1.05]) { lift.push(box(0.14, 8.9, 0.14).translate(x, 4.45, -29.5)); for (let z = 1.4; z < 8.6; z += 1.4) lift.push(box(0.1, 0.1, 0.1).translate(x, z, -29.5)); } lift.push(box(2.3, 0.22, 0.3).translate(0, 8.95, -29.5)); for (let z = 1.2; z < 8.8; z += 1.52) lift.push(new THREE.CylinderGeometry(0.045, 0.045, 2.55, 6).rotateZ(z % 3 < 1.5 ? 0.95 : -0.95).translate(0, z, -29.5)); this.add(mergeGeometries(lift.map((q) => q.toNonIndexed())), this.paint.olive, { cast: true });
    // Bolted name plates over the ramp mouths.
    for (const [id, x, tilt] of [['leftRamp', -5.3, 0.05], ['rightRamp', 5.3, -0.03]]) {
      const r = T.rails[id];
      const m = this.add(new THREE.PlaneGeometry(3, 0.8), new THREE.MeshStandardMaterial({ map: plateArt(r.name, { w: 512, h: 136, seed: 12 + x }), roughness: 0.7, side: THREE.DoubleSide }), { cast: true });
      m.position.copy(V(x, 27, 2.7)); m.rotation.set(-0.6, 0, tilt);
    }
  }

  buildInserts() {
    const flat = (geo, id, color, x, y, rot = 0, extra) => {
      const m = this.add(geo, this.lamp(id, color, extra), { receive: true });
      m.rotation.set(-Math.PI / 2, 0, rot); m.position.copy(V(x, y, 0.03)); return m;
    };
    const arrow = new THREE.ShapeGeometry(shapeOf([[-0.5, -0.8], [0, -0.45], [0.5, -0.8], [0, 0.8]]));
    flat(arrow, 'shotOrbitL', C.amber, -8.0, 23.4, 0.5); flat(arrow, 'shotOrbitR', C.amber, 8.0, 23.4, -0.5);
    flat(arrow, 'shotLeftRamp', C.amber, -4.15, 22.5, 0.26); flat(arrow, 'shotRightRamp', C.amber, 4.15, 22.5, -0.26);
    flat(arrow, 'shotScoop', C.amber, 0, 24.3).scale.setScalar(0.7);
    for (const s of this.table.sensors) {
      if (s.kind === 'lane') flat(new THREE.CircleGeometry(0.6, 28), s.id, C.amber, s.x, s.y, 0, { map: capArt(s.letter, C.hazard, { seed: 50 + s.x }) });
      else if (s.kind !== 'orbit') flat(new THREE.CircleGeometry(0.42, 24), s.id, s.kind === 'outlane' ? 0xc8321a : C.amber, s.x, s.y);
    }
    for (const p of PARTS) flat(new THREE.CircleGeometry(0.88, 36), 'part' + p.id, C.amber, p.x, CRANE_Y, 0, { map: iconArt(p.id, C.bone) });
    // One lamp per job: courier, power, smash, tail.
    ['C', 'P', 'S', 'T'].forEach((c, i) => flat(new THREE.CircleGeometry(0.44, 28), 'job' + i, C.amber, (i - 1.5) * 1.3, 7.8, 0, { map: capArt(c, C.bone, { seed: 70 + i }) }));
    flat(new THREE.CircleGeometry(0.8, 32), 'save', C.amber, 0, 3.9, 0, { map: capArt('1UP', C.rust) });
  }

  // ---- The yard ----------------------------------------------------------------------
  buildYard() {
    const sand = sandArt(); sand.repeat.set(7, 6); const floor = this.add(new THREE.PlaneGeometry(360, 300), new THREE.MeshStandardMaterial({ map: sand, roughness: 0.95 }), { receive: true }); floor.rotation.x = -Math.PI / 2; floor.position.copy(V(0, 60, GROUND));
    const P = this.paint, bags = new Map(), put = (m, q, x, y, z, ry = 0) => { if (!bags.has(m)) bags.set(m, []); q = q.rotateY(ry).translate(x, GROUND + z, -y); bags.get(m).push(q.index ? q.toNonIndexed() : q); }, cyl = (r, h, n = 22) => new THREE.CylinderGeometry(r, r, h, n), COL = ['teal', 'blood', 'hazard', 'bone', 'olive', 'rust', 'steel'];
    for (const x of [-8.8, 10.4]) for (const y of [2, 42]) put(this.dark, box(1.5, 9, 1.5), x, y, 4.4);
    // Old cars, whole ones on the ground and flat ones in stacks.
    const body = [[-4.6, 0.55], [-4.5, 1.75], [-2.7, 2.0], [-1.7, 3.15], [1.3, 3.15], [2.6, 2.0], [4.4, 1.7], [4.6, 0.55]], win = [[-2.35, 2.05], [-1.55, 2.95], [1.15, 2.95], [2.15, 2.05]], slab = (pts, d, k) => new THREE.ExtrudeGeometry(shapeOf(pts.map(([x, y]) => [x, y * k])), { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2);
    const wreck = (x, y, z, ry, col, k = 1) => { const m = P[COL[col % 7]]; put(m, slab(body, 3.9, k), x, y, z, ry); put(this.rubber, slab(win, 3.98, k), x, y, z, ry); if (k > 0.9) for (const a of [-2.9, 2.9]) for (const b of [-1.75, 1.75]) { put(this.rubber, cyl(0.85, 0.6).rotateX(Math.PI / 2).translate(a, 0.8, b), x, y, z, ry); put(this.steel, cyl(0.42, 0.66, 14).rotateX(Math.PI / 2).translate(a, 0.8, b), x, y, z, ry); } else put(this.dark, slab([[-4.3, 0.1], [4.3, 0.1], [4.3, 0.7], [-4.3, 0.7]], 3.6, 1), x, y, z, ry); };
    let n = 0; for (const [x, y, r, h] of [[-25, 41, 0.15, 5], [-27, 52, -0.1, 7], [-38, 45, 0.3, 6], [-37, 30, 1.45, 4], [26, 44, -0.12, 6], [28, 55, 0.1, 8], [39, 47, -0.25, 6], [37, 31, 1.6, 4], [-14, 66, 0.05, 6], [2, 69, -0.06, 8], [17, 66, 0.1, 6], [-50, 60, 0.2, 8], [51, 62, -0.2, 8], [-30, 75, 0, 9], [33, 78, 0, 9], [0, 84, 0, 10]]) for (let i = 0; i < h; i++) wreck(x + Math.sin(n * 7) * 0.5, y + Math.cos(n * 5) * 0.4, i * 1.55, r + Math.sin(n * 3) * 0.07, n++ * 5 + (i % 3), 0.46);
    wreck(-24.5, 13.5, 0, 1.25, 1); wreck(25.5, 21, 0, -1.2, 0); wreck(25, 3.5, 0, 0.5, 2);
    // Tyres, drums, a container and a heap of gas bottles.
    for (const [x, y, h] of [[-19.5, 24, 4], [-23.5, 26, 3], [20, 31, 4], [21.5, 12, 2], [-20, 3, 3]]) for (let i = 0; i < h; i++) { put(this.rubber, new THREE.TorusGeometry(1.5, 0.66, 12, 26).rotateX(Math.PI / 2), x + Math.sin(i * 4) * 0.25, y, 0.65 + i * 1.2); }
    for (const [x, y, c] of [[19, 26, 'blood'], [21.5, 27.5, 'teal'], [-18.5, 32, 'hazard'], [-21, 33.5, 'blood'], [-30, 20, 'teal']]) { put(P[c], cyl(1.35, 4.2), x, y, 2.1); for (const z of [0.2, 1.5, 2.8, 4.1]) put(this.dark, new THREE.TorusGeometry(1.36, 0.09, 6, 24).rotateX(Math.PI / 2), x, y, z); }
    for (const [x, y, c, r] of [[46, 14, 'teal', 1.5], [-47, 16, 'blood', 1.64]]) { put(P[c], box(24, 9, 9), x, y, 4.5, r); for (let i = -11; i <= 11; i += 1.1) put(P[c], box(0.45, 8.2, 9.3).translate(i, 0, 0), x, y, 4.5, r); }
    for (const [m, q] of bags) this.add(mergeGeometries(q), m, { cast: true, receive: true });
    // A string of bulbs from post to post.
    for (const s of [-1, 1]) { const pts = [], parts = []; for (let i = 0; i <= 36; i++) { const u = i / 36, v = (u * 3) % 1; pts.push([s * 17 + 0.8, 2 + u * 46, 3.4 - Math.sin(v * Math.PI) * 1.5]); if (i % 2) parts.push(new THREE.SphereGeometry(0.24, 10, 8).translate(pts[i][0], pts[i][2] - 0.25, -pts[i][1])); } this.cable(pts, 0.05); this.add(mergeGeometries(parts), new THREE.MeshStandardMaterial({ color: 0xffe0a8, emissive: 0xffb050, emissiveIntensity: 1.2 })); for (let i = 0; i < 4; i++) this.add(cyl(0.16, 13, 10), this.dark, { cast: true }).position.copy(V(s * 17 + 0.8, 2 + (i / 3) * 46, GROUND + 6.4)); }
    const st = smokeArt(); this.smoke = Array.from({ length: 8 }, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: st, transparent: true, opacity: 0.1, depthWrite: false, rotation: i, color: i % 2 ? 0xffcf9a : 0xffe6c0 })); s.position.copy(V((i % 2 ? 1 : -1) * (30 + i * 3), 24 + i * 6, -4)); s.scale.setScalar(26 + i * 4); this.scene.add(s); return s; });
  }
}
