// Hangar Six artwork: white armour plate, thin panel lines and the neat little labels of a model kit.
import { canvas, texture, css, rng } from '../canvas.js';
import { COLORS as C, GATE, CATAPULT } from './layout.js';

export const FACE = '"Bahnschrift", "DIN Alternate", "Eurostile", "Arial Narrow", Arial, sans-serif';
const INK = '#1b2430', font = (px, w = 700) => `${w} ${px}px ${FACE}`;
const poly = (g, pts, fill) => { g.fillStyle = fill; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); g.fill(); };
// Text on a surface where y points up.
const say = (g, text, x, y, size, color, { rot = 0, w = 700, align = 'center', space = 0 } = {}) => { g.save(); g.translate(x, y); g.rotate(rot); g.scale(size / 100, -size / 100); g.font = font(100, w); if ('letterSpacing' in g) g.letterSpacing = `${space}px`; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(text, 0, 0); g.restore(); };
export const DIAL = { x: 0, y: 13.2, r: 5.1, swing: 1.0 };   // needle: pivot, length, and angle at u = 1

export function playfieldArt(b) {
  const S = 72, W = b.right - b.left, H = b.top - b.bottom, [c, g] = canvas(W * S, H * S), r = rng(11); g.setTransform(S, 0, 0, -S, -b.left * S, b.top * S); g.lineJoin = 'miter';
  const line = (pts, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.stroke(); }, both = (fn) => { for (const s of [-1, 1]) { g.save(); g.scale(s, 1); fn(s); g.restore(); } };
  g.fillStyle = '#e3e8ec'; g.fillRect(b.left, 0, W, H);
  // Side bands: blue on the left, red on the right.
  both((s) => { const k = css(s < 0 ? C.blue : C.red); poly(g, [[7.1, 8], [10.4, 8], [10.4, 31], [7.9, 31], [7.9, 24.6], [6.9, 23.2], [6.9, 15]], k); poly(g, [[6.3, 15.2], [6.6, 15], [6.6, 23.3], [7.5, 24.6], [7.2, 24.6], [6.3, 23.4]], css(C.yellow)); poly(g, [[3.0, 31.4], [7.9, 29.6], [7.9, 31], [3.0, 32.9]], k); });
  both(() => { for (let y = 13.4; y < 22.5; y += 1.25) poly(g, [[8.3, y], [9.1, y + 0.45], [9.9, y], [9.9, y + 0.36], [9.1, y + 0.81], [8.3, y + 0.36]], 'rgba(255,255,255,.9)'); });
  // Upper deck: a launch runway under the bumpers.
  poly(g, [[-7, 34.6], [7, 34.6], [5.4, 42.6], [-5.4, 42.6]], '#dbe2e8'); poly(g, [[-5.6, 35.1], [5.6, 35.1], [5.2, 38.6], [-5.2, 38.6]], css(C.ink)); for (let i = -5; i < 6; i++) poly(g, [[i * 0.95, 35.1], [i * 0.95 + 0.4, 35.1], [i * 0.95 + 0.9, 35.6], [i * 0.95 + 0.5, 35.6]], css(C.yellow)); say(g, 'LAUNCH', 0, 38.15, 0.62, 'rgba(255,255,255,.85)', { space: 30 });

  // The ring where fights happen, with the catapult's timing dial in its upper half.
  const { x, y, r: R, swing } = DIAL, sect = (u0, u1, r0, r1, fill) => { const a = (u) => Math.PI / 2 - u * swing; g.fillStyle = fill; g.beginPath(); g.arc(x, y, r1, a(u0), a(u1), true); g.arc(x, y, r0, a(u1), a(u0), false); g.closePath(); g.fill(); };
  const oct = (q, k = 0.414) => [[-q * k, -q], [q * k, -q], [q, -q * k], [q, q * k], [q * k, q], [-q * k, q], [-q, q * k], [-q, -q * k]].map(([a, d]) => [a, d + 15.6]);
  poly(g, oct(6.35), css(C.ink)); poly(g, oct(6.1), '#ffffff'); poly(g, oct(5.85), css(C.slate)); poly(g, oct(5.72), '#eef1f4');
  sect(-1.12, 1.12, R - 1.05, R + 0.25, css(C.ink)); sect(-1.06, 1.06, R - 0.95, R + 0.15, '#b8c3cc'); sect(-0.55, 0.55, R - 0.95, R + 0.15, css(C.blue)); sect(-0.2, 0.2, R - 0.95, R + 0.15, css(C.yellow));
  for (const [u, t, k] of [[0, '3', INK], [0.375, '2', '#fff'], [-0.375, '2', '#fff'], [0.8, '1', INK], [-0.8, '1', INK]]) { const a = Math.PI / 2 - u * swing; say(g, t, x + Math.cos(a) * (R - 0.42), y + Math.sin(a) * (R - 0.42), 0.82, k, { rot: a - Math.PI / 2 }); }
  for (let i = -20; i <= 20; i++) { const a = Math.PI / 2 - (i / 20) * swing * 1.06, q = i % 5 ? 0.16 : 0.34; line([[x + Math.cos(a) * (R - 1.2), y + Math.sin(a) * (R - 1.2)], [x + Math.cos(a) * (R - 1.2 - q), y + Math.sin(a) * (R - 1.2 - q)]], 0.05, css(C.slate)); }
  // The unit's emblem: a six cut from armour plate.
  g.save(); g.translate(0, 13.35); g.scale(0.92, 0.92);
  poly(g, [[-1.9, -1.9], [1.9, -1.9], [1.9, 0.75], [-0.75, 0.75], [-0.75, 1.55], [1.9, 1.55], [1.1, 2.6], [-1.25, 2.6], [-1.9, 1.95]], css(C.red)); poly(g, [[-0.75, -0.9], [0.75, -0.9], [0.75, -0.25], [-0.75, -0.25]], '#f6f8fa'); poly(g, [[-1.9, -1.9], [-1.5, -1.9], [-1.5, 2.35], [-1.9, 1.95]], '#b81f1f'); g.restore();
  say(g, 'UNIT', -2.85, 13.3, 0.5, css(C.slate), { rot: Math.PI / 2, space: 26 }); say(g, 'SIX', 2.85, 13.3, 0.5, css(C.slate), { rot: -Math.PI / 2, space: 26 });
  // Score board: armour, fists, rivals.
  poly(g, [[-3.6, 6.9], [3.6, 6.9], [3.1, 9.0], [-3.1, 9.0]], css(C.ink)); say(g, 'RIVALS', 0, 8.72, 0.28, '#9fb0bf', { space: 20 }); both((s) => { poly(g, [[3.3, 9.25], [6.1, 10.9], [6.1, 11.5], [3.05, 9.7]], css(s < 0 ? C.blue : C.red)); });

  // Gate, catapult and ramp markings.
  const gx = GATE.x, [cx] = CATAPULT; poly(g, [[gx - 1.3, 22.2], [gx + 1.3, 22.2], [gx + 1.3, 30], [gx - 1.3, 30]], css(C.ink)); for (let i = 0; i < 5; i++) poly(g, [[gx - 1.3 + i * 0.52, 22.2], [gx - 1.04 + i * 0.52, 22.2], [gx - 0.84 + i * 0.52, 22.55], [gx - 1.1 + i * 0.52, 22.55]], css(C.yellow));
  poly(g, [[cx - 1.1, 23.4], [cx + 0.9, 23.4], [cx + 1.2, 29.3], [cx - 1.2, 29.3]], css(C.yellow)); say(g, 'CATAPULT', cx, 25.6, 0.34, INK, { space: 8 }); g.fillStyle = INK; g.beginPath(); g.arc(...CATAPULT, 1.1, 0, 7); g.fill();
  both((s) => { poly(g, [[3.1, 22.6], [5.7, 22.6], [5.9, 25.6], [3.3, 25.6]], css(s < 0 ? C.blue : C.red)); });
  // Shooter lane.
  g.fillStyle = css(C.ink); g.fillRect(10.1, 0, 1.45, 37); for (let q = 1; q < 36; q += 1.6) poly(g, [[10.35, q], [10.82, q + 0.5], [11.3, q], [11.3, q + 0.4], [10.82, q + 0.9], [10.35, q + 0.4]], css(C.yellow));
  // Panel lines, service hatches and small print.
  g.strokeStyle = 'rgba(74,88,102,.5)'; g.lineWidth = 0.045; for (const p of [[[-6.3, 15.4], [-4.6, 9.2]], [[6.3, 15.4], [4.6, 9.2]], [[-2.4, 5.6], [2.4, 5.6]], [[-2.4, 5.6], [-2.4, 0]], [[2.4, 5.6], [2.4, 0]], [[-6.2, 21.4], [-4.4, 24.2]], [[6.2, 21.4], [4.4, 24.2]], [[-7.6, 33.4], [-7.6, 40]], [[7.6, 33.4], [7.6, 40]]]) { g.beginPath(); g.moveTo(...p[0]); g.lineTo(...p[1]); g.stroke(); }
  for (const [hx, hy] of [[-5.6, 21.9], [5.3, 21.9], [-1.7, 1.3], [1.7, 1.3], [-8.6, 36.6], [8.4, 34.8]]) { g.strokeRect(hx - 0.34, hy - 0.22, 0.68, 0.44); g.fillStyle = css(C.red); g.fillRect(hx - 0.25, hy - 0.06, 0.18, 0.12); }
  for (const [t, tx, ty, rot] of [['NO STEP', -4.9, 10.2, 0.55], ['KEEP CLEAR', 4.95, 10.15, -0.55], ['CAUTION: HOT CORE', gx - 1.52, 27.2, Math.PI / 2], ['HANGAR 06', 0, 1.0, 0], ['CHECK BOLTS DAILY', 6.1, 19.2, -Math.PI / 2], ['THIS SIDE UP', -6.1, 19.2, Math.PI / 2]]) say(g, t, tx, ty, t === 'HANGAR 06' ? 0.5 : 0.25, 'rgba(74,88,102,.95)', { rot, space: 8 });
  void r; return texture(c);
}

// Ramp floor: white with speed chevrons in the ramp's colour.
export function rampArt(color) {
  const [c, g] = canvas(256, 256); g.fillStyle = '#f6f8fa'; g.fillRect(0, 0, 256, 256); g.fillStyle = css(color); g.fillRect(0, 0, 256, 26); g.fillRect(0, 230, 256, 26); g.fillStyle = css(C.ink); g.fillRect(0, 26, 256, 4); g.fillRect(0, 226, 256, 4);
  poly(g, [[50, 62], [110, 62], [190, 128], [110, 194], [50, 194], [130, 128]], css(color)); poly(g, [[14, 62], [32, 62], [112, 128], [32, 194], [14, 194], [94, 128]], css(C.yellow)); const t = texture(c, { repeat: 1 }); t.repeat.set(0.4, 1 / 2.6); return t;
}
export function plateArt(label, { bg = '#f6f8fa', ink = INK, w = 512, h = 128, bar } = {}) {
  const [c, g] = canvas(w, h); g.fillStyle = bg; g.fillRect(0, 0, w, h); if (bar) { g.fillStyle = bar; g.fillRect(0, 0, h * 0.28, h); } g.font = font(h * 0.64); if ('letterSpacing' in g) g.letterSpacing = `${h * 0.05}px`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = ink;
  const at = w / 2 + (bar ? h * 0.14 : 0), k = Math.min(1, (w * 0.86 - (bar ? h * 0.28 : 0)) / g.measureText(label).width); g.translate(at, h * 0.54); g.scale(k, k); g.fillText(label, 0, 0); return texture(c);
}
// Round and square caps: a label or a small symbol.
export function capArt(label, bg, ink = '#ffffff') {
  const [c, g] = canvas(256, 256); g.fillStyle = css(bg); g.fillRect(0, 0, 256, 256); g.strokeStyle = ink; g.globalAlpha = 0.5; g.lineWidth = 7; g.beginPath(); g.arc(128, 128, 112, 0, 7); g.stroke(); g.globalAlpha = 1; g.fillStyle = ink; g.translate(128, 128);
  const hex = (r) => { g.beginPath(); for (let i = 0; i < 6; i++) g.lineTo(Math.cos(i * 1.0472) * r, Math.sin(i * 1.0472) * r); g.closePath(); };
  if (label === 'bolt') { hex(84); g.fill(); g.fillStyle = css(bg); g.beginPath(); g.arc(0, 0, 40, 0, 7); g.fill(); }
  else if (label === 'cell') { g.fillRect(-52, -66, 104, 142); g.fillRect(-22, -86, 44, 22); g.fillStyle = css(bg); poly(g, [[12, -48], [-32, 14], [-4, 14], [-12, 58], [32, -6], [4, -6]], css(bg)); }
  else if (label === 'fist') { g.beginPath(); g.roundRect(-62, -48, 124, 76, 16); g.fill(); g.fillRect(-46, 34, 92, 40); g.fillStyle = css(bg); for (const x of [-30, 0, 30]) g.fillRect(x - 3, -48, 6, 44); }
  else if (label === 'shield') { poly(g, [[0, -84], [68, -58], [60, 24], [0, 84], [-60, 24], [-68, -58]], ink); }
  else { g.font = font(label.length > 2 ? 104 : 168); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, 0, 12); } return texture(c);
}
// Shield face: layered hexagon plates.
export function shieldArt() {
  const [c, g] = canvas(512, 512); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 512, 512); g.strokeStyle = 'rgba(27,36,48,.75)'; g.lineWidth = 7;
  for (let j = -1; j < 7; j++) for (let i = -1; i < 6; i++) { const x = i * 110 + (j % 2) * 55, y = j * 95; g.beginPath(); for (let k = 0; k < 6; k++) { const a = k * 1.0472 + 0.5236; g.lineTo(x + Math.cos(a) * 62, y + Math.sin(a) * 62); } g.closePath(); g.fillStyle = (i * 3 + j * 5) % 4 ? '#ffffff' : '#cfd8e0'; g.fill(); g.stroke(); } return texture(c);
}
// The hangar floor: pale concrete with taxi lines and bay numbers.
export function floorArt() {
  const [c, g] = canvas(1024, 1024), r = rng(5); g.fillStyle = '#cdd6dd'; g.fillRect(0, 0, 1024, 1024); for (let i = 0; i < 500; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.05)' : 'rgba(40,56,70,.035)'; const q = 20 + r() * 110; g.fillRect(r() * 1024 - q / 2, r() * 1024 - q / 2, q, q * (0.3 + r())); }
  g.strokeStyle = 'rgba(74,88,102,.28)'; g.lineWidth = 3; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, 1024); g.moveTo(0, i * 128); g.lineTo(1024, i * 128); g.stroke(); }
  g.fillStyle = css(C.yellow); for (const x of [300, 708]) { g.fillRect(x, 0, 16, 1024); } for (let y = 0; y < 1024; y += 64) { poly(g, [[250, y], [290, y], [290, y + 32], [250, y + 32]], css(C.slate, 0.22)); poly(g, [[734, y], [774, y], [774, y + 32], [734, y + 32]], css(C.slate, 0.22)); } return texture(c);
}
// Morning sky outside the hangar doors.
export function skyArt() {
  const W = 1024, H = 512, [c, g] = canvas(W, H), f = g.createLinearGradient(0, 0, 0, H), r = rng(23); for (const [k, q] of [[0, '#2f7fd6'], [0.3, '#7fbdf0'], [0.48, '#e2f2fb'], [0.5, '#f4f8fa'], [0.52, '#b9c6d0'], [1, '#98a6b2']]) f.addColorStop(k, q); g.fillStyle = f; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 16; i++) { const x = r() * W, y = 150 + r() * 80, k = 0.5 + r() * 0.9; for (let j = 0; j < 12; j++) { const a = x + (r() - 0.5) * 130 * k, d = y - r() * 22 * k, q = (12 + r() * 20) * k, w = g.createRadialGradient(a, d, 0, a, d, q); w.addColorStop(0, 'rgba(255,255,255,.75)'); w.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = w; for (const o of [-W, 0, W]) { g.setTransform(1, 0, 0, 1, o, 0); g.fillRect(a - q, d - q, q * 2, q * 2); } g.setTransform(1, 0, 0, 1, 0, 0); } } return texture(c);
}
export function sparkArt() { const [c, g] = canvas(64, 64), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#fff'); q.addColorStop(0.3, 'rgba(255,255,255,.7)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return texture(c); }
export function scoreArt(label, color) {
  const [c, g] = canvas(70 + label.length * 64, 150); g.font = font(112); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = 22; g.strokeText(label, c.width / 2, 82); g.strokeStyle = '#ffffff'; g.lineWidth = 11; g.strokeText(label, c.width / 2, 82); g.fillStyle = css(color); g.fillText(label, c.width / 2, 82); return texture(c);
}
export function titleArt(label) {
  const [c, g] = canvas(1200, 460); g.font = font(300); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'miter'; g.miterLimit = 3; const k = Math.min(1, 980 / g.measureText(label).width); g.translate(600, 235); g.transform(k, 0, -0.14, k, 0, 0);
  for (const [w, q] of [[74, '#ffffff'], [56, INK], [30, '#ffffff']]) { g.strokeStyle = q; g.lineWidth = w; g.strokeText(label, 0, 0); } const f = g.createLinearGradient(0, -120, 0, 120); f.addColorStop(0, css(C.red)); f.addColorStop(0.53, css(C.red)); f.addColorStop(0.53, css(C.blue)); f.addColorStop(1, css(C.blue)); g.fillStyle = f; g.fillText(label, 0, 0); return c;
}
