// The three.js engine every table shares: camera, balls, flippers, lamps, popups and quality levels.
// Each table extends Scene with its own look (rust/scene.js, pool/scene.js).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { BALL_R } from './kit.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { blobArt } from './canvas.js';

export const V = (x, y, z = 0) => new THREE.Vector3(x, z, -y);   // table inches -> world
export const UP = new THREE.Vector3(0, 1, 0);

// Sweep a 2D profile [side, up] along world points. Used for walls, ramps and wires.
export function sweep(points, profile, { closed = true, caps = false } = {}) {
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
export const circle = (r, n = 8, u = 0, v = 0) => Array.from({ length: n }, (_, i) => {
  const a = (i / n) * Math.PI * 2;
  return [u + r * Math.cos(a), v + r * Math.sin(a)];
});

// Box with uvs in inches, so worn textures keep one scale everywhere.
export function box(sx, sy, sz) {
  const g = new THREE.BoxGeometry(sx, sy, sz), uv = g.attributes.uv;
  const dims = [[sz, sy], [sz, sy], [sx, sz], [sx, sz], [sx, sy], [sx, sy]], o = Math.random() * 9;
  for (let i = 0; i < 24; i++) { const d = dims[i >> 2]; uv.setXY(i, uv.getX(i) * d[0] + o, uv.getY(i) * d[1] + o); }
  return g;
}
export const shapeOf = (pts) => new THREE.Shape(pts.map((p) => new THREE.Vector2(...p)));

// Final film look: vignette, grain and slight lens fringing, in amounts set by the table.
const Film = {
  uniforms: { tDiffuse: { value: null }, time: { value: 0 }, vignette: { value: 0 }, grain: { value: 0 }, fringe: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float time, vignette, grain, fringe; varying vec2 vUv;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main() {
      vec2 d = vUv - 0.5; float r = dot(d, d);
      vec3 c = vec3(texture2D(tDiffuse, vUv + d * r * fringe).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - d * r * fringe).b);
      c *= 1.0 - vignette * r;
      c += (hash(gl_FragCoord.xy + fract(time) * 91.0) - 0.5) * grain;
      gl_FragColor = vec4(c, 1.0);
    }`,
};

// Quality levels, lowest first. The game picks one by timing real frames (see pickLevel).
//   pixels: most pixels drawn per frame, the browser scales the picture up to the screen
//   live:   shadows redrawn every frame; otherwise baked once, with a simple blob under the ball
//   cheap:  plain matte shading instead of physically based metal
//   filter: texture sharpness at shallow angles (costly on weak chips)
//   scenery: everything around the table
export const LEVELS = [
  { name: 'Lowest', pixels: 0.4e6, samples: 0, shadow: 0, live: false, bump: false, accents: false, cheap: true, effects: false, filter: 1, scenery: false },
  { name: 'Low', pixels: 1.0e6, samples: 2, shadow: 1024, live: false, bump: false, accents: false, cheap: false, effects: false, filter: 2, scenery: true },
  { name: 'Medium', pixels: 2.1e6, samples: 2, shadow: 1024, live: true, bump: true, accents: true, cheap: false, effects: false, filter: 4, scenery: true },
  { name: 'High', pixels: 3.7e6, samples: 4, shadow: 2048, live: true, bump: true, accents: true, cheap: false, effects: true, filter: 8, scenery: true },
  { name: 'Ultra', pixels: 8.3e6, samples: 4, shadow: 2048, live: true, bump: true, accents: true, cheap: false, effects: true, filter: 8, scenery: true },
];

export function createRenderer(canvas) {
  const r = new THREE.WebGLRenderer({ canvas, powerPreference: 'high-performance' });
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
  return r;
}

export class Scene {
  // look: { exposure, toneMapping, background, fog, film: { vignette, grain, fringe }, hemi: [full, no lamps, cheap] }
  constructor(renderer, table, physics, look) {
    this.table = table; this.physics = physics; this.renderer = renderer; this.look3d = look;
    this.floor = [0, table.second?.z ?? 0];
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(look.background);
    if (look.fog) this.scene.fog = new THREE.Fog(...look.fog);
    this.camera = new THREE.PerspectiveCamera(30, 1, 1, 400);
    this.cameraMode = 0; this.shake = 0; this.shift = 1; this.menuOpen = true; this.look = new THREE.Vector3();
    this.lights = {};    // id -> { mat, color, on, flash }
    this.balls = []; this.popups = []; this.scoreMaps = {}; this.bolts = [];
    this.accents = [];   // lamps and effects that weak machines go without
    this.scenery = [];   // everything around the table
    this.bumperRings = {}; this.dropMeshes = []; this.spin = 0;
    this.level = LEVELS.length - 1;
    this.tall = 11;      // height of the scenery at the back, for the full table view
  }

  // Only one table is on screen at a time; the others give their big buffers back.
  enter() { this.renderer.toneMapping = this.look3d.toneMapping; this.renderer.toneMappingExposure = this.look3d.exposure; }
  leave() { this.dropComposer(); this.key.shadow.map?.dispose(); this.key.shadow.map = null; }
  dropComposer() {
    if (!this.composer) return;
    for (const p of this.composer.passes) if (p !== this.film) p.dispose?.();
    this.composer.dispose(); this.composer = null;
  }

  // Table hooks.
  animate() {}
  onEvent() {}

  // ---- Quality -------------------------------------------------------------
  setLevel(i) {
    const q = LEVELS[i], key = this.key;
    this.level = i;
    key.castShadow = q.shadow > 0;
    key.shadow.mapSize.setScalar(q.shadow || 512); key.shadow.map?.dispose(); key.shadow.map = null;
    this.renderer.shadowMap.autoUpdate = q.live; this.renderer.shadowMap.needsUpdate = true;
    for (const b of this.balls) b.castShadow = q.live;
    for (const l of this.accents) l.visible = q.accents;
    this.hemi.intensity = this.look3d.hemi[q.accents ? 0 : q.cheap ? 2 : 1];   // make up for the lamps that are off
    for (const o of this.scenery) o.visible = q.scenery;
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

    this.dropComposer();
    if (q.samples) {
      this.composer = new EffectComposer(this.renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: q.samples }));
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      if (q.effects) this.composer.addPass(new UnrealBloomPass(new THREE.Vector2(4, 4), this.look3d.bloom ?? 0.16, 0.5, 1));
      this.composer.addPass(new OutputPass());
      if (q.effects) {
        if (!this.film) { this.film = new ShaderPass(Film); for (const [k, v] of Object.entries(this.look3d.film)) this.film.uniforms[k].value = v; }
        this.composer.addPass(this.film);
      }
    }
    this.resize();
  }

  cheapMaterial(m) {
    if (!m.isMeshStandardMaterial) return m;
    return (m.userData.cheap ||= new THREE.MeshLambertMaterial({
      color: m.color, map: m.map, vertexColors: m.vertexColors, emissive: m.emissive, emissiveMap: m.emissiveMap, emissiveIntensity: m.emissiveIntensity,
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

  buildPlunger(tipColor) {
    // Plunger: rod and rubber tip slide as one, spring compresses behind the tip.
    this.plunger = new THREE.Group();
    const rod = this.add(new THREE.CylinderGeometry(0.15, 0.15, 4.4, 12), this.steel, { parent: this.plunger, cast: true });
    rod.rotation.x = Math.PI / 2; rod.position.z = 2.4;
    const tip = this.add(new THREE.CylinderGeometry(0.4, 0.4, 0.4, 20), new THREE.MeshStandardMaterial({ color: tipColor, roughness: 0.8 }), { parent: this.plunger, cast: true });
    tip.rotation.x = Math.PI / 2; tip.position.z = 0.2; this.scene.add(this.plunger);
    const coil = Array.from({ length: 121 }, (_, i) => new THREE.Vector3(0.34 * Math.cos(i * 0.42), 0.34 * Math.sin(i * 0.42), i / 120));
    this.spring = this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coil), 240, 0.055, 6), this.steel);
  }

  buildFlippers(rubberMat, capMat) {
    this.flippers = this.physics.flippers.map((f) => {
      const g = new THREE.Group(), phi = Math.asin((f.r0 - f.r1) / f.len);
      const outline = (k) => {
        const s = new THREE.Shape();
        s.absarc(0, 0, f.r0 * k, Math.PI / 2 - phi, -Math.PI / 2 + phi, false);
        s.absarc(f.len, 0, f.r1 * k, -Math.PI / 2 + phi, Math.PI / 2 - phi, false);
        return s;
      };
      const rubber = this.add(new THREE.ExtrudeGeometry(outline(1), { depth: 0.5, bevelEnabled: false, curveSegments: 20 }), rubberMat, { parent: g, cast: true });
      rubber.position.z = 0.17;
      const cap = this.add(new THREE.ExtrudeGeometry(outline(0.82), { depth: 0.78, bevelEnabled: false, curveSegments: 20 }), capMat, { parent: g, cast: true });
      cap.position.z = 0.1;
      const pin = this.add(new THREE.CylinderGeometry(f.r0 * 0.45, f.r0 * 0.45, 0.1, 6), this.steel, { parent: g }); pin.rotation.x = Math.PI / 2; pin.position.z = 0.92;
      const holder = new THREE.Group(); holder.rotation.x = -Math.PI / 2; holder.position.copy(V(f.x, f.y, this.floor[f.layer]));
      holder.add(g); this.scene.add(holder);
      return { f, g };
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
    const map = (this.scoreMaps[points] ||= this.popupArt(points.toLocaleString('en-US'), tier));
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
    if (this.cameraMode === 0) this.setupHead(); else if (this.cameraMode === 3) this.setupClose(); else this.fitCamera();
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
    if (this.gaze) pitch = this.gaze;   // something up there needs a good look
    // Critically damped spring: quick to follow, never twitchy. Dropping balls get a faster look down.
    const steps = Math.max(1, Math.ceil(dt / 0.008)), h = dt / steps, w = pitch > n.pitch ? 9 : 6.5;
    for (let i = 0; i < steps; i++) {
      n.v += (w * w * (pitch - n.pitch) - 2 * w * n.v) * h; n.pitch += n.v * h;
    }
    this.camera.position.copy(this.head);
    this.look.set(0, -Math.sin(n.pitch), -Math.cos(n.pitch)).multiplyScalar(30).add(this.head);
  }

  // Chin on the glass: low behind the flippers, looking forward up the table.
  setupClose() {
    const cam = this.camera, half = Math.max(Math.tan((25 * Math.PI) / 180), 0.5 / cam.aspect);
    this.chin = V(0.3, -4.4, 11.5);
    cam.fov = Math.min(84, (Math.atan(half) * 360) / Math.PI); cam.updateProjectionMatrix(); cam.position.copy(this.chin);
    this.chinPitch ??= 0.5;
  }

  // It tilts a little: down for a ball at the flippers, up for one that is far away or high on a ramp.
  updateClose(dt, time) {
    const b = this.physics.balls.reduce((a, q) => (q.x < 10 && (!a || q.y < a.y) ? q : a), null);
    let pitch = 0.5 + 0.03 * Math.sin(time * 0.3);
    if (b) { const t = Math.min(1, Math.max(0, (b.y - 5) / 30)); pitch = 0.6 - 0.15 * t - Math.min(0.05, b.z * 0.008); }
    if (this.camera.aspect < 1) pitch -= 0.1;   // upright screens see plenty of floor already
    if (this.gaze) pitch = 0.16;
    this.chinPitch += (pitch - this.chinPitch) * Math.min(1, dt * 3.2);
    this.camera.position.copy(this.chin);
    this.look.set(0, -Math.sin(this.chinPitch), -Math.cos(this.chinPitch)).multiplyScalar(30).add(this.chin);
  }

  // Pull the camera back along its view direction until the whole table fits.
  fitCamera() {
    const cam = this.camera;
    cam.fov = 30; cam.updateProjectionMatrix();
    const { left, right, top: far } = this.table.bounds;
    const corners = [[left - 1, -1, 2], [right + 1, -1, 2], [left - 1, far, this.tall / 2], [right + 1, far, this.tall / 2], [0, far + 2.5, this.tall]].map((p) => V(...p));
    const pitch = this.cameraMode === 2 ? 1.55 : 0.92;
    const dir = new THREE.Vector3(0, Math.sin(pitch), Math.cos(pitch));
    const aim = V((left + right) / 2, far / 2, 1);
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

  cycleCamera() {
    this.cameraMode = { 0: 3, 3: 1, 1: 2, 2: 0 }[this.cameraMode]; this.setupCamera();
    return ['Head view', 'Full table view', 'Top view', 'Flipper view'][this.cameraMode];
  }

  blobZ(b) { return b.layer && !b.rail ? this.floor[1] : 0; }


  update(dt, time) {
    const P = this.physics;
    while (this.balls.length < P.balls.length) this.balls.push(this.newBallMesh());
    this.balls.forEach((m, i) => {
      const b = P.balls[i]; m.visible = !!b;
      m.blob.visible = !!b && !LEVELS[this.level].live;
      if (b) m.blob.position.copy(V(b.x + 0.18, b.y - 0.1, this.blobZ(b) + 0.06));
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
    if (this.spinner) { this.spin *= Math.exp(-1.3 * dt); this.spinner.rotation.x += this.spin * dt; }
    const tip = P.plungerTip(), tail = 0.2;
    this.plunger.position.copy(V(10.75, tip, 0.55));
    this.spring.position.copy(V(10.75, tip - 0.4, 0.55)); this.spring.scale.z = tip - 0.4 - tail;
    this.animate(dt, time);
    if (this.film) this.film.uniforms.time.value = time;
    this.updatePopups(dt);
    for (const l of Object.values(this.lights)) {
      l.flash = Math.max(0, l.flash - dt * 3.5);
      const on = l.on && (!l.blink || Math.sin(time * 9) > -0.2);
      // Filament bulbs: they warm up and fade instead of switching instantly.
      l.level += ((on ? 1 : 0) - l.level) * Math.min(1, dt * 14);
      l.mat.emissiveIntensity = 0.04 + l.level * 0.75 + l.flash * 1.6;
      if (l.mat.userData.cheap) l.mat.userData.cheap.emissiveIntensity = l.mat.emissiveIntensity;
    }

    const cam = this.camera;
    if (this.cameraMode === 0) this.updateHead(dt, time); else if (this.cameraMode === 3) this.updateClose(dt, time); else cam.position.copy(this.home);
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
