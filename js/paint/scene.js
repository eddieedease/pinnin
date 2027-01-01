// Wet Paint: the look. A back alley at night, with a faded mural that gets its colour back wherever the ball rolls.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Scene, V, UP, sweep, circle, box, shapeOf } from '../scene.js';
import { COLORS as C, LADDER, CANS } from './layout.js';
import { streetArt, inkArt, splatArt, blotArt, WallArt, stencilArt, brickArt, stickerArt, iconArt, rampArt, floorArt, scoreArt, alleyArt, canArt, fenceArt, speakerArt, flameArt } from './art.js';
import { wornMetal } from '../grunge.js';

const WALL = { x: 0.6, y: 45.2, w: 20.6, h: 8.6, z: 1.6 };   // the big wall at the back, and how high it starts
const HOUSE = [-14.4, 12.5];                                  // where Sergeant Scrub parks his cart
const SPLATS = 90;

export class PaintScene extends Scene {
  constructor(renderer, table, physics) {
    super(renderer, table, physics, {
      exposure: 1, toneMapping: THREE.NeutralToneMapping, background: 0x0c0d16, fog: [0x0c0d16, 80, 190], bloom: 0.14,
      film: { vignette: 0.55, grain: 0.04, fringe: 0.002 }, hemi: [1.15, 1.7, 2.6],
    });
    this.letters = Array(5).fill(null); this.word = 'REBEL'; this.cans = []; this.color = 'pink'; this.tall = 11;
    this.marks = []; this.wash = []; this.flying = []; this.bits = []; this.out = 0; this.beat = 0;
  }

  popupArt(label, tier) { return scoreArt(label, [C.chalk, C.yellow, C.pink][tier]); }

  buildSteps() {
    return [
      () => this.buildMaterials(),
      () => { this.buildEnvironment(); this.buildLighting(); },
      () => this.buildCabinet(),
      () => { this.buildPaint(); this.buildPlunger(C.pink); },
      () => { this.buildWalls(); for (const id of ['roof', 'over']) this.buildRamp(this.table.rails[id]); },
      () => { this.buildToys(); this.buildInserts(); this.buildFlippers(this.mat(C.ink), this.mat(C.yellow, { roughness: 0.3 })); },
      () => { this.buildBigWall(); this.buildScrub(); this.buildBits(); },
      () => { const from = this.scene.children.length; this.buildSurroundings(); this.scenery = this.scene.children.slice(from); this.buildBolts(); },
    ];
  }

  mat(color, o = {}) { return new THREE.MeshStandardMaterial({ color, roughness: 0.5, side: THREE.DoubleSide, ...o }); }
  lamp(id, color, extra = {}) { const m = super.lamp(id, color, extra); m.color.multiplyScalar(extra.map ? 0.75 : 0.35); return m; }

  buildMaterials() {
    const worn = (paint, shift, wear = 0.3) => new THREE.MeshStandardMaterial({ ...wornMetal({ paint, shift, wear }), side: THREE.DoubleSide });
    this.paint = Object.fromEntries(Object.entries(C).map(([k, v]) => [k, this.mat(v)]));
    Object.assign(this.paint, { concrete: worn(0x77747e, 2, 0.2), pink: worn(C.pink, 1), blue: worn(0x0f8fa8, 3), yellow: worn(C.yellow, 4), green: worn(0x3f7d3a, 5) }); this.iron = worn(0x2c2a33, 6, 0.34);
    this.paint.brick = this.mat(0xffffff, { map: brickArt(), roughness: 0.85 });
    this.steel = new THREE.MeshStandardMaterial({ color: 0xa9a7b4, metalness: 1, roughness: 0.3 });
    this.rubber = this.mat(C.ink, { roughness: 0.7 });
    this.glass = this.mat(0xcfd8ff, { transparent: true, opacity: 0.28, roughness: 0.1, depthWrite: false });
  }

  buildEnvironment() {
    const env = new THREE.Scene(), g = new THREE.SphereGeometry(20, 32, 24), p = g.attributes.position, col = [], a = new THREE.Color(0x14121c), b = new THREE.Color(0x5a3a3a), d = new THREE.Color(0x161c34);
    for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 20, c = y < 0 ? a.clone().lerp(b, Math.max(0, 1 + y * 3)) : b.clone().lerp(d, Math.min(1, y * 1.6)); col.push(c.r, c.g, c.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); env.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
    for (const [x, z, w, h, l, tint] of [[-9, -4, 2.4, 9, 15, 0xffb060], [11, 3, 2, 9, 8, 0x58d0ff], [1, 9, 8, 1, 7, 0xffe6c8]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.3, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(tint).multiplyScalar(l) })); m.position.set(x, 13, z); env.add(m); }
    for (let i = 0; i < 16; i++) { const q = (i / 16) * 6.283, m = new THREE.Mesh(new THREE.BoxGeometry(4, 3 + (i * 7) % 5, 1), new THREE.MeshBasicMaterial({ color: [0x0c0b12, 0x2a1a20, 0x141828][i % 3] })); m.position.set(Math.cos(q) * 17, 0.5, Math.sin(q) * 17); m.lookAt(0, 0, 0); env.add(m); }
    const pm = new THREE.PMREMGenerator(this.renderer); this.scene.environment = pm.fromScene(env, 0.01).texture; this.scene.environmentIntensity = 0.4; pm.dispose();
  }

  buildLighting() {
    this.hemi = new THREE.HemisphereLight(0xaab4e0, 0x5a4038, 1); this.scene.add(this.hemi);
    const key = this.key = new THREE.SpotLight(0xffe0b8, 8600, 0, 0.56, 0.4, 2); key.position.copy(V(22, 4, 58)); key.target.position.copy(V(0, 23, 0));
    key.castShadow = true; key.shadow.camera.near = 30; key.shadow.camera.far = 110; key.shadow.bias = -0.0006; key.shadow.normalBias = 0.03; this.scene.add(key, key.target);
    // A sodium lamp on one side, a cold sign on the other.
    for (const [x, y, color] of [[-14, 32, 0xff7a28], [15, 33, 0x28b8e8]]) { const l = new THREE.PointLight(color, 420, 40, 1.8); l.position.copy(V(x, y, 9)); this.scene.add(l); this.accents.push(l); }
  }

  gather() {
    const bags = new Map(), put = (mat, g) => { if (!bags.has(mat)) bags.set(mat, []); bags.get(mat).push(g.index ? g.toNonIndexed() : g); };
    return { put, done: (parent = this.scene, cast = true) => { for (const [mat, list] of bags) this.add(mergeGeometries(list), mat, { cast, receive: true, parent }); } };
  }
  flat(geo, mat, x, y, z, rot = 0) { const m = this.add(geo, mat, { receive: true }); m.rotation.set(-Math.PI / 2, 0, rot); m.position.copy(V(x, y, z)); return m; }

  buildCabinet() {
    const { left, right, bottom, top } = this.table.bounds, w = right - left, h = top - bottom, cx = (left + right) / 2, cy = (top + bottom) / 2; this.area = { w, h, cx, cy };
    const [full, dull] = streetArt(this.table.bounds); this.ground = full;
    this.pf = this.flat(new THREE.PlaneGeometry(w, h), this.mat(0xffffff, { map: dull, roughness: 0.62 }), cx, cy, 0);
    const ink = this.flat(new THREE.PlaneGeometry(w, h), this.mat(0xffffff, { map: inkArt(this.table.bounds), transparent: true, depthWrite: false, roughness: 0.7 }), cx, cy, 0.03); ink.renderOrder = 2;
    // Brick walls all around, with a concrete cap on top.
    const { put, done } = this.gather(), bw = 1.3, H = 2.5;
    for (const [x, y, sx, sy] of [[left - bw / 2, cy, bw, h + 2 * bw], [right + bw / 2, cy, bw, h + 2 * bw], [cx, bottom - bw / 2, w, bw], [cx, top + bw / 2, w, bw]]) { put(this.paint.brick, box(sx, H + 1.5, sy).translate(x, H / 2 - 0.75, -y)); put(this.paint.concrete, box(sx + 0.24, 0.3, sy + 0.24).translate(x, H + 0.15, -y)); }
    done();
    for (const s of [-1, 1]) {
      const m = this.add(new THREE.ExtrudeGeometry(shapeOf([[s * 10, 0.1], [s * 10, 8.3], [s * 2.45, 2.5], [s * 2.45, 0.1]]), { depth: 0.8, bevelEnabled: false }), this.iron, { receive: true, cast: true }); m.rotation.x = -Math.PI / 2;
      this.flat(new THREE.PlaneGeometry(4.9, 1.35), this.mat(0xffffff, { map: stickerArt(s < 0 ? 'POST NO BILLS' : 'WET PAINT', s < 0 ? C.chalk : C.orange, { w: 720, h: 198 }) }), s * 6.6, 1.55, 0.84, s * 0.07);
      this.flat(new THREE.PlaneGeometry(1.5, 1.5), this.mat(0xffffff, { map: iconArt(s < 0 ? 'tag' : 'can', s < 0 ? C.violet : C.chalk) }), s * 8.5, 5.2, 0.84, s * -0.3);
    }
    // Cans and markers somebody left on the wall.
    [[-10.95, 9, 'pink'], [-10.95, 10.4, 'yellow'], [12.55, 15, 'green'], [12.55, 30, 'blue'], [-10.95, 31.5, 'violet'], [12.55, 31.4, 'orange']].forEach(([x, y, k]) => { const c = this.canMesh(k, 0.42); c.position.copy(V(x, y, 2.8)); this.scene.add(c); });
  }

  // A spray can, standing. k scales it: 1 is one inch of radius.
  canMesh(color, k = 1) {
    const g = new THREE.Group(), tint = typeof color === 'string' ? this.paint[color] : color; g.scale.setScalar(k);
    this.canParts ||= { body: new THREE.CylinderGeometry(1, 1, 3.3, 28).translate(0, 1.65, 0), band: new THREE.CylinderGeometry(1.02, 1.02, 1.2, 28, 1, true).translate(0, 1.6, 0), dome: new THREE.CylinderGeometry(0.5, 0.97, 0.5, 28).translate(0, 3.55, 0), cap: new THREE.CylinderGeometry(0.34, 0.34, 0.55, 18).translate(0, 4.05, 0), rim: new THREE.TorusGeometry(0.98, 0.07, 8, 28).rotateX(Math.PI / 2).translate(0, 3.3, 0) };
    const P = this.canParts; this.add(P.body, this.canLabel(color), { parent: g, cast: true }); this.add(P.dome, this.steel, { parent: g, cast: true }); this.add(P.rim, this.steel, { parent: g }); this.add(P.cap, tint, { parent: g, cast: true }); return g;
  }

  // A printed steel label: black, with a colour field and the grade in big type.
  canLabel(color) {
    const k = typeof color === 'string' ? color : 'chalk'; return ((this.labels ||= {})[k] ||= new THREE.MeshStandardMaterial({ map: canArt(C[k]), metalness: 0.45, roughness: 0.38 }));
  }

  // ---- Living paint ----------------------------------------------------------
  // A picture on the graphics card that splats are stamped into. It is never cleared, only washed.
  buildPaint() {
    const { w, h, cx, cy } = this.area, size = 30;
    this.canvasRT = new THREE.WebGLRenderTarget(Math.round(w * size), Math.round(h * size), { depthBuffer: false, generateMipmaps: false });
    this.paintCam = new THREE.OrthographicCamera(-w / 2, w / 2, h / 2, -h / 2, 0, 2); this.paintCam.position.set(cx, cy, 1);
    this.paintScene = new THREE.Scene();
    const quads = (map, n, o) => { const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map, color: 0xffffff, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false, ...o }), n); m.count = 0; m.frustumCulled = false; this.paintScene.add(m); return m; };
    this.mop = quads(splatArt(4), 8, { blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor });
    this.spray = quads(splatArt(1), SPLATS); this.blots = quads(blotArt(), 12); for (const m of [this.spray, this.blots]) m.setColorAt(0, new THREE.Color(1, 1, 1));
    // Under the paint the mural gets its colours back, tinted by the can that was used. The edge is pure spray.
    // The stamped picture holds colour times coverage, so divide that out again.
    const wet = new THREE.MeshPhongMaterial({ map: this.canvasRT.texture, transparent: true, depthWrite: false, shininess: 60, specular: 0x666677 });
    wet.onBeforeCompile = (s) => {
      s.uniforms.mural = { value: this.ground };
      s.fragmentShader = 'uniform sampler2D mural;\n' + s.fragmentShader.replace('#include <map_fragment>', `
        vec4 wet = texture2D(map, vMapUv); vec3 art = texture2D(mural, vMapUv).rgb, ink = wet.rgb / max(wet.a, 0.001);
        float cover = smoothstep(0.35, 0.8, wet.a), edge = smoothstep(0.08, 0.4, wet.a);
        vec3 col = mix(art * 1.25, ink * (0.25 + 1.5 * dot(art, vec3(0.33))), 0.2);
        diffuseColor.rgb *= mix(ink * 0.75, col, cover); diffuseColor.a *= max(cover, edge * 0.7);`);
    };
    const m = this.flat(new THREE.PlaneGeometry(w, h), wet, cx, cy, 0.015); m.userData.keep = true; m.renderOrder = 1;
    this.fullWash = true; this.dummy = new THREE.Object3D(); this.tint = new THREE.Color();
  }
  washAll() { this.fullWash = true; this.marks.length = 0; }
  mark(x, y, size, color, blot = false) { this.marks.push({ x, y, size, color, blot }); }
  stamp() {
    const r = this.renderer, o = this.dummy, put = (mesh, list) => { mesh.count = list.length; list.forEach((q, i) => { o.position.set(q.x, q.y, 0); o.rotation.set(0, 0, Math.random() * 6.3); o.scale.setScalar(q.size); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); if (q.color) mesh.setColorAt(i, this.tint.set(C[q.color])); }); mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; };
    if (!this.marks.length && !this.wash.length && !this.fullWash) return;
    put(this.spray, this.marks.filter((q) => !q.blot).slice(0, SPLATS)); put(this.blots, this.marks.filter((q) => q.blot).slice(0, 12)); put(this.mop, this.wash.slice(0, 8));
    const auto = r.autoClear, shadows = r.shadowMap.autoUpdate; r.autoClear = false; r.shadowMap.autoUpdate = false; r.setRenderTarget(this.canvasRT);
    if (this.fullWash) { const old = r.getClearColor(new THREE.Color()).clone(), alpha = r.getClearAlpha(); r.setClearColor(0, 0); r.clear(true, false, false); r.setClearColor(old, alpha); this.fullWash = false; }
    r.render(this.paintScene, this.paintCam); r.setRenderTarget(null); r.autoClear = auto; r.shadowMap.autoUpdate = shadows; this.marks.length = this.wash.length = 0;
  }
  trailPaint() {
    for (const b of this.physics.balls) {
      const on = !b.rail && !b.held && b.layer === 0 && b.x < 10, was = b.spot; b.spot = on ? [b.x, b.y] : null; if (!on) continue;
      const c = b.paint || this.color, [x0, y0] = was && Math.hypot(was[0] - b.x, was[1] - b.y) < 9 ? was : [b.x, b.y], d = Math.hypot(b.x - x0, b.y - y0), n = Math.min(26, Math.ceil(d / 0.3)); if (d < 0.02) { b.spot = was; continue; }
      for (let i = 1; i <= n; i++) this.mark(x0 + ((b.x - x0) * i) / n, y0 + ((b.y - y0) * i) / n, 0.78 + Math.random() * 0.2, c);
      if (Math.random() < d * 0.12) this.mark(b.x + (Math.random() - 0.5) * 2.6, b.y + (Math.random() - 0.5) * 2.6, 0.12 + Math.random() * 0.2, c);
    }
  }

  // ---- Walls and ramps ---------------------------------------------------------
  buildWalls() {
    const plates = {}, tops = [];
    for (const w of this.table.walls) {
      const pts = w.pts.map(([x, y]) => V(x, y, 0));
      (plates[w.color] ||= []).push(sweep(pts, [[-w.r, 0], [-w.r, 0], [w.r, 0], [w.r, 0], [w.r, w.h], [w.r, w.h], [-w.r, w.h], [-w.r, w.h]], { caps: true })); tops.push(sweep(pts, circle(w.r * 1.3, 8, 0, w.h), { caps: true }));
    }
    for (const [k, list] of Object.entries(plates)) this.add(mergeGeometries(list), this.paint[k], { cast: true, receive: true });
    this.add(mergeGeometries(tops), this.rubber, { cast: true });
    this.add(mergeGeometries(this.table.gates.map((g) => sweep(g.pts.map(([x, y]) => V(x, y, 1.35)), circle(0.05, 6)))), this.steel);
  }
  hoop(s, r, base, u = 0.7) {
    const q = V(...r.at(s)), t = V(...r.tangent(s)), side = new THREE.Vector3().crossVectors(t, UP).normalize(), up = new THREE.Vector3().crossVectors(side, t).normalize(), pts = [];
    for (let k = 0; k <= 10; k++) { const a = Math.PI + 0.1 + ((Math.PI - 0.2) * k) / 10; pts.push(q.clone().addScaledVector(side, u * Math.cos(a)).addScaledVector(up, 0.66 + u * Math.sin(a))); }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.055, 6);
  }
  buildRamp(r) {
    const split = Math.round(r.nearest(r.points[r.rampPoints - 1]) / r.ds), w = r.width, tint = this.paint[r.color], pts = []; for (let i = 0; i < split; i += 3) pts.push(V(...r.pts[i])); pts.push(V(...r.pts[split]));
    this.add(sweep(pts, [[-w, 0], [w, 0]], { closed: false }), this.mat(0xffffff, { map: rampArt(C[r.color]), roughness: 0.45, metalness: 0.4 }), { cast: true, receive: true });
    this.add(sweep(pts, [[-w, -0.12], [w, -0.12]], { closed: false }), this.paint.ink, { cast: true });
    this.add(mergeGeometries([-w, w].map((u) => sweep(pts, [[u, -0.12], [u, 0.75]], { closed: false }))), this.glass).renderOrder = 4;
    this.add(mergeGeometries([-w, w].map((u) => sweep(pts, circle(0.1, 8, u, 0.78), { caps: true }))), tint, { cast: true });
    // Home on a wire, in the colour of its can.
    const line = [], parts = []; for (let i = split; i < r.n; i += 3) line.push(V(...r.pts[i])); line.push(V(...r.pts[r.n]));
    for (const [u, v] of [[-0.38, 0.03], [0.38, 0.03], [-0.68, 0.62], [0.68, 0.62]]) parts.push(sweep(line, circle(0.065, 8, u, v), { caps: true }));
    for (let s = split * r.ds; s < r.length; s += 2.6) parts.push(this.hoop(s, r, split * r.ds)); parts.push(this.hoop(r.length - 0.02, r, split * r.ds));
    this.add(mergeGeometries(parts.map((g) => g.toNonIndexed())), this.mat(C[r.color], { metalness: 0.5, roughness: 0.28 }), { cast: true });
  }

  // ---- Toys ----------------------------------------------------------------------
  buildToys() {
    const T = this.table, face = (t, map, h = 1.2) => {
      const dx = t.b[0] - t.a[0], dy = t.b[1] - t.a[1], f = this.lamp(t.id, 0xffffff, { map, roughness: 0.4 }), m = this.add(new THREE.BoxGeometry(Math.hypot(dx, dy) - 0.06, h, 0.2), [this.rubber, this.rubber, this.rubber, this.rubber, f, f], { cast: true });
      m.position.copy(V((t.a[0] + t.b[0]) / 2, (t.a[1] + t.b[1]) / 2, h / 2 + 0.04)); m.rotation.y = Math.atan2(dy, dx); return m;
    };
    const P = this.paint, label = { hydrant: ['H2O', C.pink], postbox: ['MAIL', C.chalk], bin: ['TRASH', C.concrete] };
    this.pigeons = [];
    for (const t of T.targets) if (label[t.id]) face(t, stickerArt(...label[t.id], { h: 224 })); else { face(t, stickerArt('TAG', C.violet, { ink: C.chalk }), 0.95); this.pigeons.push(this.pigeon(t)); }
    // A hydrant, a postbox and a bin behind their targets.
    const g = this.gather(), at = (geo, x, y) => geo.translate(x, 0, -y), cyl = (a, b, h, z, n = 22) => new THREE.CylinderGeometry(a, b, h, n).translate(0, z, 0);
    for (const q of [cyl(0.42, 0.48, 1.6, 0.8), new THREE.SphereGeometry(0.44, 20, 10, 0, 7, 0, 1.57).translate(0, 1.6, 0), cyl(0.12, 0.12, 0.3, 2.1), new THREE.CylinderGeometry(0.2, 0.2, 1.3, 14).rotateZ(Math.PI / 2).translate(0, 1.15, 0)]) g.put(P.pink, at(q, -6.95, 26.9));
    g.put(P.blue, at(box(1.0, 1.5, 0.8).translate(0, 1.0, 0), -3.45, 26.3)); g.put(P.blue, at(new THREE.CylinderGeometry(0.4, 0.4, 1.0, 20, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(0).translate(0, 1.75, 0), -3.45, 26.3));
    g.put(this.iron, at(cyl(0.6, 0.48, 1.6, 0.8), 6.85, 26.9)); g.put(this.steel, at(cyl(0.66, 0.66, 0.14, 1.68), 6.85, 26.9)); g.put(this.steel, at(new THREE.SphereGeometry(0.16, 12, 8).translate(0, 1.84, 0), 6.85, 26.9));
    g.done();
    this.buildStand(); this.buildLadder();
    // Bumpers are paint buckets with paint running over the rim.
    T.bumpers.forEach((b, i) => {
      const tint = [C.orange, C.pink, C.blue][i], q = new THREE.Group(), wet = this.mat(tint, { roughness: 0.15 }); q.position.copy(V(b.x, b.y, 0)); this.scene.add(q);
      this.add(new THREE.CylinderGeometry(b.r, b.r * 0.84, 1.5, 36), this.steel, { parent: q, cast: true, receive: true }).position.y = 0.75;
      const ring = this.add(new THREE.TorusGeometry(b.r, 0.13, 10, 40), this.lamp(b.id, tint), { parent: q }); ring.rotation.x = Math.PI / 2; ring.position.y = 0.75; this.bumperRings[b.id] = { ring, t: 0 };
      this.add(new THREE.CylinderGeometry(b.r * 0.95, b.r * 0.95, 0.1, 36), wet, { parent: q }).position.y = 1.5; const rim = this.add(new THREE.TorusGeometry(b.r, 0.09, 8, 40), this.steel, { parent: q }); rim.rotation.x = Math.PI / 2; rim.position.y = 1.52;
      for (let k = 0; k < 6; k++) { const a = k * 1.05 + i, l = 0.35 + ((k * 7 + i) % 4) * 0.15, d = this.add(new THREE.CapsuleGeometry(0.1, l, 4, 8), wet, { parent: q }); d.position.set(Math.cos(a) * b.r * 1.02, 1.5 - l / 2, Math.sin(a) * b.r * 1.02); }
    });
    for (const s of T.slings) {
      const top = this.add(new THREE.ExtrudeGeometry(shapeOf([s.a, s.b, s.c]), { depth: 0.14, bevelEnabled: false }), this.iron, { cast: true, receive: true }); top.rotation.x = -Math.PI / 2; top.position.y = 0.9;
      const c = [0, 1].map((k) => (s.a[k] + s.b[k] + s.c[k]) / 3); this.flat(new THREE.CircleGeometry(0.55, 24), this.mat(0xffffff, { map: iconArt('can', s.id === 'slingL' ? C.pink : C.blue) }), c[0], c[1], 1.06, s.id === 'slingL' ? 0.3 : -0.3);
      for (const q of [s.a, s.b, s.c]) this.bolt(...q, 1.1, 0.18); this.add(sweep([V(...s.a, 0.5), V(...s.b, 0.5)], circle(0.15)), this.lamp(s.id, C.yellow), { cast: true });
    }
  }
  pigeon(t) {
    const g = new THREE.Group(), s = Math.sign(t.a[0]), grey = this.pigeonGrey ||= this.mat(0x6f7080, { roughness: 0.8 }), dark = this.pigeonDark ||= this.mat(0x2b3a48, { roughness: 0.4 }), P = this.paint; this.scene.add(g); g.position.copy(V(s * 10.1, t.a[1] + 0.65, 1.45)); g.rotation.y = s > 0 ? Math.PI : 0; g.scale.setScalar(1.05);
    this.add(new THREE.SphereGeometry(0.42, 18, 12).scale(1.25, 1, 0.95), grey, { parent: g, cast: true }).position.y = 0.42; this.add(new THREE.SphereGeometry(0.25, 16, 12), dark, { parent: g, cast: true }).position.set(0.42, 0.9, 0);
    const beak = this.add(new THREE.ConeGeometry(0.06, 0.24, 8), P.ink, { parent: g }); beak.rotation.z = -1.57; beak.position.set(0.74, 0.88, 0); for (const k of [-1, 1]) { this.add(new THREE.SphereGeometry(0.06, 10, 8), P.orange, { parent: g }).position.set(0.52, 0.97, k * 0.18); this.add(new THREE.SphereGeometry(0.034, 8, 6), P.ink, { parent: g }).position.set(0.55, 0.98, k * 0.215); }
    const wings = [-1, 1].map((k) => { const w = this.add(new THREE.SphereGeometry(0.32, 12, 8).scale(1.35, 0.25, 0.8).translate(-0.1, 0, k * 0.2), dark, { parent: g, cast: true }); w.position.set(0, 0.52, k * 0.28); w.rotation.x = k * 1.2; return w; });
    this.add(new THREE.ConeGeometry(0.2, 0.5, 8).scale(1, 1, 0.4), dark, { parent: g }).position.set(-0.66, 0.4, 0); g.children.at(-1).rotation.z = 1.9; return { g, wings, id: t.id, hop: 0, y: g.position.y };
  }

  // The doughnut stand, with the captive ball rolling in front of it.
  buildStand() {
    const P = this.paint, c = this.physics.captives[0], x = c.x, g = this.gather();
    this.captive = this.newBallMesh(); this.captive.trail.forEach((t) => (t.visible = false));
    g.put(this.iron, box(1.9, 1.5, 1.7).translate(x, 1.3, -29.6)); g.put(P.yellow, box(2.1, 0.5, 1.9).translate(x, 0.3, -29.6)); for (const s of [-0.85, 0.85]) g.put(P.ink, box(0.1, 1.6, 0.1).translate(x + s, 2.6, -28.7));
    for (let i = 0; i < 6; i++) g.put(i % 2 ? P.chalk : P.pink, box(0.36, 0.08, 1.2).rotateX(0.45).translate(x - 0.9 + i * 0.36, 3.15, -28.55)); g.put(this.iron, box(2.2, 0.18, 1.7).translate(x, 3.45, -29.7));
    for (let i = 0; i < 4; i++) g.put([P.pink, P.orange, P.yellow, P.chalk][i], new THREE.TorusGeometry(0.17, 0.09, 8, 16).rotateX(0.9).translate(x - 0.66 + i * 0.44, 2.15, -28.72)); g.done();
    const d = this.doughnut = new THREE.Group(); d.position.copy(V(x, 29.6, 4.45)); d.scale.setScalar(0.78); this.scene.add(d);
    this.add(new THREE.TorusGeometry(0.78, 0.42, 18, 40), this.mat(0x8a5426, { roughness: 0.8 }), { parent: d, cast: true }); this.add(new THREE.TorusGeometry(0.78, 0.44, 18, 40).scale(1, 1, 0.86), this.lamp('doughnut', 0xa8244e, { roughness: 0.25 }), { parent: d }).position.z = 0.1;
    const bits = []; for (let i = 0; i < 26; i++) { const a = i * 2.4, q = (i % 5) * 0.5 - 1; bits.push(new THREE.CapsuleGeometry(0.035, 0.1, 3, 6).rotateZ(i).translate(Math.cos(a) * (0.78 + q * 0.2), Math.sin(a) * (0.78 + q * 0.2), 0.47 - Math.abs(q) * 0.06)); } this.add(mergeGeometries(bits), P.chalk, { parent: d });
  }

  // A fire escape: the ball climbs it to get a clear throw.
  buildLadder() {
    const [x, y] = LADDER, g = this.gather(), P = this.paint; this.flat(new THREE.CircleGeometry(0.95, 32), new THREE.MeshBasicMaterial({ color: 0x110e1a }), x, y, 0.035);
    for (const s of [-0.62, 0.62]) { g.put(this.iron, box(0.13, 6.6, 0.13).rotateX(-0.12).translate(x + s, 3.3, -(y + 1.0))); } for (let i = 0; i < 11; i++) g.put(this.steel, box(1.24, 0.09, 0.09).translate(x, 0.5 + i * 0.58, -(y + 0.68 + i * 0.07)));
    g.put(P.ink, box(3.0, 0.14, 1.5).translate(x, 6.5, -(y + 2.1))); for (const s of [-1.45, 1.45]) { g.put(P.ink, box(0.1, 6.5, 0.1).translate(x + s, 3.25, -(y + 2.7))); g.put(P.ink, box(0.08, 1.1, 0.08).translate(x + s, 7.1, -(y + 1.4))); g.put(P.ink, box(0.08, 0.08, 1.5).translate(x + s, 7.6, -(y + 2.1))); } g.put(P.ink, box(3.0, 0.08, 0.08).translate(x, 7.6, -(y + 2.85))); g.done();
    const sign = this.add(new THREE.PlaneGeometry(2.3, 0.72), this.lamp('ladder', 0xffffff, { map: stickerArt('UP HERE', C.yellow, { w: 480, h: 150 }) })); sign.position.copy(V(x, y + 1.24, 7.15)); sign.rotation.x = -0.35;
    this.rack = CANS.map((c, i) => { const m = this.canMesh(c.id, 0.2); m.position.copy(V(x - 1.1 + i * 0.55, y + 2.0, 6.6)); this.scene.add(m); return m; });
  }

  buildInserts() {
    const lit = (geo, id, color, x, y, rot = 0, extra) => { const m = this.flat(geo, this.lamp(id, color, extra), x, y, 0.045, rot); m.renderOrder = 3; return m; };
    const arrow = new THREE.ShapeGeometry(shapeOf([[-0.55, -0.55], [0, -0.1], [0.55, -0.55], [0.55, 0.05], [0, 0.65], [-0.55, 0.05]])), under = new THREE.ShapeGeometry(shapeOf([[-0.68, -0.8], [0, -0.28], [0.68, -0.8], [0.68, 0.12], [0, 0.85], [-0.68, 0.12]])), ink = this.paint.ink;
    for (const [id, color, x, y, rot] of [['shotOrbitL', C.pink, -8.75, 22.6, 0.06], ['shotRoof', C.orange, -4.6, 23.6, 0.2], ['shotStand', C.yellow, -1.9, 23.8, 0], ['shotLadder', C.violet, 1.3, 23.8, 0], ['shotOver', C.green, 4.5, 23.6, -0.2], ['shotOrbitR', C.blue, 8.75, 22.6, -0.06]]) { this.flat(under, ink, x, y, 0.038, rot).renderOrder = 3; lit(arrow, id, color, x, y, rot); }
    for (const s of this.table.sensors) if (s.kind === 'lane') lit(new THREE.CircleGeometry(0.66, 32), s.id, 0xffffff, s.x, s.y - 0.1, 0, { map: stickerArt(s.letter, [C.pink, C.yellow, C.blue][Number(s.id.at(-1))]) }); else if (s.kind !== 'orbit') lit(new THREE.CircleGeometry(0.44, 28), s.id, s.kind === 'outlane' ? C.pink : C.yellow, s.x, s.y);
    // Your bag of cans, and how much trouble you are in.
    CANS.forEach((c, i) => { const x = (i - 2) * 1.16; lit(new THREE.PlaneGeometry(0.98, 0.98), 'can' + c.id, 0xffffff, x, 9.75, 0, { map: iconArt('can', C[c.id]) }); lit(new THREE.CircleGeometry(0.34, 5), 'heat' + i, C.blue, x * 0.82, 8.6, Math.PI / 2); });
    lit(new THREE.CircleGeometry(0.85, 32), 'save', 0xffffff, 0, 3.9, 0, { map: stickerArt('1UP', C.yellow) });
  }

  // ---- The big wall ---------------------------------------------------------------
  buildBigWall() {
    const { x, y, w, h, z } = WALL, g = this.gather(), P = this.paint; this.mural = new WallArt();
    const m = this.add(new THREE.PlaneGeometry(w, h), this.mat(0xffffff, { map: this.mural.map, roughness: 0.75 }), { receive: true }); m.position.copy(V(x, y, z + h / 2)); m.rotation.x = -0.12; this.wallMesh = m;
    g.put(P.brick, box(w + 0.6, z + h, 0.9).rotateX(-0.12).translate(x, (z + h) / 2 - 0.2, -y - 0.55)); g.put(P.concrete, box(w + 1, 0.35, 1.3).translate(x, z + h + 0.1, -y - 0.35)); for (const s of [-1, 1]) g.put(P.concrete, box(0.8, z + h + 0.6, 1.3).translate(x + s * (w / 2 + 0.3), (z + h) / 2, -y - 0.5));
    // Lamps on brackets shine down on the wall.
    for (const k of [-0.7, 0, 0.7]) { g.put(P.ink, new THREE.CylinderGeometry(0.06, 0.06, 1.7, 8).rotateX(1.2).translate(x + (k * w) / 2, z + h + 0.75, -y + 0.5)); g.put(P.ink, new THREE.ConeGeometry(0.55, 0.6, 20, 1, true).rotateX(0.5).translate(x + (k * w) / 2, z + h + 0.85, -y + 1.3)); } g.done();
    const s = this.stencil = this.add(new THREE.PlaneGeometry(3, 3), new THREE.MeshBasicMaterial({ map: stencilArt(), transparent: true, depthWrite: false })); s.renderOrder = 8; s.visible = false; s.rotation.x = -0.12;
    this.drawn = '';
  }
  wallAt(u, v = 0.5) { return V(WALL.x - WALL.w / 2 + WALL.w * (0.015 + 0.97 * u), WALL.y - 0.45, WALL.z + WALL.h * v); }

  // ---- Sergeant Scrub ----------------------------------------------------------------
  buildScrub() {
    const g = this.scrub = new THREE.Group(), P = this.paint, blue = this.mat(0x1c2740, { roughness: 0.75 }), skin = this.mat(0xb57a58, { roughness: 0.7 }), b = this.gather(), cyl = (r1, r2, h, n = 24) => new THREE.CylinderGeometry(r1, r2, h, n); this.scene.add(g); g.scale.setScalar(1.25);
    // The cart: a small street sweeper with a bucket on the back.
    b.put(P.yellow, box(1.5, 0.55, 1.05).translate(0, 0.62, 0)); b.put(P.ink, box(1.56, 0.1, 1.1).translate(0, 0.38, 0)); b.put(P.chalk, box(0.06, 0.34, 0.9).translate(0.78, 0.62, 0)); b.put(P.pink, cyl(0.4, 0.32, 0.6).translate(-0.78, 1.15, 0)); b.put(P.chalk, new THREE.SphereGeometry(0.38, 16, 8, 0, 7, 0, 1.57).scale(1, 0.5, 1).translate(-0.78, 1.43, 0));
    for (const x of [-0.5, 0.5]) for (const z of [-0.55, 0.55]) b.put(P.ink, cyl(0.26, 0.26, 0.16).rotateX(Math.PI / 2).translate(x, 0.27, z)); b.put(P.ink, cyl(0.03, 0.03, 0.8).rotateZ(0.5).translate(0.5, 1.15, 0)); b.put(P.ink, new THREE.TorusGeometry(0.2, 0.04, 6, 18).rotateY(1.2).translate(0.34, 1.5, 0));
    // The man himself: round, proud, and mostly moustache.
    b.put(blue, new THREE.SphereGeometry(0.46, 20, 14).scale(0.9, 1.25, 1).translate(-0.12, 1.35, 0)); b.put(P.yellow, cyl(0.47, 0.47, 0.1).scale(0.94, 1, 1).translate(-0.12, 1.25, 0)); b.put(skin, new THREE.SphereGeometry(0.36, 20, 14).translate(0, 2.1, 0)); b.put(skin, new THREE.SphereGeometry(0.1, 10, 8).translate(0.37, 2.08, 0));
    for (const s of [-1, 1]) { b.put(P.ink, new THREE.SphereGeometry(0.17, 12, 8).scale(0.7, 0.55, 1.2).rotateX(s * 0.35).translate(0.33, 1.95, s * 0.16)); b.put(P.ink, new THREE.SphereGeometry(0.1, 10, 8).scale(0.6, 0.75, 1.15).translate(0.31, 2.21, s * 0.14)); b.put(blue, new THREE.CapsuleGeometry(0.12, 0.5, 4, 10).rotateZ(0.9).translate(0.22, 1.5, s * 0.42)); }
    b.put(blue, cyl(0.4, 0.34, 0.2).translate(-0.02, 2.42, 0)); b.put(blue, cyl(0.46, 0.4, 0.12).translate(-0.04, 2.56, 0)); b.put(P.ink, cyl(0.3, 0.3, 0.05).scale(1.2, 1, 1).translate(0.24, 2.35, 0)); b.put(P.yellow, new THREE.SphereGeometry(0.08, 8, 6).translate(0.35, 2.47, 0)); b.done(g);
    this.beacon = this.add(cyl(0.14, 0.16, 0.24), this.lamp('beacon', 0x3f8cff), { parent: g }); this.beacon.position.set(-0.4, 1.03, -0.42);
    this.brushes = [-0.45, 0.45].map((z) => { const q = this.add(cyl(0.3, 0.42, 0.24, 9), this.iron, { parent: g, cast: true }); q.position.set(0.95, 0.14, z); return q; });
    const mop = this.mopStick = new THREE.Group(); g.add(mop); mop.position.set(0.1, 1.5, 0.55); this.add(cyl(0.045, 0.045, 2.3, 8), this.mat(0xc8935a), { parent: mop, cast: true }).position.y = 0.5; for (let i = 0; i < 7; i++) { const s = this.add(new THREE.CapsuleGeometry(0.06, 0.38, 3, 6), P.chalk, { parent: mop }); s.position.set(Math.cos(i * 0.9) * 0.13, 1.72, Math.sin(i * 0.9) * 0.13); s.rotation.set(Math.sin(i * 0.9) * 0.5, 0, -Math.cos(i * 0.9) * 0.5); }
    // A snack he can be distracted with.
    this.snack = this.add(new THREE.TorusGeometry(0.22, 0.12, 10, 20), P.pink, { parent: g }); this.snack.position.set(0.62, 1.85, 0.1); this.snack.visible = false; this.dizzy = 0;
    // His parking place outside the wall.
    this.flat(new THREE.PlaneGeometry(4.6, 4), this.mat(0xffffff, { map: stickerArt('CITY ONLY', 0x2b2a33, { ink: C.chalk, w: 368, h: 320 }) }), HOUSE[0], HOUSE[1], -6.3, 0);
  }
  moveScrub(dt, time) {
    const m = this.physics.movers[0], on = !m.down, v = m.swing * m.speed * Math.cos(this.physics.time * m.speed); this.out = Math.min(1, Math.max(0, this.out + (on ? dt : -dt) * 1.5));
    const e = this.out * this.out * (3 - 2 * this.out), home = V(HOUSE[0], HOUSE[1], -6.3), at = V(m.x, m.y, 0), g = this.scrub; this.dizzy = Math.max(0, this.dizzy - dt); this.munch = Math.max(0, (this.munch || 0) - dt);
    g.position.lerpVectors(home, at, e); g.position.y += Math.sin(e * Math.PI) * 7 + (on ? Math.abs(Math.sin(time * 13)) * 0.06 : 0);
    const dance = this.party ? Math.sin(time * 6) * 0.5 : 0; g.rotation.y = (on ? (v > 0 ? 0 : Math.PI) : -0.6) + this.dizzy * 12 + dance; g.rotation.z = Math.sin(time * 9) * 0.05 * this.out;
    for (const b of this.brushes) b.rotation.y += dt * (on ? 14 : 0); this.mopStick.rotation.z = on ? Math.sin(time * 8) * 0.5 : -0.35; this.snack.visible = this.munch > 0; this.setLamp('beacon', on, true);
    if (on && !this.munch && this.out > 0.9) for (let i = 0; i < 3; i++) this.wash.push({ x: m.x + (Math.random() - 0.5) * 0.9, y: m.y + (Math.random() - 0.5) * 1.3, size: 1.25 });
  }

  // ---- Flying bits of paint ------------------------------------------------------------
  buildBits() {
    const n = 130, m = this.bitMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), this.mat(0xffffff, { roughness: 0.2 }), n); m.frustumCulled = false; m.count = n; this.scene.add(m);
    this.bits = Array.from({ length: n }, () => ({ life: 0, p: new THREE.Vector3(0, -50, 0), v: new THREE.Vector3(), r: 0.1 })); for (let i = 0; i < n; i++) m.setColorAt(i, new THREE.Color(1, 1, 1)); this.nextBit = 0;
  }
  burst(at, color, n = 14, power = 9) {
    for (let i = 0; i < n; i++) { const k = this.nextBit++ % this.bits.length, b = this.bits[k]; b.life = 0.9; b.p.copy(at); b.v.set((Math.random() - 0.5) * power, Math.random() * power, (Math.random() - 0.5) * power); b.r = 0.06 + Math.random() * 0.14; this.bitMesh.setColorAt(k, this.tint.set(C[color] ?? color)); } this.bitMesh.instanceColor.needsUpdate = true;
  }
  moveBits(dt) {
    const o = this.dummy; this.bits.forEach((b, i) => { if (b.life <= 0) { o.scale.setScalar(0); } else { b.life -= dt; b.v.y -= 26 * dt; b.p.addScaledVector(b.v, dt); o.scale.setScalar(b.r * Math.min(1, b.life * 3)); } o.position.copy(b.p); o.rotation.set(0, 0, 0); o.updateMatrix(); this.bitMesh.setMatrixAt(i, o.matrix); }); this.bitMesh.instanceMatrix.needsUpdate = true;
  }

  // ---- The alley ------------------------------------------------------------------------------
  buildSurroundings() {
    const Z = -9, P = this.paint, I = this.iron, [map, rough] = floorArt(); for (const t of [map, rough]) t.repeat.set(7, 6);
    this.flat(new THREE.PlaneGeometry(260, 210), this.mat(0xffffff, { map, roughnessMap: rough, roughness: 1, metalness: 0.1, envMapIntensity: 2 }), 0, 40, Z);
    const house = this.add(new THREE.PlaneGeometry(112, 56), this.mat(0xffffff, { map: alleyArt(), color: 0x8a8a9c, roughness: 0.9 }), { receive: true }); house.position.copy(V(0, 74, Z + 28));
    const g = this.gather(), put = (m, q, x, y, z, ry = 0) => g.put(m, q.rotateY(ry).translate(x, Z + z, -y)), cyl = (r, h, n = 24) => new THREE.CylinderGeometry(r, r, h, n);
    for (const x of [-9, 10.6]) for (const y of [2, 42]) put(I, box(1.4, 9, 1.4), x, y, 4.4);
    // Dumpsters, drums, pallets, tyres and bags.
    for (const [x, y, m, r] of [[-25, 30, P.green, 0.25], [27, 34, P.blue, -0.2]]) { put(m, new THREE.ExtrudeGeometry(shapeOf([[-7, 0], [7, 0], [8, 7], [-8, 7]]), { depth: 7, bevelEnabled: false }).translate(0, 0, -3.5), x, y, 1, r); put(I, box(16.4, 0.5, 7.6).rotateZ(0.05), x, y, 8.3, r); for (const q of [-5, 0, 5]) put(I, box(0.5, 5.6, 7.4), x + Math.cos(r) * q, y + Math.sin(r) * q, 4.2, r); }
    for (const [x, y, m] of [[-20.5, 9, P.pink], [22, 20, P.yellow], [26.5, 17, I], [-24, 50, P.blue]]) { put(m, cyl(2.5, 7.4), x, y, 3.7); for (const h of [0.2, 2.6, 5, 7.3]) put(I, new THREE.TorusGeometry(2.52, 0.15, 6, 28).rotateX(Math.PI / 2), x, y, h); }
    for (const [x, y, n, r] of [[20, 4, 3, 0.2], [-19, 20.5, 2, -0.3]]) for (let k = 0; k < n; k++) { for (let i = 0; i < 5; i++) put(P.concrete, box(7, 0.25, 1.1).translate(0, 0, (i - 2) * 1.4), x + k * 0.2, y, 1.1 + k * 1.2, r + k * 0.06); for (const q of [-3, 0, 3]) put(I, box(0.6, 0.8, 6.8).translate(q, 0, 0), x + k * 0.2, y, 0.55 + k * 1.2, r + k * 0.06); }
    for (const [x, y, n] of [[-28, 17, 3], [31, 8, 2]]) for (let k = 0; k < n; k++) put(P.ink, new THREE.TorusGeometry(2.1, 0.85, 12, 28).rotateX(Math.PI / 2), x + k * 0.3, y, 0.8 + k * 1.5);
    for (const [x, y, s] of [[-31, 25, 2.3], [-28.5, 22.5, 1.7], [33, 28, 2.4], [30, 25, 1.8], [-16, 48, 1.8]]) { put(P.ink, new THREE.SphereGeometry(s, 12, 9).scale(1, 0.8, 1), x, y, s * 0.72); put(P.ink, new THREE.ConeGeometry(s * 0.3, s * 0.7, 8), x, y, s * 1.65); }
    // Chain-link fence on both sides, and a battered sound system.
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) put(this.steel, cyl(0.22, 20, 10), s * 42, 0 + i * 17, 10);
    for (const s of [-1, 1]) { const x = s * 17.4 + 0.6; put(I, box(8.4, 15, 4.5), x, 47.5, 7.5, -s * 0.22); } g.done(this.scene, true);
    const mesh = new THREE.MeshStandardMaterial({ map: fenceArt(), transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, metalness: 0.7, roughness: 0.5 }); for (const s of [-1, 1]) { const f = this.add(new THREE.PlaneGeometry(70, 19), mesh); f.position.copy(V(s * 42, 34, Z + 10)); f.rotation.y = Math.PI / 2; }
    this.cones = []; for (const s of [-1, 1]) {
      const q = new THREE.Group(); q.position.copy(V(s * 17.4 + 0.6, 47.5, Z)); q.rotation.y = -s * 0.22; this.scene.add(q);
      for (const [y, r] of [[4.6, 3], [9.4, 1.6]]) { this.add(new THREE.TorusGeometry(r, 0.24, 12, 48), this.steel, { parent: q }).position.set(0, y, 2.3); const c = this.add(new THREE.ConeGeometry(r, r * 0.5, 40, 1, true).rotateX(-Math.PI / 2), P.ink, { parent: q }); c.position.set(0, y, 2.15); const cap = this.add(new THREE.SphereGeometry(r * 0.34, 24, 12), this.steel, { parent: q }); cap.position.set(0, y, 2); this.cones.push({ c, cap, r }); }
      const t = this.add(new THREE.PlaneGeometry(7.6, 2.4), this.mat(0xffffff, { map: speakerArt(s < 0 ? 'RATS' : 'KNOX', s < 0 ? C.orange : C.blue) }), { parent: q }); t.position.set(0, 12.9, 2.28);
    }
    // Two pools of light on the wet ground. One drum is on fire, as tradition demands.
    for (const [x, y, z, col, i] of [[-30, 44, 14, 0xff8a30, 1500], [32, 46, 15, 0x38c0f0, 1100], [-20.5, 9, 7, 0xff6a20, 110], [0, 66, 16, 0xffb070, 1600]]) { const l = new THREE.PointLight(col, i, 60, 1.9); l.position.copy(V(x, y, z)); this.scene.add(l); this.accents.push(l); }
    this.fire = Array.from({ length: 5 }, (_, i) => { const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: flameArt(), color: [0xff5a18, 0xffa030, 0xff7a20][i % 3], transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); f.position.copy(V(-20.5 + (i - 2) * 0.7, 9, Z + 8.6)); this.scene.add(f); return f; });
  }

  // ---- Motion -------------------------------------------------------------------------------
  onEvent(kind, id, ball) {
    const near = (x, y, z = 1) => V(x, y, z), pal = ['pink', 'orange', 'yellow', 'green', 'blue'], any = () => pal[Math.floor(Math.random() * 5)];
    if (kind === 'throw') { const from = V(LADDER[0], LADDER[1] + 1.5, 7), to = this.wallAt((id.i + id.where) / 5); const m = this.canMesh(id.color, 0.3); m.position.copy(from); this.scene.add(m); this.flying.push({ m, from, to, t: 0, color: id.color }); }
    if (kind === 'can' && ball) { this.burst(V(ball.x, ball.y, (ball.z || 0) + 0.8), id, 12); if (!ball.rail) this.mark(ball.x, ball.y, 1.9, id, true); }
    if (kind === 'bumper') { const b = this.table.bumpers.find((q) => q.id === id), c = ['orange', 'pink', 'blue'][Number(id.at(-1))], a = Math.random() * 6.3; this.burst(near(b.x, b.y, 1.5), c, 8, 7); this.mark(b.x + Math.cos(a) * 1.9, b.y + Math.sin(a) * 1.9, 1.1 + Math.random() * 0.6, c, true); }
    if (kind === 'target' && id.startsWith('pigeon')) this.pigeons.find((p) => p.id === id).hop = 1;
    if (kind === 'mover') { this.dizzy = 0.55; const m = this.physics.movers[0]; this.burst(near(m.x, m.y, 2), C.chalk, 16); }
    if (kind === 'captive') this.munch = this.chase ? 6 : 0;
    if (kind === 'escape') { const m = this.physics.movers[0]; for (const c of pal) this.burst(near(m.x, m.y, 2), c, 12, 14); this.mark(m.x, m.y, 3, any(), true); }
    if (kind === 'caught' && id !== undefined) this.burst(this.wallAt((id + 0.5) / 5), C.chalk, 40, 12);
  }

  animate(dt, time) {
    this.trailPaint(); this.moveScrub(dt, time); this.stamp(); this.moveBits(dt);
    // Thrown cans tumble through the air and burst on the wall; only then does the letter appear.
    this.flying = this.flying.filter((f) => { f.t += dt / 0.38; const k = Math.min(1, f.t); f.m.position.lerpVectors(f.from, f.to, k); f.m.position.y += Math.sin(k * Math.PI) * 2.5; f.m.rotation.set(time * 14, 0, time * 9); if (f.t < 1) return true; this.scene.remove(f.m); this.burst(f.to, f.color, 34, 13); return false; });
    const want = this.word + this.letters.join() + !!this.party; if (want !== this.drawn && !this.flying.length) { this.drawn = want; this.mural.draw(this.word, this.letters, this.party); }
    const aim = this.aim ?? null; this.stencil.visible = aim !== null; if (aim !== null) { this.stencil.position.copy(this.wallAt(aim)); this.stencil.rotation.z = time; }
    // Look up at the wall while aiming, and for a moment after the throw.
    this.gazing = aim !== null || this.flying.length ? 0.9 : Math.max(0, (this.gazing || 0) - dt); this.gaze = this.gazing > 0 ? 0.56 : 0;
    this.rack.forEach((m, i) => { m.visible = this.cans.includes(CANS[i].id); });
    const c = this.physics.captives[0], m = this.captive; m.visible = true; m.position.copy(V(c.x, c.y, 0.53)); m.blob.visible = false; m.trail.forEach((t) => (t.visible = false));
    this.doughnut.rotation.y = time * 0.9; this.setLamp('doughnut', true, !!this.chase); this.setLamp('ladder', true, this.cans.length > 0);
    this.balls.forEach((q, i) => { const b = this.physics.balls[i]; if (b) { this.tint.set(C[b.paint || this.color]); q.trail.forEach((t) => t.material.color.copy(this.tint)); } });
    for (const p of this.pigeons) { p.hop = Math.max(0, p.hop - dt * 1.1); const u = 1 - p.hop, up = p.hop ? Math.sin(u * Math.PI) : 0; p.g.position.y = p.y + up * 3.2 + Math.abs(Math.sin(time * 1.3 + p.y)) * 0.04; p.wings.forEach((w, k) => { w.rotation.x = (k ? 1 : -1) * (p.hop ? Math.sin(time * 42) * 1.1 : 1.2); }); }
    (this.fire || []).forEach((f, i) => { const k = 0.75 + 0.25 * Math.sin(time * (7 + i) + i * 2); f.scale.set(2.6 * k, 4.6 * k * (1 + 0.2 * Math.sin(time * 11 + i)), 1); });
    // 92 beats per minute, like the tune.
    const beat = (time * 92) / 60, kick = Math.exp(-(beat % 1) * 5); for (const q of this.cones || []) { q.c.position.z = 2.15 + kick * q.r * 0.07; q.cap.position.z = 2 + kick * q.r * 0.1; }
  }
}
