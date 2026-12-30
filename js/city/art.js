// Halo City artwork: a clean master plan, bright facades and calm lettering.
import { canvas, texture, css, rng } from '../canvas.js';
import { COLORS as C, HALO, TOWER } from './layout.js';

export const SANS = '"Segoe UI Variable Display", "Segoe UI", "SF Pro Display", "Helvetica Neue", Roboto, Arial, sans-serif';
const path = (g, pts) => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); };
const dot = (g, x, y, r, fill) => { g.fillStyle = fill; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
const round = (g, x, y, w, h, r, fill) => { g.fillStyle = fill; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
// Trees seen from above.
const tree = (g, x, y, r, i = 0) => { dot(g, x + r * 0.25, y - r * 0.3, r, 'rgba(16,48,63,.22)'); dot(g, x, y, r, ['#6fae46', '#86c255', '#4f9a5b'][i % 3]); dot(g, x - r * 0.25, y + r * 0.25, r * 0.55, ['#8ccb5c', '#a9d96f', '#6db877'][i % 3]); };
function words(g, S, s, x, y, size, color, { weight = 600, rot = 0, space = 0 } = {}) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(1 / S, -1 / S);
  g.font = `${weight} ${size * S}px ${SANS}`; if ('letterSpacing' in g) g.letterSpacing = `${space * S}px`;
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(s, 0, 0); g.restore();
}

export function playfieldArt(bounds) {
  const S = 80, W = bounds.right - bounds.left, H = bounds.top - bounds.bottom, r = rng(77), [c, g] = canvas(W * S, H * S);
  g.setTransform(S, 0, 0, -S, -bounds.left * S, bounds.top * S); g.lineCap = g.lineJoin = 'round';
  g.fillStyle = '#9db4c0'; g.fillRect(bounds.left, 0, W, H);
  // City blocks, slightly different in tone, with small gardens in between.
  for (let x = -10.4; x < 12; x += 1.9) for (let y = 0; y < 44; y += 2.3) {
    round(g, x + 0.09, y + 0.09, 1.72, 2.12, 0.16, ['#b4c8d2', '#bccfd8', '#abc1cc'][Math.floor(r() * 3)]);
    if (r() < 0.2) { round(g, x + 0.22, y + 0.22, 1.46, 1.86, 0.3, '#93c06a'); for (let i = 0; i < 4; i++) tree(g, x + 0.5 + r() * 0.9, y + 0.5 + r() * 1.3, 0.17, i); }
  }
  // The canal behind the elevator, and the upper park.
  g.fillStyle = '#9cc87a'; path(g, [[-7.8, 31.1], [0, 34.3], [7.8, 31.1], [8, 40], [4, 43.6], [-4, 43.6], [-8, 40]]); g.fill();
  g.strokeStyle = '#eef5f7'; g.lineWidth = 0.7; path(g, [[-6.5, 33.4], [-3.9, 35.8], [0, 37], [3.9, 35.8], [6.5, 33.4]]); g.stroke(); for (const x of [-2.1, 0, 2.1]) { path(g, [[x, 41.5], [x, 38.6], [0, 37]]); g.stroke(); }
  for (let i = 0; i < 70; i++) { const x = (r() - 0.5) * 14.5, y = 33.5 + r() * 9; if (Math.abs(x) > 7 || y < 33 + (1 - Math.abs(x) / 8) * 1.7) continue; tree(g, x, y, 0.16 + r() * 0.16, i); }
  // Avenues from the flippers to every shot, all meeting the ring road.
  const roads = [[[-8.8, 2], [-8.9, 14], [-9, 24], [-9, 37]], [[8.8, 2], [8.9, 14], [9, 24], [9, 37]], [[2.2, 7], [0, 15], [-2.6, 21.5], [-3.3, 25.4]], [[-2.2, 7], [0.4, 15], [2.9, 21.5], [3.6, 25.4]], [[0.2, 7], [0.2, 14], [0.2, 22], TOWER], [[2.6, 7], [-3, 15.5], [-7.4, 21], [-9, 25]], [[-2.6, 7], [3, 15.5], [7.4, 21], [9, 25]]];
  const curve = ([a, b, d, e]) => { g.beginPath(); g.moveTo(...a); g.bezierCurveTo(...b, ...d, ...e); g.stroke(); };
  for (const [w, col] of [[1.95, '#e6eff3'], [1.62, '#5b7484'], [1.5, '#4f6878']]) { g.strokeStyle = col; g.lineWidth = w; roads.forEach(curve); g.beginPath(); g.arc(HALO.x, HALO.y, HALO.r + 0.85, 0, 7); g.stroke(); }
  g.strokeStyle = '#f7fbfc'; g.lineWidth = 0.07; g.setLineDash([0.55, 0.5]); roads.forEach(curve); g.beginPath(); g.arc(HALO.x, HALO.y, HALO.r + 0.85, 0, 7); g.stroke(); g.setLineDash([]);
  // Crossings in front of the shots.
  g.fillStyle = '#f7fbfc'; for (const [x, y, a] of [[-3.2, 24.1, 0.1], [3.45, 24.1, -0.1], [0.2, 24.4, 0], [-8.95, 21, 0], [8.95, 15.2, 0]]) { g.save(); g.translate(x, y); g.rotate(a); for (let i = -3; i <= 3; i++) g.fillRect(i * 0.23 - 0.065, -0.32, 0.13, 0.64); g.restore(); }
  // Pit under the Halo and the square around it.
  dot(g, HALO.x, HALO.y, HALO.r + 0.2, '#10303f');
  // Plaza between the flippers.
  g.fillStyle = '#c9dae2'; path(g, [[-3.4, 6.6], [-4.4, 9.2], [-3.2, 12.3], [3.2, 12.3], [4.4, 9.2], [3.4, 6.6], [2.3, 2.5], [-2.3, 2.5]]); g.fill();
  g.strokeStyle = 'rgba(20,184,154,.5)'; g.lineWidth = 0.05; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(0, 3.9, 1.3 + i * 0.42, 0.45, Math.PI - 0.45); g.stroke(); }
  words(g, S, 'HALO CITY', 0, 11.75, 0.62, '#10303f', { weight: 700, space: 0.16 });
  for (const [t, x, y, rot] of [['HOME VIA HELIX', -9.05, 14.9, Math.PI / 2], ['TAXI', 8.4, 18.9, Math.PI / 2]]) words(g, S, t, x, y, 0.5, '#f7fbfc', { rot, space: 0.06 });
  words(g, S, 'THIS WAY UP', 0.2, 25.6, 0.3, '#f7fbfc', { weight: 700, space: 0.05 });
  // The shooter lane is a runway.
  g.fillStyle = '#4f6878'; g.fillRect(10.05, 0, 1.5, 37); g.fillStyle = '#f7fbfc'; for (let y = 6; y < 36; y += 2) g.fillRect(10.69, y, 0.12, 1.1);
  return texture(c);
}

// The turning plaza: gardens, paths and the name around the rim.
export function haloArt() {
  const N = 1024, [c, g] = canvas(N, N), R = N / 2, r = rng(5); g.translate(R, R);
  dot(g, 0, 0, R - 2, '#f7fbfc'); dot(g, 0, 0, R * 0.965, '#14b89a'); dot(g, 0, 0, R * 0.95, '#f2f8f9');
  // Six slices: garden, water, garden, stone...
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.07, b = a + Math.PI / 3 - 0.14; g.fillStyle = ['#a9d77a', '#8fd3ea', '#bfe39a'][i % 3]; g.beginPath(); g.arc(0, 0, R * 0.8, a, b); g.arc(0, 0, R * 0.3, b, a, true); g.fill();
    if (i % 3 === 1) { g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 4; for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(0, 0, R * (0.38 + k * 0.11), a + 0.1, b - 0.1); g.stroke(); } }
    else for (let k = 0; k < 9; k++) { const q = a + 0.12 + r() * (b - a - 0.24), d = R * (0.36 + r() * 0.4); tree(g, Math.cos(q) * d, Math.sin(q) * d, 15 + r() * 13, k); }
  }
  // Pads where the three small buildings stand.
  for (let i = 0; i < 3; i++) { const a = -(i / 3) * Math.PI * 2, d = R * (3.1 / HALO.r); dot(g, Math.cos(a) * d, Math.sin(a) * d, R * 0.17, '#f7fbfc'); g.strokeStyle = '#ff6b35'; g.lineWidth = 6; g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d, R * 0.15, 0, 7); g.stroke(); }
  dot(g, 0, 0, R * 0.25, '#10303f'); for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.283; g.strokeStyle = i % 2 ? '#14b89a' : '#f7fbfc'; g.lineWidth = 7; g.beginPath(); g.moveTo(Math.cos(a) * R * 0.1, Math.sin(a) * R * 0.1); g.lineTo(Math.cos(a) * R * 0.22, Math.sin(a) * R * 0.22); g.stroke(); }
  g.font = `700 52px ${SANS}`; g.fillStyle = '#10303f'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const text = 'HALO CITY  •  THE CITY TURNS  •  '; for (let k = 0; k < 2; k++) for (let i = 0; i < text.length; i++) { const a = ((k * text.length + i) / (text.length * 2)) * Math.PI * 2; g.save(); g.rotate(a); g.fillText(text[i], 0, -R * 0.875); g.restore(); }
  return texture(c);
}

// One square of glass front: panes, floor edges, and which windows are lit at night. Repeats every 4 x 4 inches.
export function facadeArt(seed, glass = '#9fd6ea') {
  const N = 512, n = 8, s = N / n, r = rng(seed), [c, g] = canvas(N, N), [e, l] = canvas(N, N);
  g.fillStyle = '#f7fafb'; g.fillRect(0, 0, N, N); l.fillStyle = '#000'; l.fillRect(0, 0, N, N);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const q = g.createLinearGradient(0, y * s, 0, (y + 1) * s); q.addColorStop(0, '#e4f4fa'); q.addColorStop(0.25, glass); q.addColorStop(1, '#5fa9c8'); g.fillStyle = q; g.globalAlpha = 0.82 + r() * 0.18; g.fillRect(x * s + 3, y * s + 10, s - 6, s - 16); g.globalAlpha = 1;
    if (r() < 0.55) { l.fillStyle = ['#ffd98a', '#ffe9bf', '#ffc46b', '#bfeaff'][Math.floor(r() * 4)]; l.globalAlpha = 0.45 + r() * 0.55; l.fillRect(x * s + 3, y * s + 10, s - 6, s - 16); l.globalAlpha = 1; }
  }
  return { map: texture(c, { repeat: 0.25 }), night: texture(e, { repeat: 0.25 }) };
}

export function rampArt(color, plain) {
  const [c, g] = canvas(256, 256); g.fillStyle = '#eef5f7'; g.fillRect(0, 0, 256, 256);
  // Texture runs along the ramp: chevrons that point the way.
  if (plain) { g.fillStyle = '#d5e2e8'; g.fillRect(0, 0, 256, 256); g.fillStyle = css(color); for (const y of [14, 226]) g.fillRect(0, y, 256, 16); g.fillStyle = '#ffffff'; g.fillRect(40, 122, 150, 12); const q = texture(c, { repeat: 1 }); q.repeat.set(0.5, 1 / 2.2); return q; }
  g.strokeStyle = css(color); g.lineWidth = 26; g.lineJoin = 'miter'; g.beginPath(); g.moveTo(70, 40); g.lineTo(150, 128); g.lineTo(70, 216); g.stroke();
  const t = texture(c, { repeat: 1 }); t.repeat.set(0.5, 1 / 2.2); return t;
}

export function plateArt(label, { bg = '#ffffff', ink = '#10303f', w = 512, h = 128, weight = 700, space = 6 } = {}) {
  const [c, g] = canvas(w, h); g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.font = `${weight} ${h * 0.56}px ${SANS}`; if ('letterSpacing' in g) g.letterSpacing = `${space}px`;
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = ink; const k = Math.min(1, (w * 0.88) / g.measureText(label).width); g.translate(w / 2, h * 0.53); g.scale(k, k); g.fillText(label, 0, 0);
  return texture(c);
}
export function capArt(label, bg, ink = '#ffffff') {
  const [c, g] = canvas(256, 256); g.fillStyle = css(bg); g.fillRect(0, 0, 256, 256); g.strokeStyle = ink; g.lineWidth = 10; g.beginPath(); g.arc(128, 128, 108, 0, 7); g.stroke();
  g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${label.length > 2 ? 86 : 138}px ${SANS}`; g.fillText(label, 128, 136); return texture(c);
}
export function panelArt() {
  const [c, g] = canvas(256, 192); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 192);
  for (let x = 0; x < 5; x++) for (let y = 0; y < 3; y++) { const q = g.createLinearGradient(x * 49, y * 60, x * 49 + 46, y * 60 + 56); q.addColorStop(0, '#2f6fae'); q.addColorStop(0.5, '#173f72'); q.addColorStop(1, '#2a62a0'); g.fillStyle = q; g.fillRect(8 + x * 49, 9 + y * 60, 44, 54); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2; g.strokeRect(8 + x * 49, 9 + y * 60, 22, 54); }
  return texture(c);
}

// The city far below. Blocks sit on a 14 inch grid, which the towers and traffic in scene.js share.
export function groundArt() {
  const N = 1024, n = 8, s = N / n, r = rng(19), [c, g] = canvas(N, N), [e, l] = canvas(N, N);
  g.fillStyle = '#a9bcc7'; g.fillRect(0, 0, N, N); l.fillStyle = '#04080f'; l.fillRect(0, 0, N, N);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const X = x * s + 18, Y = y * s + 18, w = s - 36, k = r();
    round(g, X, Y, w, w, 10, k < 0.3 ? '#a8cf7c' : k < 0.4 ? '#7fcbe0' : '#e3ecf0');
    if (k < 0.3) for (let i = 0; i < 16; i++) tree(g, X + 10 + r() * (w - 20), Y + 10 + r() * (w - 20), 5 + r() * 6, i);
    g.fillStyle = '#f4f9fb'; for (let i = 0; i < 8; i++) { g.fillRect(x * s - 1, y * s + 8 + i * 16, 2, 8); g.fillRect(x * s + 8 + i * 16, y * s - 1, 8, 2); }
    for (let i = 0; i < 8; i++) for (const [px, py] of [[x * s - 9, y * s + 8 + i * 16], [x * s + 8 + i * 16, y * s + 9]]) { const q = l.createRadialGradient(px, py, 0, px, py, 13); q.addColorStop(0, 'rgba(255,205,120,.95)'); q.addColorStop(1, 'rgba(255,170,80,0)'); l.fillStyle = q; l.fillRect(px - 13, py - 13, 26, 26); }
  }
  return { map: texture(c, { repeat: 1 }), night: texture(e, { repeat: 1 }) };
}

export function sparkArt() { const [c, g] = canvas(64, 64), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#fff'); q.addColorStop(0.25, 'rgba(255,255,255,.8)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return texture(c); }

export function scoreArt(label, color) {
  const [c, g] = canvas(70 + label.length * 68, 150); g.font = `700 108px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.strokeStyle = 'rgba(16,48,63,.9)'; g.lineWidth = 20; g.strokeText(label, c.width / 2, 80); g.strokeStyle = '#ffffff'; g.lineWidth = 11; g.strokeText(label, c.width / 2, 80); g.fillStyle = css(color); g.fillText(label, c.width / 2, 80);
  return texture(c);
}
export function titleArt(label) {
  const [c, g] = canvas(1200, 460); g.font = `700 270px ${SANS}`; if ('letterSpacing' in g) g.letterSpacing = '10px'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.strokeStyle = css(C.jade); g.lineWidth = 20; g.beginPath(); g.ellipse(600, 225, 560, 170, -0.06, 0.35, Math.PI * 2 - 0.1); g.stroke();
  const k = Math.min(1, 940 / g.measureText(label).width); g.translate(600, 235); g.scale(k, k); g.strokeStyle = '#ffffff'; g.lineWidth = 40; g.lineJoin = 'round'; g.strokeText(label, 0, 0); g.fillStyle = css(C.ink); g.fillText(label, 0, 0); return c;
}
