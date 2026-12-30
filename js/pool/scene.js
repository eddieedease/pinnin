// Long Weekend: the look of the poolside table.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Scene, V, UP, sweep, circle, box, shapeOf } from '../scene.js';
import { COLORS as C, POOL, POOL_Z } from './layout.js';
import { playfieldArt, poolFloorArt, causticArt, roadArt, boardArt, plateArt, capArt, stripeArt, frondArt, horizonArt, groundArt, scoreArt } from './art.js';

const GROUND = -36;
const CAR_AT = [4.15, 29.7];

// Lights by day and during Golden Hour: sun, sky, bounce, backdrop tint, background.
const DAY = [0xfff2d8, 0xcfe0ff, 0xf6c9b8, 0xffffff, 0x1b409e].map((c) => new THREE.Color(c)), DUSK = [0xffa050, 0xffa9c0, 0xe08a6a, 0xffa06a, 0x9a3f7a].map((c) => new THREE.Color(c));

export class PoolScene extends Scene {
  constructor(renderer, table, physics) {
    super(renderer, table, physics, {
      exposure: 1, toneMapping: THREE.NeutralToneMapping, background: 0x1b409e, fog: null, bloom: 0.04,
      film: { vignette: 0.25, grain: 0.03, fringe: 0 }, hemi: [0.95, 0.95, 1.35],
    });
    this.splashes = []; this.wet = new Map();
  }

  popupArt(label, tier) { return scoreArt(label, [C.sky, C.pink, C.coral][tier]); }

  buildSteps() {
    return [
      () => this.buildMaterials(),
      () => { this.buildEnvironment(); this.buildLighting(); },
      () => { this.buildCabinet(); this.buildPlunger(C.coral); },
      () => this.buildPool(),
      () => { this.buildWalls(); for (const r of Object.values(this.table.rails)) this.buildRail(r); },
      () => { this.buildToys(); this.buildGarage(); this.buildInserts(); this.buildFlippers(this.mat(C.coral), this.mat(C.white, { roughness: 0.3 })); },
      () => { const from = this.scene.children.length; this.buildSurroundings(); this.scenery = this.scene.children.slice(from); this.buildBolts(); },
    ];
  }

  mat(color, o = {}) { return new THREE.MeshStandardMaterial({ color, roughness: 0.55, side: THREE.DoubleSide, ...o }); }

  buildMaterials() {
    this.paint = Object.fromEntries(Object.entries(C).map(([k, v]) => [k, this.mat(v)]));
    this.steel = new THREE.MeshStandardMaterial({ color: 0xa9badb, metalness: 1, roughness: 0.14 });
    this.rubber = this.mat(C.white, { roughness: 0.8 });
    this.glass = this.mat(0xbfeaf5, { transparent: true, opacity: 0.4, roughness: 0.1, depthWrite: false });
  }

  buildEnvironment() {
    // What the chrome reflects: deep sky, a bright horizon, and a warm terrace.
    const env = new THREE.Scene(), g = new THREE.SphereGeometry(20, 32, 24), p = g.attributes.position, col = [];
    const stops = [[-1, 0xd98f86], [-0.12, 0xf4c5b8], [-0.05, 0x1d6f46], [0, 0xffffff], [0.12, 0x9fd4f2], [0.45, 0x2a62c4], [1, 0x12256b]].map(([a, c]) => [a, new THREE.Color(c)]);
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i) / 20, k = Math.max(1, stops.findIndex(([a]) => a >= y)), [a, ca] = stops[k - 1], [b, cb] = stops[k];
      const c = ca.clone().lerp(cb, Math.min(1, Math.max(0, (y - a) / (b - a)))); col.push(c.r * 1.3, c.g * 1.3, c.b * 1.3);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    env.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
    const sun = new THREE.Mesh(new THREE.SphereGeometry(1.6, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(30, 27, 22) })); sun.position.set(-9, 14, -3); env.add(sun);
    const pm = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pm.fromScene(env, 0.01).texture; this.scene.environmentIntensity = 0.32;
    pm.dispose();
  }

  buildLighting() {
    this.hemi = new THREE.HemisphereLight(0xcfe0ff, 0xf6c9b8, 1.25); this.scene.add(this.hemi);
    const key = this.key = new THREE.SpotLight(0xfff2d8, 8800, 0, 0.5, 0.35, 2);
    key.position.copy(V(-27, 34, 56)); key.target.position.copy(V(0.8, 22, 0));
    key.castShadow = true; key.shadow.camera.near = 30; key.shadow.camera.far = 110; key.shadow.bias = -0.0006; key.shadow.normalBias = 0.03;
    this.scene.add(key, key.target);
    // Sunshine for everything outside the table.
    this.sun = new THREE.DirectionalLight(0xfff2d8, 1.7); this.sun.position.set(-40, 60, 10); this.scene.add(this.sun);
  }

  buildCabinet() {
    const { left, right, bottom, top } = this.table.bounds, w = right - left, h = top - bottom, cx = (left + right) / 2;
    const shape = shapeOf([[left, bottom], [right, bottom], [right, top], [left, top]]); shape.holes.push(new THREE.Path(POOL.map((p) => new THREE.Vector2(...p))));
    const g = new THREE.ShapeGeometry(shape), uv = g.attributes.uv, p = g.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) - left) / w, (p.getY(i) - bottom) / h);
    this.pf = this.add(g, new THREE.MeshStandardMaterial({ map: playfieldArt(this.table.bounds), roughness: 0.42 }), { receive: true });
    this.pf.rotation.x = -Math.PI / 2;
    const block = (x, y, z, sx, sy, sz, mat, o = {}) => { const m = this.add(box(sx, sz, sy), mat, { receive: true, cast: true, ...o }); m.position.copy(V(x, y, z)); return m; };
    // Cabinet skirt, so the pool can be open below the playfield.
    for (const x of [left - 0.4, right + 0.4]) {
      const side = this.add(new THREE.ExtrudeGeometry(shapeOf([[bottom - 0.8, -5], [top + 0.8, -5], [top + 0.8, 5.2], [bottom - 0.8, 2]]), { depth: 0.8, bevelEnabled: false }), this.paint.white, { receive: true });
      side.rotation.y = Math.PI / 2; side.position.x = x - 0.4;
      const z = (y) => 2.12 + ((y - bottom + 0.8) / (h + 1.6)) * 3.2;
      this.add(sweep([V(x, bottom - 0.8, z(bottom - 0.8)), V(x, top + 0.8, z(top + 0.8))], [[-0.5, -0.1], [0.5, -0.1], [0.5, 0.12], [-0.5, 0.12]], { caps: true }), this.paint.coral, { receive: true });
      const stripe = this.add(new THREE.PlaneGeometry(h + 1.6, 0.9), this.paint.aqua); stripe.rotation.y = x < 0 ? -Math.PI / 2 : Math.PI / 2; stripe.position.copy(V(x + Math.sign(x) * 0.42, 22, -1.5));
    }
    block(cx, bottom - 0.4, -0.6, w + 1.6, 0.8, 5.4, this.paint.white); block(cx, bottom - 0.42, 2.2, w + 1.6, 1, 0.24, this.paint.coral);
    block(cx, top + 0.4, 1.3, w, 0.8, 8, this.paint.white); block(cx, 22, -5.3, w + 1.6, h + 1.6, 0.4, this.paint.sky);

    // Motel front along the back, with the name in lights and two parasols on the roof.
    block(cx, top + 2.1, 4.6, w + 4, 2.2, 7, this.paint.white); block(cx, top + 1.7, 8.3, w + 6, 4, 0.4, this.paint.coral);
    for (let i = 0; i < 7; i++) if (i < 2 || i > 4) block(cx - 9.6 + i * 3.2, top + 0.95, 6.3, 2.2, 0.12, 2.4, this.paint.sky, { cast: false });
    const face = this.lamp('sign', C.pink, { map: plateArt('Long Weekend', { bg: '#e23a86', ink: '#fffaf0', w: 1024, h: 256, script: true, border: false }), roughness: 0.5 });
    const sign = this.add(new THREE.PlaneGeometry(11, 2.75), face); sign.position.copy(V(cx, top + 0.7, 6.7)); sign.rotation.x = -0.3;
    this.parasols = [-1, 1].map((s) => {
      const q = this.parasol(3.3, 4.2, s < 0 ? [C.white, C.coral] : [C.white, C.aqua]); q.position.copy(V(cx + s * 9.2, top + 1.6, 8.5)); this.scene.add(q); return q;
    });

    for (const s of [-1, 1]) {
      const m = this.add(new THREE.ExtrudeGeometry(shapeOf([[s * 10, 0.1], [s * 10, 8.3], [s * 2.45, 2.5], [s * 2.45, 0.1]]), { depth: 0.7, bevelEnabled: false }), this.paint[s < 0 ? 'coral' : 'aqua'], { receive: true });
      m.rotation.x = -Math.PI / 2;
      const card = this.add(new THREE.PlaneGeometry(5.4, 1.5), this.mat(0xffffff, { map: plateArt(s < 0 ? 'NO SHOES, NO PROBLEM' : 'ROOMS WITH A VIEW', { w: 512, h: 142, ink: s < 0 ? '#f2705c' : '#1c3f94' }) }), { receive: true });
      card.rotation.set(-Math.PI / 2, 0, s * -0.03); card.position.copy(V(s * 6.8, 1.6, 0.73));
      for (const [bx, by] of [[9.5, 7.2], [3, 2.4]]) this.bolt(s * bx, by, 0.75, 0.16);
    }
    // Little gardens in the two back corners.
    this.bush(-8.7, 42.9, 0, 1.5, 90, 1); this.bush(10.5, 43, 0, 1.4, 80, 2);
    this.palmTree(-9.4, 43.2, 0, 6.2, 0.9, 0.42); this.palmTree(11.1, 43.5, 0, 5.4, -0.8, 0.38);
  }

  // ---- The pool -------------------------------------------------------------
  buildPool() {
    const line = [...POOL, POOL[0], POOL[1]].map(([x, y]) => V(x, y, 0));
    const tile = this.mat(0xffffff, { map: stripeArt([C.aqua, C.aqua, C.white, C.water]) }); tile.map.repeat.set(1, 1 / 3.2);
    this.add(sweep(line.slice(0, 7), [[0, POOL_Z - 0.1], [0, 0]], { closed: false }), tile, { receive: true });
    const shape = shapeOf(POOL), plane = (z, mat, o) => {
      const g = new THREE.ShapeGeometry(shape), uv = g.attributes.uv, p = g.attributes.position;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) + 6.3) / 12.6, (p.getY(i) - 11.5) / 12.4);
      const m = this.add(g, mat, o); m.rotation.x = -Math.PI / 2; m.position.y = z; return m;
    };
    plane(POOL_Z - 0.02, this.mat(0xffffff, { map: poolFloorArt(), roughness: 0.7 }), { receive: true });
    const light = causticArt(false), glint = causticArt(true); light.repeat.set(2, 2); glint.repeat.set(1.6, 1.6);
    this.caustics = plane(POOL_Z + 0.02, new THREE.MeshBasicMaterial({ map: light, transparent: true, opacity: 0.5, depthWrite: false }));
    this.water = plane(-0.06, new THREE.MeshStandardMaterial({ color: 0x2aa3d8, transparent: true, opacity: 0.26, roughness: 0.08, depthWrite: false }), { receive: true });
    this.glints = plane(-0.04, new THREE.MeshBasicMaterial({ map: glint, transparent: true, opacity: 0.42, depthWrite: false }));
    this.caustics.renderOrder = 1; this.water.renderOrder = 3; this.glints.renderOrder = 4;
    const hole = this.add(new THREE.CircleGeometry(0.75, 28), new THREE.MeshBasicMaterial({ color: 0x0d3f78 })); hole.rotation.x = -Math.PI / 2; hole.position.copy(V(0, 13.7, POOL_Z + 0.03));

    // Rings and drops for when a ball goes in or comes out.
    const drop = new THREE.SphereGeometry(0.13, 8, 6), white = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.splashes = Array.from({ length: 3 }, () => {
      const group = new THREE.Group(); group.visible = false; this.scene.add(group);
      const rings = [0, 1].map(() => { const m = this.add(new THREE.RingGeometry(0.86, 1, 40), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false }), { parent: group }); m.rotation.x = -Math.PI / 2; m.renderOrder = 5; return m; });
      const drops = Array.from({ length: 16 }, () => { const m = this.add(drop, white, { parent: group }); m.v = new THREE.Vector3(); return m; });
      return { group, rings, drops, t: 9 };
    });
  }

  splash(x, y, power = 1) {
    const s = this.splashes.reduce((a, q) => (q.t > a.t ? q : a));
    this.onSplash?.(power);
    s.t = 0; s.power = power; s.group.visible = true; s.group.position.copy(V(x, y, 0.05));
    s.drops.forEach((d, i) => { const a = i * 2.4, r = (1.5 + Math.random() * 4) * power; d.position.set(0, 0, 0); d.v.set(Math.cos(a) * r, (7 + Math.random() * 9) * power, Math.sin(a) * r); d.scale.setScalar(0.6 + Math.random() * 0.9); });
  }

  buildWalls() {
    const plates = {}, tops = [];
    for (const w of this.table.walls) {
      const z = this.floor[w.layer], pts = w.pts.map(([x, y]) => V(x, y, z));
      (plates[w.color] ||= []).push(sweep(pts, [[-w.r, 0], [-w.r, 0], [w.r, 0], [w.r, 0], [w.r, w.h], [w.r, w.h], [-w.r, w.h], [-w.r, w.h]], { caps: true }));
      tops.push(sweep(pts, circle(w.r * 1.2, 8, 0, w.h), { caps: true }));
    }
    for (const [k, list] of Object.entries(plates)) this.add(mergeGeometries(list), this.paint[k], { cast: true, receive: true });
    this.add(mergeGeometries(tops), this.rubber, { cast: true });
    this.add(mergeGeometries(this.table.gates.map((g) => sweep(g.pts.map(([x, y]) => V(x, y, 1.35)), circle(0.05, 6)))), this.steel);
  }

  buildRail(r) {
    if (r.id === 'pump') return;   // runs under the deck
    const at = (i) => V(...r.pts[i]);
    const pick = (a, b) => { const o = []; for (let i = a; i < b; i += 3) o.push(at(i)); o.push(at(b)); return o; };
    const split = r.rampPoints ? Math.round(r.nearest(r.points[r.rampPoints - 1]) / r.ds) : 0;
    if (split) {
      const pts = pick(0, split), w = r.width, road = r.id === 'coast';
      this.add(sweep(pts, [[-w, 0], [w, 0]], { closed: false }), this.mat(0xffffff, { map: road ? roadArt() : boardArt(), roughness: 0.6, ...(road ? {} : { transparent: true, opacity: 0.8, depthWrite: false }) }), { cast: road, receive: true }).renderOrder = 5;
      const side = (u) => sweep(pts, [[u - 0.05, -0.18], [u - 0.05, -0.18], [u + 0.05, -0.18], [u + 0.05, -0.18], [u + 0.05, 0.42], [u + 0.05, 0.42], [u - 0.05, 0.42], [u - 0.05, 0.42]], { caps: true });
      this.add(mergeGeometries([side(-w), side(w)]), this.paint[road ? 'white' : 'aqua'], { cast: true, receive: true });
      const bars = [sweep(pts, circle(0.075, 8, -w, 0.95)), sweep(pts, circle(0.075, 8, w, 0.95))];
      for (let s = 0.5; s < split * r.ds; s += 2.1) {
        const q = r.at(s), t = r.tangent(s), l = Math.hypot(t[0], t[1]) || 1;
        for (const u of [-w, w]) { const x = q[0] + (t[1] / l) * u, y = q[1] - (t[0] / l) * u; bars.push(sweep([V(x, y, q[2] + 0.4), V(x, y, q[2] + 0.95)], circle(0.06, 6))); }
      }
      this.add(mergeGeometries(bars), this.steel, { cast: true });
    }
    if (split >= r.n || r.id === 'dive') return;
    // The garage rail stops at the edge of the diving board: the ball drops the last bit by itself.
    const from = split || (r.id === 'lift' ? r.pts.findIndex((p, i) => i > 20 && p[2] > 0.1) : 0);
    const to = r.id === 'lift' ? r.pts.findIndex((p, i) => i > from && p[0] < -1.35) : r.n, pts = pick(from, to), parts = [];
    for (const [u, v] of [[-0.38, 0.03], [0.38, 0.03], [-0.68, 0.62], [0.68, 0.62]]) parts.push(sweep(pts, circle(0.065, 8, u, v)));
    // Half rings hold the wires together; where a rail runs straight up they keep facing the way it came.
    const flat = (s) => { for (let q = s; q >= from * r.ds; q -= r.ds) { const t = V(...r.tangent(q)); if (Math.abs(t.y) < 0.95) return t; } return V(...r.tangent(s + 6)); };
    const ring = (s, thick) => {
      const q = V(...r.at(s)), t = V(...r.tangent(s)), hoop = [];
      const side = new THREE.Vector3().crossVectors(flat(s), UP).normalize(), up = new THREE.Vector3().crossVectors(side, t).normalize();
      for (let k = 0; k <= 10; k++) { const a = Math.PI + 0.08 + ((Math.PI - 0.16) * k) / 10; hoop.push(q.clone().addScaledVector(side, 0.74 * Math.cos(a)).addScaledVector(up, 0.68 + 0.74 * Math.sin(a))); }
      parts.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hoop), 20, thick, 8));
      if (thick > 0.06) for (const p of [hoop[0], hoop.at(-1)]) parts.push(new THREE.SphereGeometry(thick * 1.25, 10, 8).translate(p.x, p.y, p.z));
    };
    for (let s = from * r.ds + 2.6; s < to * r.ds - 1.2; s += 2.6) ring(s, 0.05);
    // A thicker ring finishes both ends, so no wire just stops in the air.
    ring(from * r.ds + 0.02, 0.095); ring(to * r.ds - 0.02, 0.095);
    this.add(mergeGeometries(parts), this.steel, { cast: true });
  }

  buildToys() {
    const T = this.table, ball = T.bumpers[0], ring = T.bumpers[1];
    const base = (b, z, make) => {
      const g = new THREE.Group(); g.position.copy(V(b.x, b.y, z)); this.scene.add(g);
      const skirt = this.add(new THREE.TorusGeometry(b.r * 0.98, 0.12, 10, 36), this.rubber, { parent: g }); skirt.rotation.x = Math.PI / 2; skirt.position.y = 0.75;
      this.bumperRings[b.id] = { ring: skirt, t: 0 }; make(g); return g;
    };
    // Beach ball bumper.
    base(ball, 0, (g) => {
      const art = stripeArt([C.coral, C.white, C.yellow, C.white, C.sky, C.white]);
      this.add(new THREE.CylinderGeometry(ball.r * 0.8, ball.r, 0.7, 28), this.paint.white, { parent: g, cast: true }).position.y = 0.35;
      const m = this.beachBall = this.add(new THREE.SphereGeometry(ball.r * 1.02, 36, 20), this.lamp(ball.id, 0xffffff, { map: art, roughness: 0.3 }), { parent: g, cast: true }); m.position.y = 1.25; m.rotation.set(0.7, 0, -0.45);
    });
    // Swimming ring at the bottom of the pool.
    base(ring, POOL_Z, (g) => {
      const art = stripeArt([C.pink, C.white, C.pink, C.white, C.pink, C.white, C.pink, C.white]), m = this.add(new THREE.TorusGeometry(ring.r * 0.72, ring.r * 0.34, 14, 40), this.lamp(ring.id, 0xffffff, { map: art, roughness: 0.4 }), { parent: g, cast: true });
      m.rotation.x = Math.PI / 2; m.position.y = 0.6; this.swimRing = m;
    });
    const plate = (t, z, h, label, bg, ink) => {
      const dx = t.b[0] - t.a[0], dy = t.b[1] - t.a[1], face = this.lamp(t.id, 0xffffff, { map: capArt(label, bg, ink), roughness: 0.4 });
      const m = this.add(new THREE.BoxGeometry(Math.hypot(dx, dy), h, 0.22), [this.rubber, this.rubber, this.rubber, this.rubber, face, face], { cast: true });
      m.position.copy(V((t.a[0] + t.b[0]) / 2, (t.a[1] + t.b[1]) / 2, z + h / 2 + 0.04)); m.rotation.y = Math.atan2(dy, dx); return m;
    };
    for (const t of T.targets) {
      if (t.id.startsWith('card')) plate(t, 0, 1.1, t.letter, C.sky);
      else if (t.id.startsWith('shell')) plate(t, POOL_Z, 1, '★', C.yellow, '#e0633f');
      else plate(t, 0, 1, '○', C.pink);
    }
    this.dropMeshes = T.drops.map((t) => ({ id: t.id, mesh: plate(t, 0, 1.2, t.letter, C.white, '#e23a86') }));
    for (const s of T.slings) {
      const m = this.add(new THREE.ExtrudeGeometry(shapeOf([s.a, s.b, s.c]), { depth: 0.14, bevelEnabled: false }), this.paint.yellow, { cast: true, receive: true }); m.rotation.x = -Math.PI / 2; m.position.y = 0.9;
      for (const q of [s.a, s.b, s.c]) this.bolt(...q, 1.1, 0.2);
      this.add(sweep([V(...s.a, 0.5), V(...s.b, 0.5)], circle(0.15)), this.lamp(s.id, C.white), { cast: true });
    }
    // Pool ladder grab rails, standing where the ball climbs out.
    for (const s of [-1, 1]) {
      const c = new THREE.CatmullRomCurve3([[-5.0, 22.2, POOL_Z], [-5.0, 22.2, 1.6], [-5.35, 22.7, 2.5], [-5.9, 23.5, 2.1], [-6.0, 23.7, 0]].map(([x, y, z]) => V(x + s * 0.75, y - s * 0.75, z)));
      this.add(new THREE.TubeGeometry(c, 40, 0.13, 10), this.steel, { cast: true });
    }
    // Pump outlet in the left inlane.
    const grate = this.add(new THREE.RingGeometry(0.45, 0.62, 28), this.steel); grate.rotation.x = -Math.PI / 2; grate.position.copy(V(-7.45, 14.55, 0.03));
    const dark = this.add(new THREE.CircleGeometry(0.46, 28), new THREE.MeshBasicMaterial({ color: 0x14296b })); dark.rotation.x = -Math.PI / 2; dark.position.copy(V(-7.45, 14.55, 0.02));
    this.spin = 0;
  }

  // Flat-roofed car port. The ball rolls in below, the car waits on the roof.
  buildGarage() {
    const slab = (x, y, z, sx, sy, sz, mat) => { const m = this.add(box(sx, sz, sy), mat, { cast: true, receive: true }); m.position.copy(V(x, y, z)); return m; };
    const hole = this.add(new THREE.CircleGeometry(0.75, 32), new THREE.MeshBasicMaterial({ color: 0x14183a })); hole.rotation.x = -Math.PI / 2; hole.position.copy(V(this.table.scoop.x, this.table.scoop.y, 0.02));
    slab(4.7, 30.6, 2.35, 4.6, 3.0, 0.28, this.paint.white); slab(4.7, 29.05, 2.35, 4.7, 0.12, 0.42, this.paint.coral);
    for (const x of [2.75, 6.65]) slab(x, 30.5, 1.1, 0.16, 2.6, 2.2, this.paint.aqua);
    const name = this.add(new THREE.PlaneGeometry(3, 0.62), this.lamp('garage', 0xffffff, { map: plateArt('GARAGE', { bg: '#e23a86', ink: '#fffaf0', h: 106, border: false }) })); name.position.copy(V(4.7, 28.95, 1.75)); name.rotation.x = -0.5;

    // Two-tone convertible, seen side on.
    const car = this.car = new THREE.Group(); car.position.copy(V(...CAR_AT, 2.5)); car.rotation.y = 0.12; this.scene.add(car);
    const add = (geo, mat, x, y, z) => { const m = this.add(geo, mat, { parent: car, cast: true, receive: true }); m.position.set(x, y, z); return m; };
    const side = (pts, depth, mat, z) => add(new THREE.ExtrudeGeometry(shapeOf(pts), { depth, bevelEnabled: false }), mat, 0, 0, z);
    side([[-1.75, 0.22], [1.72, 0.22], [1.78, 0.5], [1.7, 0.66], [0.55, 0.74], [-0.75, 0.74], [-1.72, 0.86], [-1.85, 0.7]], 1.3, this.paint.aqua, -0.65);
    side([[-1.72, 0.44], [1.74, 0.44], [1.74, 0.52], [-1.72, 0.52]], 1.34, this.paint.white, -0.67);
    side([[0.42, 0.7], [0.5, 0.7], [0.2, 1.14], [0.12, 1.14]], 1.16, this.glass, -0.58);
    add(box(0.95, 0.1, 1.0), this.paint.coral, -0.2, 0.75, 0); for (const x of [-0.62, 0.02]) add(box(0.12, 0.34, 0.95), this.paint.coral, x, 0.9, 0);
    for (const x of [-1.15, 1.1]) for (const z of [-0.6, 0.6]) { const w = add(new THREE.CylinderGeometry(0.3, 0.3, 0.2, 20), this.paint.navy, x, 0.28, z); w.rotation.x = Math.PI / 2; const hub = add(new THREE.CylinderGeometry(0.17, 0.17, 0.22, 16), this.steel, x, 0.28, z); hub.rotation.x = Math.PI / 2; }
    add(box(0.1, 0.12, 1.3), this.steel, 1.8, 0.34, 0); add(box(0.1, 0.12, 1.3), this.steel, -1.82, 0.34, 0);
    for (const z of [-0.45, 0.45]) add(new THREE.SphereGeometry(0.1, 12, 8), this.lamp('head' + z, C.yellow), 1.74, 0.56, z);
    this.carHop = 0;
  }

  buildInserts() {
    const flat = (geo, id, color, x, y, rot = 0, extra) => { const m = this.add(geo, this.lamp(id, color, extra), { receive: true }); m.rotation.set(-Math.PI / 2, 0, rot); m.position.copy(V(x, y, 0.03)); return m; };
    const arrow = new THREE.ShapeGeometry(shapeOf([[-0.46, -0.6], [0, -0.32], [0.46, -0.6], [0, 0.6]]));
    for (const [id, color, x, y, rot] of [['shotOrbitL', C.coral, -8.75, 24, 0.12], ['shotDive', C.sky, -4.55, 25.0, 0.36], ['shotCoast', C.coral, 0.65, 25.4, -0.12], ['shotGarage', C.pink, 4.7, 27.6, -0.05], ['shotOrbitR', C.coral, 8.4, 25.6, -0.4]]) flat(arrow, id, color, x, y, rot);
    for (const s of this.table.sensors) {
      if (s.kind === 'lane') flat(new THREE.CircleGeometry(0.62, 32), s.id, 0xffffff, s.x, s.y - 0.1, 0, { map: capArt(s.letter, C.yellow, '#e0486a') });
      else if (s.kind !== 'orbit') flat(new THREE.CircleGeometry(0.42, 24), s.id, s.kind === 'outlane' ? C.pink : C.yellow, s.x, s.y);
    }
    // The to-do list as a rising sun: one lamp per tick.
    for (let i = 0; i < 8; i++) { const a = Math.PI * (0.93 - i * 0.123); flat(new THREE.CircleGeometry(0.27, 20), 'todo' + i, C.yellow, Math.cos(a) * 1.75, 6.25 + Math.sin(a) * 1.75); }
    flat(new THREE.CircleGeometry(0.8, 32), 'save', 0xffffff, 0, 3.9, 0, { map: capArt('1UP', C.sky) });
  }

  // ---- Props ----------------------------------------------------------------
  parasol(r, h, cols, scale = 1) {
    const g = new THREE.Group(), art = stripeArt(cols); art.repeat.set(5, 1);
    const top = this.add(new THREE.ConeGeometry(r, r * 0.42, 40, 1, true), this.mat(0xffffff, { map: art }), { parent: g, cast: true }); top.position.y = h;
    this.add(new THREE.CylinderGeometry(0.12 * scale, 0.12 * scale, h, 10), this.paint.white, { parent: g }).position.y = h / 2;
    this.add(new THREE.SphereGeometry(0.22 * scale, 12, 8), this.paint.white, { parent: g }).position.y = h + r * 0.21;
    return g;
  }

  // Rounded bush covered in flowers.
  bush(x, y, z, r, flowers, seed) {
    const q = ((s) => () => ((s = (s * 16807) % 2147483647) / 2147483647))(seed * 977), o = new THREE.Object3D(), color = new THREE.Color();
    const leaves = new THREE.InstancedMesh(this.leafGeo ||= new THREE.IcosahedronGeometry(1, 1), this.leafMat ||= this.mat(0xffffff, { roughness: 0.9 }), 26 + flowers);
    for (let i = 0; i < leaves.count; i++) {
      const petal = i >= 26, a = q() * 6.283, e = Math.asin(q()), d = r * (petal ? 0.98 + q() * 0.12 : 0.6);
      o.position.set(Math.cos(a) * Math.cos(e) * d, Math.sin(e) * d * 0.95, Math.sin(a) * Math.cos(e) * d).add(V(x, y, z));
      o.scale.setScalar(petal ? r * (0.06 + 0.06 * q()) : r * (0.42 + 0.16 * q())); o.updateMatrix(); leaves.setMatrixAt(i, o.matrix);
      leaves.setColorAt(i, color.set(petal ? [C.pink, 0xf0559b, 0xff9cc4, C.pink][i % 4] : [0x0f4d3a, 0x17603f, 0x1f7a4a][i % 3]));
    }
    leaves.castShadow = true; this.scene.add(leaves); return leaves;
  }

  palmTree(x, y, z, h, lean, size) {
    const top = V(x + lean, y, z + h), trunk = new THREE.CatmullRomCurve3([V(x, y, z), V(x + lean * 0.12, y, z + h * 0.4), V(x + lean * 0.5, y, z + h * 0.78), top]);
    this.add(new THREE.TubeGeometry(trunk, 16, h * 0.022, 8), this.bark ||= this.mat(0x8a3f45, { roughness: 0.9 }), { cast: true });
    this.frond ||= this.mat(0xffffff, { map: frondArt(), alphaTest: 0.5, roughness: 0.7 });
    const parts = [], L = size * 9, seg = 8;
    for (let i = 0; i < 11; i++) {
      const a = i * 2.399, lift = 0.75 - (i / 11) * 0.95, g = new THREE.PlaneGeometry(L * 0.34, L, 2, seg), p = g.attributes.position;
      for (let k = 0; k < p.count; k++) {
        const u = p.getY(k) / L + 0.5, w = p.getX(k), out = L * (u - 0.12 * u * u);
        p.setXYZ(k, w, Math.sin(lift) * L * u - 0.75 * L * u * u + Math.abs(w) * -0.35, out * Math.cos(lift * 0.6));
      }
      g.rotateY(a); g.translate(top.x, top.y, top.z); g.computeVertexNormals(); parts.push(g);
    }
    this.add(mergeGeometries(parts), this.frond, { cast: true });
    for (let i = 0; i < 3; i++) this.add(new THREE.SphereGeometry(L * 0.055, 10, 8), this.bark).position.copy(top).add(new THREE.Vector3(Math.cos(i * 2.1) * L * 0.05, -L * 0.05, Math.sin(i * 2.1) * L * 0.05));
  }

  buildSurroundings() {
    const ground = this.add(new THREE.PlaneGeometry(240, 160), this.mat(0xffffff, { map: groundArt(), roughness: 0.9, envMapIntensity: 0.3 })); ground.rotation.x = -Math.PI / 2; ground.position.copy(V(0, 30, GROUND));
    const back = this.back = this.add(new THREE.PlaneGeometry(340, 170), new THREE.MeshBasicMaterial({ map: horizonArt() })); back.position.copy(V(0, 108, GROUND + 85 - 17));
    const put = (geo, mat, x, y, z, ry = 0) => { const m = this.add(geo, mat); m.position.copy(V(x, y, z)); m.rotation.y = ry; return m; };
    for (const x of [-9.3, 10.9]) for (const y of [1, 43]) put(new THREE.CylinderGeometry(0.9, 0.6, 31, 12), this.steel, x, y, GROUND + 15.5);
    for (const [x, y, h, lean, s] of [[-22, 72, 34, 9, 1.7], [-40, 80, 30, 12, 1.7], [24, 78, 36, -8, 1.8], [62, 70, 28, 7, 1.6], [-70, 74, 33, -7, 1.7]]) this.palmTree(x, y, GROUND, h, lean, s);
    for (const [x, y, r, s] of [[42, 52, 13, 3], [60, 56, 10, 4], [-15, 86, 9, 5], [8, 88, 8, 6], [86, 40, 12, 7]]) this.bush(x, y, GROUND, r, 230, s);
    // Table and chairs under a white parasol.
    const shade = this.parasol(11, 22, [C.white, C.yellow], 4); shade.position.copy(V(38, 22, GROUND)); this.scene.add(shade);
    put(new THREE.CylinderGeometry(6, 6, 0.8, 28), this.paint.white, 38, 22, GROUND + 9);
    for (const s of [-1, 1]) { put(box(5, 0.8, 5), this.paint.white, 38 + s * 9.5, 22, GROUND + 6); put(box(0.8, 7, 5), this.paint.white, 38 + s * 12, 22, GROUND + 9.5); for (const d of [-2, 2]) put(box(0.6, 6, 0.6), this.paint.white, 38 + s * 9.5, 22 + d, GROUND + 3); }
    // Sun lounger, a floating ring and a beach ball.
    const lounge = new THREE.Group(); lounge.position.copy(V(-19, 34, GROUND)); lounge.rotation.y = 0.35; this.scene.add(lounge);
    const seat = this.add(box(6, 0.7, 13), this.paint.coral, { parent: lounge }); seat.position.set(0, 4, 2); const rest = this.add(box(6, 0.7, 8), this.paint.coral, { parent: lounge }); rest.position.set(0, 6.6, -7.2); rest.rotation.x = 0.75;
    for (const x of [-2.6, 2.6]) for (const z of [-3, 7]) this.add(box(0.5, 4, 0.5), this.paint.white, { parent: lounge }).position.set(x, 2, z);
    const ring = this.drift = put(new THREE.TorusGeometry(5, 1.9, 14, 40), this.mat(0xffffff, { map: stripeArt([C.yellow, C.white, C.yellow, C.white, C.yellow, C.white]) }), -47, 38, GROUND + 0.8); ring.rotation.x = Math.PI / 2;
    const beach = put(new THREE.SphereGeometry(3.6, 28, 18), this.mat(0xffffff, { map: stripeArt([C.coral, C.white, C.yellow, C.white, C.sky, C.white]) }), 24, 40, GROUND + 3.6); beach.rotation.set(0.6, 0, 0.8);
  }

  // ---- Motion ---------------------------------------------------------------
  blobZ(b) { return b.layer && !b.rail ? this.floor[1] : b.z < 0 ? -5 : 0; }

  onEvent(kind) {
    if (kind === 'scoop') this.carHop = 1;
  }

  animate(dt, time) {
    // The sun sets over a few seconds when Golden Hour starts.
    this.dusk = Math.min(1, Math.max(0, (this.dusk || 0) + (this.golden ? dt : -dt) / 4));
    [this.key.color, this.hemi.color, this.hemi.groundColor, this.back.material.color, this.scene.background].forEach((c, i) => c.copy(DAY[i]).lerp(DUSK[i], this.dusk)); this.sun.color.copy(this.key.color);
    const drift = (m, x, y) => m.material.map.offset.set(x, y);
    drift(this.caustics, time * 0.02 + Math.sin(time * 0.5) * 0.02, time * 0.013); drift(this.glints, -time * 0.012, Math.sin(time * 0.35) * 0.05);
    this.parasols.forEach((p, i) => { p.rotation.y += dt * (i ? -0.35 : 0.25); });
    this.beachBall.rotation.y += dt * (0.25 + this.bumperRings.beachBall.t * 9);
    this.swimRing.rotation.z += dt * (0.3 + this.bumperRings.floatRing.t * 8);
    this.drift.position.x = -47 + Math.sin(time * 0.2) * 3;
    this.setLamp('sign', true);
    this.carHop = Math.max(0, this.carHop - dt * 0.8); this.car.position.y = 2.5 + Math.abs(Math.sin(this.carHop * 14)) * 0.35 * this.carHop;
    // A ball that crosses the water line makes a splash.
    for (const b of this.physics.balls) {
      const under = b.z < 0 && b.y > 15 && Math.abs(b.x) < 6.3, was = this.wet.get(b);
      if (was !== undefined && was !== under) this.splash(b.x, b.y, under ? 1 : 0.6);
      this.wet.set(b, under);
    }
    if (this.wet.size > 8) for (const b of this.wet.keys()) if (!this.physics.balls.includes(b)) this.wet.delete(b);
    for (const s of this.splashes) {
      if (!s.group.visible) continue;
      s.t += dt; if (s.t > 1.3) { s.group.visible = false; continue; }
      s.rings.forEach((r, i) => { const u = Math.max(0, s.t - i * 0.16); r.scale.setScalar(0.3 + u * 3.4 * s.power); r.material.opacity = Math.max(0, 0.9 - u * 1.1); });
      for (const d of s.drops) { d.visible = d.position.y >= 0; if (d.visible) { d.v.y -= 38 * dt; d.position.addScaledVector(d.v, dt); } }
    }
  }
}
