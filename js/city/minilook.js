// How Lights On looks: the front of a glass tower at night, laid flat.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { V, box } from '../scene.js';
import { MiniScene } from '../mini/scene.js';
import { canvas, texture, rng } from '../canvas.js';
import { COLORS as C } from './layout.js';
import { WINDOWS } from './mini.js';
import { SANS, plateArt } from './art.js';

function wallArt() {
  const S = 60, W = 17.2, H = 25.9, [c, g] = canvas(W * S, H * S); g.scale(S, S);
  const f = g.createLinearGradient(0, 0, 0, H); f.addColorStop(0, '#1a2f63'); f.addColorStop(1, '#0f1c42'); g.fillStyle = f; g.fillRect(0, 0, W, H);
  g.strokeStyle = 'rgba(143,211,234,.22)'; g.lineWidth = 0.05; for (let x = 0.1; x < W; x += 1.25) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); } for (let y = 0.4; y < H; y += 1.25) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  g.fillStyle = 'rgba(143,211,234,.3)'; for (let r = 0; r <= 5; r++) g.fillRect(0.9, H - (9.35 + r * 2.5) - 0.05, W - 1.8, 0.1);
  g.fillStyle = '#bff3e6'; g.textAlign = 'center'; g.font = `700 0.95px ${SANS}`; g.fillText('LIGHTS ON', W / 2, H - 7.7); return texture(c);
}
// A window with curtains and somebody home.
function windowArt(i) {
  const [c, g] = canvas(192, 192), r = rng(100 + i * 7); const f = g.createLinearGradient(0, 0, 0, 192); f.addColorStop(0, '#ffe9b8'); f.addColorStop(1, '#ffb84d'); g.fillStyle = f; g.fillRect(0, 0, 192, 192);
  g.fillStyle = ['#ff8a5c', '#5cc7b0', '#7f9cf0', '#f4f0ff'][i % 4]; for (const s of [0, 1]) { g.beginPath(); g.moveTo(s * 192, 0); g.lineTo(s ? 140 : 52, 0); g.quadraticCurveTo(s ? 172 : 20, 90, s ? 158 : 34, 192); g.lineTo(s * 192, 192); g.fill(); }
  g.fillStyle = '#5a3524'; const x = 80 + r() * 34, k = Math.floor(r() * 4);
  if (k === 0) { g.beginPath(); g.arc(x, 92, 20, 0, 7); g.fill(); g.beginPath(); g.ellipse(x, 162, 34, 50, 0, 0, 7); g.fill(); }
  if (k === 1) { g.beginPath(); g.ellipse(x, 158, 30, 26, 0, 0, 7); g.fill(); g.beginPath(); g.arc(x + 14, 124, 17, 0, 7); g.fill(); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + 14 + s * 16, 122); g.lineTo(x + 14 + s * 13, 98); g.lineTo(x + 14 + s * 2, 110); g.fill(); } }
  if (k === 2) { g.fillRect(x - 22, 150, 44, 42); g.fillStyle = '#3f8f55'; for (let q = -2; q <= 2; q++) { g.beginPath(); g.ellipse(x + q * 11, 122 - (2 - Math.abs(q)) * 12, 8, 34, q * 0.35, 0, 7); g.fill(); } }
  if (k === 3) { g.fillRect(x - 3, 0, 6, 60); g.beginPath(); g.moveTo(x - 34, 92); g.lineTo(x + 34, 92); g.lineTo(x + 15, 56); g.lineTo(x - 15, 56); g.fill(); }
  g.strokeStyle = '#ffffff'; g.lineWidth = 9; g.strokeRect(4, 4, 184, 184); g.lineWidth = 5; g.beginPath(); g.moveTo(96, 0); g.lineTo(96, 192); g.stroke(); return texture(c);
}

export class WindowScene extends MiniScene {
  build() {
    const P = this.paint, T = this.table; this.tall = 4;
    this.scene.background = new THREE.Color(0x0b1430); this.light(0xc9d8ff, 3900, 0x8fa8ff, 0x3a3f7a);
    this.cabinet({ map: wallArt(), lid: P.white, trim: P.jade, flipper: P.orange, cap: P.white, rough: 0.35 });
    // Dark glass with a hint of the room behind it; lit, the whole room glows.
    WINDOWS.forEach((w, i) => { const m = this.insert(new THREE.PlaneGeometry(1.75, 1.75), 'window' + i, 0xffffff, w.x, w.y, 0.03, { map: windowArt(i), roughness: 0.3 }); m.material.color.set(0x33457a); });
    // Three ventilators on the wall.
    this.fans = T.bumpers.map((b) => {
      this.ring(b, C.jade); this.add(new THREE.CylinderGeometry(b.r, b.r, 1, 30, 1, true), P.white, { cast: true }).position.copy(V(b.x, b.y, 0.5)); const base = this.add(new THREE.CylinderGeometry(b.r * 0.9, b.r * 0.9, 0.7, 24), P.ink); base.position.copy(V(b.x, b.y, 0.35));
      const g = new THREE.Group(); g.position.copy(V(b.x, b.y, 0.85)); this.scene.add(g); this.add(mergeGeometries([0, 1, 2, 3].map((k) => box(b.r * 0.95, 0.06, b.r * 0.42).translate(b.r * 0.42, 0, 0).rotateX(0.35).rotateY((k * Math.PI) / 2))), P.white, { parent: g, cast: true }); this.add(new THREE.SphereGeometry(b.r * 0.2, 12, 8), P.orange, { parent: g }); return { g, id: b.id };
    });
    // The street below: neighbours with their lights on.
    const front = this.front = this.host.fronts[0].clone(); front.emissiveIntensity = 0.9; front.color.set(0x5a6fae); const bag = this.host.gather.call(this), r = rng(8);
    for (let i = 0; i < 22; i++) { const s = i % 2 ? 1 : -1, w = 3 + r() * 2.5, x = s * (12.6 + (i % 3) * 5.4 + r()), y = -3 + (i >> 1) * 3.2; bag.put(front, box(w, 5 + r() * 6, 2.4 + r()).translate(x, -8, -y)); }
    bag.done(); const ground = this.add(new THREE.PlaneGeometry(180, 140), this.host.mat(0x16244f), { receive: true }); ground.rotation.x = -Math.PI / 2; ground.position.copy(V(0, 14, -11));
    const sign = this.add(new THREE.PlaneGeometry(6, 0.95), this.lamp('sign', 0xffffff, { map: plateArt('GOOD EVENING', { w: 800, h: 128, bg: '#0f9c83', ink: '#ffffff' }) })); sign.rotation.x = -Math.PI / 2; sign.position.copy(V(0, 25.85, 1.45));
  }
  animate(dt) { this.setLamp('sign', true); this.fans.forEach(({ g, id }) => { g.rotation.y += dt * (2 + this.bumperRings[id].t * 26); }); }
}
