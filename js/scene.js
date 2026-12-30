// Builds the three.js view of the table and keeps it in sync with the physics.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { BALL_R, COLORS as C, PLATFORM_Z } from './layout.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { playfieldArt, platformArt, plateArt, capArt, meshArt, wallArt, smokeArt, wornMetal, concrete, greaseMap, scoreArt, blobArt, texture } from './art.js';

const V = (x, y, z = 0) => new THREE.Vector3(x, z, -y);   // table inches -> world
const UP = new THREE.Vector3(0, 1, 0);

// Sweep a 2D profile [side, up] along world points. Used for walls, ramps and wires.
function sweep(points, profile, { closed = true, caps = false } = {}) {
  const pos = [], uv = [], idx = [], n = points.length, m = profile.length;
  const dirs = [];
  for (let i = 1; i < n; i++) dirs.push(points[i].clone().sub(points[i - 1]).normalize());
  const firstFlat = dirs.find((d) => Math.abs(d.y) < 0.95) || new THREE.Vector3(1, 0, 0);
  let side = new THREE.Vector3().crossVectors(firstFlat, UP).normalize();
  for (let i = 0; i < n; i++) {
    const a = dirs[Math.max(0, i - 1)], b = dirs[Math.min(n - 2, i)];
    const t = a.clone().add(b).normalize();
    if (Math.abs(t.y) < 0.95) side = new THREE.Vector3().crossVectors(t, UP).normalize();
    const up = new THREE.Vector3().crossVectors(side, t).normalize();
    const mitre = Math.min(2, 1 / Math.max(0.3, t.dot(b)));
    for (const [u, v] of profile) {
      const p = points[i];
      pos.push(p.x + side.x * u * mitre + up.x * v, p.y + side.y * u * mitre + up.y * v, p.z + side.z * u * mitre + up.z * v);
    }
  }
  const across = [0], along = [0];
  for (let k = 1; k < m; k++) across.push(across[k - 1] + Math.hypot(profile[k][0] - profile[k - 1][0], profile[k][1] - profile[k - 1][1]));
  for (let i = 1; i < n; i++) along.push(along[i - 1] + points[i].distanceTo(points[i - 1]));
  for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) uv.push(along[i], across[k]);
  const e = closed ? m : m - 1;
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < e; k++) {
    const a = i * m + k, b = i * m + ((k + 1) % m);
    idx.push(a, a + m, b, b, a + m, b + m);
  }
  if (caps) for (let k = 1; k < m - 1; k++) {
    const l = (n - 1) * m;
    idx.push(0, k, k + 1, l, l + k + 1, l + k);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
const circle = (r, n = 8, u = 0, v = 0) => Array.from({ length: n }, (_, i) => {
  const a = (i / n) * Math.PI * 2;
  return [u + r * Math.cos(a), v + r * Math.sin(a)];
});

// Box with uvs in inches, so worn textures keep one scale everywhere.
function box(sx, sy, sz) {
  const g = new THREE.BoxGeometry(sx, sy, sz), uv = g.attributes.uv;
  const dims = [[sz, sy], [sz, sy], [sx, sz], [sx, sz], [sx, sy], [sx, sy]], o = Math.random() * 9;
  for (let i = 0; i < 24; i++) { const d = dims[i >> 2]; uv.setXY(i, uv.getX(i) * d[0] + o, uv.getY(i) * d[1] + o); }
  return g;
}
const shapeOf = (pts) => new THREE.Shape(pts.map((p) => new THREE.Vector2(...p)));

// Final film look: dirty vignette, grain, slight lens fringing.
const Film = {
  uniforms: { tDiffuse: { value: null }, time: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float time; varying vec2 vUv;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main() {
      vec2 d = vUv - 0.5; float r = dot(d, d);
      vec3 c = vec3(texture2D(tDiffuse, vUv + d * r * 0.006).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - d * r * 0.006).b);
      c *= 1.0 - 1.05 * r;
      c += (hash(gl_FragCoord.xy + fract(time) * 91.0) - 0.5) * 0.045;
      gl_FragColor = vec4(c, 1.0);
    }`,
};

// Quality levels, lowest first. The game picks one by timing real frames (see pickLevel).
//   pixels: most pixels drawn per frame, the browser scales the picture up to the screen
//   live:   shadows redrawn every frame; otherwise baked once, with a simple blob under the ball
//   cheap:  plain matte shading instead of physically based metal
//   filter: texture sharpness at shallow angles (costly on weak chips)
//   alley:  the scenery around the table
export const LEVELS = [
  { name: 'Lowest', pixels: 0.4e6, samples: 0, shadow: 0, live: false, bump: false, accents: false, cheap: true, effects: false, filter: 1, alley: false },
  { name: 'Low', pixels: 1.0e6, samples: 2, shadow: 1024, live: false, bump: false, accents: false, cheap: false, effects: false, filter: 2, alley: true },
  { name: 'Medium', pixels: 2.1e6, samples: 2, shadow: 1024, live: true, bump: true, accents: true, cheap: false, effects: false, filter: 4, alley: true },
  { name: 'High', pixels: 3.7e6, samples: 4, shadow: 2048, live: true, bump: true, accents: true, cheap: false, effects: true, filter: 8, alley: true },
  { name: 'Ultra', pixels: 8.3e6, samples: 4, shadow: 2048, live: true, bump: true, accents: true, cheap: false, effects: true, filter: 8, alley: true },
];

export class Scene {
  constructor(canvas, table, physics) {
    this.table = table; this.physics = physics;
    this.renderer = new THREE.WebGLRenderer({ canvas, powerPreference: 'high-performance' });
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.45;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0b0906);
    this.scene.fog = new THREE.Fog(0x120e09, 60, 210);
    this.camera = new THREE.PerspectiveCamera(30, 1, 1, 400);
    this.cameraMode = 0; this.shake = 0; this.shift = 1; this.menuOpen = true; this.look = new THREE.Vector3();
    this.lights = {};    // id -> { mat, color, on, flash }
    this.balls = []; this.popups = []; this.scoreMaps = {}; this.bolts = [];
    this.level = LEVELS.length - 1;
  }

  // Building the table takes a moment, so it runs in slices between loading bar updates.
  buildSteps() {
    return [
      () => this.buildMaterials(),
      () => { this.buildEnvironment(); this.buildLighting(); },
      () => this.buildCabinet(),
      () => { this.buildWalls(); this.buildPlatform(); },
      () => { for (const r of Object.values(this.table.rails)) this.buildRail(r); },
      () => { this.buildToys(); this.buildInserts(); this.buildFlippers(); },
      () => { const from = this.scene.children.length; this.buildAlley(); this.alley = this.scene.children.slice(from); this.buildBolts(); },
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

  // ---- Quality -------------------------------------------------------------
  setLevel(i) {
    const q = LEVELS[i], key = this.key;
    this.level = i;
    key.castShadow = q.shadow > 0;
    key.shadow.mapSize.setScalar(q.shadow || 512); key.shadow.map?.dispose(); key.shadow.map = null;
    this.renderer.shadowMap.autoUpdate = q.live; this.renderer.shadowMap.needsUpdate = true;
    for (const b of this.balls) b.castShadow = q.live;
    for (const l of this.accents) l.visible = q.accents;
    this.hemi.intensity = q.accents ? 0.75 : q.cheap ? 1.9 : 1.25;   // make up for the lamps that are off
    for (const o of this.alley) o.visible = q.alley;
    for (const s of this.smoke) s.visible = q.accents;
    this.scene.traverse((o) => {
      if (!o.isMesh || o.userData.keep) return;
      const full = (o.userData.full ||= o.material), list = [].concat(full);
      for (const m of list) if (m.userData.bump || m.bumpMap) {
        m.userData.bump ||= m.bumpMap;
        const want = q.bump ? m.userData.bump : null;
        if (m.bumpMap !== want) { m.bumpMap = want; m.needsUpdate = true; }
      }
      for (const m of list) if (m.map && m.map.anisotropy !== q.filter) { m.map.anisotropy = q.filter; m.map.needsUpdate = true; }
      const use = list.map((m) => (q.cheap ? this.cheapMaterial(m) : m));
      o.material = Array.isArray(full) ? use : use[0];
    });

    if (this.composer) { for (const p of this.composer.passes) p.dispose?.(); this.composer.dispose(); this.composer = null; }
    if (q.samples) {
      this.composer = new EffectComposer(this.renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: q.samples }));
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      if (q.effects) this.composer.addPass(new UnrealBloomPass(new THREE.Vector2(4, 4), 0.16, 0.5, 1));
      this.composer.addPass(new OutputPass());
      if (q.effects) this.composer.addPass(this.film ||= new ShaderPass(Film));
    }
    this.resize();
  }

  cheapMaterial(m) {
    if (!m.isMeshStandardMaterial) return m;
    return (m.userData.cheap ||= new THREE.MeshLambertMaterial({
      color: m.color, map: m.map, emissive: m.emissive, emissiveMap: m.emissiveMap, emissiveIntensity: m.emissiveIntensity,
      side: m.side, transparent: m.transparent, opacity: m.opacity, depthWrite: m.depthWrite,
    }));
  }

  render(dt = 0) { if (this.composer) this.composer.render(dt); else this.renderer.render(this.scene, this.camera); }

  gpuName() {
    const gl = this.renderer.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info');
    return String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  }

  // True when the browser draws on the processor because it is not using a graphics chip.
  isSoftware() { return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(this.gpuName()); }

  // Milliseconds one frame really takes. Reading a pixel back waits for the GPU to finish.
  frameCost(frames = 4) {
    const gl = this.renderer.getContext(), px = new Uint8Array(4), times = [];
    const draw = () => { this.render(); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); this.renderer.resetState(); };
    draw(); draw();
    for (let i = 0; i < frames; i++) { const t = performance.now(); draw(); times.push(performance.now() - t); }
    return times.sort((a, b) => a - b)[frames >> 1];
  }

  // Start from a guess based on the graphics chip, then step down until a full-screen frame is quick enough.
  async pickLevel(pause = async () => {}, budget = 11) {
    const gpu = this.gpuName();
    let i = LEVELS.length - 1;
    if (this.isSoftware()) i = 0;
    else if (/intel(?!.*\barc\b)|mali|adreno|powervr|videocore/i.test(gpu)) i = 2;
    for (; ; i--) {
      await pause();
      this.setLevel(i);
      if (i === 0) break;
      // Time it at the size it would have in fullscreen, not at the current window size.
      this.resize(Math.max(innerWidth, screen.width), Math.max(innerHeight, screen.height));
      const cost = this.frameCost();
      if (cost <= budget) break;
      if (cost > budget * 4 && i > 1) i--;
    }
    this.resize();
    return i;
  }

  add(geo, mat, { cast = false, receive = false, parent = this.scene } = {}) {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = cast; m.receiveShadow = receive;
    parent.add(m);
    return m;
  }

  // A bulb behind a dirty lens that the rules can switch or flash.
  lamp(id, color, extra = {}) {
    const mat = new THREE.MeshStandardMaterial({ color: extra.map ? 0xffffff : color, roughness: 0.55, ...extra });
    mat.emissive.set(color); mat.emissiveMap = extra.map || null;
    this.lights[id] = { mat, on: false, blink: false, flash: 0, level: 0 };
    return mat;
  }

  bolt(x, y, z, r = 0.13) { this.bolts.push([x, y, z, r]); }
  buildBolts() {
    const m = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1.1, 0.8, 6), this.steel, this.bolts.length), o = new THREE.Object3D();
    this.bolts.forEach(([x, y, z, r], i) => { o.position.copy(V(x, y, z)); o.rotation.y = i * 1.7; o.scale.setScalar(r); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
    this.scene.add(m);
  }

  // Loose cable through a list of table points.
  cable(points, r = 0.16, material = this.rubber) {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => V(...p)));
    return this.add(new THREE.TubeGeometry(curve, points.length * 10, r, 8), material, { cast: true });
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
    this.accents = [];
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
    // Plunger: rod and rubber tip slide as one, spring compresses behind the tip.
    this.plunger = new THREE.Group();
    const rod = this.add(new THREE.CylinderGeometry(0.15, 0.15, 4.4, 12), this.steel, { parent: this.plunger, cast: true });
    rod.rotation.x = Math.PI / 2; rod.position.z = 2.4;
    const tip = this.add(new THREE.CylinderGeometry(0.4, 0.4, 0.4, 20), new THREE.MeshStandardMaterial({ color: C.blood, roughness: 0.8 }), { parent: this.plunger, cast: true });
    tip.rotation.x = Math.PI / 2; tip.position.z = 0.2; this.scene.add(this.plunger);
    const coil = Array.from({ length: 121 }, (_, i) => new THREE.Vector3(0.34 * Math.cos(i * 0.42), 0.34 * Math.sin(i * 0.42), i / 120));
    this.spring = this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coil), 240, 0.055, 6), this.steel);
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
    this.bumperRings = {};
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
    this.spinner.position.copy(V(sp.x, sp.y, 0.95)); this.spin = 0;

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
    flat(new THREE.CircleGeometry(0.8, 32), 'save', C.amber, 0, 3.9, 0, { map: capArt('1UP', C.rust) });
  }

  buildFlippers() {
    this.flippers = this.physics.flippers.map((f) => {
      const g = new THREE.Group(), phi = Math.asin((f.r0 - f.r1) / f.len);
      const outline = (k) => {
        const s = new THREE.Shape();
        s.absarc(0, 0, f.r0 * k, Math.PI / 2 - phi, -Math.PI / 2 + phi, false);
        s.absarc(f.len, 0, f.r1 * k, -Math.PI / 2 + phi, Math.PI / 2 - phi, false);
        return s;
      };
      const rubber = this.add(new THREE.ExtrudeGeometry(outline(1), { depth: 0.5, bevelEnabled: false, curveSegments: 20 }), new THREE.MeshStandardMaterial({ color: 0x8e2417, roughness: 0.75 }), { parent: g, cast: true });
      rubber.position.z = 0.17;
      this.bone ||= new THREE.MeshStandardMaterial({ ...wornMetal({ paint: 0xe2d6b8, wear: 0.3, repeat: 1 / 5, shift: 6 }), metalness: 0.2 });
      const cap = this.add(new THREE.ExtrudeGeometry(outline(0.82), { depth: 0.78, bevelEnabled: false, curveSegments: 20 }), this.bone, { parent: g, cast: true });
      cap.position.z = 0.1;
      const pin = this.add(new THREE.CylinderGeometry(f.r0 * 0.45, f.r0 * 0.45, 0.1, 6), this.steel, { parent: g }); pin.rotation.x = Math.PI / 2; pin.position.z = 0.92;
      const holder = new THREE.Group(); holder.rotation.x = -Math.PI / 2; holder.position.copy(V(f.x, f.y, f.layer ? PLATFORM_Z : 0));
      holder.add(g); this.scene.add(holder);
      return { f, g };
    });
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

  newBallMesh() {
    const ball = this.add(new THREE.SphereGeometry(BALL_R, 40, 28), new THREE.MeshStandardMaterial({ color: 0xf4efe4, emissive: 0x2c2a26, metalness: 1, roughness: 0.1, envMapIntensity: 2.2 }), { cast: LEVELS[this.level].live });
    ball.userData.keep = true;   // always shiny, it only covers a few pixels
    this.blobMat ||= new THREE.MeshBasicMaterial({ map: blobArt(), transparent: true, depthWrite: false });
    ball.blob = this.add(new THREE.PlaneGeometry(2, 2), this.blobMat); ball.blob.rotation.x = -Math.PI / 2; ball.blob.renderOrder = 2;
    // Faint motion smear, just enough to follow a fast ball.
    ball.trail = Array.from({ length: 8 }, (_, i) => this.add(new THREE.SphereGeometry(BALL_R * (0.85 - i * 0.06), 10, 8), new THREE.MeshBasicMaterial({ color: 0xcfc4a8, transparent: true, opacity: 0.1 * (1 - i / 8), depthWrite: false })));
    ball.hist = [];
    return ball;
  }

  // Float the points up from where they were scored. Bigger scores are larger and stay longer.
  popup(points, x, y, z) {
    const tier = points >= 5000 ? 2 : points >= 500 ? 1 : 0;
    const map = (this.scoreMaps[points] ||= scoreArt(points.toLocaleString('en-US'), [C.bone, C.hazard, 0xe8562f][tier]));
    let p = this.popups.find((q) => !q.sprite.visible);
    if (!p) {
      if (this.popups.length < 24) {
        p = { sprite: new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthTest: false, depthWrite: false, fog: false })) };
        p.sprite.renderOrder = 10; this.scene.add(p.sprite); this.popups.push(p);
      } else p = this.popups.reduce((a, q) => (q.age / q.life > a.age / a.life ? q : a));
    }
    const m = p.sprite.material;
    if (!m.map !== !map) m.needsUpdate = true;
    m.map = map; m.rotation = (Math.random() - 0.5) * 0.24;
    Object.assign(p, { age: 0, life: [0.9, 1.2, 1.9][tier], size: [1.25, 1.75, 2.9][tier], ratio: map.image.width / map.image.height });
    // Keep wide numbers inside the side rails.
    const half = (p.size * p.ratio) / 2, { left, right } = this.table.bounds;
    p.from = V(Math.min(right - half, Math.max(left + half, x)), y, z + 1.4);
    p.sprite.visible = true;
  }

  clearPopups() { for (const p of this.popups) p.sprite.visible = false; }

  updatePopups(dt) {
    for (const p of this.popups) {
      if (!p.sprite.visible) continue;
      p.age += dt;
      const u = p.age / p.life;
      if (u >= 1) { p.sprite.visible = false; continue; }
      // Punch in past full size, settle, drift up-table, then fade.
      const punch = p.age < 0.08 ? 0.4 + (p.age / 0.08) * 0.9 : 1 + 0.3 * Math.exp(-(p.age - 0.08) * 14);
      const s = p.size * punch;
      p.sprite.scale.set(s * p.ratio, s, 1);
      p.sprite.position.copy(p.from); p.sprite.position.y += 1.6 * u; p.sprite.position.z -= 1.8 * u;
      // If the player is looking elsewhere, hold the number at the edge of the view.
      const n = p.sprite.position.clone().project(this.camera), edge = 1 - s / 14;
      if (Math.abs(n.y) > edge) { n.y = Math.sign(n.y) * edge; p.sprite.position.copy(n.unproject(this.camera)); }
      p.sprite.material.opacity = Math.min(1, (1 - u) * 2.5);
    }
  }

  setLamp(id, on, blink = false) { const l = this.lights[id]; if (l) { l.on = on; l.blink = blink; } }
  flash(id, amount = 1) { const l = this.lights[id]; if (l) l.flash = amount; }
  pulseBumper(id) { this.bumperRings[id].t = 1; this.flash(id, 1.5); }

  resize(w = innerWidth, h = innerHeight) {
    const pr = Math.min(devicePixelRatio, 2, Math.sqrt(LEVELS[this.level].pixels / (w * h)));
    this.renderer.setPixelRatio(pr); this.renderer.setSize(w, h, false);
    if (this.composer) { this.composer.setPixelRatio(pr); this.composer.setSize(w, h); }
    this.camera.aspect = w / h;
    this.setupCamera();
  }

  setupCamera() {
    this.camera.clearViewOffset();
    this.pf.material.envMapIntensity = this.cameraMode === 2 ? 0.2 : 1;
    if (this.cameraMode === 0) this.setupHead(); else this.fitCamera();
  }

  // Player's head: a fixed point in front of the machine. It only nods up and down, never sideways.
  setupHead() {
    const cam = this.camera;
    this.head = V(0.8, -10, 31);
    // Always wide enough to see both side rails at the flippers.
    const half = Math.max(Math.tan((20 * Math.PI) / 180), 0.41 / cam.aspect);
    cam.fov = (Math.min(80, (Math.atan(half) * 360) / Math.PI)); cam.updateProjectionMatrix();
    cam.position.copy(this.head);
    this.neck ||= { pitch: 0.9, v: 0 };
  }

  // Look down when the ball is near, raise the head as it travels up the table.
  updateHead(dt, time) {
    const n = this.neck, live = this.physics.balls;
    // With several balls in play, watch the one closest to the flippers.
    const b = live.reduce((a, q) => (!a || q.y < a.y ? q : a), null);
    let pitch = 0.84 + 0.11 * Math.sin(time * 0.3);   // nobody playing: look the machine over
    if (b) {
      const y = b.y + (b.rail ? 0 : b.vy * 0.06), depth = Math.max(8, y + 10);
      const toBall = Math.atan2(31 - b.z, depth);          // 1.15 rad at the flippers, 0.5 at the top
      const t = Math.min(1, Math.max(0, (toBall - 0.5) / 0.62));
      pitch = 0.75 + 0.2 * t;   // the flippers stay in frame even when looking all the way up
    }
    // Critically damped spring: quick to follow, never twitchy. Dropping balls get a faster look down.
    const steps = Math.max(1, Math.ceil(dt / 0.008)), h = dt / steps, w = pitch > n.pitch ? 9 : 6.5;
    for (let i = 0; i < steps; i++) {
      n.v += (w * w * (pitch - n.pitch) - 2 * w * n.v) * h; n.pitch += n.v * h;
    }
    this.camera.position.copy(this.head);
    this.look.set(0, -Math.sin(n.pitch), -Math.cos(n.pitch)).multiplyScalar(30).add(this.head);
  }

  // Pull the camera back along its view direction until the whole table fits.
  fitCamera() {
    const cam = this.camera;
    cam.fov = 30; cam.updateProjectionMatrix();
    const { left, right, top: far } = this.table.bounds;
    const corners = [[left - 1, -1, 2], [right + 1, -1, 2], [left - 1, far, 5.5], [right + 1, far, 5.5], [0, far + 2.5, 11]].map((p) => V(...p));
    const pitch = this.cameraMode === 2 ? 1.55 : 0.92;
    const dir = new THREE.Vector3(0, Math.sin(pitch), Math.cos(pitch));
    const aim = V(0.8, 22, 1);
    let lo = 20, hi = 300;
    for (let k = 0; k < 12; k++) {
      // Recentre vertically at each distance, then test the fit.
      const d = (lo + hi) / 2;
      for (let j = 0; j < 6; j++) {
        cam.position.copy(aim).addScaledVector(dir, d); cam.lookAt(aim); cam.updateMatrixWorld();
        const ys = corners.map((c) => c.clone().project(cam).y), mid = (Math.max(...ys) + Math.min(...ys)) / 2;
        aim.z -= mid * d * 0.25;
      }
      cam.position.copy(aim).addScaledVector(dir, d); cam.lookAt(aim); cam.updateMatrixWorld();
      const fits = corners.every((c) => { const p = c.clone().project(cam); return Math.abs(p.x) < 0.97 && Math.abs(p.y) < 0.97; });
      if (fits) hi = d; else lo = d;
    }
    this.home = aim.clone().addScaledVector(dir, hi);
    this.look.copy(aim);
  }

  cycleCamera() { this.cameraMode = (this.cameraMode + 1) % 3; this.setupCamera(); return ['Head view', 'Full table view', 'Top view'][this.cameraMode]; }

  update(dt, time) {
    const P = this.physics;
    while (this.balls.length < P.balls.length) this.balls.push(this.newBallMesh());
    this.balls.forEach((m, i) => {
      const b = P.balls[i]; m.visible = !!b;
      m.blob.visible = !!b && !LEVELS[this.level].live;
      if (b) m.blob.position.copy(V(b.x + 0.18, b.y - 0.1, (b.layer && !b.rail ? PLATFORM_Z : 0) + 0.06));
      if (!b) { m.hist.length = 0; m.trail.forEach((t) => (t.visible = false)); return; }
      m.position.copy(V(b.x, b.y, b.z + BALL_R));
      if (m.hist[0] && m.hist[0].distanceTo(m.position) > 4) m.hist.length = 0;
      m.hist.unshift(m.position.clone()); m.hist.length = Math.min(m.hist.length, 15);
      m.trail.forEach((t, k) => { const h = m.hist[k + 1]; t.visible = !!h && h.distanceTo(m.position) > 0.3; if (h) t.position.copy(h); });
    });
    for (const { f, g } of this.flippers) g.rotation.z = f.angle;
    for (const d of this.dropMeshes) {
      const goal = P.dropDown[d.id] ? -0.52 : 0.6;
      d.mesh.position.y += (goal - d.mesh.position.y) * Math.min(1, dt * 22);
    }
    for (const r of Object.values(this.bumperRings)) { r.t = Math.max(0, r.t - dt * 6); r.ring.position.y = 0.75 - 0.35 * r.t; }
    this.spin *= Math.exp(-1.3 * dt); this.spinner.rotation.x += this.spin * dt;
    const tip = P.plungerTip(), tail = 0.2;
    this.plunger.position.copy(V(10.75, tip, 0.55));
    this.spring.position.copy(V(10.75, tip - 0.4, 0.55)); this.spring.scale.z = tip - 0.4 - tail;
    this.fans.forEach((f, i) => { f.rotation.z -= dt * (i ? 1.1 : 2.6); });
    this.smoke.forEach((s, i) => { const u = (time * 0.025 + i / 8) % 1; s.position.y = -36 + u * 34; s.material.opacity = 0.13 * Math.sin(u * Math.PI); s.material.rotation = i + time * 0.03; });
    if (this.film) this.film.uniforms.time.value = time;
    this.updatePopups(dt);
    // The work lamp has a bad connection.
    const dip = Math.sin(time * 0.7) > 0.985 ? 0.72 + 0.28 * Math.sin(time * 60) : 1;
    this.key.intensity = 8200 * dip;
    for (const l of Object.values(this.lights)) {
      l.flash = Math.max(0, l.flash - dt * 3.5);
      const on = l.on && (!l.blink || Math.sin(time * 9) > -0.2);
      // Filament bulbs: they warm up and fade instead of switching instantly.
      l.level += ((on ? 1 : 0) - l.level) * Math.min(1, dt * 14);
      l.mat.emissiveIntensity = 0.04 + l.level * 0.75 + l.flash * 1.6;
      if (l.mat.userData.cheap) l.mat.userData.cheap.emissiveIntensity = l.mat.emissiveIntensity;
    }

    const cam = this.camera;
    if (this.cameraMode === 0) this.updateHead(dt, time); else cam.position.copy(this.home);
    // Slide the table aside while the menu is open.
    this.shift += ((this.menuOpen && cam.aspect > 1.2 ? 1 : 0) - this.shift) * Math.min(1, dt * 5);
    const vw = innerWidth, vh = innerHeight;
    if (this.shift > 0.002) cam.setViewOffset(vw, vh, -0.17 * vw * this.shift, 0, vw, vh); else if (cam.view?.enabled) cam.clearViewOffset();
    this.shake = Math.max(0, this.shake - dt * 3);
    cam.position.x += Math.sin(time * 70) * 0.35 * this.shake;
    cam.lookAt(this.look);
    this.render(dt);
  }
}
