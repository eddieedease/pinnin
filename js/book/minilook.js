// How The Owl's Hollow looks: the inside of an old tree at night, cut from paper and lit by fireflies.
import * as THREE from 'three';
import { V, shapeOf } from '../scene.js';
import { MiniScene } from '../mini/scene.js';
import { canvas, texture, css, rng } from '../canvas.js';
import { COLORS as C } from './layout.js';
import { cut, solid, merge, disc, leafy, leaf } from './paper.js';
import { cardArt } from './art.js';

function ringsArt() {
  const S = 60, W = 17.2, H = 25.9, [c, g] = canvas(W * S, H * S), q = rng(31); g.scale(S, S);
  const f = g.createRadialGradient(W / 2, 11, 1, W / 2, 11, 15); f.addColorStop(0, '#5b4a9c'); f.addColorStop(0.5, '#33327c'); f.addColorStop(1, '#191a4a'); g.fillStyle = f; g.fillRect(0, 0, W, H);
  // Growth rings, drawn in gold ink.
  for (let i = 0; i < 17; i++) { const r = 0.9 + i * 0.86; g.strokeStyle = css(i % 4 ? 0x8a7ad0 : C.gold, i % 4 ? 0.4 : 0.55); g.lineWidth = i % 4 ? 0.06 : 0.09; g.beginPath(); for (let k = 0; k <= 80; k++) { const a = (k / 80) * Math.PI * 2, d = r * (1 + 0.035 * Math.sin(a * 3 + i * 0.5) + 0.02 * Math.sin(a * 7 + i)); g.lineTo(W / 2 + Math.cos(a) * d, 11 + Math.sin(a) * d); } g.stroke(); }
  for (let i = 0; i < 120; i++) { const x = q() * W, y = q() * H, r = 0.05 + q() * 0.16, l = g.createRadialGradient(x, y, 0, x, y, r); l.addColorStop(0, 'rgba(255,232,150,.8)'); l.addColorStop(1, 'rgba(255,220,120,0)'); g.fillStyle = l; g.fillRect(x - r, y - r, r * 2, r * 2); }
  // The owl's crescent moon between the flippers.
  g.fillStyle = '#ffe2a0'; g.beginPath(); g.arc(W / 2, H - 7.2, 0.95, 0.6, Math.PI * 2 - 0.6); g.arc(W / 2 + 0.42, H - 7.2, 0.72, Math.PI * 2 - 0.85, 0.85, true); g.fill();
  return texture(c);
}

// Bark in long wavy strips.
function barkArt() {
  const [c, g] = canvas(256, 512), q = rng(12); g.fillStyle = '#7a5148'; g.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 46; i++) { const x = q() * 256, a = 3 + q() * 9, w = 2 + q() * 7; g.strokeStyle = i % 3 ? `rgba(66,34,44,${0.25 + q() * 0.35})` : `rgba(214,160,124,${0.18 + q() * 0.2})`; g.lineWidth = w; for (const o of [-256, 0, 256]) { g.beginPath(); for (let y = 0; y <= 512; y += 16) g.lineTo(x + o + Math.sin((y / 512) * Math.PI * 2 + i) * a + Math.sin((y / 512) * Math.PI * 6 + i * 2) * a * 0.4, y); g.stroke(); } }
  for (const [x, y] of [[70, 130], [190, 370]]) for (let r = 26; r > 4; r -= 6) { g.strokeStyle = 'rgba(66,34,44,.55)'; g.lineWidth = 3; g.beginPath(); g.ellipse(x, y, r * 0.7, r, 0, 0, 7); g.stroke(); }
  const t = texture(c, { repeat: 1 }); t.repeat.set(0.16, 0.08); return t;
}

export class HollowScene extends MiniScene {
  build() {
    this.paper = this.host.paper; this.tall = 8; const T = this.table;
    this.scene.background = new THREE.Color(0x191a4a);
    this.light(0xffe0b8, 4600, 0xaab6ff, 0x6a5a98);
    this.cabinet({ map: ringsArt(), lid: this.host.mat(0xffffff, { map: barkArt(), roughness: 0.95 }), trim: this.host.gold, flipper: this.paint.cream, cap: this.paint.coral });

    // Toadstools.
    this.caps = T.bumpers.map((b, i) => {
      this.ring(b, C.mint);
      this.add(merge([solid(new THREE.CylinderGeometry(b.r * 0.5, b.r * 0.62, 1.2, 20), C.cream, { y: 0.6 })]), this.paper, { cast: true }).position.copy(V(b.x, b.y, 0));
      const spots = [solid(new THREE.SphereGeometry(b.r * 1.12, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.72, 1), [C.coral, C.plum, C.teal][i], { tip: [0xffb79a, 0xc98ac0, 0x8fd8cc][i] })];
      for (const [a, t] of [[0.4, 0.55], [1.9, 0.75], [3.3, 0.5], [4.6, 0.8], [5.6, 0.95], [0, 0]]) spots.push(solid(new THREE.SphereGeometry(b.r * 0.19, 10, 8), C.cream, { x: Math.sin(t) * Math.cos(a) * b.r * 1.1, y: Math.cos(t) * b.r * 0.79, z: Math.sin(t) * Math.sin(a) * b.r * 1.1 }));
      const cap = this.add(merge(spots), this.paper, { cast: true, receive: true }); cap.position.copy(V(b.x, b.y, 1.1)); return { cap, id: b.id };
    });

    // Fireflies: a small body, two wings and a big glow.
    this.flies = T.sensors.map((s) => {
      const g = new THREE.Group(); this.scene.add(g);
      this.add(new THREE.SphereGeometry(0.3, 16, 12).scale(1, 0.8, 1.4), new THREE.MeshBasicMaterial({ color: 0xffe27a }), { parent: g });
      const wings = [-1, 1].map((k) => { const w = this.add(cut(leaf(0.34, 0.85), C.cream, { d: 0.03 }), this.paper, { parent: g }); w.rotation.z = k * -1; return w; });
      for (const [size, a] of [[4.6, 0.55], [2.1, 0.9]]) { const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.host.glow, color: 0xffd86a, transparent: true, opacity: a, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false })); h.scale.setScalar(size); g.add(h); }
      return { s, g, wings };
    });

    // The owl looks in over the top, and the tree's own leaves hang around the hollow.
    const owl = [cut([[-1.9, 0], [1.9, 0], [2.3, 2.4], [2.0, 4.2], [2.1, 5.4], [1.0, 4.7], [-1.0, 4.7], [-2.1, 5.4], [-2.0, 4.2], [-2.3, 2.4]], 0x8a5a4a, { tip: 0xc58d68, d: 0.25 }), cut([[-1.15, 0.2], [1.15, 0.2], [1.25, 2.4], [0, 3], [-1.25, 2.4]], C.peach, { z: 0.26, d: 0.1 })];
    for (const s of [-1, 1]) owl.push(cut(disc(0.92, 30), C.cream, { x: s * 0.9, y: 3.6, z: 0.3, d: 0.1 }));
    owl.push(cut([[-0.3, 3.3], [0.3, 3.3], [0, 2.65]], C.gold, { z: 0.44, d: 0.1 })); for (const s of [-1, 1]) owl.push(cut(shapeOf([[s * 2.3, 3], [s * 3.0, 1.2], [s * 1.6, 0.4]]), 0x6e4038, { z: 0.2, d: 0.1 }));
    this.owl = this.add(merge(owl), this.paper, { cast: true, receive: true }); this.owl.position.copy(V(0, 26.8, 1.4)); this.owl.rotation.x = -0.5; this.owl.scale.setScalar(0.85);
    this.eyes = [-1, 1].map((s) => { const m = this.add(cut(disc(0.42, 20), 0x2a1a3a, { d: 0.06 }), this.paper, { parent: this.owl }); m.position.set(s * 0.9, 3.55, 0.42); return m; });
    const q = rng(9), leaves = []; for (let i = 0; i < 70; i++) { const side = i % 2 ? 1 : -1, y = -0.5 + q() * 27, x = side * (8.9 + q() * 1.4); leaves.push(cut(leaf(0.8 + q() * 0.5, 1.6 + q()), [C.leaf, C.teal, 0xd97f96, 0xdc8a4c, 0x3f8f86][i % 5], { tip: [0xb6d98a, 0x7cc7ba, C.blossom, C.apricot, 0x8fd0b4][i % 5], d: 0.05, rz: side * (-0.6 - q() * 1.4), rx: -1.2, x, y: 1.5 + q() * 0.5, z: -y })); }
    this.add(merge(leaves), this.paper, { cast: true, receive: true });
    const ground = this.add(new THREE.PlaneGeometry(160, 120), this.host.mat(0x24265f), { receive: true }); ground.rotation.x = -Math.PI / 2; ground.position.copy(V(0, 14, -2.05));
    const coat = [[0x2a7a78, 0x8fd0b4], [C.leaf, 0xd3e8a0], [0xc9708c, 0xffd3d6], [0x5a6fae, 0xb9c6ee], [0xdc8a4c, 0xffdf9c]];
    for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1, y = 1 + (i >> 1) * 5.2; const m = this.add(merge(leafy(5 + q() * 2.5, ...coat[i % 5], { turn: i })), this.paper, { cast: true, receive: true }); m.position.copy(V(s * (13.2 + q() * 3), y, -2)); m.rotation.x = -0.25; }
    const card = this.add(new THREE.PlaneGeometry(5.4, 1.5), this.host.mat(0xffffff, { map: cardArt('Please whisper') }), { receive: true }); card.rotation.set(-Math.PI / 2, 0, 0.03); card.position.copy(V(-6.4, 1.3, 1.45)); card.scale.setScalar(0.95);
  }

  animate(dt, time) {
    const near = this.physics.balls[0];
    this.flies.forEach((f, i) => { f.g.position.lerp(V(f.s.x, f.s.y, 1.1 + Math.sin(time * 2 + i * 2) * 0.25), Math.min(1, dt * 9)); f.g.rotation.y = Math.sin(time * 0.9 + i) * 1.2; f.wings.forEach((w, k) => (w.rotation.x = Math.sin(time * 38) * 0.6 * (k ? 1 : -1))); });
    for (const { cap, id } of this.caps) { const t = this.bumperRings[id].t; cap.scale.set(1 + t * 0.14, 1 - t * 0.35, 1 + t * 0.14); }
    this.owl.rotation.z = Math.sin(time * 0.6) * 0.04;
    // The owl follows the ball.
    this.eyes.forEach((m, k) => { m.position.x = (k ? 0.9 : -0.9) + (near ? near.x / 7.5 : Math.sin(time * 0.5)) * 0.35; });
  }
}
