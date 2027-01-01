// How Last Train looks: a subway yard at night, and six carriages that could use some colour.
import * as THREE from 'three';
import { V, box } from '../scene.js';
import { MiniScene } from '../mini/scene.js';
import { canvas, texture, rng, css } from '../canvas.js';
import { COLORS as C } from './layout.js';
import { piece, tag, stickerArt } from './art.js';
import { weather } from '../grunge.js';
import { CARS } from './mini.js';

function yardArt() {
  const S = 60, W = 17.2, H = 25.9, [c, g] = canvas(W * S, H * S), r = rng(3); g.scale(S, S); g.fillStyle = '#2b2a35'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 5200; i++) { g.fillStyle = ['rgba(255,255,255,.1)', 'rgba(20,14,40,.25)', 'rgba(140,130,180,.25)'][i % 3]; const s = 0.05 + r() * 0.12; g.fillRect(r() * W, r() * H, s, s); }
  for (const y of [13.6, 18.8]) { const Y = H - y; g.fillStyle = '#3f2e29'; for (let x = 0.5; x < W; x += 0.85) g.fillRect(x, Y - 1.1, 0.42, 2.2); g.fillStyle = '#8f8d9c'; for (const d of [-0.62, 0.62]) g.fillRect(0, Y + d - 0.07, W, 0.14); }
  g.save(); g.scale(1 / S, 1 / S); piece(g, 'LAST', (W / 2 - 3.75) * S, (H - 9.1) * S, 74, [C.blue, C.pink], { seed: 3, second: C.violet, drips: 1 }); piece(g, 'TRAIN', (W / 2 + 2.9) * S, (H - 9.1) * S, 74, [C.pink, C.orange], { seed: 5, second: C.violet, drips: 1 }); g.restore(); g.setTransform(1, 0, 0, 1, 0, 0); weather(g, c.width, c.height, { grime: 0.7, chips: 0.2, scratches: 60 }); return texture(c);
}
// The roof of a carriage with 0, 1 or 2 coats of paint.
function roofArt(coats, a, b, seed) {
  const [c, g] = canvas(320, 256), r = rng(seed * 53 + 11); g.fillStyle = coats ? css(C[a]) : '#77757f'; g.fillRect(0, 0, 320, 256); weather(g, 320, 256, { grime: 0.5, chips: 0.4, scratches: 14, seed });
  if (coats) { for (let i = 0; i < 9; i++) { g.fillStyle = css(C[coats > 1 ? b : a], coats > 1 ? 0.8 : 0.5); g.beginPath(); g.arc(r() * 320, r() * 256, 18 + r() * 46, 0, 7); g.fill(); } }
  g.fillStyle = 'rgba(20,16,30,.35)'; for (let x = 20; x < 320; x += 40) g.fillRect(x, 0, 5, 256); if (coats > 1) piece(g, ['RAT', 'ACE', 'MOB', 'SLY', 'BIG', 'KO'][seed % 6], 156, 122, 124, C.chalk, { seed, second: C[a], drips: 0, glow: null }); else if (coats) tag(g, 'ONE', 160, 120, 70, css(C.ink), { seed });
  g.strokeStyle = css(C.ink); g.lineWidth = 14; g.strokeRect(0, 0, 320, 256); return texture(c);
}

export class TrainScene extends MiniScene {
  build() {
    this.canLabel = (c) => this.host.canLabel(c);
    const P = this.paint, T = this.table, pal = ['pink', 'orange', 'yellow', 'green', 'blue']; this.tall = 4; this.scene.background = new THREE.Color(0x0c0d16); this.light(0xffdcb0, 5400, 0x8f9ae0, 0x4a3a40);
    this.cabinet({ map: yardArt(), lid: this.host.iron, trim: P.orange, flipper: P.ink, cap: P.yellow, rough: 0.8 });
    this.maps = CARS.map((_, i) => [0, 1, 2].map((k) => roofArt(k, pal[i % 5], pal[(i + 2) % 5], i)));
    this.cars = CARS.map((m, i) => {
      const g = new THREE.Group(), roof = new THREE.MeshStandardMaterial({ map: this.maps[i][0], roughness: 0.35 }), side = this.host.mat(0x8f8ba0); this.scene.add(g); this.add(new THREE.BoxGeometry(2.1, 1.2, 1.7), [side, side, roof, side, side, side], { parent: g, cast: true, receive: true }).position.y = 0.85;
      for (const x of [-0.65, 0.65]) for (const z of [-0.6, 0.6]) { const w = this.add(new THREE.CylinderGeometry(0.24, 0.24, 0.2, 16), P.ink, { parent: g }); w.rotation.x = Math.PI / 2; w.position.set(x, 0.24, z); } for (const x of [-0.6, 0, 0.6]) this.add(box(0.42, 0.42, 0.04), P.yellow, { parent: g }).position.set(x, 1.05, 0.86); return { g, roof, side, away: 0, hop: 0 };
    });
    for (const b of T.bumpers) { this.ring(b, C.green); this.add(new THREE.CylinderGeometry(b.r * 0.9, b.r, 1, 30), P.ink, { cast: true }).position.copy(V(b.x, b.y, 0.5)); this.add(new THREE.SphereGeometry(b.r * 0.62, 20, 12), this.lamp('signal', C.green), { cast: true }).position.copy(V(b.x, b.y, 1.05)); }
    const ground = this.add(new THREE.PlaneGeometry(180, 140), this.host.mat(0x1d1c26, { roughness: 0.6 }), { receive: true }); ground.rotation.x = -Math.PI / 2; ground.position.copy(V(0, 14, -4));
    pal.forEach((c, i) => { for (const s of [-1, 1]) { const q = this.host.canMesh.call(this, c, 1.1); q.position.copy(V(s * (12.6 + (i % 2) * 2.6), 2 + i * 4.9, -4)); this.scene.add(q); } });
    const sign = this.add(new THREE.PlaneGeometry(5.4, 0.95), this.lamp('sign', 0xffffff, { map: stickerArt('MIND THE PAINT', C.yellow, { w: 820, h: 144 }) })); sign.rotation.x = -Math.PI / 2; sign.position.copy(V(0, 25.85, 1.45));
  }
  onEvent(kind, i) { if (kind === 'coat') this.cars[i].hop = 1; if (kind === 'arrive') this.cars[i].away = 1; }
  animate(dt) {
    this.setLamp('sign', true); this.setLamp('signal', true);
    this.cars.forEach((c, i) => {
      const m = this.physics.movers[i], n = Math.min(2, (this.coats || [])[i] || 0), s = i < 3 ? -1 : 1; if (c.n !== n && !(c.n === 2 && m.down)) { c.n = n; c.roof.map = this.maps[i][n]; c.side.color.set(n ? C[['pink', 'orange', 'yellow', 'green', 'blue'][i % 5]] : 0x8f8ba0); }
      // Finished carriages roll off to one side; a fresh grey one comes in from there.
      c.away += ((m.down ? 1 : 0) - c.away) * Math.min(1, dt * (m.down ? 2.4 : 5)); c.hop = Math.max(0, c.hop - dt * 4); c.g.position.copy(V(m.x + s * c.away * 15, m.y, c.away > 0.05 ? 1.6 * Math.min(1, c.away * 6) : 0)); c.g.scale.set(1 + c.hop * 0.12, 1 - c.hop * 0.18, 1 + c.hop * 0.12); c.g.visible = c.away < 0.9;
    });
  }
}
