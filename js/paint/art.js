// Wet Paint artwork: bubble letters with drips, a street like a colouring book, and stickers on everything.
import { canvas, texture, css, rng } from '../canvas.js';
import { COLORS as C } from './layout.js';

export const FAT = '"Arial Rounded MT Bold", "Cooper Black", "Arial Black", "Helvetica Neue", Roboto, Arial, sans-serif';
const INK = css(C.ink), CHALK = css(C.chalk);
const path = (g, pts, close) => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); if (close) g.closePath(); };
const dot = (g, x, y, r, fill) => { g.fillStyle = fill; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
const mix = (hex, k) => { const to = k > 0 ? 255 : 0, f = (s) => Math.round(((hex >> s) & 255) * (1 - Math.abs(k)) + to * Math.abs(k)); return `rgb(${f(16)},${f(8)},${f(0)})`; };
const star = (g, x, y, r, rot = 0) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = rot + Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.45 : r; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); };

// Bubble letters: a shadow block, a white glow, a fat ink line, then colour with dots and a shine.
// colors holds one colour per letter; null leaves that letter as a dashed chalk outline.
export function bubble(g, text, cx, cy, size, colors, { seed = 3, drips = true, glow = true, spread = 0.86 } = {}) {
  const r = rng(seed * 97 + 5); g.save(); g.font = `900 ${size}px ${FAT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = g.lineCap = 'round';
  const wide = [...text].map((l) => g.measureText(l).width * spread + size * 0.14), all = wide.reduce((a, b) => a + b, 0); let x = cx - all / 2;
  const put = [...text].map((l, i) => { const q = { l, x: x + wide[i] / 2, y: cy + (r() - 0.5) * size * 0.13, rot: (r() - 0.5) * 0.2, k: 0.97 + r() * 0.14, color: Array.isArray(colors) ? colors[i] : colors }; x += wide[i]; return q; });
  const each = (fn) => put.forEach((q) => { g.save(); g.translate(q.x, q.y); g.rotate(q.rot); g.scale(q.k, q.k * 1.08); fn(q); g.restore(); });
  const on = (fn) => each((q) => { if (q.color !== null) fn(q); });
  each((q) => { if (q.color !== null) return; g.setLineDash([size * 0.09, size * 0.1]); g.strokeStyle = 'rgba(246,241,228,.8)'; g.lineWidth = size * 0.028; g.strokeText(q.l, 0, 0); g.setLineDash([]); });
  if (glow) on((q) => { g.strokeStyle = CHALK; g.lineWidth = size * 0.36; g.strokeText(q.l, size * 0.03, size * 0.04); });
  on((q) => { g.strokeStyle = INK; for (let k = 6; k > 0; k--) { g.lineWidth = size * 0.2; g.strokeText(q.l, k * size * 0.014, k * size * 0.016); } });
  on((q) => {
    g.strokeStyle = INK; g.lineWidth = size * 0.2; g.strokeText(q.l, 0, 0);
    const f = g.createLinearGradient(0, -size * 0.45, 0, size * 0.4); f.addColorStop(0, mix(q.color, 0.45)); f.addColorStop(0.45, css(q.color)); f.addColorStop(1, mix(q.color, -0.22));
    g.strokeStyle = f; g.lineWidth = size * 0.085; g.strokeText(q.l, 0, 0); g.fillStyle = f; g.fillText(q.l, 0, 0);
  });
  on((q) => { g.fillStyle = 'rgba(255,255,255,.92)'; const w = g.measureText(q.l).width; g.beginPath(); g.ellipse(-w * 0.27, -size * 0.3, size * 0.075, size * 0.035, -0.6, 0, 7); g.fill(); g.beginPath(); g.arc(-w * 0.36, -size * 0.2, size * 0.022, 0, 7); g.fill(); });
  if (drips) on((q) => { const w = g.measureText(q.l).width; for (let i = 0; i < 2; i++) { const dx = (r() - 0.5) * w * 0.6, len = size * (0.12 + r() * 0.24); g.strokeStyle = css(q.color); g.lineWidth = size * 0.035; g.beginPath(); g.moveTo(dx, size * 0.42); g.lineTo(dx, size * 0.42 + len); g.stroke(); dot(g, dx, size * 0.42 + len, size * 0.027, css(q.color)); } });
  g.restore(); return put;
}
// Words on a drawing whose y axis points up.
function words(g, S, s, x, y, size, color, { rot = 0, outline = null } = {}) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(1 / S, -1 / S); g.font = `900 ${size * S}px ${FAT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  if (outline) { g.strokeStyle = outline; g.lineWidth = size * S * 0.3; g.strokeText(s, 0, 0); } g.fillStyle = color; g.fillText(s, 0, 0); g.restore();
}

// ---- The street ---------------------------------------------------------------
const setup = (b, S) => { const [c, g] = canvas((b.right - b.left) * S, (b.top - b.bottom) * S); g.setTransform(S, 0, 0, -S, -b.left * S, b.top * S); g.lineCap = g.lineJoin = 'round'; return [c, g]; };

// Mister Can, the star of the street. fill colours the inside, line draws the ink.
function misterCan(g, fill, line) {
  const shape = (fn, f = fill) => { g.beginPath(); fn(); if (f) { g.fillStyle = f; g.fill(); } if (line) { g.strokeStyle = line; g.stroke(); } };
  g.save(); g.translate(0, 16.9); g.rotate(-0.05); g.scale(1.05, 1.05); g.lineWidth = 0.17;
  for (const s of [-1, 1]) {   // arms, legs and big sneakers
    for (const [w, col] of line ? [[0.62, line], [0.3, null]] : [[0.5, fill]]) { if (!col) continue; g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(s * 2.0, 0.4); g.quadraticCurveTo(s * 3.5, s > 0 ? 1.0 : -0.6, s * 3.9, s > 0 ? 2.9 : -1.7); g.stroke(); g.beginPath(); g.moveTo(s * 0.9, -3.3); g.lineTo(s * 1.05, -4.3); g.stroke(); }
    g.lineWidth = 0.17; shape(() => g.arc(s * 3.95, s > 0 ? 3.15 : -1.95, 0.62, 0, 7));
    shape(() => { g.moveTo(s * 0.4, -4.1); g.quadraticCurveTo(s * 0.5, -3.7, s * 1.2, -3.9); g.quadraticCurveTo(s * 1.8, -4.3, s * 2.9, -4.6); g.quadraticCurveTo(s * 3.2, -5.25, s * 2.6, -5.3); g.lineTo(s * 0.45, -5.3); g.closePath(); });
    if (line) { g.beginPath(); g.moveTo(s * 0.45, -4.95); g.lineTo(s * 2.95, -4.95); g.moveTo(s * 1.25, -4.1); g.lineTo(s * 1.55, -4.5); g.moveTo(s * 1.65, -4.25); g.lineTo(s * 1.95, -4.62); g.stroke(); }
  }
  shape(() => g.roundRect(-2.15, -3.4, 4.3, 6.1, 0.5)); shape(() => { g.moveTo(-2.0, 2.7); g.quadraticCurveTo(-1.9, 3.9, -0.9, 4.1); g.lineTo(0.9, 4.1); g.quadraticCurveTo(1.9, 3.9, 2.0, 2.7); g.closePath(); });
  shape(() => g.roundRect(-0.62, 4.1, 1.24, 0.85, 0.2)); if (line) { shape(() => g.arc(0, 4.62, 0.13, 0, 7), line); g.beginPath(); g.moveTo(-2.15, -2.5); g.lineTo(2.15, -2.5); g.moveTo(-2.15, 2.05); g.lineTo(2.15, 2.05); g.stroke(); }
  for (const s of [-1, 1]) { shape(() => g.ellipse(s * 0.78, 0.75, 0.68, 0.9, 0, 0, 7), CHALK); if (line) { shape(() => g.ellipse(s * 0.78 + 0.18, 0.62, 0.27, 0.4, 0, 0, 7), line); dot(g, s * 0.78 + 0.27, 0.8, 0.1, CHALK); g.beginPath(); g.moveTo(s * 0.25, 1.9 - (s > 0 ? 0 : 0.15)); g.lineTo(s * 1.35, 1.85 + (s > 0 ? 0.25 : 0)); g.lineWidth = 0.26; g.stroke(); g.lineWidth = 0.17; } }
  if (line) { shape(() => { g.moveTo(-1.25, -0.75); g.quadraticCurveTo(0.1, -0.95, 1.35, -0.5); g.quadraticCurveTo(0.9, -2.1, -0.2, -2.05); g.quadraticCurveTo(-1.1, -1.9, -1.25, -0.75); g.closePath(); }, line); g.fillStyle = CHALK; g.beginPath(); g.moveTo(-1.05, -0.87); g.quadraticCurveTo(0.1, -1.02, 1.12, -0.67); g.lineTo(0.98, -1.02); g.quadraticCurveTo(0, -1.35, -1.0, -1.15); g.closePath(); g.fill(); }
  g.restore();
}
// Doodles around him: [kind, x, y, size, turn]
const DOODLES = [['star', -6.3, 21.6, 0.95, 0.2], ['crown', 5.9, 21.3, 1.1, -0.15], ['bolt', -6.1, 16.9, 1.2, 0.1], ['cloud', 6.1, 16.5, 1.15, 0], ['drop', -5.0, 11.3, 0.55, 0], ['star', 5.1, 11.7, 0.5, 0.3], ['star', 7.4, 19.0, 0.42, 0], ['drop', -7.4, 19.2, 0.45, 0.2], ['heart', -4.6, 19.4, 0.62, 0.25], ['heart', 4.9, 18.9, 0.5, -0.3], ['ring', -3.2, 23.3, 0.5, 0], ['ring', 3.1, 23.2, 0.4, 0]];
function doodle(g, [kind, x, y, s, rot], fill, line) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); g.beginPath();
  if (kind === 'star') star(g, 0, 0, 1.1);
  if (kind === 'crown') { [[-1, -0.7], [-1.15, 0.6], [-0.5, 0.05], [0, 0.95], [0.5, 0.05], [1.15, 0.6], [1, -0.7]].forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.closePath(); }
  if (kind === 'bolt') { [[0.3, 1.3], [-0.75, -0.15], [-0.1, -0.1], [-0.35, -1.3], [0.75, 0.25], [0.1, 0.2]].forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.closePath(); }
  if (kind === 'cloud') { g.moveTo(-0.8, -0.6); g.bezierCurveTo(-1.5, -0.6, -1.5, 0.3, -0.85, 0.25); g.bezierCurveTo(-0.8, 1.0, 0.1, 1.05, 0.3, 0.5); g.bezierCurveTo(0.8, 0.85, 1.2, 0.4, 0.95, 0.1); g.bezierCurveTo(1.5, 0.0, 1.4, -0.6, 0.85, -0.6); g.closePath(); }
  if (kind === 'drop') { g.moveTo(0, 1.3); g.quadraticCurveTo(1.1, -0.1, 0.75, -0.65); g.quadraticCurveTo(0, -1.45, -0.75, -0.65); g.quadraticCurveTo(-1.1, -0.1, 0, 1.3); }
  if (kind === 'heart') { g.moveTo(0, -1); g.bezierCurveTo(-1.9, 0.4, -0.8, 1.5, 0, 0.55); g.bezierCurveTo(0.8, 1.5, 1.9, 0.4, 0, -1); }
  if (kind === 'ring') { g.arc(0, 0, 1, 0, 7); g.moveTo(0.4, 0); g.arc(0, 0, 0.4, 0, 7, true); }
  if (fill) { g.fillStyle = fill; g.fill('evenodd'); } if (line) { g.strokeStyle = line; g.lineWidth = 0.15 / s; g.stroke(); } g.restore();
}
// [label, x, y, turn, colour]
const LANES = [['LEFT LANE', -8.85, 21.5, 0.06, C.pink], ['ROOFTOPS', -4.35, 22.1, 0.2, C.orange], ['DOUGHNUTS', -1.55, 22.1, 0.04, C.yellow], ['LADDER', 1.2, 22.1, -0.04, C.violet], ['OVERPASS', 4.25, 22.1, -0.2, C.green], ['RIGHT LANE', 8.85, 21.5, -0.06, C.blue]];

export function streetArt(b) {
  const S = 56, r = rng(31), [c, g] = setup(b, S);
  g.fillStyle = '#a5a1b3'; g.fillRect(b.left, 0, 23, 45);
  // Concrete slabs, patched and cracked.
  for (let x = -10.3; x < 12; x += 3.1) for (let y = 0; y < 45; y += 3.1) { g.fillStyle = ['#b4b0c0', '#bdb9c8', '#aeaabb', '#b8b4c6'][Math.floor(r() * 4)]; g.fillRect(x + 0.05, y + 0.05, 3.0, 3.0); }
  for (let i = 0; i < 2600; i++) { g.fillStyle = r() < 0.5 ? 'rgba(40,34,60,.1)' : 'rgba(255,255,255,.14)'; const s = 0.03 + r() * 0.07; g.fillRect(-10.3 + r() * 22.2, r() * 44.4, s, s); }
  g.strokeStyle = 'rgba(50,42,70,.35)'; g.lineWidth = 0.05; for (let i = 0; i < 16; i++) { let x = -9 + r() * 18, y = 3 + r() * 38; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 1.2; y += (r() - 0.3) * 0.8; g.lineTo(x, y); } g.stroke(); }
  // The upper yard is a basketball court that has seen better days.
  g.fillStyle = '#7d78a8'; path(g, [[-7.8, 31.1], [0, 34.3], [7.8, 31.1], [8, 40], [4, 43.6], [-4, 43.6], [-8, 40]]); g.fill();
  g.strokeStyle = 'rgba(246,241,228,.8)'; g.lineWidth = 0.16; g.beginPath(); g.arc(0, 36.3, 2.3, 0, 7); g.stroke(); g.beginPath(); g.arc(0, 36.3, 5.2, 0.2, Math.PI - 0.2); g.stroke();
  // The fan of shots: one coloured strip per lane, like a poster pasted on the ground.
  const fan = [[-10, -7.9, -10, -8.4], [-6.3, -4.0, -5.5, -3.7], [-2.75, -1.15, -2.9, -1.35], [0.05, 2.65, -0.1, 2.3], [3.8, 6.1, 3.4, 5.2], [7.9, 10, 8.4, 10]];
  fan.forEach(([a, d, a2, d2], i) => { g.fillStyle = css(LANES[i][4], 0.5); path(g, [[a, 25.2], [d, 25.2], [d2, 20.9], [a2, 20.9]]); g.fill(); });
  for (const s of [-1, 1]) { g.fillStyle = css(s < 0 ? C.pink : C.blue, 0.38); g.fillRect(s < 0 ? -10 : 8.35, 9, 1.65, 11.9); }
  // White silhouettes for the drawings that wait to be coloured in.
  g.globalAlpha = 0.75; misterCan(g, '#e9e5ee', null); for (const d of DOODLES) doodle(g, d, '#e9e5ee', null); g.globalAlpha = 1;
  // Shooter lane: a crossing.
  g.fillStyle = '#5b5670'; g.fillRect(10.05, 0, 1.5, 37); g.fillStyle = CHALK; for (let y = 5; y < 36; y += 1.3) g.fillRect(10.2, y, 1.2, 0.62);
  return texture(c);
}
// Ink lines and stickers that stay on top of the paint.
export function inkArt(b) {
  const S = 56, [c, g] = setup(b, S);
  misterCan(g, null, INK); for (const d of DOODLES) doodle(g, d, null, INK);
  LANES.forEach(([t, x, y, rot, col]) => { const up = Math.abs(x) > 8, w = up ? 3.6 : 2.5; g.save(); g.translate(x, up ? 16.6 : y); g.rotate(up ? Math.PI / 2 : rot); g.fillStyle = INK; g.fillRect(-w / 2 - 0.02, -0.42, w + 0.14, 0.78); g.fillStyle = css(col); g.fillRect(-w / 2, -0.35, w, 0.7); g.restore(); words(g, S, t, x, up ? 16.6 : y, t.length > 8 && !up ? 0.35 : 0.4, INK, { rot: up ? Math.PI / 2 : rot }); });
  words(g, S, 'COLOUR ME IN', 0, 11.1, 0.42, INK, { outline: CHALK });
  return texture(c);
}

// ---- Paint splats: white with holes, tinted by the brush -----------------------
export function splatArt(seed = 1) {
  const N = 128, [c, g] = canvas(N, N), r = rng(seed * 131 + 7); g.translate(64, 64); g.fillStyle = '#fff';
  const f = g.createRadialGradient(0, 0, 20, 0, 0, 44); f.addColorStop(0, 'rgba(255,255,255,1)'); f.addColorStop(0.72, 'rgba(255,255,255,.95)'); f.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = f; g.fillRect(-64, -64, N, N);
  g.fillStyle = '#fff'; for (let i = 0; i < 26; i++) { const a = r() * 6.283, d = 34 + r() * 26; g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d, 0.8 + r() * 3.2, 0, 7); g.fill(); } return texture(c, { color: false });
}
export function blotArt() {
  const N = 256, [c, g] = canvas(N, N), r = rng(77); g.translate(128, 128); g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 50, 0, 7); g.fill();
  for (let i = 0; i < 17; i++) { const a = (i / 17) * 6.283 + r() * 0.3, d = 52 + r() * 48, w = 5 + r() * 9; g.beginPath(); g.moveTo(Math.cos(a - 0.17) * 44, Math.sin(a - 0.17) * 44); g.lineTo(Math.cos(a) * d, Math.sin(a) * d); g.lineTo(Math.cos(a + 0.17) * 44, Math.sin(a + 0.17) * 44); g.fill(); g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d, w, 0, 7); g.fill(); if (r() < 0.6) { g.beginPath(); g.arc(Math.cos(a) * (d + 18), Math.sin(a) * (d + 18), 2 + r() * 4, 0, 7); g.fill(); } }
  return texture(c, { color: false });
}

// ---- The big wall ---------------------------------------------------------------
export class WallArt {
  constructor() {
    [this.c, this.g] = canvas(2048, 860); [this.brick, this.b] = canvas(2048, 860); const g = this.b, r = rng(12);
    g.fillStyle = '#7b3d3c'; g.fillRect(0, 0, 2048, 860);
    for (let y = 0; y < 22; y++) for (let x = -1; x < 22; x++) { g.fillStyle = ['#a9564c', '#b5604f', '#9c4d49', '#ad5a55', '#bd6a55'][Math.floor(r() * 5)]; g.fillRect(x * 98 + (y % 2) * 49 + 3, y * 40 + 3, 92, 34); }
    // Older layers: a roughly rolled grey patch, and small tags nobody remembers.
    g.fillStyle = 'rgba(190,178,190,.5)'; for (let i = 0; i < 9; i++) g.fillRect(130 + i * 200 + r() * 30, 150 + r() * 50, 230, 520 + r() * 70);
    g.lineWidth = 7; g.lineCap = 'round'; for (let i = 0; i < 26; i++) { g.strokeStyle = [INK, css(C.violet, 0.7), css(C.blue, 0.6), CHALK][i % 4]; let x = r() * 1980, y = r() < 0.5 ? 30 + r() * 90 : 730 + r() * 90; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 7; k++) { const nx = x + 8 + r() * 26, ny = y + (r() - 0.5) * 60; g.quadraticCurveTo(x + r() * 40 - 10, y + (r() - 0.5) * 80, nx, ny); x = nx; } g.stroke(); }
    this.map = texture(this.c); this.draw('FRESH', Array(5).fill(null));
  }
  draw(word, letters, party = false) {
    const g = this.g; g.drawImage(this.brick, 0, 0); const r = rng(word.charCodeAt(0) * 31);
    const cols = letters.map((l) => (l ? C[l] : null));
    cols.forEach((col, i) => { if (col === null) return; g.globalAlpha = 0.5; for (let k = 0; k < 9; k++) dot(g, 230 + i * 397 + (r() - 0.5) * 330, 420 + (r() - 0.5) * 520, 30 + r() * 70, css(col)); g.globalAlpha = 1; for (let k = 0; k < 24; k++) dot(g, 230 + i * 397 + (r() - 0.5) * 440, 420 + (r() - 0.5) * 680, 3 + r() * 9, css(col)); });
    // Each letter in its own fifth of the wall, so the stencil and the letters agree.
    [...word].forEach((l, i) => bubble(g, l, 230 + i * 397, 430, 400, [cols[i]], { seed: i + 2 + word.charCodeAt(i) }));
    if (party) { for (let i = 0; i < 14; i++) { g.fillStyle = [css(C.yellow), CHALK, css(C.pink)][i % 3]; g.strokeStyle = INK; g.lineWidth = 9; star(g, 70 + i * 148 + r() * 40, i % 2 ? 90 : 780, 34 + r() * 24, r()); g.fill(); g.stroke(); } }
    this.map.needsUpdate = true;
  }
}
export function stencilArt() {
  const [c, g] = canvas(256, 256); g.translate(128, 128); g.lineCap = 'round'; for (const [w, col] of [[30, INK], [14, css(C.yellow)]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(0, 0, 84, 0, 7); g.stroke(); for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2; g.beginPath(); g.moveTo(Math.cos(a) * 50, Math.sin(a) * 50); g.lineTo(Math.cos(a) * 110, Math.sin(a) * 110); g.stroke(); } } dot(g, 0, 0, 13, INK); dot(g, 0, 0, 7, css(C.yellow)); return texture(c);
}

// ---- Bits and pieces -------------------------------------------------------------
export function brickArt() {
  const [c, g] = canvas(256, 256), r = rng(5); g.fillStyle = '#6f3a42'; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 8; y++) for (let x = -1; x < 4; x++) { g.fillStyle = ['#a9564c', '#b9634f', '#9c4d49', '#b05a55'][Math.floor(r() * 4)]; g.fillRect(x * 64 + (y % 2) * 32 + 2, y * 32 + 2, 60, 28); } return texture(c, { repeat: 0.4 });
}
export function stickerArt(label, bg, { ink = C.ink, w = 256, h = 256, tilt = 0 } = {}) {
  const [c, g] = canvas(w, h); g.fillStyle = css(bg); g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.16)'; for (let y = 0; y < h; y += 16) for (let x = (y / 16) % 2 ? 8 : 0; x < w; x += 16) { g.beginPath(); g.arc(x, y, 1 + 4 * (1 - y / h), 0, 7); g.fill(); }
  g.strokeStyle = css(ink); g.lineWidth = Math.min(w, h) * 0.06; g.strokeRect(0, 0, w, h); let s = h * 0.56; g.font = `900 ${s}px ${FAT}`; s *= Math.min(1, (w * 0.84) / g.measureText(label).width); g.font = `900 ${s}px ${FAT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.translate(w / 2, h * 0.53); g.rotate(tilt); g.fillStyle = css(ink); g.fillText(label, 0, 0); return texture(c);
}
export function iconArt(kind, bg) {
  const [c, g] = canvas(256, 256); g.fillStyle = css(bg); g.fillRect(0, 0, 256, 256); g.translate(128, 128); g.lineJoin = g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = 12; g.fillStyle = CHALK;
  if (kind === 'can') { g.beginPath(); g.roundRect(-44, -40, 88, 130, 12); g.fill(); g.stroke(); g.beginPath(); g.moveTo(-38, -44); g.quadraticCurveTo(-30, -76, -14, -78); g.lineTo(14, -78); g.quadraticCurveTo(30, -76, 38, -44); g.closePath(); g.fill(); g.stroke(); g.fillStyle = INK; g.fillRect(-14, -104, 28, 24); }
  if (kind === 'star') { star(g, 0, 8, -92); g.fill(); g.stroke(); }
  return texture(c);
}
export function rampArt(color) {
  const [c, g] = canvas(256, 256); g.fillStyle = mix(color, 0.72); g.fillRect(0, 0, 256, 256); g.fillStyle = css(color, 0.35); for (let y = 0; y < 256; y += 24) for (let x = 0; x < 256; x += 24) { g.beginPath(); g.arc(x + ((y / 24) % 2) * 12, y, 5, 0, 7); g.fill(); }
  g.lineJoin = 'round'; for (const [w, col] of [[54, INK], [32, css(color)]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(70, 52); g.lineTo(150, 128); g.lineTo(70, 204); g.stroke(); } const t = texture(c, { repeat: 1 }); t.repeat.set(0.42, 1 / 2.2); return t;
}
export function floorArt() {   // the roof the table stands on
  const N = 1024, [c, g] = canvas(N, N), r = rng(9); g.fillStyle = '#585272'; g.fillRect(0, 0, N, N); for (let i = 0; i < 5000; i++) { g.fillStyle = r() < 0.5 ? 'rgba(20,14,40,.18)' : 'rgba(255,255,255,.07)'; g.fillRect(r() * N, r() * N, 2 + r() * 5, 2 + r() * 5); } g.strokeStyle = 'rgba(24,18,42,.5)'; g.lineWidth = 5; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 256, 0); g.lineTo(i * 256, N); g.moveTo(0, i * 256); g.lineTo(N, i * 256); g.stroke(); }
  for (let i = 0; i < 16; i++) { g.globalAlpha = 0.75; const col = css([C.pink, C.yellow, C.green, C.blue, C.orange, C.violet][i % 6]), x = r() * N, y = r() * N, q = 14 + r() * 42; dot(g, x, y, q, col); for (let k = 0; k < 12; k++) { const a = r() * 7, d = q * (1 + r() * 1.2); dot(g, x + Math.cos(a) * d, y + Math.sin(a) * d, 2 + r() * 8, col); } } return texture(c, { repeat: 1 });
}
export function scoreArt(label, color) {
  const [c, g] = canvas(90 + label.length * 76, 170); g.font = `900 112px ${FAT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; const x = c.width / 2, y = 88; g.strokeStyle = CHALK; g.lineWidth = 40; g.strokeText(label, x, y); g.strokeStyle = INK; g.lineWidth = 24; g.strokeText(label, x + 2, y + 3); g.fillStyle = css(color); g.fillText(label, x, y); return texture(c);
}
export function titleArt(label) { const [c, g] = canvas(1200, 460); bubble(g, label, 590, 200, 290, [C.pink, C.orange, C.yellow, C.green, C.blue, C.violet], { seed: 4 }); return c; }
