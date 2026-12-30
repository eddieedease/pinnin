// Long Weekend artwork: flat colour, airbrushed skies, hard midday shadows.
import { canvas, texture, css, rng } from '../canvas.js';
import { COLORS as C, POOL } from './layout.js';

const SANS = '"Avenir Next", Futura, "Century Gothic", "URW Gothic", "Trebuchet MS", sans-serif';
const SCRIPT = '"Brush Script MT", "Segoe Script", "Snell Roundhand", "URW Chancery L", cursive';

// Fine airbrush grain that keeps gradients from looking digital.
let speckle;
function grain(g, w, h, alpha = 0.1) {
  if (!speckle) {
    const [c, s] = canvas(256, 256), im = s.createImageData(256, 256), r = rng(9);
    for (let i = 0; i < 65536; i++) im.data.set(r() < 0.5 ? [255, 255, 255, r() * 190] : [10, 20, 70, r() * 190], i * 4);
    s.putImageData(im, 0, 0); speckle = c;
  }
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = alpha; g.fillStyle = g.createPattern(speckle, 'repeat'); g.fillRect(0, 0, w, h); g.restore();
}
const gradient = (g, y0, y1, stops) => { const q = g.createLinearGradient(0, y0, 0, y1); stops.forEach(([at, c]) => q.addColorStop(at, c)); return q; };
const path = (g, pts) => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); };
const blob = (g, x, y, rx, ry, fill) => { g.fillStyle = fill; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); };

// Palm drawn flat: used for shadows on the deck and trees on the horizon. Up is +y.
function palm(g, x, y, h, lean, trunk, leaf, light) {
  const tx = x + lean, ty = y + h, s = h * 0.36;
  g.strokeStyle = trunk; g.lineCap = 'round'; g.lineWidth = h * 0.035;
  g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + lean * 0.15, y + h * 0.6, tx, ty); g.stroke();
  for (const [a, l] of [[-0.35, 0.95], [0.15, 1.1], [0.65, 1], [1.2, 0.9], [1.8, 0.95], [2.35, 1.05], [2.9, 1.1], [3.45, 0.95]]) {
    const ex = tx + Math.cos(a) * s * l, ey = ty + Math.sin(a) * s * l * 0.75 - s * 0.22, mx = tx + Math.cos(a) * s * l * 0.55, my = ty + Math.sin(a) * s * 0.7 + s * 0.18;
    const n = 15;
    for (let k = 1; k <= n; k++) {
      const u = k / n, v = 1 - u, px = v * v * tx + 2 * v * u * mx + u * u * ex, py = v * v * ty + 2 * v * u * my + u * u * ey, q = s * 0.26 * Math.sin(Math.PI * Math.min(1, u * 0.85 + 0.12));
      g.strokeStyle = light && k % 3 === 0 ? light : leaf; g.lineWidth = s * 0.055;
      const d = Math.atan2(ey - my, ex - mx);
      for (const side of [-1, 1]) { g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(d + side * 0.85) * q, py + Math.sin(d + side * 0.85) * q - q * 0.25); g.stroke(); }
    }
    g.strokeStyle = leaf; g.lineWidth = s * 0.04; g.beginPath(); g.moveTo(tx, ty); g.quadraticCurveTo(mx, my, ex, ey); g.stroke();
  }
}
function cloud(g, x, y, s, r) {
  for (const [col, dy] of [['#b9d0ee', -0.12], ['#ffffff', 0]]) {
    const q = rng(r);
    for (let i = 0; i < 9; i++) { const u = i / 8 - 0.5; blob(g, x + u * s * 2.2, y + dy * s + (0.25 - u * u) * s * 1.3 * q(), s * (0.26 + 0.2 * q()), s * (0.2 + 0.2 * q()), col); }
  }
}
function shimmer(g, x0, x1, y0, y1, n, r, col = '#ffffff') {
  g.fillStyle = col;
  for (let i = 0; i < n; i++) { const u = r(), x = x0 + r() * (x1 - x0), y = y0 + u * (y1 - y0), w = (y1 - y0) * (0.05 + 0.13 * r()); g.fillRect(x, y, w, Math.abs(w) * 0.16); }
}
function lettering(g, S, s, x, y, size, color, { font = SANS, weight = '700', rot = 0, shadow, style = '', fit = 99 } = {}) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(1 / S, -1 / S);
  g.font = `${style} ${weight} ${size * S}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const k = Math.min(1, (fit * S) / g.measureText(s).width); g.scale(k, k);
  if (shadow) { g.fillStyle = shadow; g.fillText(s, size * S * 0.05, size * S * 0.06); }
  g.fillStyle = color; g.fillText(s, 0, 0); g.restore();
}

export function playfieldArt(bounds) {
  const S = 80, W = bounds.right - bounds.left, H = bounds.top - bounds.bottom, r = rng(42), L = bounds.left, R = bounds.right;
  const [c, g] = canvas(W * S, H * S);
  g.setTransform(S, 0, 0, -S, -L * S, bounds.top * S);
  // One picture from the deck up to the sky: terrace, lawn, sea, summer blue.
  g.fillStyle = gradient(g, 44.4, 31.6, [[0, '#12256b'], [0.45, '#1f4aa8'], [0.85, '#4f93d6'], [1, '#a9d6ee']]); g.fillRect(L, 31.6, W, 13);
  cloud(g, -5.6, 33.0, 1.5, 5); cloud(g, 5.4, 34.1, 2.1, 12); cloud(g, 0.3, 32.4, 1.0, 31);
  g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 0.09; g.beginPath(); g.moveTo(-1, 37.4); g.lineTo(6.6, 41.4); g.stroke();
  g.fillStyle = gradient(g, 31.7, 29.4, [[0, '#123a86'], [1, '#2f86c4']]); g.fillRect(L, 29.4, W, 2.3);
  shimmer(g, L, R, 29.5, 31.4, 120, r); g.fillStyle = '#fff'; g.fillRect(L, 29.4, W, 0.13);
  g.fillStyle = '#f7e2b8'; g.fillRect(L, 28.6, W, 0.8);
  g.fillStyle = gradient(g, 28.6, 24, [[0, '#2b9455'], [1, '#1d7446']]); g.fillRect(L, 24, W, 4.7);
  for (let i = 0; i < 90; i++) { const x = L + r() * W, y = 28.35 + r() * 0.5; blob(g, x, y, 0.55, 0.42, ['#0f4d3a', '#17603f', '#0b3d33'][i % 3]); }
  for (let i = 0; i < 150; i++) blob(g, L + r() * W, 28.3 + r() * 0.7, 0.09, 0.08, i % 4 ? css(C.pink) : '#fff');
  g.fillStyle = 'rgba(10,60,50,.5)'; for (let i = 0; i < 16; i++) g.fillRect(L + r() * W, 24.4 + r() * 3, 2 + r() * 3, 0.1);
  // Terrace of large pink slabs.
  g.fillStyle = gradient(g, 25, 0, [[0, '#f9d8cb'], [1, '#f2b9ae']]); g.fillRect(L, 0, W, 24.8);
  g.strokeStyle = 'rgba(214,140,138,.55)'; g.lineWidth = 0.06;
  for (let y = 1.6; y < 24.8; y += 3.3) { g.beginPath(); g.moveTo(L, y); g.lineTo(R, y); g.stroke(); }
  for (let x = -9.9; x < R; x += 3.3) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 24.8); g.stroke(); }
  g.fillStyle = '#fff6ea'; g.fillRect(L, 24.62, W, 0.2);
  // Hard palm shadows across the deck.
  palm(g, -10.4, 3, 15, 4.6, '#cf8f9c', '#cf8f9c'); palm(g, 11, 6, 13, -3.2, '#cf8f9c', '#cf8f9c');
  // Trees along the horizon.
  palm(g, -8.9, 28.4, 11.5, 1.5, '#6d2f3c', '#0c4a3a', '#6fbf7f'); palm(g, 8.6, 28.4, 9.5, 0.7, '#6d2f3c', '#0c4a3a', '#6fbf7f'); palm(g, -6.4, 28.4, 7.6, -0.6, '#6d2f3c', '#0c4a3a', '#6fbf7f');
  // Pool coping: white stone with a thin tile line.
  const grow = (k) => POOL.map(([x, y]) => [x * (1 + k / 6.2), 17.7 + (y - 17.7) * (1 + k / 6)]);
  g.lineJoin = 'round'; path(g, grow(0.45)); g.fillStyle = '#cf8f9c'; g.save(); g.translate(0.22, -0.2); g.fill(); g.restore();
  g.fillStyle = '#fffaf0'; g.fill(); path(g, grow(0.12)); g.fillStyle = '#2f86c4'; g.fill();
  // Shooter lane: awning stripes.
  for (let y = 0; y < 38; y += 1.6) { g.fillStyle = (y / 1.6) % 2 < 1 ? '#fffaf0' : css(C.coral); g.fillRect(10.05, y, 1.42, 1.6); }
  // Deck lettering, sunglasses and a cold drink between the slingshots.
  lettering(g, S, 'Long Weekend', 0, 9.75, 1.6, css(C.pink), { fit: 6.6, font: SCRIPT, weight: '400', shadow: '#fffaf0', rot: 0.03 });
  lettering(g, S, 'POOLSIDE MOTEL', 0, 8.35, 0.42, css(C.navy));
  lettering(g, S, 'WAVE', -8.35, 19, 1.0, css(C.sky), { rot: Math.PI / 2 }); lettering(g, S, 'COAST ROAD', 0.6, 24.15, 0.42, css(C.navy));
  lettering(g, S, 'NO RUNNING', -5.7, 7.05, 0.42, css(C.coral), { rot: -0.52 }); lettering(g, S, 'NO LIFEGUARD', 5.7, 7.05, 0.42, css(C.coral), { rot: 0.52 });
  for (let i = 0; i < 46; i++) { const x = 5 + r() * 4.8, y = 21.5 + r() * 4; g.save(); g.translate(x, y); g.rotate(r() * 6); blob(g, 0, 0, 0.13, 0.07, i % 5 ? css(C.pink) : '#ff8ab5'); g.restore(); }
  grain(g, c.width, c.height, 0.1);
  return texture(c);
}

// Tiled bottom of the pool with a mosaic sun.
export function poolFloorArt() {
  const S = 80, w = 12.6 * S, h = 12.4 * S, [c, g] = canvas(w, h);
  g.setTransform(S, 0, 0, -S, 6.3 * S, 23.9 * S);
  g.fillStyle = gradient(g, 24, 12, [[0, '#2f9fd0'], [1, '#6fd0e6']]); g.fillRect(-6.3, 11.5, 12.6, 12.4);
  const rays = 16; g.save(); g.translate(0, 19);
  for (let i = 0; i < rays; i++) { g.rotate((Math.PI * 2) / rays); g.fillStyle = i % 2 ? '#ffd45c' : '#ff8f6b'; path(g, [[-0.42, 1.9], [0.42, 1.9], [0, i % 2 ? 3.7 : 3]]); g.fill(); }
  g.restore(); blob(g, 0, 19, 1.65, 1.65, '#fff3cf'); blob(g, 0, 19, 1.4, 1.4, '#ffc531');
  lettering(g, S, 'DEEP', 0, 19, 0.75, '#e0633f');
  g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineWidth = 0.035;
  for (let k = -6.3; k < 24; k += 0.5) { g.beginPath(); g.moveTo(-6.3, k); g.lineTo(6.3, k); g.moveTo(k, 11); g.lineTo(k, 24); g.stroke(); }
  return texture(c);
}

// Tileable net of light, for the pool floor and the surface.
export function causticArt(sharp) {
  const n = 256, r = rng(sharp ? 3 : 14), [c, g] = canvas(n, n), im = g.createImageData(n, n);
  const pts = Array.from({ length: 22 }, () => [r() * n, r() * n]);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let a = 1e9, b = 1e9;
    for (const p of pts) { let dx = Math.abs(x - p[0]), dy = Math.abs(y - p[1]) * 1.5; dx = Math.min(dx, n - dx); dy = Math.min(dy, n * 1.5 - dy); const d = Math.hypot(dx, dy); if (d < a) { b = a; a = d; } else if (d < b) b = d; }
    const e = Math.max(0, 1 - (b - a) / (sharp ? 5 : 13)); im.data.set([255, 255, 255, 255 * (sharp ? e * e * 0.95 : e * 0.6)], (y * n + x) * 4);
  }
  g.putImageData(im, 0, 0);
  return texture(c, { repeat: 1 });
}

export function roadArt() {
  const [c, g] = canvas(256, 128);
  g.fillStyle = css(C.road); g.fillRect(0, 0, 256, 128); g.fillStyle = '#fff'; g.fillRect(0, 7, 256, 5); g.fillRect(0, 116, 256, 5);
  g.fillStyle = css(C.yellow); g.fillRect(40, 60, 130, 8); grain(g, 256, 128, 0.12);
  const t = texture(c, { repeat: 1 }); t.repeat.set(1 / 4, 1 / 2.2); return t;
}
export function boardArt() {
  const [c, g] = canvas(256, 128);
  g.fillStyle = '#fffaf0'; g.fillRect(0, 0, 256, 128); g.fillStyle = css(C.aqua); g.fillRect(0, 14, 256, 14); g.fillRect(0, 100, 256, 14);
  g.fillStyle = 'rgba(120,150,190,.35)'; for (let x = 8; x < 256; x += 16) g.fillRect(x, 34, 5, 60);
  const t = texture(c, { repeat: 1 }); t.repeat.set(1 / 3, 1 / 2.3); return t;
}

export function plateArt(label, { bg = '#fffaf0', ink = css(C.coral), w = 512, h = 128, script = false, border = true } = {}) {
  const [c, g] = canvas(w, h);
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  if (border) { g.strokeStyle = ink; g.lineWidth = h * 0.045; g.strokeRect(h * 0.07, h * 0.07, w - h * 0.14, h - h * 0.14); }
  let size = h * (script ? 0.8 : 0.58); const font = () => { g.font = `${script ? '400' : '700'} ${size}px ${script ? SCRIPT : SANS}`; };
  font(); while (g.measureText(label).width > w * 0.86) { size -= 2; font(); }
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = ink; g.fillText(label, w / 2, h * 0.53);
  return texture(c);
}
export function capArt(label, bg, ink = '#fffaf0') {
  const [c, g] = canvas(256, 256);
  g.fillStyle = css(bg); g.fillRect(0, 0, 256, 256);
  g.fillStyle = ink; g.font = `700 ${label.length > 1 ? 92 : 168}px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, 128, 138);
  return texture(c);
}
// Stripes that wrap round a sphere or ring.
export function stripeArt(cols) {
  const [c, g] = canvas(cols.length * 32, 32);
  cols.forEach((k, i) => { g.fillStyle = css(k); g.fillRect(i * 32, 0, 33, 32); });
  return texture(c, { repeat: 1 });
}
export function frondArt() {
  const [c, g] = canvas(128, 512), r = rng(6);
  for (let y = 500; y > 14; y -= 13) {
    const u = 1 - y / 512, w = 62 * Math.sin(Math.PI * Math.min(1, u * 0.86 + 0.13));
    for (const s of [-1, 1]) { g.strokeStyle = r() < 0.3 ? '#7cc98a' : r() < 0.5 ? '#1f7a4a' : '#0f5a40'; g.lineWidth = 9; g.beginPath(); g.moveTo(64, y); g.lineTo(64 + s * w, y - 34); g.stroke(); }
  }
  g.fillStyle = '#cfe39a'; g.fillRect(61, 8, 6, 504);
  return texture(c);
}

// The horizon behind the table: sea and sky, painted low because the player looks down on it.
export function horizonArt() {
  const W = 2048, H = 1024, [c, g] = canvas(W, H), r = rng(17), hz = 780;
  g.fillStyle = gradient(g, 0, hz, [[0, '#0f1f5e'], [0.5, '#1b409e'], [0.8, '#3f84cf'], [0.94, '#8cc4ea'], [1, '#d8eef4']]); g.fillRect(0, 0, W, hz);
  g.save(); g.scale(1, -1); cloud(g, 420, -hz + 52, 62, 8); cloud(g, 640, -hz + 30, 34, 3); cloud(g, 1500, -hz + 66, 80, 22); cloud(g, 1010, -hz + 24, 26, 41); g.restore();
  g.fillStyle = gradient(g, hz, 940, [[0, '#0f3f8e'], [0.6, '#2378ba'], [1, '#63c6dc']]); g.fillRect(0, hz, W, 170);
  for (let i = 0; i < 260; i++) { const u = r() ** 1.6; g.fillStyle = `rgba(255,255,255,${0.35 + 0.6 * r()})`; g.fillRect(r() * W, hz + 4 + u * 150, 6 + u * 46 * r(), 1.4 + u * 3); }
  g.fillStyle = '#fff'; g.fillRect(0, 936, W, 7); g.fillStyle = '#f7e2b8'; g.fillRect(0, 943, W, 81);
  g.fillStyle = '#fffaf0'; path(g, [[1180, hz - 6], [1180, hz - 62], [1222, hz - 6]]); g.fill(); path(g, [[1174, hz - 6], [1174, hz - 48], [1150, hz - 6]]); g.fill(); g.fillStyle = css(C.coral); g.fillRect(1146, hz - 4, 80, 8);
  grain(g, W, H, 0.13);
  return texture(c);
}

// Ground around the machine: terrace, lawn, and the motel's big pool. 240 x 160 inches.
export function groundArt() {
  const S = 8, [c, g] = canvas(240 * S, 160 * S), r = rng(23);
  g.setTransform(S, 0, 0, -S, 120 * S, 110 * S);
  g.fillStyle = '#f4c5b8'; g.fillRect(-120, -50, 240, 160);
  g.strokeStyle = 'rgba(214,140,138,.6)'; g.lineWidth = 0.35;
  for (let k = -120; k <= 120; k += 14) { g.beginPath(); g.moveTo(k, -50); g.lineTo(k, 110); g.moveTo(-120, k); g.lineTo(120, k); g.stroke(); }
  g.fillStyle = '#248250'; g.fillRect(-120, 74, 240, 40); path(g, [[26, 110], [30, 12], [120, -6], [120, 110]]); g.fill();
  g.fillStyle = '#17603f'; for (let i = 0; i < 44; i++) g.fillRect(28 + r() * 90, 14 + r() * 80, 10 + r() * 16, 0.7);
  // Pool on the left, half in the shade of the trees.
  const rect = [[-112, -40], [-112, 62], [-24, 62], [-30, -40]];
  g.lineJoin = 'round'; path(g, rect); g.strokeStyle = '#fffaf0'; g.lineWidth = 5; g.stroke(); g.fillStyle = '#57bfe0'; g.fill(); g.save(); g.clip();
  g.fillStyle = '#1f66b4'; g.beginPath(); g.moveTo(-112, -40); g.lineTo(-112, 40);
  for (let x = -112; x < -20; x += 3) g.lineTo(x + r() * 5, 34 - (x + 112) * 0.55 + (r() - 0.5) * 9); g.lineTo(-20, -40); g.fill();
  for (let i = 0; i < 300; i++) { g.fillStyle = r() < 0.7 ? '#fff' : '#bdeaf5'; const y = -40 + r() * 100; g.fillRect(-112 + r() * 90, y, 0.6 + r() * 2.4, 0.4); }
  g.restore();
  for (const [x, y, h, a] of [[36, 58, 44, 2.5], [-20, 66, 38, 2.7]]) {
    // Painted aside first, so overlapping leaves do not darken each other.
    const [c2, q] = canvas(c.width, c.height); q.setTransform(g.getTransform());
    q.translate(x, y); q.rotate(a); palm(q, 0, 0, h, 8, '#c39bb8', '#c39bb8');
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'multiply'; g.drawImage(c2, 0, 0); g.restore();
  }
  grain(g, c.width, c.height, 0.1);
  return texture(c);
}

export function scoreArt(label, color) {
  const [c, g] = canvas(80 + label.length * 72, 150);
  g.font = `italic 800 112px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.strokeStyle = css(C.navy); g.lineWidth = 22; g.strokeText(label, c.width / 2, 80); g.strokeStyle = '#fffaf0'; g.lineWidth = 10; g.strokeText(label, c.width / 2, 80);
  g.fillStyle = css(color); g.fillText(label, c.width / 2, 80);
  return texture(c);
}
export function titleArt(label) {
  const [c, g] = canvas(1200, 460);
  g.font = `italic 800 300px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const k = Math.min(1, 1080 / g.measureText(label).width); g.translate(600, 215); g.scale(k, k);
  g.fillStyle = css(C.pink); g.fillText(label, 14, 16); g.fillStyle = '#fffaf0'; g.fillText(label, 0, 0);
  return c;
}
