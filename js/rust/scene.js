// Rust District: the look of the first table.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Scene, V, UP, sweep, circle, box, shapeOf } from '../scene.js';
import { COLORS as C, PLATFORM_Z } from './layout.js';
import { texture } from '../canvas.js';
import { playfieldArt, platformArt, plateArt, capArt, meshArt, wallArt, smokeArt, wornMetal, concrete, greaseMap, scoreArt } from './art.js';

const LAMP = new THREE.Color(0xffe2b4), HAZE = new THREE.Color(0xc9c2a8), SIREN = new THREE.Color(0xff3a1c);

export class RustScene extends Scene {
  constructor(renderer, table, physics) {
    super(renderer, table, physics, {
      exposure: 1.45, toneMapping: THREE.ACESFilmicToneMapping, background: 0x0b0906, fog: [0x120e09, 60, 210],
      film: { vignette: 1.05, grain: 0.045, fringe: 0.006 }, hemi: [0.75, 1.25, 1.9],
    });
  }

  popupArt(label, tier) { return scoreArt(label, [C.bone, C.hazard, 0xe8562f][tier]); }

  animate(dt, time) {
    this.fans.forEach((f, i) => { f.rotation.z -= dt * (i ? 1.1 : 2.6); });
    this.smoke.forEach((s, i) => { const u = (time * 0.025 + i / 8) % 1; s.position.y = -36 + u * 34; s.material.opacity = 0.13 * Math.sin(u * Math.PI); s.material.rotation = i + time * 0.03; });
    // Hot loot: the whole alley pulses red.
    this.heat = (this.heat || 0) + ((this.alarm ? 0.55 + 0.45 * Math.sin(time * 5) : 0) - (this.heat || 0)) * Math.min(1, dt * 7);
    this.key.color.copy(LAMP).lerp(SIREN, this.heat * 0.75); this.hemi.color.copy(HAZE).lerp(SIREN, this.heat);
    // The work lamp has a bad connection.
    this.key.intensity = 8200 * (Math.sin(time * 0.7) > 0.985 ? 0.72 + 0.28 * Math.sin(time * 60) : 1);
  }

  // Building the table takes a moment, so it runs in slices between loading bar updates.
  buildSteps() {
    return [
      () => this.buildMaterials(),
      () => { this.buildEnvironment(); this.buildLighting(); },
      () => { this.buildCabinet(); this.buildPlunger(C.blood); },
      () => { this.buildWalls(); this.buildPlatform(); },
      () => { for (const r of Object.values(this.table.rails)) this.buildRail(r); },
      () => { this.buildToys(); this.buildInserts(); 
        this.buildFlippers(new THREE.MeshStandardMaterial({ color: 0x8e2417, roughness: 0.75 }), new THREE.MeshStandardMaterial({ ...wornMetal({ paint: 0xe2d6b8, wear: 0.3, repeat: 1 / 5, shift: 6 }), metalness: 0.2 }));
      },
      () => { const from = this.scene.children.length; this.buildAlley(); this.scenery = this.scene.children.slice(from).filter((o) => !this.smoke.includes(o)); this.accents.push(...this.smoke); this.buildBolts(); },
    ];
  }

  buildMaterials() {
    const mat = (o, extra) => new THREE.MeshStandardMaterial({ ...wornMetal(o), side: THREE.DoubleSide, ...extra });
    // One worn-paint material per palette colour, shared across the table.
    this.paint = Object.fromEntries(['teal', 'blood', 'hazard', 'steel', 'olive', 'rust'].map((k, i) => [k, mat({ paint: C[k], shift: i, wear: k === 'rust' ? 0.62 : 0.43 })]));
    this.dark = mat({ paint: 0x2c2a26, wear: 0.4, shift: 3 });
    this.stripes = mat({ paint: C.hazard, wear: 0.36, stripes: 4, repeat: 1 / 7, shift: 2 });
    this.wire = mat({ paint: 0x8d8a80, wear: 0.5, repeat: 1 / 5, shift: 5 }, { metalness: 0.9, roughness: 0.6 });
    this.steel = new THREE.MeshStandardMaterial({ color: 0xa8a294, metalness: 0.9, roughness: 0.38 });
    this.rubber = new THREE.MeshStandardMaterial({ color: 0x17140f, roughness: 0.85 });
  }

  buildEnvironment() {
    // Reflections: a dim workshop with a few bare tubes and a sodium lamp.
    const env = new THREE.Scene();
    env.background = new THREE.Color(0x16120d);
    const panel = (color, power, x, y, z, w, h, d) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power) }));
      m.position.set(x, y, z); env.add(m);
    };
    panel(0xfff0d0, 12, -2, 12, 1, 10, 0.3, 1); panel(0xfff0d0, 7, 3, 12, 6, 7, 0.3, 0.8);
    panel(0xff9a3c, 5, -12, 6, -4, 0.4, 5, 5); panel(0x8fa89a, 1.6, 12, 5, 0, 0.4, 7, 12);
    panel(0x3a2c1c, 1, 0, -8, 0, 40, 0.3, 40);
    const pm = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pm.fromScene(env, 0.02).texture;
    this.scene.environmentIntensity = 0.55;
    pm.dispose();
  }

  buildLighting() {
    this.hemi = new THREE.HemisphereLight(0xc9c2a8, 0x3a2a1a, 0.75); this.scene.add(this.hemi);
    // Work lamp over the table.
    const key = this.key = new THREE.SpotLight(0xffe2b4, 8200, 0, 0.44, 0.75, 2);
    key.position.copy(V(-13, 18, 58)); key.target.position.copy(V(0.8, 23, 0));
    key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.near = 30; key.shadow.camera.far = 85; key.shadow.bias = -0.0006; key.shadow.normalBias = 0.03;
    this.scene.add(key, key.target);
    for (const [col, x, y, z, i] of [[0xff8a2a, -14, 40, 16, 420], [0x9fc0a8, 18, 30, 18, 300], [0xffb060, -34, 58, 10, 1400], [0xd8401c, 40, 56, 4, 800]]) {
      const l = new THREE.PointLight(col, i, 70, 1.9); l.position.copy(V(x, y, z)); this.scene.add(l); this.accents.push(l);
    }
  }

  buildCabinet() {
    const { left, right, bottom, top } = this.table.bounds, w = right - left, h = top - bottom, cx = (left + right) / 2;
    const art = playfieldArt(this.table.bounds, C);
    const pf = this.pf = this.add(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({
      map: art, bumpMap: art, bumpScale: 0.8, roughnessMap: greaseMap(), metalness: 0.15, roughness: 1,
    }), { receive: true });
    pf.rotation.x = -Math.PI / 2; pf.position.copy(V(cx, (top + bottom) / 2, 0));
    const block = (x, y, z, sx, sy, sz, mat = this.dark) => {
      const m = this.add(box(sx, sz, sy), mat, { receive: true, cast: true }); m.position.copy(V(x, y, z)); return m;
    };
    block(cx, 22, -2.2, w + 1.6, h + 1.6, 4);
    // Welded side rails, capped with angle iron and striped at the player's end.
    for (const x of [left - 0.4, right + 0.4]) {
      const g = new THREE.ExtrudeGeometry(shapeOf([[bottom - 0.8, -4], [top + 0.8, -4], [top + 0.8, 5.5], [bottom - 0.8, 2.2]]), { depth: 0.8, bevelEnabled: false });
      const m = this.add(g, this.paint.rust, { receive: true }); m.rotation.y = Math.PI / 2; m.position.set(x - 0.4, 0, 0);
      const cap = (y0, y1, mat) => { const z = (y) => 2.3 + ((y - bottom + 0.8) / (h + 1.6)) * 3.3; this.add(sweep([V(x, y0, z(y0)), V(x, y1, z(y1))], [[-0.55, -0.12], [0.55, -0.12], [0.55, 0.12], [-0.55, 0.12]], { caps: true }), mat, { receive: true }); for (let y = y0 + 1; y < y1; y += 3.1) this.bolt(x, y, z(y) + 0.17, 0.17); };
      cap(bottom - 0.8, 9, this.stripes); cap(9, top + 0.8, this.dark);
    }
    block(cx, top + 0.4, 1.5, w, 0.8, 7, this.paint.rust); block(cx, bottom - 0.4, 0, w + 1.6, 0.8, 4.8, this.stripes);

    // Backboard: welded plate sign with a slow extractor fan either side.
    const back = block(cx, top + 2.2, 7, w + 5, 1, 8, this.paint.rust); back.rotation.x = -0.12;
    const sign = this.add(box(15, 3.6, 0.25), [0, 1, 2, 3, 5].reduce((a, i) => ((a[i] = this.dark), a), Array(6).fill(new THREE.MeshStandardMaterial({ map: plateArt('PinniN: RUST DISTRICT', { bg: C.hazard, w: 1024, h: 246, stripes: true }), roughness: 0.7, metalness: 0.2 }))), { cast: true });
    sign.geometry.attributes.uv.array.set([0, 1, 1, 1, 0, 0, 1, 0], 32); sign.position.copy(V(cx, top + 1.4, 8)); sign.rotation.set(-0.25, 0, 0.012);
    this.fans = [-1, 1].map((s) => {
      const f = new THREE.Group(); f.position.copy(V(cx + s * 10.4, top + 1.5, 7.6)); f.rotation.x = -0.12; this.scene.add(f);
      this.add(new THREE.TorusGeometry(2.1, 0.22, 8, 32), this.dark, { parent: f });
      const hole = this.add(new THREE.CircleGeometry(2, 28), new THREE.MeshBasicMaterial({ color: 0x050403 }), { parent: f }); hole.position.z = 0.04;
      const rotor = new THREE.Group(); f.add(rotor); rotor.position.z = 0.25;
      for (let k = 0; k < 5; k++) { const b = this.add(box(0.75, 1.7, 0.06), this.wire, { parent: rotor }); const a = (k * Math.PI * 2) / 5; b.position.set(Math.sin(a) * 0.98, Math.cos(a) * 0.98, 0); b.rotation.set(0, 0.5, -a, 'ZYX'); }
      for (let k = -2; k <= 2; k++) this.add(new THREE.CylinderGeometry(0.05, 0.05, 2 * Math.sqrt(4.2 - k * k * 0.72), 6), this.steel, { parent: f }).position.set(k * 0.85, 0, 0.5);
      return rotor;
    });

    // Apron plates.
    for (const s of [-1, 1]) {
      const m = this.add(new THREE.ExtrudeGeometry(shapeOf([[s * 10, 0.1], [s * 10, 8.3], [s * 2.45, 2.5], [s * 2.45, 0.1]]), { depth: 0.8, bevelEnabled: false }), this.paint[s < 0 ? 'teal' : 'steel'], { receive: true });
      m.rotation.x = -Math.PI / 2;
      const card = this.add(new THREE.PlaneGeometry(5.4, 1.6), new THREE.MeshStandardMaterial({ map: plateArt(s < 0 ? 'NO REFUNDS' : 'INSERT CREDIT', { w: 512, h: 152, seed: 9 + s }), roughness: 0.8 }), { receive: true });
      card.rotation.set(-Math.PI / 2, 0, s * -0.04); card.position.copy(V(s * 6.8, 1.6, 0.84));
      for (const [bx, by] of [[9.5, 7.3], [9.5, 0.6], [3, 0.6], [3, 2.5], [6.4, 4.9]]) this.bolt(s * bx, by, 0.86, 0.17);
    }
    // Cable looms along the back and down the sides.
    this.cable([[-10.2, 43.6, 5.2], [-7, 44, 6.6], [-2, 43.8, 5.4], [3, 44, 6.2], [8, 43.7, 5], [11.6, 43.4, 6]], 0.24);
    this.cable([[-10.1, 43.7, 4.2], [-5, 43.9, 5], [1, 43.8, 4.2], [7, 43.9, 5.3], [11.7, 43.6, 4.4]], 0.17, this.paint.blood);
    this.cable([[-11.4, 44, 5], [-12.4, 36, 3], [-11.9, 26, -1], [-12.6, 14, -6], [-14, 6, -20]], 0.3); this.cable([[12.9, 44, 5], [13.9, 33, 2], [13.3, 20, -3], [15, 8, -14]], 0.26, this.paint.hazard);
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
    const glass = this.add(g, new THREE.MeshStandardMaterial({ map: platformArt(C), transparent: true, roughness: 0.35, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false }), { receive: true });
    glass.position.y = PLATFORM_Z; glass.renderOrder = 1;
    this.add(sweep([...pts, pts[0]].map(([x, y]) => V(x, y, PLATFORM_Z)), [[-0.16, -0.4], [-0.16, -0.4], [0.16, -0.4], [0.16, -0.4], [0.16, -0.03], [0.16, -0.03], [-0.16, -0.03], [-0.16, -0.03]]), this.paint.hazard, { cast: true });
    for (const x of [-4.9, -2.5, 0, 2.5, 4.9]) this.bolt(x, 31.05, PLATFORM_Z + 0.05, 0.16);
  }

  buildRail(r) {
    const split = r.rampPoints ? Math.min(r.n, Math.round((r.rampPoints < r.points.length ? r.nearest(r.points[r.rampPoints - 1]) : r.length) / r.ds)) : 0;
    const pick = (a, b) => { const o = []; for (let i = a; i < b; i += 3) o.push(V(...r.pts[i])); o.push(V(...r.pts[b])); return o; };
    if (split) {
      const pts = pick(0, split), w = r.width, h = 0.95, paint = this.paint[r.color];
      // Expanded-mesh floor between riveted side plates.
      const floor = this.add(sweep(pts, [[-w, 0], [w, 0]], { closed: false }), this.mesh ||= new THREE.MeshStandardMaterial({ map: meshArt(), transparent: true, metalness: 0.5, roughness: 0.6, side: THREE.DoubleSide, depthWrite: false }), { receive: true });
      floor.renderOrder = 3;
      const side = (u) => sweep(pts, [[u - 0.05, -0.1], [u - 0.05, -0.1], [u + 0.05, -0.1], [u + 0.05, -0.1], [u + 0.05, h], [u + 0.05, h], [u - 0.05, h], [u - 0.05, h]], { caps: true });
      this.add(mergeGeometries([side(-w), side(w)]), paint, { cast: true, receive: true });
      this.add(mergeGeometries([sweep(pts, circle(0.09, 8, -w, h)), sweep(pts, circle(0.09, 8, w, h))]), this.steel);
      const at = (s, u, z) => { const q = r.at(s), t = r.tangent(s), l = Math.hypot(t[0], t[1]) || 1; return [q[0] + (t[1] / l) * u, q[1] - (t[0] / l) * u, q[2] + z]; };
      for (let s = 0.6; s < split * r.ds; s += 1.7) for (const u of [-w, w]) this.bolt(...at(s, u, h + 0.1), 0.15);
      // Cross braces under the mesh.
      const ribs = [];
      for (let s = 2.2; s < split * r.ds; s += 2.2) ribs.push(sweep([V(...at(s, -w, -0.1)), V(...at(s, w, -0.1))], circle(0.08, 6)));
      this.add(mergeGeometries(ribs), this.steel);
    }
    if (split < r.n) {
      const pts = pick(split, r.n), parts = [];
      for (const [u, v] of [[-0.38, 0.03], [0.38, 0.03], [-0.68, 0.62], [0.68, 0.62]]) parts.push(sweep(pts, circle(0.065, 8, u, v)));
      for (let s = split * r.ds + 0.4; s < r.length; s += 2.6) {
        const q = V(...r.at(s)), t = V(...r.tangent(s));
        const flat = Math.abs(t.y) < 0.95 ? t : new THREE.Vector3(1, 0, 0);
        const side = new THREE.Vector3().crossVectors(flat, UP).normalize(), up = new THREE.Vector3().crossVectors(side, t).normalize();
        const hoop = [];
        for (let k = 0; k <= 10; k++) {
          const a = Math.PI + 0.2 + ((Math.PI - 0.4) * k) / 10;
          hoop.push(q.clone().addScaledVector(side, 0.74 * Math.cos(a)).addScaledVector(up, 0.68 + 0.74 * Math.sin(a)));
        }
        const tube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hoop), 12, 0.05, 6);
        parts.push(tube);
      }
      this.add(mergeGeometries(parts), this.wire, { cast: true });
    }
  }

  buildToys() {
    const T = this.table;
    T.bumpers.forEach((b, i) => {
      const z = b.layer ? PLATFORM_Z : 0, g = new THREE.Group(); g.position.copy(V(b.x, b.y, z)); this.scene.add(g);
      this.add(new THREE.CylinderGeometry(b.r * 0.84, b.r, 0.9, 24), this.paint.rust, { parent: g, cast: true }).position.y = 0.45;
      const ring = this.add(new THREE.TorusGeometry(b.r * 0.98, 0.13, 10, 32), this.steel, { parent: g });
      ring.rotation.x = Math.PI / 2; ring.position.y = 0.75; this.bumperRings[b.id] = { ring, t: 0 };
      const side = this.dark, top = this.lamp(b.id, C.amber, { map: capArt(b.layer ? '!' : '0' + (i + 1), [C.hazard, C.bone, C.blood, C.hazard][i], { stripes: true, seed: 20 + i }) });
      const cap = this.add(new THREE.CylinderGeometry(b.r * 0.98, b.r * 1.02, 0.28, 32), [side, top, side], { parent: g, cast: true });
      cap.position.y = 1.2; cap.rotation.y = Math.PI / 2 + (i - 1) * 0.2;
      for (let k = 0; k < 6; k++) this.bolt(b.x + Math.cos(k * 1.047) * b.r * 0.84, b.y + Math.sin(k * 1.047) * b.r * 0.84, z + 1.37, 0.09);
    });
    const plate = (t, z, h, label, bg) => {
      const dx = t.b[0] - t.a[0], dy = t.b[1] - t.a[1];
      const face = this.lamp(t.id, C.amber, { map: capArt(label, bg, { seed: 30 + label.charCodeAt(0) }) });
      const g = new THREE.BoxGeometry(Math.hypot(dx, dy), h, 0.22);
      const m = this.add(g, [this.dark, this.dark, this.steel, this.dark, face, face], { cast: true });
      m.position.copy(V((t.a[0] + t.b[0]) / 2, (t.a[1] + t.b[1]) / 2, z + h / 2 + 0.05)); m.rotation.y = Math.atan2(dy, dx);
      return m;
    };
    for (const t of T.targets) plate(t, t.layer ? PLATFORM_Z : 0, 1.05, t.id.startsWith('nose') ? '!' : 'X', t.layer ? C.blood : C.hazard);
    this.dropMeshes = T.drops.map((t, i) => ({ id: t.id, mesh: plate(t, 0, 1.15, 'ICE'[i], C.bone) }));

    // Slingshot plates with a dirty rubber band on the kicking face.
    for (const s of T.slings) {
      const m = this.add(new THREE.ExtrudeGeometry(shapeOf([s.a, s.b, s.c]), { depth: 0.14, bevelEnabled: false }), this.stripes, { cast: true, receive: true });
      m.rotation.x = -Math.PI / 2; m.position.y = 0.95;
      for (const q of [s.a, s.b, s.c]) this.bolt(...q, 1.15, 0.22);
      this.add(sweep([V(...s.a, 0.55), V(...s.b, 0.55)], circle(0.15)), this.lamp(s.id, 0xb9ad92), { cast: true });
    }

    const sp = T.spinners[0];
    this.spinner = this.add(box(1.45, 1, 0.06), this.stripes, { cast: true });
    this.spinner.position.copy(V(sp.x, sp.y, 0.95));

    const hole = this.add(new THREE.CircleGeometry(0.72, 32), new THREE.MeshBasicMaterial({ color: 0x020201 }));
    hole.rotation.x = -Math.PI / 2; hole.position.copy(V(T.scoop.x, T.scoop.y, 0.02));
    const rim = this.add(new THREE.TorusGeometry(0.8, 0.12, 8, 32), this.lamp('scoop', C.amber)); rim.rotation.x = Math.PI / 2; rim.position.copy(V(T.scoop.x, T.scoop.y, 0.05));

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
    flat(arrow, 'shotLeftRamp', C.amber, -3.95, 22.3, 0.36); flat(arrow, 'shotRightRamp', C.amber, 3.95, 22.3, -0.36);
    flat(arrow, 'shotScoop', C.amber, 0, 24.3).scale.setScalar(0.7);
    for (const s of this.table.sensors) {
      if (s.kind === 'lane') flat(new THREE.CircleGeometry(0.6, 28), s.id, C.amber, s.x, s.y, 0, { map: capArt(s.letter, C.hazard, { seed: 50 + s.x }) });
      else if (s.kind !== 'orbit') flat(new THREE.CircleGeometry(0.42, 24), s.id, s.kind === 'outlane' ? 0xc8321a : C.amber, s.x, s.y);
    }
    // One lamp per job: courier, power, smash, tail.
    ['C', 'P', 'S', 'T'].forEach((c, i) => flat(new THREE.CircleGeometry(0.44, 28), 'job' + i, C.amber, (i - 1.5) * 1.05, 7.75, 0, { map: capArt(c, C.hazard, { seed: 70 + i }) }));
    flat(new THREE.CircleGeometry(0.8, 32), 'save', C.amber, 0, 3.9, 0, { map: capArt('1UP', C.rust) });
  }

  buildAlley() {
    // The machine stands in a flooded alley workshop.
    const FLOOR = -36, tex = concrete();
    const wrap = (c, color) => { const q = texture(c, { color }); q.wrapS = q.wrapT = THREE.RepeatWrapping; q.repeat.set(5, 5); return q; };
    const floor = this.add(new THREE.PlaneGeometry(420, 300), new THREE.MeshStandardMaterial({ map: wrap(tex.map, true), roughnessMap: wrap(tex.rough, false), roughness: 1, metalness: 0.1, envMapIntensity: 1.6 }), { receive: true });
    floor.rotation.x = -Math.PI / 2; floor.position.copy(V(0, 40, FLOOR));
    const wall = this.add(new THREE.PlaneGeometry(260, 110), new THREE.MeshStandardMaterial({ map: wallArt(C), roughness: 0.9 }), { receive: true });
    wall.position.copy(V(0, 74, FLOOR + 55));
    const put = (geo, mat, x, y, z, ry = 0) => { const m = this.add(geo, mat, { receive: true }); m.position.copy(V(x, y, z)); m.rotation.y = ry; return m; };
    for (const x of [-9.5, 11]) for (const y of [1, 43]) put(box(2, 33, 2), this.dark, x, y, FLOOR + 16);
    const drum = (x, y, mat, tipped) => {
      const g = new THREE.Group(); g.position.copy(V(x, y, FLOOR + (tipped ? 6 : 9))); this.scene.add(g);
      const uvScale = new THREE.CylinderGeometry(6, 6, 18, 24), uv = uvScale.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 36, uv.getY(i) * 18);
      this.add(uvScale, mat, { parent: g }); for (const h of [-8.9, -3, 3, 8.9]) { const q = this.add(new THREE.TorusGeometry(6.05, 0.35, 6, 28), this.paint.rust, { parent: g }); q.rotation.x = Math.PI / 2; q.position.y = h; }
      if (tipped) g.rotation.set(Math.PI / 2, 0, 0.7);
    };
    drum(-33, 45, this.paint.teal); drum(-46, 50, this.paint.rust); drum(-31, 14, this.paint.hazard, true); drum(38, 47, this.paint.blood); drum(51, 42, this.paint.olive); drum(35, 6, this.paint.rust);
    put(box(16, 12, 14), this.paint.steel, 38, 26, FLOOR + 6, 0.3); put(box(12, 9, 11), this.paint.olive, 39, 27, FLOOR + 16.5, -0.2); put(box(18, 14, 14), this.paint.rust, -44, 29, FLOOR + 7, -0.25); put(box(13, 1, 22), this.stripes, -28, 30, FLOOR + 0.6, 0.5);
    for (const [y, z, r, m] of [[72, 26, 2.2, 'rust'], [71, 19, 1.3, 'teal'], [72, -14, 1.7, 'steel']]) this.cable([[-120, y, z], [-40, y, z], [40, y, z], [120, y, z]], r, this.paint[m]);
    for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1, x = 16 + i * 7; this.cable([[s * 10, 40 - i * 4, FLOOR + 6], [s * x, 34 - i * 5, FLOOR + 0.5], [s * (x + 14), 26 - i * 3, FLOOR + 0.5], [s * (x + 40), 30 + i * 5, FLOOR + 0.5]], 0.5 + (i % 3) * 0.2, i % 3 ? this.rubber : this.paint.blood); }
    const st = smokeArt();
    this.smoke = Array.from({ length: 8 }, (_, i) => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: st, transparent: true, opacity: 0.1, depthWrite: false, rotation: i, color: i % 2 ? 0xffb070 : 0xb8c0a8 }));
      s.position.copy(V((i % 2 ? 1 : -1) * (26 + i * 3), 20 + i * 5, -24)); s.scale.setScalar(34 + i * 4); s.base = s.position.y - i * 4; this.scene.add(s);
      return s;
    });
  }
}
