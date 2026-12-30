// How The Vault looks: a round steel door in a floor of worn plate, with the loot stacked around it.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { V, box, shapeOf } from '../scene.js';
import { MiniScene } from '../mini/scene.js';
import { canvas, texture, css } from '../canvas.js';
import { COLORS as C } from './layout.js';
import { capArt, concrete, plateArt, weather } from './art.js';

function floorArt() {
  const S = 60, W = 17.2, H = 25.9, [c, g] = canvas(W * S, H * S); g.scale(S, S); g.translate(W / 2, 0);
  const y = (v) => H - v;
  g.fillStyle = '#3c3a34'; g.fillRect(-W / 2, 0, W, H);
  g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 0.06; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(i * 3.4, 0); g.lineTo(i * 3.4, H); g.stroke(); } for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(-W / 2, i * 4.6); g.lineTo(W / 2, i * 4.6); g.stroke(); }
  // The door: rings of steel, a hazard band and engraved ticks.
  const disc = (r, fill) => { g.fillStyle = fill; g.beginPath(); g.arc(0, y(16), r, 0, 7); g.fill(); };
  disc(6.6, '#17140f'); disc(6.4, css(C.hazard)); g.fillStyle = '#17140f'; for (let i = 0; i < 40; i += 2) { g.beginPath(); g.arc(0, y(16), 6.4, (i / 40) * 6.283, ((i + 1) / 40) * 6.283); g.arc(0, y(16), 5.7, ((i + 1.5) / 40) * 6.283, ((i + 0.5) / 40) * 6.283, true); g.fill(); }
  disc(5.7, '#6d7275'); disc(5.5, '#565a5b'); disc(3.9, '#2b2925'); disc(3.7, '#4a4a46'); disc(2.4, '#2b2925'); disc(2.2, css(C.blood));
  g.strokeStyle = '#cfc4a8'; g.lineWidth = 0.07; for (let i = 0; i < 60; i++) { const a = (i / 60) * 6.283, r = i % 5 ? 5.2 : 4.95; g.beginPath(); g.moveTo(Math.cos(a) * r, y(16) + Math.sin(a) * r); g.lineTo(Math.cos(a) * 5.42, y(16) + Math.sin(a) * 5.42); g.stroke(); }
  g.fillStyle = css(C.hazard); g.font = '1.15px "Anton", Impact, "Haettenschweiler", "Arial Narrow Bold", sans-serif'; g.textAlign = 'center'; g.fillText('THE VAULT', 0, y(8.1));
  g.setTransform(1, 0, 0, 1, 0, 0); weather(g, c.width, c.height, { grime: 1, chips: 0.8, scratches: 70, seed: 21 });
  return texture(c);
}

export class VaultScene extends MiniScene {
  build() {
    const P = this.paint, T = this.table;
    this.scene.background = new THREE.Color(0x0b0906);
    this.light(0xffe2b4, 5200, 0xc9c2a8, 0x3a2a1a);
    this.cabinet({ map: floorArt(), lid: P.steel, trim: this.steel, flipper: new THREE.MeshStandardMaterial({ color: 0x8e2417, roughness: 0.75 }), cap: P.hazard });

    // The dial: a heavy ring with bolts, turned by the physics.
    const r = this.physics.rings[0], open = r.gap / 2 + 0.03, ring = new THREE.Shape();
    ring.absarc(0, 0, r.r + 0.24, open, Math.PI * 2 - open, false); ring.absarc(0, 0, r.r - 0.24, Math.PI * 2 - open, open, true);
    this.dial = new THREE.Group(); this.dial.rotation.x = -Math.PI / 2; this.dial.position.copy(V(r.x, r.y, 0.05)); this.scene.add(this.dial);
    this.add(new THREE.ExtrudeGeometry(ring, { depth: 1.05, bevelEnabled: false, curveSegments: 60 }), P.steel, { parent: this.dial, cast: true, receive: true });
    const studs = []; for (let i = 0; i < 16; i++) { const a = open + 0.12 + (i / 15) * (Math.PI * 2 - open * 2 - 0.24); studs.push(new THREE.CylinderGeometry(0.15, 0.17, 0.2, 6).rotateX(Math.PI / 2).translate(Math.cos(a) * r.r, Math.sin(a) * r.r, 1.12)); }
    this.add(mergeGeometries(studs), this.steel, { parent: this.dial });
    for (const s of [-1, 1]) { const m = this.add(box(0.75, 0.5, 1.15), P.blood, { parent: this.dial, cast: true }); m.position.set(Math.cos(s * open) * r.r, Math.sin(s * open) * r.r, 0.55); m.rotation.z = s * open; }

    const lock = T.bumpers[0]; this.ring(lock, C.amber);
    this.add(new THREE.CylinderGeometry(lock.r * 0.86, lock.r, 0.95, 28), P.rust, { cast: true }).position.copy(V(lock.x, lock.y, 0.48));
    this.wheel = new THREE.Group(); this.wheel.position.copy(V(lock.x, lock.y, 1.25)); this.scene.add(this.wheel);
    this.add(new THREE.CylinderGeometry(lock.r * 0.95, lock.r, 0.3, 28), P.hazard, { parent: this.wheel, cast: true });
    this.add(mergeGeometries([0, 1, 2].map((i) => new THREE.CylinderGeometry(0.1, 0.1, 2.9, 8).rotateZ(Math.PI / 2).rotateY((i * Math.PI) / 3).translate(0, 0.32, 0)).concat([new THREE.TorusGeometry(1.1, 0.11, 8, 30).rotateX(Math.PI / 2).translate(0, 0.32, 0)])), this.steel, { parent: this.wheel, cast: true });

    T.targets.forEach((t, i) => {
      const face = this.lamp(t.id, C.amber, { map: capArt('7304'[i], C.bone, { seed: 60 + i }) }), m = this.add(new THREE.BoxGeometry(1.6, 1.15, 0.24), [P.rust, P.rust, this.steel, P.rust, face, face], { cast: true });
      m.position.copy(V(t.a[0], (t.a[1] + t.b[1]) / 2, 0.62)); m.rotation.y = Math.PI / 2;
    });
    for (let i = 0; i < 5; i++) this.insert(new THREE.CircleGeometry(0.42, 28), 'bolt' + i, C.amber, (i - 2) * 1.15, 6.7, 0.04, { map: capArt(String(i + 1), C.hazard, { seed: 80 + i }) });

    // Loot around the table: bars, crates and a sign.
    const gold = new THREE.MeshStandardMaterial({ color: 0xe0a52c, metalness: 0.95, roughness: 0.32 }), bars = [];
    const bar = (x, y, z, turn) => bars.push(new THREE.ExtrudeGeometry(shapeOf([[-0.62, 0], [0.62, 0], [0.45, 0.6], [-0.45, 0.6]]), { depth: 2.6, bevelEnabled: false }).translate(0, 0, -1.3).rotateY(turn).translate(x, z, -y));
    for (const [cx, cy, layers] of [[-13.2, 18, 4], [13.4, 13, 5], [-12.8, 6, 3], [13, 22, 3], [12.6, 4, 2]]) for (let k = 0; k < layers; k++) for (let i = 0; i < layers - k; i++) bar(cx + (k % 2) * 0.15, cy + (i - (layers - k - 1) / 2) * 1.35, -2 + k * 0.62, Math.PI / 2 + 0.12 * (cx > 0 ? -1 : 1));
    this.add(mergeGeometries(bars), gold, { cast: true, receive: true });
    const slab = texture(concrete().map, { repeat: 4 });
    const ground = this.add(new THREE.PlaneGeometry(160, 120), new THREE.MeshStandardMaterial({ map: slab, color: 0x8a7a68, roughness: 0.95, envMapIntensity: 0.3 }), { receive: true }); ground.rotation.x = -Math.PI / 2; ground.position.copy(V(0, 14, -2.05));
    const sign = this.add(new THREE.PlaneGeometry(6.4, 1.5), new THREE.MeshStandardMaterial({ map: plateArt('NO WITNESSES', { bg: C.hazard, stripes: true }), roughness: 0.7 })); sign.rotation.x = -Math.PI / 2; sign.position.copy(V(0, 25.75, 1.44)); sign.scale.setScalar(0.8);
    this.bolt(-9, 26, 1.5, 0.24); this.bolt(9, 26, 1.5, 0.24); this.bolt(-9, -0.4, 1.5, 0.24); this.bolt(9, -0.4, 1.5, 0.24); this.bolt(-9, 13, 1.5, 0.24); this.bolt(9, 13, 1.5, 0.24); this.buildBolts();
  }

  animate(dt) { this.dial.rotation.z = this.physics.rings[0].angle; this.wheel.rotation.y += dt * (0.4 + this.bumperRings.lock.t * 14); }
}
