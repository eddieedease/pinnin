// Wet Paint artwork: a raven on wet asphalt, angular pieces on old brick, and grime over everything.
// The raven exists twice: as a faded grey underpainting, and in full colour for wherever the ball has been.
import { canvas, texture, css, rng } from '../canvas.js';
import { COLORS as C } from './layout.js';
import { weather, pixels, NA, NB, NC, smooth } from '../grunge.js';
import { piece, tag, letter } from './letters.js';

export const FAT = 'Impact, Haettenschweiler, "Franklin Gothic Heavy", "Arial Narrow Bold", sans-serif';
const INK = css(C.ink), CHALK = css(C.chalk), rgb = (c) => `rgb(${c.map(Math.round).join()})`;
const split = (hex) => [hex >> 16, (hex >> 8) & 255, hex & 255], blend = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const RAMP = [0x14b8d4, 0x2a6fd0, 0x5a35b8, 0xb01f8c, 0xe8265e, 0xff6a1f, 0xffc23d].map(split);
const ramp = (k) => { const x = Math.min(0.999, Math.max(0, k)) * (RAMP.length - 1), i = Math.floor(x); return blend(RAMP[i], RAMP[i + 1], x - i); };
const setup = (b, S) => { const [c, g] = canvas((b.right - b.left) * S, (b.top - b.bottom) * S); g.setTransform(S, 0, 0, -S, -b.left * S, b.top * S); g.lineCap = g.lineJoin = 'round'; return [c, g]; };
const path = (g, pts) => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); };
function spray(g, x, y, r, color, a = 0.5) { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, css(color, a)); q.addColorStop(0.5, css(color, a * 0.5)); q.addColorStop(1, css(color, 0)); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
function specks(g, r, x, y, rad, n, color, size = 0.05) { g.fillStyle = color; for (let i = 0; i < n; i++) { const a = r() * 6.3, d = rad * Math.sqrt(r()); g.globalAlpha = 0.25 + r() * 0.6; g.beginPath(); g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, size * (0.2 + r() * r()), 0, 7); g.fill(); } g.globalAlpha = 1; }

// ---- The raven -----------------------------------------------------------------
// A feather from its root: shadow, graded blade, barbs, shaft and one lit edge.
function feather(g, r, x, y, a, len, w, k, { dark = 0.15, curl = 0.08 } = {}) {
  const col = ramp(k), tip = blend(ramp(k + 0.13), [255, 240, 215], 0.16), root = blend(col, [9, 8, 18], 1 - dark), shape = (grow = 0) => { g.beginPath(); g.moveTo(0, -w * 0.12 - grow); g.bezierCurveTo(len * 0.3, -w * 0.62 - grow, len * 0.78, -w * 0.55 - grow, len + grow, len * curl); g.bezierCurveTo(len * 0.9, w * 0.5 + grow, len * 0.4, w * 0.62 + grow, 0, w * 0.14 + grow); g.closePath(); };
  g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = 'rgba(6,5,12,.55)'; g.save(); g.translate(0.07, -0.11); shape(0.09); g.fill(); g.restore(); g.fillStyle = '#08070e'; shape(0.045); g.fill();
  const f = g.createLinearGradient(0, 0, len, 0); f.addColorStop(0, rgb(root)); f.addColorStop(0.4, rgb(blend(col, [9, 8, 18], 0.45))); f.addColorStop(0.78, rgb(col)); f.addColorStop(1, rgb(tip)); g.fillStyle = f; shape(); g.fill(); g.save(); g.clip();
  const s = g.createLinearGradient(0, -w * 0.5, 0, w * 0.5); s.addColorStop(0, 'rgba(5,4,14,.7)'); s.addColorStop(0.47, 'rgba(5,4,14,.15)'); s.addColorStop(0.5, 'rgba(255,255,255,0)'); s.addColorStop(1, 'rgba(255,236,210,.28)'); g.fillStyle = s; g.fillRect(0, -w, len * 1.1, w * 2);
  g.lineWidth = 0.022; for (let i = 0.12; i < 1; i += 0.16 / len) { g.strokeStyle = r() < 0.5 ? 'rgba(8,6,16,.4)' : 'rgba(255,240,220,.14)'; for (const q of [-1, 1]) { g.beginPath(); g.moveTo(i * len, curl * len * i * i * 0.8); g.lineTo(i * len + w * 0.5, q * w * 0.65); g.stroke(); } }
  for (let i = 0; i < 2; i++) { const p = 0.35 + r() * 0.5; g.fillStyle = 'rgba(8,6,16,.75)'; path(g, [[p * len, w * 0.1], [p * len + 0.34 * w, w * 0.8], [p * len + 0.16 * w, w * 0.8]]); g.fill(); }
  g.restore(); g.strokeStyle = 'rgba(255,238,214,.55)'; g.lineWidth = 0.035; g.beginPath(); g.moveTo(len * 0.1, 0); g.quadraticCurveTo(len * 0.6, 0.01, len * 0.96, len * curl); g.stroke();
  g.strokeStyle = rgb(blend(tip, [255, 255, 255], 0.35)); g.globalAlpha = 0.8; g.lineWidth = 0.045; g.beginPath(); g.moveTo(len * 0.35, w * 0.5); g.bezierCurveTo(len * 0.6, w * 0.52, len * 0.88, w * 0.42, len * 0.99, len * curl); g.stroke(); g.restore();
}
function wing(g, r, s) {
  g.save(); g.scale(s, 1); const S = [1.1, 16.6], E = [3.0, 18.4], W = [4.7, 20.2], rad = Math.PI / 180, mix2 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  for (let i = 0; i < 9; i++) { const k = i / 8, p = mix2([W[0] + 0.25, W[1] + 0.35], [W[0] - 0.5, W[1] - 0.5], k); feather(g, r, ...p, (78 - k * 96) * rad, 3.9 - Math.abs(k - 0.4) * 1.1, 0.95, 0.94 - k * 0.3); }
  for (let i = 0; i < 9; i++) { const k = i / 8, p = mix2([W[0] - 0.5, W[1] - 0.6], S, k); feather(g, r, ...p, (-22 - k * 58) * rad, 4.3 - k * 0.7, 1.0, 0.62 - k * 0.34); }
  for (let i = 0; i < 11; i++) { const k = i / 10, p = k < 0.5 ? mix2([W[0] + 0.2, W[1] + 0.3], E, k * 2) : mix2(E, [S[0], S[1] + 0.3], k * 2 - 1); feather(g, r, ...p, (46 - k * 118) * rad, 2.25, 0.8, 0.78 - k * 0.42, { dark: 0.25 }); }
  for (let i = 0; i < 13; i++) { const k = i / 12, p = k < 0.5 ? mix2([W[0] + 0.15, W[1] + 0.5], [E[0], E[1] + 0.3], k * 2) : mix2([E[0], E[1] + 0.3], [S[0] - 0.2, S[1] + 0.8], k * 2 - 1); feather(g, r, ...p, (30 - k * 105) * rad, 1.25, 0.62, 0.56 - k * 0.42, { dark: 0.3 }); }
  g.restore();
}
function raven(g) {
  const r = rng(23), rad = Math.PI / 180;
  // Torn moon behind the bird, with a halftone edge and drips.
  spray(g, 0, 17.6, 9, 0xe8265e, 0.5); spray(g, -5, 12, 6, 0x5a35b8, 0.55); spray(g, 5.5, 12.5, 6, 0x14b8d4, 0.42); const m = g.createLinearGradient(0, 23, 0, 11.5); m.addColorStop(0, '#ffb53a'); m.addColorStop(0.45, '#f2521e'); m.addColorStop(1, '#8c1440'); g.fillStyle = m; g.beginPath(); g.arc(0, 17.6, 5.5, 0, 7); g.fill();
  g.fillStyle = 'rgba(20,6,20,.8)'; for (let y = 11.8; y < 23.4; y += 0.27) for (let x = -5.6 + ((y / 0.27) & 1) * 0.135; x < 5.6; x += 0.27) { const d = Math.hypot(x, y - 17.6), q = 0.13 * smooth(3.4, 5.6, d) + 0.08 * smooth(17, 12, y); if (d < 5.45 && q > 0.02) { g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); } }
  g.strokeStyle = '#8c1440'; for (let i = 0; i < 13; i++) { const x = -4.3 + r() * 8.6, y = 17.6 - Math.sqrt(30.2 - x * x); g.lineWidth = 0.06 + r() * 0.1; g.beginPath(); g.moveTo(x, y + 0.2); g.lineTo(x, y - 0.4 - r() * 1.8); g.stroke(); }
  // Hard shards: sprayed along a straight edge.
  for (const [pts, a, b] of [[[[-8.6, 10], [-3.2, 12.4], [-7.6, 14.6]], 0x14b8d4, 0x0d2440], [[[8.8, 9.6], [2.8, 11.6], [7.9, 14.9]], 0xe8265e, 0x2c0c34], [[[-8.8, 24.4], [-6.4, 18.6], [-8.9, 17.4]], 0xff6a1f, 0x4a0f32], [[[8.9, 24.2], [6.6, 18.4], [9, 16.8]], 0x2a6fd0, 0x180f3a]]) { const q = g.createLinearGradient(...pts[0], ...pts[1]); q.addColorStop(0, css(b)); q.addColorStop(1, css(a)); g.fillStyle = q; path(g, pts); g.fill(); g.strokeStyle = 'rgba(8,7,14,.9)'; g.lineWidth = 0.1; g.stroke(); }
  // Tail, wings, then the body on top.
  for (const i of [-4, 4, -3, 3, -2, 2, -1, 1, 0]) feather(g, r, i * 0.17, 13.2, (-90 + i * 9) * rad, 4.6 - Math.abs(i) * 0.28, 0.95, 0.12 + Math.abs(i) * 0.07);
  wing(g, r, -1); wing(g, r, 1);
  for (let row = 0; row < 9; row++) { const y = 12.9 + row * 0.56, half = 1.25 * Math.sin(((row + 2.1) / 11.5) * Math.PI), n = 5 + (row & 1); for (let i = 0; i < n; i++) { const u = (i / (n - 1)) * 2 - 1; feather(g, r, u * half, y, (-90 + u * 26) * rad, 1.15, 0.72, 0.06 + row * 0.025 + Math.abs(u) * 0.2, { dark: 0.3 }); } }
  // Head in profile, beak open, one burning eye.
  g.save(); g.translate(0.1, 18.9); for (let i = 0; i < 11; i++) feather(g, r, -0.55 + (i % 4) * 0.34, -0.9 + Math.floor(i / 4) * 0.3, (-112 + (i % 4) * 16) * rad, 1.15, 0.5, 0.1 + (i % 4) * 0.05, { dark: 0.3 });
  const beak = (pts, a, b) => { const q = g.createLinearGradient(0.6, 0.8, 2.4, -0.4); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.beginPath(); g.moveTo(...pts[0]); for (let i = 1; i < pts.length; i += 2) g.quadraticCurveTo(...pts[i], ...pts[i + 1]); g.closePath(); g.fill(); g.strokeStyle = '#08070e'; g.lineWidth = 0.09; g.stroke(); };
  beak([[0.5, 0.12], [1.5, 0.05], [2.25, -0.5], [1.5, -0.62], [0.55, -0.5]], '#3a3550', '#0f0d1c'); g.fillStyle = '#b01f3c'; path(g, [[0.6, 0.16], [1.9, 0.02], [0.7, -0.2]]); g.fill();
  g.beginPath(); g.moveTo(-1.15, -0.6); g.bezierCurveTo(-1.45, 0.5, -0.85, 1.32, 0.05, 1.34); g.bezierCurveTo(0.65, 1.34, 0.98, 1.0, 1.02, 0.62); g.lineTo(0.72, -0.1); g.bezierCurveTo(0.5, -0.7, 0.3, -1.0, 0, -1.1); g.closePath(); const h = g.createLinearGradient(-1.1, -0.8, 0.9, 1.2); h.addColorStop(0, '#0c0a1a'); h.addColorStop(0.55, '#1d2a66'); h.addColorStop(1, '#14b8d4'); g.fillStyle = h; g.fill(); g.strokeStyle = '#08070e'; g.lineWidth = 0.08; g.stroke();
  for (let i = 0; i < 26; i++) { const a = 1.0 + r() * 2.2, d = 0.3 + r() * 0.85; g.strokeStyle = r() < 0.4 ? 'rgba(150,235,255,.7)' : 'rgba(8,7,16,.7)'; g.lineWidth = 0.035; const x = Math.cos(a) * d - 0.1, y = Math.sin(a) * d * 0.95 + 0.1; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 0.34, y - 0.16); g.stroke(); }
  beak([[0.58, 0.9], [1.5, 1.05], [2.45, 0.62], [2.72, 0.35], [2.62, -0.12], [2.1, 0.22], [0.66, 0.18]], '#8a86a6', '#1a1730'); g.strokeStyle = 'rgba(255,240,220,.75)'; g.lineWidth = 0.05; g.beginPath(); g.moveTo(0.8, 0.86); g.quadraticCurveTo(1.6, 0.94, 2.35, 0.55); g.stroke(); g.fillStyle = '#08070e'; g.beginPath(); g.ellipse(1.05, 0.62, 0.14, 0.05, -0.15, 0, 7); g.fill();
  spray(g, 0.3, 0.62, 0.75, 0xff6a1f, 0.85); g.fillStyle = '#08070e'; g.beginPath(); g.ellipse(0.3, 0.62, 0.3, 0.23, -0.15, 0, 7); g.fill(); g.fillStyle = '#ffc23d'; g.beginPath(); g.arc(0.32, 0.61, 0.17, 0, 7); g.fill(); g.fillStyle = '#08070e'; g.beginPath(); g.arc(0.35, 0.61, 0.085, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(0.29, 0.68, 0.035, 0, 7); g.fill(); g.strokeStyle = '#08070e'; g.lineWidth = 0.1; g.beginPath(); g.moveTo(-0.1, 0.92); g.lineTo(0.68, 0.74); g.stroke(); g.restore();
  // Overspray and a signature.
  for (const [x, y, c] of [[-6.5, 21.5, '#ffb53a'], [6.5, 21.6, '#ff6a1f'], [-6, 12.5, '#7fe6f5'], [6.3, 12, '#ff5c8f'], [0, 10.6, '#7fe6f5']]) specks(g, r, x, y, 2.8, 150, c, 0.09);
}

// Wet asphalt with a history: patches, cracks, a manhole, worn road paint and old tags.
function asphalt(g, b, S) {
  const r = rng(31); g.fillStyle = '#2f2e38'; g.fillRect(b.left, 0, 23, 45);
  for (let i = 0; i < 9; i++) { g.fillStyle = ['rgba(20,19,27,.5)', 'rgba(74,72,86,.3)'][i & 1]; g.save(); g.translate(-9 + r() * 18, 2 + r() * 40); g.rotate((r() - 0.5) * 0.3); g.fillRect(-2, -1.5, 3 + r() * 4, 2 + r() * 4); g.restore(); }
  for (let i = 0; i < 9000; i++) { g.fillStyle = r() < 0.55 ? 'rgba(8,7,13,.45)' : 'rgba(190,188,210,.2)'; const s = 0.02 + r() * 0.06; g.fillRect(b.left + r() * 22.5, r() * 44.5, s, s); }
  g.strokeStyle = 'rgba(8,7,12,.85)'; for (let i = 0; i < 20; i++) { let x = -9 + r() * 18, y = 2 + r() * 40, a = r() * 6.3; g.lineWidth = 0.03 + r() * 0.05; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 8; k++) { a += (r() - 0.5) * 1.3; x += Math.cos(a) * 0.55; y += Math.sin(a) * 0.55; g.lineTo(x, y); } g.stroke(); }
  // The upper yard: a court with a worn key, and sun-bleached lines.
  g.save(); path(g, [[-7.8, 31.1], [0, 34.3], [7.8, 31.1], [8, 40], [4, 43.6], [-4, 43.6], [-8, 40]]); g.clip(); g.fillStyle = '#3a2440'; g.fillRect(-9, 30, 18, 14); spray(g, -3, 38, 6, 0xb01f8c, 0.45); spray(g, 4, 35, 6, 0x14b8d4, 0.3); g.strokeStyle = 'rgba(217,210,192,.5)'; g.lineWidth = 0.16; for (const rad of [2.3, 5.2]) { g.beginPath(); g.arc(0, 36.3, rad, 0, 7); g.stroke(); } g.restore();
  g.fillStyle = '#201f28'; g.fillRect(10.05, 0, 1.6, 37); g.fillStyle = 'rgba(217,210,192,.72)'; for (let y = 5; y < 36; y += 1.5) { path(g, [[10.2, y], [11.4, y + 0.5], [11.4, y + 1.05], [10.2, y + 0.55]]); g.fill(); }
  flip(g, S, (q, px) => { tag(q, 'GHOST', px(-6.3), -px(40.2), px(0.62), css(0x14b8d4, 0.8), { seed: 3 }); tag(q, 'BONE', px(5.1), -px(31.9), px(0.5), css(0xd9d2c0, 0.7), { seed: 5, rot: 0.12 }); tag(q, 'RIOT', px(0), -px(31.2), px(0.5), css(0xe8265e, 0.8), { seed: 8 }); tag(q, 'NOIR', px(5.5), -px(38.3), px(0.6), css(0xff6a1f, 0.75), { seed: 9 }); tag(q, 'MINT', px(-0.4), -px(6.6), px(0.42), css(0xd9d2c0, 0.4), { seed: 12 }); });
}
// Run something in pixels with y pointing down, for text on a drawing whose y axis points up.
function flip(g, S, fn) { g.save(); g.scale(1 / S, -1 / S); fn(g, (v) => v * S); g.restore(); }
const SIZE = 60;

// [full colour, faded]: the same picture for what is painted and for what is not.
export function streetArt(b) {
  const S = SIZE, [full, g] = setup(b, S), [dull, d] = canvas(full.width, full.height), box = [(-8.35 - b.left) * S, (b.top - 24.9) * S, 16.7 * S, 16.6 * S];
  asphalt(g, b, S); weather(g, full.width, full.height, { grime: 0.5, chips: 0, scratches: 160, scale: 1.2 }); d.drawImage(full, 0, 0);
  // Ragged roller edge around the mural.
  const [art, a] = setup(b, S), r = rng(9); a.fillStyle = '#17122c'; a.fillRect(-9.6, 8.4, 19.2, 16.6); raven(a);
  a.setTransform(1, 0, 0, 1, 0, 0); weather(a, art.width, art.height, { grime: 0.22, chips: 0.35, scratches: 130, scale: 1.1 });
  const [mask, m] = setup(b, S); m.fillStyle = '#fff'; for (let i = 0; i < 46; i++) { const x = -9.5 + (i / 46) * 19; m.fillRect(x, 8.7 + r() * 0.9, 0.45, 15.2 + r() * 0.7); } specks(m, r, 0, 16.5, 10.5, 1500, '#fff', 0.09);
  a.globalCompositeOperation = 'destination-in'; a.drawImage(mask, 0, 0); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(art, 0, 0);
  // Faded: no colour, little contrast, like an old poster on the ground.
  a.globalCompositeOperation = 'source-atop'; a.globalCompositeOperation = 'saturation'; a.fillStyle = '#808080'; a.fillRect(...box); a.fillRect(0, 0, art.width, art.height); a.globalCompositeOperation = 'destination-in'; a.drawImage(mask, 0, 0); d.globalAlpha = 0.62; d.drawImage(art, 0, 0); d.globalAlpha = 1;
  return [texture(full), texture(dull)];
}

const LANES = [['LEFT LANE', -8.85, 16.4, Math.PI / 2, C.pink], ['ROOFTOPS', -4.45, 24.5, 0.18, C.orange], ['DOUGHNUTS', -1.75, 24.75, 0, C.yellow], ['LADDER', 1.25, 24.75, 0, C.chalk], ['OVERPASS', 4.4, 24.5, -0.18, C.green], ['RIGHT LANE', 8.85, 16.4, Math.PI / 2, C.blue]];
// Stencils that stay readable on top of the paint.
export function inkArt(b) {
  const S = SIZE, [c, g] = setup(b, S), r = rng(44);
  flip(g, S, (q, px) => { q.textAlign = 'center'; q.textBaseline = 'middle'; for (const [t, x, y, rot, col] of LANES) { const size = px(rot > 1 ? 0.8 : 0.5); q.save(); q.translate(px(x), -px(y)); q.rotate(-rot); q.font = `400 ${size}px ${FAT}`; q.shadowColor = INK; q.shadowBlur = size * 0.3; q.strokeStyle = INK; q.lineWidth = size * 0.2; q.strokeText(t, 0, 0); q.shadowColor = css(col, 0.7); q.fillStyle = css(col); q.fillText(t, 0, 0); q.shadowBlur = 0; q.restore(); } });
  for (const [, x, y, , col] of LANES) specks(g, r, x, y, 1.1, 30, css(col), 0.05); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop'; weather(g, c.width, c.height, { grime: 0, chips: 0.5, scratches: 0, scale: 0.5 }); g.restore();
  return texture(c);
}

// ---- Paint the ball leaves: soft spray with a grainy edge ------------------------
export function splatArt(seed = 1) {
  const c = canvas(128, 128)[0], g = c.getContext('2d'), im = g.createImageData(128, 128), r = rng(seed * 131 + 7);
  for (let i = 0; i < 128 * 128; i++) { const d = Math.hypot((i % 128) - 64, (i >> 7) - 64) / 64, a = smooth(0.98, 0.42, d); im.data.set([255, 255, 255, 255 * Math.min(1, a * (0.72 + 0.56 * r()) + (r() < 0.05 * smooth(1, 0.6, d) ? 0.5 : 0))], i * 4); } g.putImageData(im, 0, 0); return texture(c, { color: false });
}
export function blotArt() {
  const N = 256, [c, g] = canvas(N, N), r = rng(77); g.translate(128, 128); const f = g.createRadialGradient(0, 0, 20, 0, 0, 84); f.addColorStop(0, '#fff'); f.addColorStop(0.55, 'rgba(255,255,255,.9)'); f.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = f; g.fillRect(-128, -128, N, N);
  g.fillStyle = '#fff'; for (let i = 0; i < 260; i++) { const a = r() * 6.3, d = 50 + r() * r() * 74; g.globalAlpha = 0.5 + r() * 0.5; g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d, 0.6 + r() * r() * 5, 0, 7); g.fill(); } return texture(c, { color: false });
}

// ---- The big wall ---------------------------------------------------------------
const MATE = { pink: C.violet, orange: 0xb5123f, yellow: C.orange, green: 0x0c6a72, blue: 0x2a3fb0 };
function bricks(g, W, H, bw, bh, seed) {
  const r = rng(seed); g.fillStyle = '#1f1719'; g.fillRect(0, 0, W, H); for (let y = 0; y * bh < H; y++) for (let x = -1; x * bw < W; x++) { const v = 0.7 + r() * 0.45, t = r() < 0.12 ? [70, 52, 56] : [112, 56, 46]; g.fillStyle = rgb(t.map((q) => q * v)); g.fillRect(x * bw + (y % 2) * bw * 0.5 + 2, y * bh + 2, bw - 4, bh - 4); }
}
export class WallArt {
  constructor() {
    [this.c, this.g] = canvas(2048, 860); [this.brick, this.b] = canvas(2048, 860); const g = this.b, r = rng(12); bricks(g, 2048, 860, 86, 34, 12);
    // Years of work nobody signed: buffed patches, half-gone pieces and tags.
    g.globalAlpha = 0.5; for (let i = 0; i < 7; i++) { g.fillStyle = ['#5d5a62', '#4b4652', '#6b625f'][i % 3]; g.fillRect(40 + i * 290 + r() * 60, 90 + r() * 140, 280 + r() * 70, 430 + r() * 150); } g.globalAlpha = 0.16; piece(g, 'RIOT', 480, 330, 330, [0x5a7f8c, 0x7a5a80], { seed: 6, second: 0x38304a, drips: 0, glow: null }); piece(g, 'BONE', 1560, 520, 330, [0x8c6a4a, 0x6f4a5a], { seed: 7, second: 0x30283a, drips: 0, glow: null }); g.globalAlpha = 1;
    [['GHOST', 180, 80, 44, 0xd9d2c0], ['MINT', 620, 770, 54, 0x14b8d4], ['RATS', 1010, 70, 46, 0xe8265e], ['NOIR', 1420, 795, 44, 0xd9d2c0], ['DUST', 1830, 110, 56, 0xff6a1f], ['ACE', 160, 760, 50, 0x0d0b12], ['KNOX', 1880, 750, 44, 0xd9d2c0]].forEach(([t, x, y, s, col], i) => tag(g, t, x, y, s, css(col, 0.9), { seed: i + 2, rot: (r() - 0.5) * 0.3 }));
    weather(g, 2048, 860, { grime: 0.75, chips: 0.25, scratches: 40, scale: 1.6 }); this.map = texture(this.c); this.draw('REBEL', Array(5).fill(null));
  }
  draw(word, letters, party = false) {
    const g = this.g, r = rng(word.charCodeAt(0) * 31); g.globalAlpha = 1; g.drawImage(this.brick, 0, 0); const at = (i) => 230 + i * 397;
    // Letters that are up get a shared background of fog and shards.
    letters.forEach((id, i) => { if (!id) return; const x = at(i); for (let k = 0; k < 4; k++) spray(g, x + (r() - 0.5) * 300, 430 + (r() - 0.5) * 380, 200 + r() * 130, k & 1 ? MATE[id] : C[id], 0.5); g.fillStyle = css(MATE[id], 0.85); g.strokeStyle = INK; g.lineWidth = 8; for (let k = 0; k < 2; k++) { const y = 130 + r() * 560, s = k ? 1 : -1; path(g, [[x + s * 60, y], [x + s * 240, y - 60 - r() * 90], [x + s * 190, y + 50]]); g.fill(); g.stroke(); } });
    // Sketches first, so a finished letter covers the lines of its neighbours.
    for (const done of [false, true]) [...word].forEach((l, i) => !!letters[i] === done && letter(g, l, at(i), 368, 335, letters[i] ? C[letters[i]] : null, { seed: i * 3 + l.charCodeAt(0), second: letters[i] ? MATE[letters[i]] : null, rot: ((i % 2) - 0.5) * 0.07, drips: 3, arrows: i === 0 ? -1 : i === 4 ? 1 : 0 }));
    if (party) { for (let i = 0; i < 9; i++) tag(g, ['CREW', 'ALL', 'NIGHT', 'KINGS', 'ONE'][i % 5], 120 + i * 228, i & 1 ? 84 : 800, 40, [css(C.yellow), CHALK, css(C.blue)][i % 3], { seed: i + 30, drips: 1 }); }
    this.map.needsUpdate = true;
  }
}
export function stencilArt() {
  const [c, g] = canvas(256, 256); g.translate(128, 128); for (const [w, col] of [[22, INK], [8, CHALK]]) { g.strokeStyle = col; g.lineWidth = w; for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2; g.beginPath(); g.arc(0, 0, 88, a + 0.22, a + 1.35); g.stroke(); g.beginPath(); g.moveTo(Math.cos(a) * 34, Math.sin(a) * 34); g.lineTo(Math.cos(a) * 112, Math.sin(a) * 112); g.stroke(); } } g.fillStyle = css(C.orange); g.beginPath(); g.arc(0, 0, 9, 0, 7); g.fill(); return texture(c);
}

// ---- Bits and pieces -------------------------------------------------------------
export function brickArt() { const [c, g] = canvas(512, 512); bricks(g, 512, 512, 128, 64, 5); weather(g, 512, 512, { grime: 0.6, chips: 0.2, scratches: 10 }); return texture(c, { repeat: 0.22 }); }
// A wheat-pasted sheet or metal plate with stencil type.
export function stickerArt(label, bg, { ink = C.ink, w = 256, h = 256, tilt = 0 } = {}) {
  const [c, g] = canvas(w, h); g.fillStyle = css(bg); g.fillRect(0, 0, w, h); g.strokeStyle = css(ink, 0.85); g.lineWidth = Math.min(w, h) * 0.04; g.strokeRect(g.lineWidth, g.lineWidth, w - g.lineWidth * 2, h - g.lineWidth * 2);
  let s = h * 0.74; g.font = `400 ${s}px ${FAT}`; s *= Math.min(1, (w * 0.84) / g.measureText(label).width); g.font = `400 ${s}px ${FAT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.save(); g.translate(w / 2, h * 0.53); g.rotate(tilt); g.fillStyle = css(ink); g.fillText(label, 0, 0); g.restore(); weather(g, w, h, { grime: 0.55, chips: 0.6, scratches: 16, scale: 0.6, seed: label.length + 4 }); return texture(c);
}
export function iconArt(kind, bg) {
  const [c, g] = canvas(256, 256); g.fillStyle = css(bg); g.fillRect(0, 0, 256, 256); g.save(); g.translate(128, 128); g.fillStyle = INK;
  if (kind === 'can') { g.fillRect(-42, -34, 84, 126); g.beginPath(); g.moveTo(-42, -42); g.quadraticCurveTo(-34, -72, -16, -76); g.lineTo(16, -76); g.quadraticCurveTo(34, -72, 42, -42); g.fill(); g.fillRect(-13, -104, 26, 22); g.fillStyle = css(bg); g.fillRect(-42, 2, 84, 44); }
  if (kind === 'tag') letter(g, 'R', 0, 0, 150, C.chalk, { fog: false, drips: 2 });
  g.restore(); weather(g, 256, 256, { grime: 0.4, chips: 0.5, scratches: 10, scale: 0.5 }); return texture(c);
}
export function rampArt(color) {   // galvanised sheet with a sprayed arrow, for the direction of travel
  const [c, g] = canvas(256, 256); g.fillStyle = '#4b4a55'; g.fillRect(0, 0, 256, 256); g.fillStyle = 'rgba(200,200,220,.1)'; for (let y = 0; y < 256; y += 32) for (let x = 0; x < 256; x += 32) { g.save(); g.translate(x + 16, y + 16); g.rotate((x + y) % 64 ? 0.8 : -0.8); g.fillRect(-9, -2, 18, 4); g.restore(); }
  g.lineJoin = 'miter'; for (const [w, a] of [[52, 0.16], [40, 0.25], [26, 0.95]]) { g.strokeStyle = css(color, a); g.lineWidth = w; g.beginPath(); g.moveTo(78, 46); g.lineTo(150, 128); g.lineTo(78, 210); g.stroke(); } weather(g, 256, 256, { grime: 0.45, chips: 0.35, scratches: 12, scale: 0.7 }); const t = texture(c, { repeat: 1 }); t.repeat.set(0.42, 1 / 2.2); return t;
}
// Alley floor: wet in places, so it needs a roughness map too.
export function floorArt() {
  const map = pixels((i) => { const n = NA[i], f = NC[i], wet = smooth(0.5, 0.6, NB[i]), v = (30 + 26 * n + 26 * f) * (1 - 0.5 * wet); return [v, v * 0.97, v * 1.12, 255]; }), rough = pixels((i) => { const wet = smooth(0.5, 0.6, NB[i]); return [255, 255 * (0.95 - 0.87 * wet), 0, 255]; }); return [texture(map, { repeat: 1 }), texture(rough, { color: false, repeat: 1 })];
}
// The building behind the alley, with a few pieces that took all night.
export function alleyArt() {
  const W = 2048, H = 1024, [c, g] = canvas(W, H), r = rng(66); bricks(g, W, H, 50, 20, 8);
  for (let x = 90; x < W; x += 270) for (const y of [40, 300]) { const on = r() < 0.4; g.fillStyle = '#121018'; g.fillRect(x - 12, y - 12, 144, 190); g.fillStyle = on ? ['#e8a850', '#c9d8a0', '#e07840'][Math.floor(r() * 3)] : '#1d2230'; g.fillRect(x, y, 120, 166); g.fillStyle = '#121018'; g.fillRect(x + 56, y, 8, 166); g.fillRect(x, y + 80, 120, 8); if (on) { g.fillStyle = 'rgba(20,14,12,.55)'; g.fillRect(x, y, 120, 40 + r() * 70); } g.fillStyle = '#6b6560'; g.fillRect(x - 18, y + 178, 156, 14); }
  piece(g, 'GHOST', 430, 760, 300, [0x14b8d4, 0x2a6fd0], { seed: 21, second: 0x5a35b8, drips: 3, arrows: true }); piece(g, 'RIOT', 1640, 770, 320, [0xff6a1f, 0xe8265e], { seed: 15, second: 0x6a1050, drips: 3, arrows: true }); piece(g, 'MINT', 1040, 800, 210, [0xc9c6d4, 0xa8a6b8], { seed: 18, second: 0x45425a, glow: null });
  ['BONE', 'ACE', 'RATS', 'NOIR', 'DUST', 'KNOX', 'SLY', 'MOB'].forEach((t, i) => tag(g, t, 110 + i * 262, i & 1 ? 985 : 560, 30 + r() * 18, [CHALK, css(C.pink), css(C.blue), css(C.orange)][i % 4], { seed: i + 50, rot: (r() - 0.5) * 0.4 })); weather(g, W, H, { grime: 0.85, chips: 0.2, scratches: 40, scale: 2 }); return texture(c);
}
export function scoreArt(label, color) {
  const [c, g] = canvas(80 + label.length * 66, 170); g.font = `400 126px ${FAT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'miter'; g.miterLimit = 2; const x = c.width / 2, y = 90; g.strokeStyle = INK; g.lineWidth = 30; g.strokeText(label, x, y); g.strokeText(label, x + 5, y + 6); const f = g.createLinearGradient(0, 30, 0, 145); f.addColorStop(0, '#fff3dc'); f.addColorStop(0.45, css(color)); f.addColorStop(1, css(color, 0.8)); g.fillStyle = f; g.fillText(label, x, y); return texture(c);
}
export function titleArt(label) { const [c, g] = canvas(1200, 460); piece(g, label, 590, 205, 250, [C.blue, C.pink], { seed: 4, second: C.orange, tight: 0.94, drips: 3, arrows: true }); return c; }
export { piece, tag };
// The print that wraps a spray can. u goes around, v up.
export function canArt(color) {
  const [c, g] = canvas(512, 256); g.fillStyle = '#16141c'; g.fillRect(0, 0, 512, 256); g.fillStyle = css(color); g.fillRect(0, 84, 512, 104); g.fillStyle = CHALK; g.fillRect(0, 74, 512, 5); g.fillRect(0, 193, 512, 5); g.textAlign = 'center'; g.textBaseline = 'middle'; for (const x of [128, 384]) { g.fillStyle = INK; g.font = `400 92px ${FAT}`; g.fillText('RAW', x, 140); g.fillStyle = CHALK; g.font = `400 30px ${FAT}`; g.fillText('MATT 400', x, 226); g.fillText('SHAKE WELL', x, 40); }
  weather(g, 512, 256, { grime: 0.5, chips: 0.7, scratches: 20, scale: 0.6, seed: color % 97 }); return texture(c);
}
export function fenceArt() { const [c, g] = canvas(64, 64); g.strokeStyle = '#8d8c98'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 0); g.lineTo(64, 64); g.moveTo(64, 0); g.lineTo(0, 64); g.stroke(); const t = texture(c, { repeat: 1 }); t.repeat.set(44, 12); return t; }
export function speakerArt(word, color) { const [c, g] = canvas(760, 240); g.fillStyle = '#1b1a21'; g.fillRect(0, 0, 760, 240); tag(g, word, 370, 100, 108, css(color), { seed: word.length * 7, rot: -0.05 }); weather(g, 760, 240, { grime: 0.5, chips: 0.5, scratches: 20 }); return texture(c); }
export function flameArt() { const [c, g] = canvas(64, 128), f = g.createRadialGradient(32, 92, 2, 32, 84, 34); f.addColorStop(0, '#fff'); f.addColorStop(0.35, 'rgba(255,255,255,.6)'); f.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = f; g.beginPath(); g.moveTo(32, 2); g.bezierCurveTo(40, 40, 64, 60, 58, 98); g.bezierCurveTo(52, 130, 12, 130, 6, 98); g.bezierCurveTo(0, 60, 24, 40, 32, 2); g.fill(); return texture(c); }
