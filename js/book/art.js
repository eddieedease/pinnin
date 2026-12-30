// Once Upon a Tilt: everything painted, in watercolour and gold ink.
import { canvas, texture, css, rng } from '../canvas.js';
import { COLORS as C, BOOK } from './layout.js';

const SERIF = '"Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif';
const TAU = Math.PI * 2;
const lerp = (a, b, t) => a + (b - a) * t;
const path = (g, pts, close = true) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (close) g.closePath(); };
const star = (x, y, r, k = 0.42, n = 5) => Array.from({ length: n * 2 }, (_, i) => { const a = (i / (n * 2)) * TAU - Math.PI / 2, q = i % 2 ? r * k : r; return [x + Math.cos(a) * q, y + Math.sin(a) * q]; });

// Watercolour: many thin layers of one shape, each with a slightly different edge.
function wash(g, pts, color, { layers = 14, alpha = 0.09, wobble = 0.35, q }) {
  g.fillStyle = css(color, alpha);
  for (let l = 0; l < layers; l++) {
    const p = [];
    pts.forEach((a, i) => {
      const b = pts[(i + 1) % pts.length], n = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.6));
      for (let k = 0; k < n; k++) p.push([lerp(a[0], b[0], k / n) + (q() - 0.5) * wobble, lerp(a[1], b[1], k / n) + (q() - 0.5) * wobble]);
    });
    g.beginPath();
    p.forEach((a, i) => { const b = p[(i + 1) % p.length], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (i) g.quadraticCurveTo(...a, ...m); else g.moveTo(...m); });
    g.closePath(); g.fill();
  }
}
const ring = (x, y, r, n = 18) => Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * TAU) * r, y + Math.sin((i / n) * TAU) * r]);

// Paper grain, used as bump and as a faint tint on every cut-out.
export function grainArt(tint = false) {
  const [c, g] = canvas(256, 256), q = rng(11);
  g.fillStyle = tint ? '#f4f1ea' : '#808080'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 5200; i++) {
    const v = q() > 0.5 ? 255 : tint ? 150 : 0, x = q() * 256, y = q() * 256, a = q() * TAU, l = 2 + q() * 9;
    g.strokeStyle = `rgba(${v},${v},${v},${tint ? 0.05 : 0.09})`; g.lineWidth = 0.5 + q();
    for (const [ox, oy] of [[0, 0], [256, 0], [-256, 0], [0, 256], [0, -256]]) { g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l); g.stroke(); }
  }
  return texture(c, { color: tint, repeat: 0.28 });
}

// ---- The three spreads ------------------------------------------------------
const TITLES = ['The Lantern Forest', 'The Shut Castle', 'The Paper Dragon'];

// A round tree in a few loose dabs.
function tree(g, x, y, h, w, color, a, q) {
  g.strokeStyle = css(0x5a3a50, a * 0.9); g.lineWidth = 0.13; g.beginPath(); g.moveTo(x, y + h * 0.1); g.lineTo(x, y - h * 0.5); g.stroke();
  g.fillStyle = css(color, a); g.beginPath();
  for (let i = 0; i < 7; i++) { const k = (i / 7) * TAU, r = w * (0.26 + q() * 0.12), cx = x + Math.cos(k) * w * 0.24, cy = y - h * 0.62 + Math.sin(k) * h * 0.2; g.moveTo(cx + r, cy); g.arc(cx, cy, r, 0, TAU); }
  g.fill();
}

function curl(g, x, y, sx, sy, r) {
  g.beginPath(); g.moveTo(x, y + sy * r * 2.6); g.bezierCurveTo(x, y + sy * r, x, y, x + sx * r * 0.9, y + sy * r * 0.1);
  g.bezierCurveTo(x + sx * r * 1.7, y + sy * r * 0.3, x + sx * r * 1.4, y + sy * r * 1.3, x + sx * r * 0.8, y + sy * r); g.stroke();
  g.beginPath(); g.moveTo(x + sx * r * 2.6, y); g.bezierCurveTo(x + sx * r, y, x, y, x + sx * r * 0.1, y + sy * r * 0.9); g.stroke();
}

function forest(g, q) {
  wash(g, [[0.9, 1.0], [14.5, 1.0], [14.7, 11.6], [11, 13.4], [7.7, 12.6], [4.2, 13.5], [0.7, 11.8]], 0x2f9a98, { q, layers: 16, alpha: 0.09, wobble: 0.8 });
  wash(g, [[0.9, 0.9], [14.5, 0.9], [14.6, 6.6], [7.7, 5.2], [0.8, 6.6]], 0x2a3a9a, { q, layers: 16, alpha: 0.1, wobble: 0.9 });
  wash(g, ring(7.7, 5.9, 2.7), 0xffe9b0, { q, layers: 14, alpha: 0.1, wobble: 0.15 });
  for (let i = 0; i < 26; i++) { const x = 0.8 + q() * 13.8; if (Math.abs(x - 7.7) > 2.3) tree(g, x, 5.4 + q() * 1.2, 2.2 + q() * 2, 1.5 + q(), [0x2f7fa0, 0x5b6fc0, 0x3f9a9a][i % 3], 0.42, q); }
  for (let i = 0; i < 24; i++) { const x = 0.7 + q() * 14; if (Math.abs(x - 7.7) > 2) tree(g, x, 8.4 + q() * 1.6, 2.2 + q() * 1.6, 1.5 + q(), [0x1f7a70, 0xe08a9a, 0x3f9a78, 0xeaa050][i % 4], 0.55, q); }
  // The path up the middle, and the stream under the ramp.
  wash(g, [[6.4, 13.2], [6.9, 10.4], [6.2, 8], [7.1, 5.4], [7.3, 1.1], [8.1, 1.1], [8.4, 5.2], [8.0, 8.2], [8.9, 10.4], [9.2, 13.2]], 0xfbe3b5, { q, layers: 12, alpha: 0.1, wobble: 0.3 });
  wash(g, [[11.2, 13], [12.6, 9.6], [13.2, 6], [13.0, 2.2], [14.6, 1.4], [14.7, 7], [13.8, 11], [13.0, 13.2]], C.sky, { q, layers: 12, alpha: 0.1, wobble: 0.3 });
  for (let i = 0; i < 20; i++) { const x = 1 + q() * 13.2, y = 9.8 + q() * 3; if (Math.abs(x - 7.7) < 1.7) continue; g.fillStyle = css(q() > 0.4 ? C.rose : C.cream, 0.85); g.beginPath(); g.ellipse(x, y, 0.2, 0.14, 0, Math.PI, 0); g.fill(); g.fillStyle = css(C.cream, 0.8); g.fillRect(x - 0.05, y, 0.1, 0.16); }
  for (let i = 0; i < 70; i++) { const x = 0.9 + q() * 13.6, y = 1.2 + q() * 11, r = 0.12 + q() * 0.2, f = g.createRadialGradient(x, y, 0, x, y, r); f.addColorStop(0, 'rgba(255,232,150,.95)'); f.addColorStop(1, 'rgba(255,220,120,0)'); g.fillStyle = f; g.fillRect(x - r, y - r, r * 2, r * 2); }
}

function castle(g, q) {
  wash(g, [[0.9, 0.9], [14.5, 0.9], [14.7, 12], [11, 13.4], [7.7, 12.7], [4.2, 13.4], [0.7, 11.9]], 0xffab84, { q, layers: 16, alpha: 0.085, wobble: 0.8 });
  wash(g, [[0.9, 0.9], [14.5, 0.9], [14.6, 6], [7.7, 7.6], [0.8, 6]], 0xb4509e, { q, layers: 16, alpha: 0.085, wobble: 0.9 });
  for (const [x, y, r] of [[2.4, 2.4, 0.9], [3.6, 2.7, 0.7], [12.4, 3.2, 0.9], [13.4, 2.8, 0.7]]) wash(g, ring(x, y, r), 0xfff0e2, { q, layers: 9, alpha: 0.1, wobble: 0.2 });
  for (const [y, col] of [[6.6, 0x9a6cb0], [8.2, 0x6f8f86], [10, 0x5f9a78]]) { const p = [[0.7, 13]]; for (let i = 0; i <= 14; i++) p.push([0.7 + i, y + Math.sin(i * 1.1 + y) * 0.7]); p.push([14.7, 13]); wash(g, p, col, { q, layers: 9, alpha: 0.055, wobble: 0.3 }); }
  // Cobbled road to the gate.
  wash(g, [[5.2, 13.3], [5.7, 8.6], [9.7, 8.6], [10.2, 13.3]], 0xead4c0, { q, layers: 10, alpha: 0.12, wobble: 0.2 });
  for (let r = 0; r < 9; r++) for (let k = 0; k < 7; k++) { const w = lerp(4.0, 5.0, r / 8), x = 7.7 - w / 2 + ((k + (r % 2) * 0.5) * w) / 7; g.fillStyle = css([0xc79a94, 0xb98aa0, 0xd8b09a][Math.floor(q() * 3)], 0.5); g.beginPath(); g.ellipse(x + 0.3, 8.9 + r * 0.52, 0.27, 0.2, 0, 0, TAU); g.fill(); }
  // Rose beds.
  for (let i = 0; i < 90; i++) { const left = q() > 0.5, x = left ? 0.9 + q() * 3.6 : 10.9 + q() * 3.6, y = 9.6 + q() * 3; g.fillStyle = css(0x3f7a5e, 0.5); g.beginPath(); g.ellipse(x + 0.12, y + 0.1, 0.2, 0.1, q() * 3, 0, TAU); g.fill(); g.fillStyle = css([C.red, C.rose, 0xf5a3a8][i % 3], 0.85); g.beginPath(); g.arc(x, y, 0.1 + q() * 0.07, 0, TAU); g.fill(); }
}

function dragon(g, q) {
  wash(g, [[0.9, 0.9], [14.5, 0.9], [14.7, 12], [11, 13.4], [7.7, 12.7], [4.2, 13.4], [0.7, 11.9]], 0xf08a3c, { q, layers: 16, alpha: 0.075, wobble: 0.8 });
  wash(g, [[0.9, 0.9], [14.5, 0.9], [14.6, 7.6], [7.7, 5.4], [0.8, 7.6]], 0x8e2146, { q, layers: 18, alpha: 0.085, wobble: 0.9 });
  wash(g, [[0.9, 0.9], [14.5, 0.9], [14.6, 3], [7.7, 1.8], [0.8, 3]], 0x2b1c48, { q, layers: 14, alpha: 0.08, wobble: 0.7 });
  // A paper sun with a face full of rays.
  for (let i = 0; i < 28; i++) { const a = (i / 28) * TAU, r = i % 2 ? 4.3 : 3.5; path(g, [[7.7 + Math.cos(a - 0.07) * 2.7, 7.4 + Math.sin(a - 0.07) * 2.7], [7.7 + Math.cos(a) * r, 7.4 + Math.sin(a) * r], [7.7 + Math.cos(a + 0.07) * 2.7, 7.4 + Math.sin(a + 0.07) * 2.7]]); g.fillStyle = css(C.gold, 0.6); g.fill(); }
  wash(g, ring(7.7, 7.4, 2.5), 0xffd873, { q, layers: 14, alpha: 0.1, wobble: 0.1 });
  g.strokeStyle = css(0xb0402c, 0.4); g.lineWidth = 0.05; for (const r of [2.6, 2.2, 1.2]) { g.beginPath(); g.arc(7.7, 7.4, r, 0, TAU); g.stroke(); }
  // Curling flames and the hoard.
  for (let i = 0; i < 26; i++) { const x = 0.9 + (i / 25) * 13.6, h = 1.5 + q() * 2, y = 13; if (Math.abs(x - 7.7) < 1.4) continue; g.fillStyle = css([C.red, 0xe8622f, C.gold][i % 3], 0.5); g.beginPath(); g.moveTo(x - 0.5, y); g.bezierCurveTo(x - 0.9, y - h * 0.5, x + 0.3, y - h * 0.5, x - 0.1 + q() * 0.3, y - h); g.bezierCurveTo(x + 0.6, y - h * 0.6, x + 0.7, y - h * 0.3, x + 0.5, y); g.fill(); }
  for (let i = 0; i < 90; i++) { const s = q() > 0.5 ? 1 : -1, x = 7.7 + s * (3.6 + q() * 3.3), y = 11.3 + q() * 1.7; g.fillStyle = css(C.gold, 0.95); g.beginPath(); g.ellipse(x, y, 0.18, 0.11, 0, 0, TAU); g.fill(); g.strokeStyle = css(0xa86a1c, 0.7); g.lineWidth = 0.025; g.stroke(); }
}

const PAINT = [forest, castle, dragon];
// One spread, returned as its left and right page.
const S = 92, TEXT_Y = 13.75;   // pixels per inch, and where the picture ends
export function spreadArt(n) {
  const W = BOOK.w * 2, H = BOOK.y1 - BOOK.y0, [c, g] = canvas(W * S, H * S), q = rng(401 + n * 77);
  g.scale(S, S);
  g.fillStyle = '#f6e8cb'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 260; i++) { g.fillStyle = css(i % 2 ? 0xd9b98a : 0xffffff, 0.035); g.beginPath(); g.arc(q() * W, q() * H, 0.4 + q() * 1.6, 0, TAU); g.fill(); }
  g.save(); g.beginPath(); g.rect(0.55, 0.55, W - 1.1, 13.1); g.clip(); PAINT[n](g, q); g.restore();
  // Gold frame, one per page, with a curl in each corner.
  g.strokeStyle = '#b98224';
  for (const x0 of [0.35, BOOK.w + 0.35]) {
    const w = BOOK.w - 0.7, h = H - 0.7;
    g.lineWidth = 0.07; g.strokeRect(x0, 0.35, w, h); g.lineWidth = 0.025; g.strokeRect(x0 + 0.14, 0.49, w - 0.28, h - 0.28);
    g.lineWidth = 0.05; for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) curl(g, x0 + (sx > 0 ? 0.24 : w - 0.24), 0.35 + (sy > 0 ? 0.24 : h - 0.24), sx, sy, 0.42);
  }
  // Pages curve down into the spine.
  const s = g.createLinearGradient(BOOK.w - 1.5, 0, BOOK.w + 1.5, 0); s.addColorStop(0, 'rgba(70,35,60,0)'); s.addColorStop(0.42, 'rgba(70,35,60,.13)'); s.addColorStop(0.5, 'rgba(50,20,50,.5)'); s.addColorStop(0.58, 'rgba(70,35,60,.13)'); s.addColorStop(1, 'rgba(70,35,60,0)');
  g.fillStyle = s; g.fillRect(0, 0, W, H);
  // Each page keeps a clean copy of its text area, so the story can be rewritten later.
  return [0, 1].map((k) => {
    const [p, h] = canvas(BOOK.w * S, H * S), [blank, b] = canvas(p.width, p.height - TEXT_Y * S);
    h.drawImage(c, k ? c.width - p.width : 0, 0, p.width, p.height, 0, 0, p.width, p.height);
    b.drawImage(p, 0, -TEXT_Y * S);
    return Object.assign(texture(p), { blank });
  });
}

// Write the story under the picture. `story` is the text of the left and the right page.
export function tellStory(pages, n, story) {
  const H = BOOK.y1 - BOOK.y0;
  pages.forEach((map, side) => {
    const g = map.image.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(map.blank, 0, TEXT_Y * S);
    g.setTransform(S, 0, 0, S, -side * map.image.width, 0);
    const title = TITLES[n], ink = '#3a2350';
    g.textBaseline = 'alphabetic'; g.textAlign = 'center'; g.fillStyle = ['#1f5a5c', '#8c3f6c', '#a62a35'][n]; g.font = `italic 700 0.62px ${SERIF}`;
    const words = title.split(' '), half = Math.ceil(words.length / 2); g.fillText(words.slice(0, half).join(' '), BOOK.w / 2, 14.55); g.fillText(words.slice(half).join(' '), BOOK.w * 1.5, 14.55);
    story.forEach((text, k) => {
      const x0 = 0.95 + k * BOOK.w, max = BOOK.w - 1.9; let y = 15.45, x = x0, room = max;
      g.textAlign = 'left'; g.fillStyle = ink;
      if (!k) { g.fillStyle = ['#2d8a8c', '#db6a7e', '#c93a45'][n]; g.fillRect(x0, 14.92, 1.05, 1.1); g.strokeStyle = '#b98224'; g.lineWidth = 0.05; g.strokeRect(x0, 14.92, 1.05, 1.1); g.fillStyle = '#fff3dc'; g.textAlign = 'center'; g.font = `700 1.0px ${SERIF}`; g.fillText(text[0], x0 + 0.52, 15.81); g.textAlign = 'left'; g.fillStyle = ink; text = text.slice(1); x = x0 + 1.18; room = max - 1.18; }
      g.font = `0.47px ${SERIF}`;
      let line = '', row = 0;
      const flush = () => { g.fillText(line, x, y); y += 0.6; line = ''; if (++row === 2 || k) { x = x0; room = max; } };
      for (const w of text.split(' ')) { if (g.measureText(line + w).width > room) flush(); line += w + ' '; }
      flush();
    });
    g.textAlign = 'center'; g.font = `italic 0.4px ${SERIF}`; g.fillStyle = '#8a6a3c'; g.fillText(String(n * 2 + 1), BOOK.w / 2, H - 0.62); g.fillText(String(n * 2 + 2), BOOK.w * 1.5, H - 0.62);
    map.needsUpdate = true;
  });
}

// ---- The table around the book: a night sky in blue paper and gold ink ------
export function tableArt(b) {
  const S = 62, W = b.right - b.left, H = b.top - b.bottom, [c, g] = canvas(W * S, H * S), q = rng(5);
  g.scale(S, S); g.translate(-b.left, 0);
  const Y = (y) => b.top - y, f = g.createLinearGradient(0, 0, 0, H);
  f.addColorStop(0, '#161a47'); f.addColorStop(0.3, '#2b2f78'); f.addColorStop(0.62, '#4a3f8c'); f.addColorStop(0.85, '#7d4a86'); f.addColorStop(1, '#a85a80');
  g.fillStyle = f; g.fillRect(b.left, 0, W, H);
  for (let i = 0; i < 60; i++) { g.fillStyle = css(i % 2 ? 0x8a6cc0 : 0x10143c, 0.05); g.beginPath(); g.arc(b.left + q() * W, q() * H, 1 + q() * 3, 0, TAU); g.fill(); }
  g.fillStyle = css(C.gold, 0.9);
  for (let i = 0; i < 230; i++) { const x = b.left + q() * W, y = q() * H, r = 0.03 + q() * 0.07; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
  // Constellations behind the star lanes.
  g.strokeStyle = css(C.gold, 0.6); g.lineWidth = 0.045;
  const joint = (x, y) => { g.fillStyle = css(C.gold); path(g, star(x, Y(y), 0.2, 0.4, 4)); g.fill(); };
  for (const line of [[[-8.4, 36.8], [-5.4, 38.6], [-2.9, 40], [0, 39], [2.9, 40], [5.4, 38.6], [8.6, 37]], [[-6.8, 41.8], [-2.9, 40], [-1.6, 42.8], [2.4, 42.6], [2.9, 40]], [[0, 39], [-1.2, 36.9], [1.4, 37]]]) { path(g, line.map(([x, y]) => [x, Y(y)]), false); g.stroke(); line.forEach(([x, y]) => joint(x, y)); }
  // Book cover and the stack of page edges under the open spread.
  const top = Y(BOOK.y1), h = BOOK.y1 - BOOK.y0, w = BOOK.w;
  g.shadowColor = 'rgba(8,6,30,.7)'; g.shadowBlur = 0.6 * S; g.shadowOffsetY = 0.14 * S; g.fillStyle = '#1c6476'; g.beginPath(); g.roundRect(-w - 0.5, top - 0.42, w * 2 + 1, h + 0.84, 0.25); g.fill(); g.shadowColor = 'transparent';
  g.strokeStyle = css(C.gold); g.lineWidth = 0.05; g.strokeRect(-w - 0.4, top - 0.32, w * 2 + 0.8, h + 0.64);
  for (let i = 0; i < 7; i++) { const e = 0.25 - i * 0.04; g.fillStyle = i % 2 ? '#fff3dc' : '#cdb48a'; g.fillRect(-w - e, top - e * 0.8, w * 2 + e * 2, h + e * 1.6); }
  // Paper clouds along the bottom, and a gold sunburst around the flippers.
  g.save(); g.translate(0, Y(6)); g.strokeStyle = css(C.gold, 0.32); g.lineWidth = 0.05;
  for (let i = 0; i < 48; i++) { const a = (i / 48) * TAU; g.beginPath(); g.moveTo(Math.cos(a) * 1.5, Math.sin(a) * 1.5); g.lineTo(Math.cos(a) * (i % 2 ? 6 : 4.6), Math.sin(a) * (i % 2 ? 6 : 4.6)); g.stroke(); }
  g.restore();
  g.strokeStyle = css(C.gold); g.fillStyle = css(C.gold); g.lineWidth = 0.05; g.beginPath(); g.arc(0, Y(6), 1.35, 0, TAU); g.stroke();
  // Crescent moon between the flippers.
  g.fillStyle = '#ffe2a0'; g.beginPath(); g.arc(0, Y(6), 0.95, 0.6, TAU - 0.6 + 1.2 * 0); g.arc(0.42, Y(6), 0.72, TAU - 0.85, 0.85, true); g.fill();
  const cloud = (x, y, s, a) => { g.fillStyle = `rgba(255,232,220,${a})`; g.beginPath(); for (const [dx, dy, r] of [[-1.3, 0, 0.6], [-0.5, -0.4, 0.85], [0.5, -0.25, 0.75], [1.3, 0.05, 0.55]]) { g.moveTo(x + dx * s + r * s, y + dy * s); g.arc(x + dx * s, y + dy * s, r * s, 0, TAU); } g.fill(); g.fillRect(x - 1.7 * s, y, 3.4 * s, 0.55 * s); };
  for (const [x, y, s, a] of [[-6, 11.8, 0.6, 0.12], [5.8, 11.9, 0.6, 0.12], [-1.8, 12.3, 0.8, 0.16], [2.2, 11.5, 0.9, 0.16], [-0.4, 9.8, 0.7, 0.12]]) cloud(x, Y(y), s, a);
  // The shooter lane is a gold-inked ruler.
  g.fillStyle = '#e8c88e'; g.fillRect(10.1, Y(35), 1.35, 34.7); g.strokeStyle = '#6b3b3a'; g.lineWidth = 0.045; g.fillStyle = '#6b3b3a'; g.font = `0.5px ${SERIF}`; g.textAlign = 'center';
  for (let i = 1; i < 140; i++) { const y = Y(i * 0.25); g.beginPath(); g.moveTo(10.1, y); g.lineTo(10.1 + (i % 4 ? 0.22 : 0.45), y); g.stroke(); if (!(i % 4) && i > 16) g.fillText(String(i / 4), 11.0, y + 0.17); }
  return texture(c);
}

// ---- Small pieces -----------------------------------------------------------
// Label on a card. Used for signs, the apron and the target plates.
export function cardArt(text, { w = 512, h = 142, bg = '#fff3dc', ink = '#3a2350', italic = true, frame = '#b98224', size = 0.44 } = {}) {
  const [c, g] = canvas(w, h); g.fillStyle = bg; g.fillRect(0, 0, w, h);
  if (frame) { g.strokeStyle = frame; g.lineWidth = h * 0.035; g.strokeRect(h * 0.08, h * 0.08, w - h * 0.16, h * 0.84); g.lineWidth = h * 0.012; g.strokeRect(h * 0.14, h * 0.14, w - h * 0.28, h * 0.72); }
  let s = h * size; g.textAlign = 'center'; g.textBaseline = 'middle';
  const font = () => (g.font = `${italic ? 'italic ' : ''}700 ${s}px ${SERIF}`); font();
  while (g.measureText(text).width > w * 0.86) { s *= 0.94; font(); }
  g.fillStyle = ink; g.fillText(text, w / 2, h * 0.53); return texture(c);
}

export function lanternArt() {
  const [c, g] = canvas(128, 128), f = g.createRadialGradient(64, 74, 6, 64, 64, 74);
  f.addColorStop(0, '#fff4bd'); f.addColorStop(0.4, '#ffbe4a'); f.addColorStop(1, '#d4592f'); g.fillStyle = f; g.fillRect(0, 0, 128, 128);
  g.strokeStyle = 'rgba(80,25,40,.75)'; g.lineWidth = 6; g.strokeRect(3, 3, 122, 122); g.lineWidth = 3;
  for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, 128); g.stroke(); }
  g.fillStyle = 'rgba(80,25,40,.8)'; g.beginPath(); g.arc(64, 62, 24, 0.7, TAU - 0.7); g.arc(76, 62, 17, TAU - 1.1, 1.1, true); g.fill(); return texture(c);
}

export function gateArt() {
  const [c, g] = canvas(128, 128), q = rng(3); g.fillStyle = '#7a4a34'; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 4; i++) { g.fillStyle = `rgba(${i % 2 ? '255,200,140' : '30,10,20'},.14)`; g.fillRect(i * 32, 0, 32, 128); g.fillStyle = 'rgba(30,10,20,.6)'; g.fillRect(i * 32, 0, 2, 128); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(40,15,20,.25)'; g.fillRect(i * 32 + q() * 28, q() * 100, 2, 10 + q() * 26); } }
  for (const y of [24, 92]) { g.fillStyle = '#f0b445'; g.fillRect(0, y, 128, 13); g.fillStyle = '#8a5a18'; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(16 + i * 32, y + 6.5, 4, 0, TAU); g.fill(); } }
  return texture(c);
}

export function shieldArt() {
  const [c, g] = canvas(128, 128); g.fillStyle = '#c93a45'; g.fillRect(0, 0, 64, 64); g.fillRect(64, 64, 64, 64); g.fillStyle = '#fff3dc'; g.fillRect(64, 0, 64, 64); g.fillRect(0, 64, 64, 64);
  g.fillStyle = '#f0b445'; path(g, star(64, 64, 34)); g.fill(); g.strokeStyle = '#7d4a86'; g.lineWidth = 9; g.strokeRect(4, 4, 120, 120); return texture(c);
}

// Diamond pattern for the drums.
export function drumArt() {
  const [c, g] = canvas(512, 128); g.fillStyle = '#2d3278'; g.fillRect(0, 0, 512, 128);
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#db6a7e' : '#fff3dc'; path(g, [[i * 64 + 32, 14], [i * 64 + 60, 64], [i * 64 + 32, 114], [i * 64 + 4, 64]]); g.fill(); }
  g.fillStyle = '#f0b445'; g.fillRect(0, 0, 512, 13); g.fillRect(0, 115, 512, 13); return texture(c);
}

export function starArt(face = '#ffe08a', ink = '#a8641c') {
  const [c, g] = canvas(128, 128); g.fillStyle = face; g.fillRect(0, 0, 128, 128); g.strokeStyle = ink; g.lineWidth = 4;
  path(g, star(64, 66, 40)); g.stroke(); g.fillStyle = ink; for (const x of [54, 74]) { g.beginPath(); g.arc(x, 62, 3.6, 0, TAU); g.fill(); } g.beginPath(); g.arc(64, 68, 8, 0.3, Math.PI - 0.3); g.stroke(); return texture(c);
}

export function iconArt(kind) {
  const [c, g] = canvas(128, 128); g.fillStyle = '#d9b274'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#8a5a18'; g.lineWidth = 6; g.beginPath(); g.arc(64, 64, 57, 0, TAU); g.stroke(); g.fillStyle = '#3a2350';
  if (kind === 0) { for (const [x, y, r] of [[64, 42, 22], [44, 58, 18], [84, 58, 18], [64, 62, 20]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); } g.fillRect(58, 70, 12, 38); }
  if (kind === 1) { path(g, [[28, 102], [28, 44], [38, 44], [38, 54], [48, 54], [48, 26], [58, 26], [58, 36], [70, 36], [70, 26], [80, 26], [80, 54], [90, 54], [90, 44], [100, 44], [100, 102]]); g.fill(); g.fillStyle = '#d9b274'; g.beginPath(); g.arc(64, 84, 11, Math.PI, 0); g.lineTo(75, 103); g.lineTo(53, 103); g.fill(); }
  if (kind === 2) { path(g, [[22, 34], [44, 40], [54, 28], [64, 38], [74, 28], [84, 40], [106, 34], [92, 60], [82, 84], [64, 108], [46, 84], [36, 60]]); g.fill(); g.fillStyle = '#f0b445'; for (const s of [-1, 1]) { path(g, [[64 + s * 8, 66], [64 + s * 24, 56], [64 + s * 18, 70]]); g.fill(); } }
  if (kind === 3) { g.font = `700 46px ${SERIF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('1UP', 64, 67); }
  return texture(c);
}

// Strips for the three kinds of folded ramp.
export function rampArt(kind) {
  const [c, g] = canvas(256, 256), q = rng(kind.length * 9);
  if (kind === 'river') {
    g.fillStyle = '#7fb2df'; g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 9; y++) { g.strokeStyle = ['#ffffff', '#4a86c4', '#b9dcf2'][y % 3]; g.lineWidth = 3 + (y % 3) * 2; g.beginPath(); for (let x = 0; x <= 256; x += 4) g.lineTo(x, 14 + y * 28 + Math.sin((x / 128) * TAU + y) * 6); g.stroke(); }
  } else if (kind === 'stair') {
    for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#e8909a' : '#f6bfae'; g.fillRect(i * 32, 0, 32, 256); g.fillStyle = 'rgba(90,30,70,.5)'; g.fillRect(i * 32, 0, 4, 256); }
    g.fillStyle = '#c93a45'; g.fillRect(0, 78, 256, 100); g.fillStyle = '#f0b445'; g.fillRect(0, 78, 256, 8); g.fillRect(0, 170, 256, 8); g.fillStyle = 'rgba(60,10,40,.35)'; for (let i = 0; i < 8; i++) g.fillRect(i * 32, 78, 4, 100);
  } else {
    g.fillStyle = '#a5263c'; g.fillRect(0, 0, 256, 256);
    for (let y = -1; y < 9; y++) for (let x = -1; x < 9; x++) { const cx = x * 32 + (y % 2 ? 16 : 0), cy = y * 32 + 16; g.fillStyle = ['#c93a45', '#d9503f', '#b52d42'][Math.floor(q() * 3)]; g.beginPath(); g.arc(cx, cy, 19, 0, TAU); g.fill(); g.strokeStyle = 'rgba(240,180,69,.75)'; g.lineWidth = 2.5; g.stroke(); }
  }
  const t = texture(c, { repeat: 1 }); t.repeat.set(0.25, 1 / 2.3); return t;
}

export function ribbonArt() {
  const [c, g] = canvas(256, 128); g.clearRect(0, 0, 256, 128);
  g.fillStyle = 'rgba(238,122,95,.5)'; g.fillRect(0, 10, 256, 108); g.fillStyle = 'rgba(240,180,69,1)'; g.fillRect(0, 4, 256, 9); g.fillRect(0, 115, 256, 9);
  g.fillStyle = 'rgba(255,236,200,.95)'; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(32 + i * 64, 64, i % 2 ? 6 : 12, 0, TAU); g.fill(); }
  const t = texture(c, { repeat: 1 }); t.repeat.set(0.25, 1 / 1.3); return t;
}

// Closed-book look for the sides of the cabinet.
export function edgeArt() {
  const [c, g] = canvas(256, 256), q = rng(8); g.fillStyle = '#efdcb6'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 120; i++) { g.fillStyle = `rgba(${q() > 0.5 ? '120,80,50' : '255,250,235'},${0.12 + q() * 0.25})`; g.fillRect(0, q() * 256, 256, 1 + q() * 1.6); }
  const t = texture(c, { repeat: 1 }); t.repeat.set(0.1, 0.25); return t;
}
export function clothArt() {
  const [c, g] = canvas(256, 256), q = rng(4); g.fillStyle = '#1c6476'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 256; i += 3) { g.fillStyle = `rgba(170,235,225,${0.03 + q() * 0.05})`; g.fillRect(i, 0, 1, 256); g.fillRect(0, i, 256, 1); }
  g.strokeStyle = '#f0b445'; g.lineWidth = 3; 
  // Little gold sprigs, stamped into the cover.
  for (const [x, y, d] of [[64, 64, 1], [192, 192, -1]]) { g.beginPath(); g.moveTo(x - 18 * d, y + 26); g.quadraticCurveTo(x - 4 * d, y, x + 16 * d, y - 26); g.stroke(); for (const [u, a] of [[-12, 0.4], [0, 0.5], [11, 0.6]]) for (const k of [-1, 1]) { g.beginPath(); g.ellipse(x + (u + k * 10) * d, y - u * 1.4 + k * 5, 9, 4, (k > 0 ? 0.2 : 1.2) * d + a, 0, TAU); g.stroke(); } }
   for (const [x, y] of [[192, 64], [64, 192]]) { g.beginPath(); g.arc(x, y, 5, 0, TAU); g.stroke(); }
  return texture(c, { repeat: 0.3 });
}

export function deskArt() {
  const [c, g] = canvas(1024, 1024), q = rng(21); g.fillStyle = '#6b3d3a'; g.fillRect(0, 0, 1024, 1024);
  for (let p = 0; p < 6; p++) {
    const y0 = p * 171; g.fillStyle = `rgba(${p % 2 ? '150,85,60' : '50,22,40'},${0.12 + q() * 0.1})`; g.fillRect(0, y0, 1024, 171);
    for (let i = 0; i < 46; i++) { const y = y0 + q() * 171, a = 2 + q() * 7, ph = q() * 6; g.strokeStyle = `rgba(${q() > 0.4 ? '40,14,28' : '205,130,90'},${0.1 + q() * 0.14})`; g.lineWidth = 1 + q() * 2.4; g.beginPath(); for (let x = 0; x <= 1024; x += 32) g.lineTo(x, y + Math.sin((x / 1024) * TAU + ph) * a); g.stroke(); }
    g.fillStyle = 'rgba(25,8,24,.75)'; g.fillRect(0, y0, 1024, 4);
  }
  const t = texture(c, { repeat: 1 }); t.repeat.set(3, 2); return t;
}

export function skyArt() {
  const [c, g] = canvas(1024, 512), q = rng(31), f = g.createLinearGradient(0, 0, 0, 512);
  f.addColorStop(0, '#0f1238'); f.addColorStop(0.35, '#262a6c'); f.addColorStop(0.6, '#5d4a96'); f.addColorStop(0.78, '#b8638f'); f.addColorStop(0.92, '#f2a58a'); f.addColorStop(1, '#ffd2a0'); g.fillStyle = f; g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 260; i++) { const y = q() ** 1.6 * 330; g.fillStyle = `rgba(255,240,205,${0.25 + q() * 0.7})`; g.beginPath(); g.arc(q() * 1024, y, 0.6 + q() * 1.2, 0, TAU); g.fill(); }
  return texture(c);
}

export function moonArt() {
  const [c, g] = canvas(256, 256), q = rng(6), f = g.createRadialGradient(110, 100, 20, 128, 128, 128); f.addColorStop(0, '#fffbe6'); f.addColorStop(1, '#ffdf9a'); g.fillStyle = f; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 16; i++) { g.fillStyle = 'rgba(214,160,100,.16)'; g.beginPath(); g.arc(q() * 256, q() * 256, 8 + q() * 24, 0, TAU); g.fill(); }
  // Sleeping face.
  g.strokeStyle = '#a8703a'; g.lineWidth = 5; g.lineCap = 'round'; for (const x of [92, 164]) { g.beginPath(); g.arc(x, 112, 17, 0.35, Math.PI - 0.35); g.stroke(); } g.beginPath(); g.arc(128, 150, 24, 0.5, Math.PI - 0.5); g.stroke();
  for (const x of [72, 184]) { g.fillStyle = 'rgba(240,130,120,.4)'; g.beginPath(); g.arc(x, 146, 17, 0, TAU); g.fill(); } return texture(c);
}

export function glowArt() {
  const [c, g] = canvas(64, 64), f = g.createRadialGradient(32, 32, 0, 32, 32, 32); f.addColorStop(0, 'rgba(255,255,255,1)'); f.addColorStop(0.25, 'rgba(255,255,255,.5)'); f.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = f; g.fillRect(0, 0, 64, 64); return texture(c);
}

// Points on a little torn paper tag; big ones on a gold star banner.
export function scoreArt(label, tier) {
  const h = 128, [m, k] = canvas(8, 8); k.font = `700 84px ${SERIF}`; const w = k.measureText(label).width + 92, [c, g] = canvas(w, h);
  const bg = ['#fff3dc', '#db6a7e', '#f0b445'][tier], ink = ['#3a2350', '#fff8ea', '#5a1f3c'][tier]; void m;
  g.shadowColor = 'rgba(20,8,40,.6)'; g.shadowBlur = 8; g.shadowOffsetY = 4; g.fillStyle = bg;
  path(g, [[8, 20], [w - 8, 12], [w - 26, 62], [w - 8, 112], [8, 116], [26, 66]]); g.fill(); g.shadowColor = 'transparent';
  g.strokeStyle = tier === 2 ? '#fff3dc' : '#b98224'; g.lineWidth = 3; path(g, [[22, 29], [w - 22, 22], [w - 36, 62], [w - 22, 103], [22, 107], [36, 66]]); g.stroke();
  g.font = `700 78px ${SERIF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = ink; g.fillText(label, w / 2, h * 0.53); return texture(c);
}

// Logo for the menu: gold foil capitals on night-blue shadow.
export function titleArt(text) {
  const [c, g] = canvas(1100, 330); g.font = `italic 700 260px ${SERIF}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
  g.fillStyle = g.strokeStyle = '#7d1f3f'; g.lineWidth = 26; for (let i = 12; i >= 0; i -= 2) { g.strokeText(text, 545 + i, 238 + i); }
  g.strokeStyle = '#fff3dc'; g.lineWidth = 14; g.strokeText(text, 545, 238);
  const f = g.createLinearGradient(0, 40, 0, 260); f.addColorStop(0, '#ffe9a8'); f.addColorStop(0.5, '#f0b445'); f.addColorStop(0.52, '#c9822a'); f.addColorStop(1, '#ffd77a'); g.fillStyle = f; g.fillText(text, 545, 238);
  g.fillStyle = '#ffe9a8'; for (const [x, y, r] of [[60, 80, 26], [1035, 60, 32], [1000, 285, 18], [96, 270, 16]]) { path(g, star(x, y, r, 0.36, 4)); g.fill(); } return c;
}
