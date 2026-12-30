// How the Night Arcade looks: a striped booth on the pier after dark, strings of bulbs and tin ducks.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { V, circle, shapeOf, sweep } from '../scene.js';
import { MiniScene } from '../mini/scene.js';
import { ROOM } from '../mini/game.js';
import { ROWS } from './mini.js';
import { canvas, texture, css } from '../canvas.js';
import { COLORS as C } from './layout.js';
import { plateArt, stripeArt } from './art.js';

function boothArt() {
  const S = 60, W = 17.2, H = 25.9, [c, g] = canvas(W * S, H * S); g.scale(S, S);
  const f = g.createLinearGradient(0, 0, 0, H); f.addColorStop(0, '#161a56'); f.addColorStop(0.55, '#3a2a86'); f.addColorStop(1, '#c23a86'); g.fillStyle = f; g.fillRect(0, 0, W, H);
  // Three painted waves, one in front of each row of ducks.
  [...ROWS].reverse().forEach((row, i) => {
    const y = H - row + 0.5, wave = (dy, fill) => { g.fillStyle = fill; g.beginPath(); g.moveTo(0, y + dy + 1.7); for (let x = 0; x <= W; x += 0.1) g.lineTo(x, y + dy - Math.abs(Math.sin((x + i * 0.9) * 1.35)) * 0.55); g.lineTo(W, y + dy + 1.7); g.fill(); };
    wave(0, css([0x2a62c4, 0x3a86d4, 0x4db4dc][i])); wave(0.4, css([0x3f83d8, 0x5aa9e2, 0x8fdcea][i])); wave(0.9, css([0x1c3f94, 0x2a62c4, 0x3a86d4][i]));
  });
  // Sunburst from the flippers, and stars above.
  g.save(); g.translate(W / 2, H - 5); g.fillStyle = 'rgba(255,197,49,.16)'; for (let i = 0; i < 18; i++) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 5.4, (i / 18) * 6.283, ((i + 0.5) / 18) * 6.283); g.fill(); } g.restore();
  for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(255,250,240,${0.3 + ((i * 37) % 60) / 100})`; g.beginPath(); g.arc((i * 7.31) % W, ((i * 3.77) % 5), 0.03 + ((i * 13) % 5) / 90, 0, 7); g.fill(); }
  g.fillStyle = '#fffaf0'; g.font = 'italic 700 1.15px "Brush Script MT", "Segoe Script", cursive'; g.textAlign = 'center'; g.fillText('Night Arcade', W / 2, H - 8.2);
  return texture(c);
}

export class ArcadeScene extends MiniScene {
  build() {
    const P = this.paint, T = this.table;
    this.scene.background = new THREE.Color(0x0e1240);
    this.light(0xffe0c0, 4300, 0xa9b4ff, 0xe23a86);
    const lid = stripeArt([C.pink, C.white, C.pink, C.white, C.pink, C.white]); lid.wrapS = lid.wrapT = THREE.RepeatWrapping; lid.repeat.set(0.16, 0.16);
    this.cabinet({ map: boothArt(), lid: this.host.mat(0xffffff, { map: lid }), trim: P.yellow, flipper: P.yellow, cap: P.white, rough: 0.5 });

    // Ducks on sticks. They tip over backwards when hit.
    const duck = [[-0.95, 0.35], [-1.15, 0.95], [-0.75, 0.8], [0.0, 0.82], [0.22, 1.15], [0.16, 1.55], [0.42, 1.92], [0.86, 1.88], [1.02, 1.6], [1.42, 1.5], [1.02, 1.3], [0.86, 1.0], [0.98, 0.62], [0.66, 0.2], [-0.5, 0.12]];
    this.ducks = this.physics.movers.map((m, i) => {
      const g = new THREE.Group(), color = [P.yellow, P.aqua, P.coral][i >> 1], add = (geo, mat, x, y, z) => { const q = this.add(geo, mat, { parent: g, cast: true }); q.position.set(x, y, z); return q; }; this.scene.add(g);
      add(new THREE.ExtrudeGeometry(shapeOf(duck), { depth: 0.3, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 }), color, 0, 0.1, -0.15);
      add(new THREE.CircleGeometry(0.36, 24), P.white, -0.08, 0.58, 0.22); add(new THREE.CircleGeometry(0.2, 20), P.pink, -0.08, 0.58, 0.24); add(new THREE.CircleGeometry(0.08, 12), P.navy, 0.58, 1.66, 0.22);
      add(new THREE.CylinderGeometry(0.85, 0.95, 0.22, 26), P.white, 0, 0.11, 0); g.scale.setScalar(1.05); return { g, m, tip: 0 };
    });
    const b = T.bumpers[0]; this.ring(b, C.yellow);
    this.add(new THREE.SphereGeometry(b.r * 0.95, 28, 16, 0, 7, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xffc531, metalness: 0.9, roughness: 0.25 }), { cast: true }).position.copy(V(b.x, b.y, 0.6));

    // Bulbs all the way round the room.
    const at = ROOM.slice(1, -1), path = new THREE.CurvePath(); for (let i = 1; i < at.length; i++) path.add(new THREE.LineCurve3(V(...at[i - 1], 1.5), V(...at[i], 1.5)));
    const spots = path.getSpacedPoints(44).map((p) => p.multiply(new THREE.Vector3(1.055, 1, 1)));
    [0, 1].forEach((k) => this.add(mergeGeometries(spots.filter((_, i) => i % 2 === k).map((p) => new THREE.SphereGeometry(0.17, 10, 8).translate(p.x, p.y, p.z))), this.lamp('bulbs' + k, 0xffd98a)));
    const sign = this.add(new THREE.PlaneGeometry(6, 1.3), this.lamp('sign', 0xffffff, { map: plateArt('DUCKS! DUCKS!', { bg: '#14296b', ink: '#ffc531' }) })); sign.position.copy(V(0, 25.9, 2.1)); sign.rotation.x = -0.8;

    // The pier: dark planks over darker water, prizes on both sides, lights in the distance.
    const [c, g] = canvas(256, 256); g.fillStyle = '#2c2458'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#352b68' : '#28204f'; g.fillRect(0, i * 32, 256, 30); }
    const wood = texture(c, { repeat: 1 }); wood.repeat.set(14, 12);
    const pier = this.add(new THREE.PlaneGeometry(150, 110), this.host.mat(0xffffff, { map: wood, roughness: 0.9, envMapIntensity: 0.2 }), { receive: true }); pier.rotation.x = -Math.PI / 2; pier.position.copy(V(0, 14, -2.05));
    const prize = (x, y, r, cols) => { const m = this.add(new THREE.SphereGeometry(r, 24, 16), this.host.mat(0xffffff, { map: stripeArt(cols) }), { cast: true, receive: true }); m.position.copy(V(x, y, r - 2)); m.rotation.set(x, y, 0.5); };
    prize(-13.4, 20, 1.9, [C.coral, C.white, C.yellow, C.white]); prize(13.6, 7, 2.1, [C.sky, C.white, C.pink, C.white]); prize(-13, 5.5, 1.5, [C.aqua, C.white]); prize(13.2, 21.5, 1.6, [C.yellow, C.coral]);
    for (const [x, y] of [[-14, 12.5], [13.8, 14.5]]) { const top = this.host.parasol(3.4, 6, [C.pink, C.white], 2); top.position.copy(V(x, y, -2)); this.scene.add(top); }
  }

  animate(dt, time) {
    for (const d of this.ducks) {
      d.tip += ((d.m.down ? 1 : 0) - d.tip) * Math.min(1, dt * 14);
      const way = Math.cos(this.physics.time * d.m.speed) * d.m.swing > 0 ? 1 : -1;
      d.g.position.copy(V(d.m.x, d.m.y, 0)); d.g.rotation.x = -0.35 - d.tip * 1.2; d.g.scale.set(1.05 * way, 1.05 * (1 - d.tip * 0.75), 1.05);
    }
    const n = Math.floor(time * 3) % 2; this.setLamp('bulbs0', !n); this.setLamp('bulbs1', !!n); this.setLamp('sign', true);
  }
}
