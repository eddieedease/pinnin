// How Zero Gravity looks: a round window on space, with asteroids, drifting bolts and the planet far below.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { V, box } from '../scene.js';
import { MiniScene } from '../mini/scene.js';
import { canvas, texture, css, rng } from '../canvas.js';
import { COLORS as C } from './layout.js';
import { SPOTS } from './mini.js';
import { Kit, block, tube } from './mech.js';
import { FACE, capArt, plateArt } from './art.js';

function spaceArt() {
  const S = 60, W = 17.2, H = 25.9, [c, g] = canvas(W * S, H * S), r = rng(17); g.scale(S, S); const f = g.createLinearGradient(0, 0, 0, H); f.addColorStop(0, '#0a1230'); f.addColorStop(0.6, '#12265a'); f.addColorStop(1, '#1d4f9c'); g.fillStyle = f; g.fillRect(0, 0, W, H);
  for (const [x, y, q, k] of [[4, 7, 6, 'rgba(229,50,45,.22)'], [13, 11, 7, 'rgba(56,198,244,.2)'], [8, 3, 5, 'rgba(255,198,26,.13)']]) { const w = g.createRadialGradient(x, y, 0, x, y, q); w.addColorStop(0, k); w.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = w; g.fillRect(0, 0, W, H); }
  for (let i = 0; i < 520; i++) { g.fillStyle = `rgba(255,255,255,${0.25 + r() * 0.75})`; const q = r() ** 6 * 0.09 + 0.014; g.beginPath(); g.arc(r() * W, r() * H, q, 0, 7); g.fill(); }
  // The planet's edge, with clouds and a thin bright sky.
  const p = [W / 2, H + 9.5]; const glow = g.createRadialGradient(...p, 14.6, ...p, 16.6); glow.addColorStop(0, 'rgba(130,215,255,.95)'); glow.addColorStop(1, 'rgba(130,215,255,0)'); g.fillStyle = glow; g.beginPath(); g.arc(...p, 16.6, 0, 7); g.fill(); g.save(); g.beginPath(); g.arc(...p, 14.8, 0, 7); g.clip(); g.fillStyle = '#2f86d8'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 46; i++) { g.fillStyle = i % 3 ? 'rgba(255,255,255,.5)' : 'rgba(90,180,120,.55)'; g.beginPath(); g.ellipse(r() * W, H - r() * 5.3, 0.5 + r() * 1.9, 0.1 + r() * 0.25, (r() - 0.5) * 0.4, 0, 7); g.fill(); } g.restore();
  g.strokeStyle = 'rgba(255,255,255,.16)'; g.lineWidth = 0.05; for (const q of [3.2, 5.6]) { g.beginPath(); g.arc(W / 2, H - 17.2, q, 0, 7); g.stroke(); } g.fillStyle = 'rgba(255,255,255,.85)'; g.font = `700 1.0px ${FACE}`; g.textAlign = 'center'; if ('letterSpacing' in g) g.letterSpacing = '0.22px'; g.fillText('ZERO GRAVITY', W / 2, H - 8.3); return texture(c);
}

export class SpaceScene extends MiniScene {
  build() {
    const P = this.paint, T = this.table; this.panelLines = this.host.panelLines; this.scene.background = new THREE.Color(0x0b1430); this.light(0xfff4e4, 5600, 0xdcecff, 0x5a6d86); this.cabinet({ map: spaceArt(), lid: P.white, trim: P.yellow, flipper: P.ink, cap: this.host.flipperCap || P.white, rough: 0.35 });
    // Rocks for bumpers.
    this.rocks = T.bumpers.map((b, i) => { const g = new THREE.IcosahedronGeometry(b.r * 1.02, 2), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k), z = p.getZ(k), d = 1 + 0.1 * Math.sin(x * 5 + i) * Math.cos(y * 6 + z * 4); p.setXYZ(k, x * d, y * d, z * d); } g.computeVertexNormals(); const m = this.add(g, new THREE.MeshStandardMaterial({ color: [0xb9a48c, 0x9aa7b2, 0xc98f6a][i], roughness: 0.9, flatShading: true }), { cast: true, receive: true }); m.position.copy(V(b.x, b.y, 0.75)); this.ring(b, [C.yellow, C.cyan, C.red][i]); return m; });
    const nut = capArt('bolt', C.yellow, '#1b2430'); this.nuts = SPOTS.map(([x, y], i) => { this.insert(new THREE.RingGeometry(0.72, 0.84, 6), 'bolt' + i, C.yellow, x, y); const k = new Kit(this, this.panelLines), g = new THREE.Group(); k.put(P.yellow, tube(0.52, 0.34, 6), 0, 0.3, 0); k.put(this.steel, tube(0.24, 1.0, 12), 0, -0.2, 0, 0, 0, 0, false); k.done(g); void nut; this.scene.add(g); return { g, k: 0, x, y }; });
    // Station modules around the window.
    const K = new Kit(this, this.panelLines); for (const s of [-1, 1]) { K.put(s < 0 ? P.blue : P.red, box(0.7, 0.06, 18), s * 8.9, 1.44, -14); for (const y of [3, 11, 19]) { K.put(P.white, tube(2.1, 7, 16).rotateX(Math.PI / 2), s * 13, -1.2, -y); K.put(P.ink, tube(2.2, 0.5, 16).rotateX(Math.PI / 2), s * 13, -1.2, -(y + 3.8)); } for (const y of [6, 17]) { K.put(P.blue, box(9, 0.12, 5.2), s * 20.5, -0.6, -y); for (let i = 1; i < 6; i++) K.put(P.pale, box(0.08, 0.16, 5.2), s * (16 + i * 1.5), -0.58, -y); } } K.done(this.scene);
    const sign = this.add(new THREE.PlaneGeometry(5.6, 0.95), new THREE.MeshStandardMaterial({ map: plateArt('MIND THE GAP', { w: 755, bg: '#1b2430', ink: '#ffffff', bar: '#ffc61a' }), roughness: 0.5 })); sign.rotation.x = -Math.PI / 2; sign.position.copy(V(0, 25.85, 1.44)); this.here = []; void block; void mergeGeometries; void css;
  }
  animate(dt, time) {
    this.rocks.forEach((m, i) => { m.rotation.x += dt * 0.3; m.rotation.y += dt * (0.2 + i * 0.13); });
    this.nuts.forEach((n, i) => { n.k += ((this.here[i] ? 1 : 0) - n.k) * Math.min(1, dt * 10); n.g.visible = n.k > 0.03; n.g.scale.setScalar(Math.max(0.01, n.k)); n.g.position.copy(V(n.x + Math.sin(time * 0.9 + i) * 0.15, n.y + Math.cos(time * 0.8 + i * 2) * 0.15, 1.1 + Math.sin(time * 1.3 + i) * 0.2)); n.g.rotation.set(time * 0.9 + i, time * 0.6 + i * 2, 0.5); });
  }
}
