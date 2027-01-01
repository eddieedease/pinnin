// Rust District artwork: a sunset screenprint with a getaway car in the middle, stencils and worn enamel plates.
import { canvas, texture, css, rng } from '../canvas.js';
import { N, NA, NB, NC, GRIME, CHIPS, smooth, pixels, weather } from '../grunge.js';
export { artSteps, weather, wornMetal, concrete } from '../grunge.js';

const FONT = 'Impact, Haettenschweiler, "Arial Narrow Bold", sans-serif';
// Stencil lettering: solid type with bridges cut through the closed counters.
function stencil(g, S, s, x, y, size, color, { rot = 0, alpha = 1, bridges = true } = {}) {
  const px = size * S, [c, t] = canvas(px * s.length * 0.75 + px, px * 1.5);
  t.font = `${px}px ${FONT}`; t.textBaseline = 'middle'; t.fillStyle = color;
  const w = t.measureText(s).width, x0 = (c.width - w) / 2;
  t.fillText(s, x0, c.height / 2);
  if (bridges) {
    t.globalCompositeOperation = 'destination-out';
    [...s].forEach((ch, i) => {
      if (!'OQDPRBA0689'.includes(ch)) return;
      const a = t.measureText(s.slice(0, i)).width, b = t.measureText(s.slice(0, i + 1)).width;
      t.fillRect(x0 + (a + b) / 2 - px * 0.025, 0, px * 0.05, c.height);
    });
  }
  g.save(); g.globalAlpha = alpha; g.translate(x, y); g.rotate(rot); g.scale(1 / S, -1 / S);
  g.drawImage(c, -c.width / 2, -c.height / 2); g.restore();
}

// ---- The playfield ------------------------------------------------------------
const setup = (b, S) => { const [c, g] = canvas((b.right - b.left) * S, (b.top - b.bottom) * S); g.setTransform(S, 0, 0, -S, -b.left * S, b.top * S); g.lineCap = g.lineJoin = 'round'; return [c, g]; };
const poly = (g, pts, fill) => { g.fillStyle = fill; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); g.fill(); };
const disc = (g, x, y, r, fill) => { g.fillStyle = fill; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
const INK = '#0c1f25';
// Where each part sits on the picture, so only that piece of texture is needed.
export const CAR_BOX = { x0: -6.6, x1: 6.6, y0: 9.1, y1: 19.9 };

// The getaway car, seen from the front. Every part can be drawn as a faded ghost or in full colour.
function car(g, part, full) {
  const ghost = (hex) => { const l = ((hex >> 16) * 0.35 + ((hex >> 8) & 255) * 0.5 + (hex & 255) * 0.15) / 255, f = (a, b) => Math.round(a + (b - a) * l); return [f(20, 118), f(54, 150), f(62, 150)]; };
  const c = (hex, a = 1) => (full ? css(hex, a) : `rgba(${ghost(hex)},${a})`), grad = (x0, y0, x1, y1, ...s) => { const q = g.createLinearGradient(x0, y0, x1, y1); s.forEach(([k, h]) => q.addColorStop(k, c(h))); return q; };
  const ink = full ? '#0d1014' : 'rgba(12,31,37,.85)', line = (w = 0.1, col = ink) => { g.strokeStyle = col; g.lineWidth = w; g.stroke(); }, shape = (pts, fill, w = 0.1) => { poly(g, pts, fill); if (w) line(w); };
  const both = (fn) => { for (const s of [-1, 1]) { g.save(); g.scale(s, 1); fn(s); g.restore(); } };
  const chrome = (y0, y1) => grad(0, y1, 0, y0, [0, 0xfdf6e6], [0.3, 0xa9bcc4], [0.48, 0x2f4650], [0.55, 0xd99a5c], [0.8, 0xf7dfb4], [1, 0x4c4a48]);
  if (part === 'wheels') both(() => {
    g.beginPath(); g.roundRect(3.35, 9.5, 2.35, 4.9, 0.55); g.fillStyle = grad(3.35, 0, 5.7, 0, [0, 0x0f1216], [0.35, 0x3a4046], [0.6, 0x23282d], [1, 0x08090b]); g.fill(); line(0.12);
    g.strokeStyle = c(0x08090b); g.lineWidth = 0.13; for (let y = 9.8; y < 14; y += 0.42) { g.beginPath(); g.moveTo(3.55, y); g.lineTo(4.45, y + 0.3); g.lineTo(5.5, y); g.stroke(); } g.strokeStyle = c(0xf0a860, 0.5); g.lineWidth = 0.07; g.beginPath(); g.moveTo(5.55, 10.1); g.lineTo(5.55, 13.8); g.stroke();
  });
  if (part === 'nitro') both(() => {   // bottles and side pipes, spitting fire
    for (const [x, h] of [[3.75, 18.5], [4.75, 17.9]]) { if (full) { const f = g.createRadialGradient(x, h + 0.75, 0.05, x, h + 0.75, 1.0); f.addColorStop(0, '#fff6d0'); f.addColorStop(0.35, '#ffb93a'); f.addColorStop(0.7, 'rgba(240,80,20,.75)'); f.addColorStop(1, 'rgba(240,60,20,0)'); g.fillStyle = f; g.beginPath(); g.moveTo(x - 0.42, h); g.quadraticCurveTo(x - 0.6, h + 0.8, x + 0.1, h + 1.35); g.quadraticCurveTo(x + 0.6, h + 0.7, x + 0.42, h); g.fill(); }
      g.beginPath(); g.roundRect(x - 0.38, 14.6, 0.76, h - 14.6, 0.16); g.fillStyle = grad(x - 0.38, 0, x + 0.38, 0, [0, 0x3b4b52], [0.3, 0xf4efe0], [0.5, 0x9aabb0], [0.75, 0xc06a34], [1, 0x2b2422]); g.fill(); line(); g.fillStyle = ink; g.beginPath(); g.ellipse(x, h, 0.3, 0.1, 0, 0, 7); g.fill(); g.fillStyle = c(0x1d7b80); g.fillRect(x - 0.38, 15.7, 0.76, 0.5); }
  });
  if (part === 'armour') {   // body shell: cabin, hood, fenders, lamps and a serious bumper
    shape([[-2.95, 16.3], [-2.2, 19.1], [2.2, 19.1], [2.95, 16.3]], grad(0, 19.1, 0, 16.3, [0, 0xe5502a], [1, 0x7c1c10])); shape([[-2.5, 16.5], [-1.95, 18.7], [1.95, 18.7], [2.5, 16.5]], grad(-2, 18.7, 2, 16.5, [0, 0x0f3b46], [0.5, 0x1f6f7c], [0.52, 0xf6c27a], [0.62, 0xe8863a], [0.64, 0x14525e], [1, 0x0b2a32]), 0.08);
    g.strokeStyle = ink; g.lineWidth = 0.1; g.beginPath(); g.moveTo(0, 16.5); g.lineTo(0, 18.7); g.stroke();
    both(() => { shape([[1.9, 16.5], [3.1, 16.45], [5.35, 15.5], [5.75, 14.1], [5.5, 12.9], [3.3, 12.9], [2.1, 13.6]], grad(2, 16.5, 5.4, 12.9, [0, 0xff7a3a], [0.35, 0xc9381b], [1, 0x5e120b])); g.strokeStyle = c(0xffd6a0, 0.9); g.lineWidth = 0.09; g.beginPath(); g.moveTo(2.2, 16.32); g.lineTo(3.1, 16.28); g.quadraticCurveTo(4.9, 15.6, 5.25, 15.2); g.stroke(); });
    shape([[-3.1, 16.45], [-2.3, 13.5], [2.3, 13.5], [3.1, 16.45]], grad(0, 16.45, 0, 13.5, [0, 0xf06a30], [0.4, 0xb9331d], [1, 0x741a0f])); for (const s of [-1, 1]) poly(g, [[s * 0.35, 16.42], [s * 1.0, 16.42], [s * 0.82, 13.55], [s * 0.3, 13.55]], c(0xf3e4c3));
    shape([[-3.5, 13.6], [3.5, 13.6], [3.2, 11.9], [-3.2, 11.9]], c(0x0e1519), 0.12); for (let i = -7; i <= 7; i++) { g.fillStyle = chrome(11.95, 13.5); g.fillRect(i * 0.4 - 0.06, 12.0, 0.12, 1.48); }
    both(() => { disc(g, 4.1, 13.55, 0.92, ink); disc(g, 4.1, 13.55, 0.8, c(0xb7c4c8)); const q = g.createRadialGradient(4.0, 13.7, 0.05, 4.1, 13.55, 0.66); q.addColorStop(0, full ? '#fffbe8' : c(0xffffff)); q.addColorStop(0.5, c(0xffd070)); q.addColorStop(1, c(0xc8641c)); disc(g, 4.1, 13.55, 0.64, q); g.strokeStyle = c(0x7a3c14, 0.6); g.lineWidth = 0.05; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(4.1 + i * 0.22, 13.0); g.lineTo(4.1 + i * 0.22, 14.1); g.stroke(); } });
    shape([[-5.6, 11.95], [5.6, 11.95], [5.3, 11.0], [-5.3, 11.0]], chrome(11.0, 11.95), 0.12); both(() => { for (const x of [1.2, 2.5, 3.8]) shape([[x - 0.42, 11.5], [x + 0.42, 11.5], [x, 10.1]], grad(x - 0.4, 0, x + 0.4, 0, [0, 0xf5ecd8], [0.5, 0x8b9499], [1, 0x39464c]), 0.08); });
    g.beginPath(); g.roundRect(-1.1, 11.08, 2.2, 0.78, 0.08); g.fillStyle = c(0xf2a91c); g.fill(); line(0.07);
  }
  if (part === 'engine') {   // a blower through the hood
    shape([[-1.25, 14.5], [-1.1, 16.4], [1.1, 16.4], [1.25, 14.5]], chrome(14.5, 16.4)); for (let i = 0; i < 5; i++) { g.fillStyle = ink; g.fillRect(-1.05, 14.75 + i * 0.32, 2.1, 0.09); }
    shape([[-1.5, 16.35], [1.5, 16.35], [1.35, 17.75], [-1.35, 17.75]], grad(0, 17.75, 0, 16.35, [0, 0xffcf5a], [1, 0xb06a10])); for (const x of [-0.68, 0.68]) { disc(g, x, 17.05, 0.52, ink); disc(g, x, 17.05, 0.4, c(0x4a2a12)); g.strokeStyle = c(0xf7dfb4); g.lineWidth = 0.09; g.beginPath(); g.moveTo(x - 0.28, 16.77); g.lineTo(x + 0.28, 17.33); g.stroke(); disc(g, x, 17.05, 0.1, c(0xf7dfb4)); }
    shape([[-1.6, 17.7], [1.6, 17.7], [1.5, 18.05], [-1.5, 18.05]], chrome(17.7, 18.05), 0.08); both(() => { disc(g, 1.75, 15.1, 0.42, ink); disc(g, 1.75, 15.1, 0.3, c(0xa9bcc4)); disc(g, 1.75, 15.1, 0.12, ink); });
  }
}
const ORDER = ['nitro', 'wheels', 'armour', 'engine'];
export function partArt(id) {
  const S = 90, { x0, x1, y0, y1 } = CAR_BOX, [c, g] = canvas((x1 - x0) * S, (y1 - y0) * S); g.setTransform(S, 0, 0, -S, -x0 * S, y1 * S); g.lineCap = g.lineJoin = 'round'; car(g, id, true); return texture(c);
}
export const PART_ORDER = ORDER;

export function playfieldArt(bounds, C) {
  const S = 72, r = rng(42), [c, g] = setup(bounds, S), W = bounds.right - bounds.left;
  const line = (pts, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.stroke(); };
  // Petrol enamel plates with neat seams.
  g.fillStyle = '#17414a'; g.fillRect(bounds.left, 0, W, 45);
  for (let y = 0, k = 0; y < 45; y += 7.4, k++) for (let x = bounds.left - (k % 2) * 3.7; x < bounds.right; x += 7.4) { g.fillStyle = ['#17414a', '#1a4851', '#143b44', '#194650'][Math.floor(r() * 4)]; g.fillRect(x, y, 7.4, 7.4); g.strokeStyle = 'rgba(8,22,27,.8)'; g.lineWidth = 0.06; g.strokeRect(x, y, 7.4, 7.4); for (const [a, b] of [[0.35, 0.35], [7.05, 0.35], [0.35, 7.05], [7.05, 7.05]]) { disc(g, x + a, y + b, 0.12, 'rgba(8,22,27,.9)'); disc(g, x + a - 0.02, y + b + 0.03, 0.07, '#6f9397'); } }

  // Sunset behind the car.
  g.save(); g.beginPath(); g.moveTo(-8.2, 9.2); g.lineTo(-8.2, 19.2); g.quadraticCurveTo(-7.5, 24.3, 0, 24.5); g.quadraticCurveTo(7.5, 24.3, 8.2, 19.2); g.lineTo(8.2, 9.2); g.closePath(); g.fillStyle = '#e8622a'; g.fill(); g.clip();
  const sky = g.createLinearGradient(0, 24.5, 0, 10); sky.addColorStop(0, '#b3321f'); sky.addColorStop(0.3, '#e65a24'); sky.addColorStop(0.62, '#f79a35'); sky.addColorStop(1, '#ffd27a'); g.fillStyle = sky; g.fillRect(-9, 8, 18, 18);
  for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 1.1 - 0.16, d = 0.06; poly(g, [[0, 15], [Math.cos(a - d) * 20, 15 + Math.sin(a - d) * 20], [Math.cos(a + d) * 20, 15 + Math.sin(a + d) * 20]], 'rgba(255,226,160,.28)'); }
  disc(g, 0, 17.6, 4.9, 'rgba(255,233,176,.35)'); disc(g, 0, 17.6, 4.3, '#ffe7ac'); for (let i = 0; i < 6; i++) { g.fillStyle = sky; g.fillRect(-5, 14.0 + i * 0.72, 10, 0.33 - i * 0.045); }
  // Scrapyard skyline in two depths: stacks of wrecks, pylons and a crane on each side.
  for (const [col, base, tall, n] of [['#b8481f', 15.6, 3.4, 15], ['#5a2424', 13.0, 3.6, 12]]) for (let i = 0; i < n; i++) { const w = 17.5 / n, x = -8.7 + i * w, h = (0.35 + 0.65 * r()) * tall * (0.35 + 0.65 * Math.min(1, Math.abs(x + w / 2) / 5)); g.fillStyle = col; for (let y = 0; y < h; y += 0.72) { const o = (r() - 0.5) * 0.35; g.beginPath(); g.roundRect(x + o, base + y, w * 0.98, 0.66, 0.14); g.fill(); g.beginPath(); g.roundRect(x + o + w * 0.24, base + y + 0.42, w * 0.46, 0.34, 0.1); g.fill(); } g.fillRect(x - 0.1, 8, w + 0.2, base - 8); }
  for (const s of [-1, 1]) { const x = s * 6.9, k = '#3d1a20'; line([[x, 12], [x, 21.6]], 0.3, k); line([[x + s * 1.1, 20.9], [x - s * 3.3, 21.5]], 0.24, k); line([[x, 22.4], [x - s * 3.2, 21.5]], 0.07, k); line([[x, 22.4], [x + s * 1.1, 20.9]], 0.07, k); line([[x - s * 2.8, 21.4], [x - s * 2.8, 19.8]], 0.06, k); disc(g, x - s * 2.8, 19.5, 0.4, k); for (let y = 12; y < 21; y += 0.9) line([[x - 0.15, y], [x + 0.15, y + 0.9]], 0.05, '#b8481f'); }
  // Road and the car's shadow.
  const road = g.createLinearGradient(0, 13, 0, 9); road.addColorStop(0, '#3b2024'); road.addColorStop(1, '#1a1a20'); g.fillStyle = road; g.fillRect(-9, 8, 18, 5); for (let i = -4; i <= 4; i++) poly(g, [[i * 0.9 - 0.06, 13], [i * 0.9 + 0.06, 13], [i * 3.1 + 0.22, 9], [i * 3.1 - 0.22, 9]], 'rgba(255,190,110,.16)'); g.fillStyle = 'rgba(8,8,12,.7)'; g.beginPath(); g.ellipse(0, 9.9, 6.4, 0.8, 0, 0, 7); g.fill();
  for (const p of ORDER) car(g, p, false); g.restore();
  g.strokeStyle = css(C.bone); g.lineWidth = 0.16; g.beginPath(); g.moveTo(-8.2, 9.2); g.lineTo(-8.2, 19.2); g.quadraticCurveTo(-7.5, 24.3, 0, 24.5); g.quadraticCurveTo(7.5, 24.3, 8.2, 19.2); g.lineTo(8.2, 9.2); g.closePath(); g.stroke();

  // Crane line with its four drop spots.
  line([[-7.6, 21.3], [7.6, 21.3]], 0.1, 'rgba(12,31,37,.75)'); for (const x of [-6, -2, 2, 6]) { disc(g, x, 21.3, 1.12, INK); disc(g, x, 21.3, 1.0, css(C.bone)); }
  // Arrows painted into the shots, each in the colour of its ramp.
  for (const [x, rot, col] of [[-4.5, 0.2, C.teal], [4.5, -0.2, C.blood]]) { g.save(); g.translate(x, 23.6); g.rotate(rot); for (let i = 0; i < 2; i++) poly(g, [[-1, i * 0.9 - 0.9], [0, i * 0.9 - 0.3], [1, i * 0.9 - 0.9], [1, i * 0.9 - 0.45], [0, i * 0.9 + 0.15], [-1, i * 0.9 - 0.45]], css(C.bone, 0.9)); void col; g.restore(); }
  // Upper yard: a huge cog under the bumpers.
  g.save(); g.translate(0, 35.3); g.fillStyle = '#e07a2a'; g.beginPath(); for (let i = 0; i < 28; i++) { const a = (i / 28) * 6.2832, q = i % 2 ? 5.0 : 5.75; g.lineTo(Math.cos(a - 0.07) * q, Math.sin(a - 0.07) * q); g.lineTo(Math.cos(a + 0.07) * q, Math.sin(a + 0.07) * q); } g.fill(); disc(g, 0, 0, 4.35, '#17414a'); disc(g, 0, 0, 3.9, '#f2b04a'); disc(g, 0, 0, 2.6, '#b3331f'); disc(g, 0, 0, 2.3, '#17414a'); g.restore();
  // Shooter lane and side lanes.
  g.fillStyle = '#f0a22a'; g.fillRect(10.1, 0, 1.45, 37); g.fillStyle = INK; for (let y = 1; y < 36; y += 1.5) poly(g, [[10.1, y], [11.55, y + 0.75], [11.55, y + 1.45], [10.1, y + 0.7]], INK);
  for (const s of [-1, 1]) { g.fillStyle = css(s < 0 ? C.teal : C.blood); g.fillRect(s < 0 ? -9.9 : 8.3, 9, 1.6, 15.5); for (let y = 13; y < 24; y += 2.2) poly(g, [[s * 9.1 - 0.5, y], [s * 9.1, y + 0.5], [s * 9.1 + 0.5, y], [s * 9.1 + 0.5, y + 0.4], [s * 9.1, y + 0.9], [s * 9.1 - 0.5, y + 0.4]], css(C.bone, 0.85)); }
  poly(g, [[-3.3, 7.05], [3.3, 7.05], [3.05, 8.6], [-3.05, 8.6]], css(C.hazard)); g.strokeStyle = INK; g.lineWidth = 0.1; g.stroke();
  stencil(g, S, 'RUST DISTRICT', 0, 1.9, 0.56, css(C.bone, 0.95)); stencil(g, S, 'ICE', 0, 25.5, 0.9, css(C.bone)); stencil(g, S, 'HACK', -8.9, 11, 0.62, css(C.bone), { rot: Math.PI / 2 }); stencil(g, S, 'HACK', 8.9, 11, 0.62, css(C.bone), { rot: -Math.PI / 2 });

  weather(g, c.width, c.height, { grime: 0.16, chips: 0.22, scratches: 190, scale: 1.3 });
  return texture(c);
}

// Roughness for the playfield: greasy patches between dull paint.
// Score number for the popups: stencil paint with a dark edge so it reads over anything.
export function scoreArt(label, color) {
  const [c, g] = canvas(64 + label.length * 62, 150);
  g.font = `120px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.strokeStyle = '#0d0a07'; g.lineWidth = 20; g.strokeText(label, c.width / 2, 80);
  g.fillStyle = css(color); g.fillText(label, c.width / 2, 80);
  g.globalCompositeOperation = 'source-atop';
  weather(g, c.width, 150, { grime: 0.25, chips: 0.35, scratches: 5, scale: 0.4 });
  return texture(c);
}

// Big chipped stencil title for the start screen.
export function titleArt(label, C) {
  const [c, g] = canvas(1200, 460), r = rng(4);
  g.setTransform(1, 0, 0, -1, 600, 210);
  stencil(g, 1, label, 0, 0, 360, css(C.hazard));
  for (let i = 0; i < 13; i++) { const x = -470 + r() * 940; g.fillStyle = css(C.hazard); g.fillRect(x, -150, 3 + r() * 6, -20 - r() * 70); }
  g.globalCompositeOperation = 'source-atop';
  weather(g, 1200, 460, { grime: 0.75, chips: 1, scratches: 60 });
  return c;
}

export const greaseMap = () => texture(pixels((i) => [255, 255 * (0.34 + 0.3 * NA[i] + 0.1 * NC[i]), 40 * smooth(0.6, 0.75, NB[i]), 255]), { color: false, repeat: 2 });

// Amber workshop glass with a painted frame.
export function platformArt(C) {
  const S = 90, w = 10.6 * S, h = 11.4 * S, [c, g] = canvas(w, h); const f = g.createLinearGradient(0, 0, 0, h); f.addColorStop(0, 'rgba(255,190,90,.42)'); f.addColorStop(1, 'rgba(255,150,60,.2)'); g.fillStyle = f; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(255,236,196,.28)'; g.lineWidth = 2; for (let k = 0; k < w; k += 88) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, h); g.stroke(); } for (let k = 0; k < h; k += 88) { g.beginPath(); g.moveTo(0, k); g.lineTo(w, k); g.stroke(); }
  g.setTransform(S, 0, 0, -S, 5.3 * S, 41.8 * S); stencil(g, S, 'THE GRID', 0.1, 36, 1.5, css(C.bone), { rot: 0 });
  g.strokeStyle = css(C.bone); g.lineWidth = 0.3; g.lineJoin = 'miter'; g.beginPath(); g.moveTo(-2.4, 38.7); g.lineTo(-4.1, 40.4); g.moveTo(-4.15, 39.3); g.lineTo(-4.15, 40.45); g.lineTo(-3.0, 40.45); g.stroke(); weather(g, w, h, { grime: 0.08, chips: 0, scratches: 30 }); return texture(c);
}

// Ramp floor: enamel with chevrons that point the way.
export function rampArt(color) {
  const [c, g] = canvas(256, 256); g.fillStyle = '#f3e4c3'; g.fillRect(0, 0, 256, 256); g.fillStyle = css(color); g.fillRect(0, 0, 256, 18); g.fillRect(0, 238, 256, 18);
  g.strokeStyle = css(color); g.lineWidth = 34; g.lineJoin = 'miter'; g.beginPath(); g.moveTo(78, 56); g.lineTo(150, 128); g.lineTo(78, 200); g.stroke(); weather(g, 256, 256, { grime: 0.2, chips: 0.35, scratches: 8, scale: 0.7 }); const t = texture(c, { repeat: 1 }); t.repeat.set(0.42, 1 / 2.2); return t;
}
export function iconArt(id, bg) {
  const [c, g] = canvas(256, 256); disc(g, 128, 128, 128, css(bg)); g.translate(128, 128); g.fillStyle = g.strokeStyle = INK; g.lineCap = g.lineJoin = 'round';
  if (id === 'wheels') { g.lineWidth = 30; g.beginPath(); g.arc(0, 0, 66, 0, 7); g.stroke(); g.lineWidth = 9; for (let i = 0; i < 5; i++) { const a = i * 1.2566; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 52, Math.sin(a) * 52); g.stroke(); } }
  if (id === 'engine') { for (const x of [-46, 0, 46]) { g.fillRect(x - 17, -72, 34, 30); g.fillRect(x - 11, -42, 22, 34); } g.beginPath(); g.roundRect(-78, -10, 156, 72, 12); g.fill(); }
  if (id === 'armour') { g.beginPath(); g.moveTo(0, -82); g.lineTo(66, -58); g.quadraticCurveTo(66, 40, 0, 84); g.quadraticCurveTo(-66, 40, -66, -58); g.fill(); }
  if (id === 'nitro') { g.beginPath(); g.moveTo(14, -88); g.lineTo(-50, 12); g.lineTo(-6, 12); g.lineTo(-18, 88); g.lineTo(52, -22); g.lineTo(8, -22); g.closePath(); g.fill(); }
  return texture(c);
}

export function plateArt(label, { bg = 0xcfc4a8, ink = '#17120d', w = 512, h = 128, stripes = false, seed = 5 } = {}) {
  const [c, g] = canvas(w, h);
  g.fillStyle = css(bg); g.fillRect(0, 0, w, h);
  if (stripes) { g.fillStyle = '#17130f'; for (let x = -h; x < w; x += 44) for (const y of [0, h - 14]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 22, y); g.lineTo(x + 36, y + 14); g.lineTo(x + 14, y + 14); g.fill(); } }
  g.strokeStyle = ink; g.lineWidth = 5; g.strokeRect(5, 5, w - 10, h - 10);
  let size = h * 0.72; g.font = `${size}px ${FONT}`;
  while (g.measureText(label).width > w - 50) g.font = `${(size -= 2)}px ${FONT}`;
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = ink; g.fillText(label, w / 2, h / 2 + 3);
  for (const [x, y] of [[16, 16], [w - 16, 16], [16, h - 16], [w - 16, h - 16]]) { g.fillStyle = '#2a241c'; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); }
  weather(g, w, h, { grime: 0.25, chips: 0.5, scratches: 14, scale: 0.7, seed });
  return texture(c);
}

// Round lamp lens or bumper cap with a stencilled mark.
export function capArt(label, bg, { stripes = false, seed = 5 } = {}) {
  const [c, g] = canvas(256, 256);
  g.fillStyle = css(bg); g.fillRect(0, 0, 256, 256);
  if (stripes) { g.fillStyle = '#17130f'; for (let k = 0; k < 12; k += 2) { g.beginPath(); g.moveTo(128, 128); g.arc(128, 128, 180, (k * Math.PI) / 6, ((k + 1) * Math.PI) / 6); g.fill(); } g.fillStyle = css(bg); g.beginPath(); g.arc(128, 128, 78, 0, 7); g.fill(); }
  g.fillStyle = '#17120d'; g.font = `${label.length > 1 ? 104 : 190}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, 128, 138);
  weather(g, 256, 256, { grime: 0.16, chips: 0.4, scratches: 7, scale: 0.5, seed });
  return texture(c);
}

// ---- Around the table --------------------------------------------------------------
// Evening sky with a low sun, wrapped around everything.
export function skyArt() {
  const W = 1024, H = 512, [c, g] = canvas(W, H), f = g.createLinearGradient(0, 0, 0, H), r = rng(7); for (const [k, col] of [[0, '#123a4c'], [0.2, '#35677a'], [0.33, '#d98a5c'], [0.43, '#f7a24a'], [0.5, '#ffd58a'], [0.52, '#d9904e'], [1, '#8a4a2a']]) f.addColorStop(k, col); g.fillStyle = f; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 34; i++) { const x = r() * W, y = 100 + r() * 130, w = 60 + r() * 180; g.fillStyle = ['rgba(255,214,150,.5)', 'rgba(190,80,50,.4)'][i & 1]; for (const o of [-W, 0, W]) { g.beginPath(); g.ellipse(x + o, y, w, 2 + r() * 5, 0, 0, 7); g.fill(); } }
  for (const [col, base, amp, seed] of [['#b5613a', 250, 26, 3], ['#8a4230', 257, 15, 5]]) { const q = rng(seed); g.fillStyle = col; let x = 0; while (x < W) { const w = 30 + q() * 90, h = q() * amp; g.fillRect(x, base - h, w, h + 8); g.beginPath(); g.moveTo(x - 9, base + 3); g.lineTo(x, base - h); g.lineTo(x + w, base - h); g.lineTo(x + w + 9, base + 3); g.fill(); x += w + q() * 60; } } return texture(c);
}
export function sandArt() {
  const c = pixels((i, x, y) => { const v = 0.8 + 0.34 * NA[i] + 0.1 * NC[i] - 0.1 * smooth(0.55, 0.75, NB[i]); return [205 * v, 132 * v, 82 * v, 255]; }), g = c.getContext('2d'); g.strokeStyle = 'rgba(96,48,26,.35)'; g.lineWidth = 9; for (const y of [150, 196, 380, 426]) { g.setLineDash([9, 6]); g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(170, y - 40, 340, y + 40, N, y); g.stroke(); } return texture(c, { repeat: 1 });
}

export function smokeArt() {
  const c = pixels((i, x, y) => { const d = Math.hypot(x - 256, y - 256) / 256; return [200, 185, 160, 255 * smooth(0.35, 0.9, NA[i]) * smooth(1, 0.2, d)]; });
  return texture(c);
}
