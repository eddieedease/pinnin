// Procedural grunge: worn metal, grime, stencils, playfield print, posters.
import * as THREE from 'three';

const FONT = 'Impact, Haettenschweiler, "Arial Narrow Bold", sans-serif';
const css = (hex, a = 1) => `rgba(${hex >> 16},${(hex >> 8) & 255},${hex & 255},${a})`;
const rng = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const N = 512;

export function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.round(w); c.height = Math.round(h);
  return [c, c.getContext('2d')];
}
export function texture(c, { color = true, repeat } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); }
  return t;
}

// Tileable fractal value noise, stretched to 0..1.
function noise(seed, base = 4, octaves = 6) {
  const out = new Float32Array(N * N), r = rng(seed);
  let amp = 1;
  for (let o = 0, f = base; o < octaves; o++, f *= 2, amp *= 0.55) {
    const grid = Float32Array.from({ length: f * f }, r);
    for (let y = 0; y < N; y++) {
      const gy = (y / N) * f, y0 = Math.floor(gy), y1 = (y0 + 1) % f; let v = gy - y0; v = v * v * (3 - 2 * v);
      for (let x = 0; x < N; x++) {
        const gx = (x / N) * f, x0 = Math.floor(gx), x1 = (x0 + 1) % f; let u = gx - x0; u = u * u * (3 - 2 * u);
        const a = grid[y0 * f + x0], b = grid[y0 * f + x1], c = grid[y1 * f + x0], d = grid[y1 * f + x1];
        out[y * N + x] += amp * (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v);
      }
    }
  }
  let lo = Infinity, hi = -Infinity;
  for (const v of out) { if (v < lo) lo = v; if (v > hi) hi = v; }
  return out.map((v) => (v - lo) / (hi - lo));
}
let NA, NB, NC, GRIME, CHIPS;   // filled in by artSteps()
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const pixels = (fn) => {
  const [c, g] = canvas(N, N), im = g.createImageData(N, N);
  for (let i = 0; i < N * N; i++) { const p = fn(i, i % N, Math.floor(i / N)); im.data.set(p, i * 4); }
  g.putImageData(im, 0, 0);
  return c;
};

// Alpha tiles laid over any painted canvas.
const makeGrime = () => pixels((i) => [14, 11, 8, 255 * 0.85 * smooth(0.42, 0.95, NA[i] * 0.6 + NB[i] * 0.55)]);
const makeChips = () => pixels((i) => {
  const n = NB[i] * 0.55 + NC[i] * 0.45, a = smooth(0.66, 0.68, n), bare = smooth(0.71, 0.73, n);
  return [92 + bare * 40, 52 + bare * 78, 30 + bare * 98, 255 * a];
});

// The shared noise everything else is painted with, in slices so the loading bar can move.
export const artSteps = () => [
  () => { NA = noise(11); }, () => { NB = noise(77, 3); }, () => { NC = noise(5, 32, 4); },
  () => { GRIME = makeGrime(); CHIPS = makeChips(); },
];

export function weather(g, w, h, { grime = 1, chips = 1, scratches = 40, scale = 1, seed = 3 } = {}) {
  const r = rng(seed);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  const lay = (tile, alpha, s) => {
    g.globalAlpha = alpha; const p = g.createPattern(tile, 'repeat');
    p.setTransform(new DOMMatrix().translate(r() * N, r() * N).scale(s)); g.fillStyle = p; g.fillRect(0, 0, w, h);
  };
  if (chips) lay(CHIPS, chips, scale * 0.8);
  if (grime) { lay(GRIME, grime, scale * 1.7); lay(GRIME, grime * 0.5, scale * 0.6); }
  for (let i = 0; i < scratches; i++) {
    g.globalAlpha = 0.08 + r() * 0.22; g.strokeStyle = r() < 0.6 ? '#d8cfbc' : '#0a0806'; g.lineWidth = 0.5 + r() * 1.6;
    const x = r() * w, y = r() * h, a = r() * 7, l = (0.03 + r() * 0.16) * Math.max(w, h);
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + r() * 14, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  g.restore();
}

// Painted steel that has chipped down to rust and bare metal. Returns material maps.
export function wornMetal({ paint = 0x6d7275, wear = 0.42, stripes = 0, repeat = 1 / 9, shift = 0 }) {
  const P = [paint >> 16, (paint >> 8) & 255, paint & 255];
  const at = (T, x, y) => T[(((y + shift * 91) % N) * N) + ((x + shift * 53) % N)];
  const orm = canvas(N, N), bump = canvas(N, N), oi = orm[1].createImageData(N, N), bi = bump[1].createImageData(N, N);
  const map = pixels((i, x, y) => {
    const n = at(NA, x, y) * 0.7 + at(NC, x, y) * 0.3, m = at(NB, x, y), fine = at(NC, y, x);
    const streak = at(NA, (x * 3) % N, Math.floor(y / 7));
    const paintA = smooth(wear - 0.015, wear + 0.015, n), bare = (1 - paintA) * smooth(wear - 0.07, wear - 0.13, n);
    const rustA = 1 - paintA - bare;
    let base = P;
    if (stripes && ((x + y) / (N / stripes)) % 1 < 0.5) base = [24, 22, 20];
    const shade = (0.62 + 0.5 * m) * (0.9 + 0.2 * fine) * (1 - 0.4 * smooth(0.55, 0.9, streak));
    const rust = [118 + 60 * fine, 58 + 34 * fine, 26 + 14 * fine], steel = [92 + 46 * fine, 88 + 44 * fine, 82 + 42 * fine];
    const bleed = paintA * smooth(wear + 0.12, wear + 0.02, n) * 0.55;
    const c = [0, 1, 2].map((k) => {
      const p = base[k] * shade * (1 - bleed) + rust[k] * 0.8 * bleed;
      return p * paintA + rust[k] * rustA * (0.6 + 0.4 * m) + steel[k] * bare;
    });
    oi.data.set([255, 255 * (0.62 * paintA + 0.95 * rustA + 0.42 * bare + (fine - 0.5) * 0.15), 255 * (0.15 * paintA + 0.1 * rustA + 0.85 * bare), 255], i * 4);
    const hgt = 150 * paintA + 95 * bare + (70 + 90 * fine) * rustA; bi.data.set([hgt, hgt, hgt, 255], i * 4);
    return [...c, 255];
  });
  orm[1].putImageData(oi, 0, 0); bump[1].putImageData(bi, 0, 0);
  const rough = texture(orm[0], { color: false, repeat });
  return { map: texture(map, { repeat }), roughnessMap: rough, metalnessMap: rough, bumpMap: texture(bump[0], { color: false, repeat }), bumpScale: 1.5, roughness: 1, metalness: 1 };
}

export function concrete() {
  const map = pixels((i, x, y) => {
    const n = NA[i], m = NB[i], f = NC[i], crack = Math.abs(NA[((y * N + ((x + 200) % N)))] - 0.5) < 0.004 ? 0.45 : 1;
    const v = (48 + 34 * n + 22 * f) * crack * (1 - 0.45 * smooth(0.5, 0.75, m));
    return [v * 1.03, v * 0.97, v * 0.88, 255];
  });
  const rough = pixels((i) => { const wet = smooth(0.52, 0.6, NB[i]); return [255, 255 * (0.95 - 0.83 * wet), 0, 255]; });
  return { map, rough };
}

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

export function playfieldArt(bounds, C) {
  const S = 80, W = bounds.right - bounds.left, H = bounds.top - bounds.bottom, r = rng(42);
  const [c, g] = canvas(W * S, H * S);
  g.setTransform(S, 0, 0, -S, -bounds.left * S, bounds.top * S);
  const poly = (pts, fill) => { g.fillStyle = fill; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); g.fill(); };
  const disc = (x, y, rad, fill) => { g.fillStyle = fill; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill(); };
  const line = (pts, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.stroke(); };

  // Ground: mismatched steel plates, seams and rivets.
  g.fillStyle = '#4a463c'; g.fillRect(bounds.left, 0, W, H);
  for (let y = 0; y < 45; y += 5.6) {
    let x = bounds.left;
    while (x < bounds.right) {
      const w = 3.5 + r() * 5;
      g.fillStyle = ['#57503f', '#454840', '#5e4a38', '#3d4440', '#655a45'][Math.floor(r() * 5)]; g.fillRect(x, y, w, 5.6);
      line([[x, y], [x, y + 5.6]], 0.07, '#16130f'); line([[x, y], [x + w, y]], 0.07, '#16130f');
      for (let k = 0.35; k < 5.4; k += 0.95) { disc(x + 0.28, y + k, 0.085, '#1c1814'); disc(x + 0.265, y + k + 0.02, 0.06, '#847a66'); }
      x += w;
    }
  }

  // Centre piece: gas-mask figure over a slum skyline, printed like an old poster.
  g.save();
  poly([[-6.7, 13.2], [6.7, 13.2], [7.1, 21.4], [4.2, 24.9], [-4.2, 24.9], [-7.1, 21.4]], '#b9a683'); g.clip();
  disc(0, 19.9, 4.7, css(C.blood));
  for (const [n, tall, col] of [[13, 8.2, '#7f6c50'], [19, 5.6, '#4a3d2e']]) for (let i = 0; i < n; i++) {
    const w = 15 / n, x = -7.5 + i * w, h = (0.45 + r() * 0.55) * tall;
    g.fillStyle = col; g.fillRect(x, 13, w * 1.02, h);
    if (r() < 0.6) g.fillRect(x + w * 0.2, 13 + h, w * 0.5, 0.35);
    if (r() < 0.5) line([[x + w / 2, 13 + h], [x + w / 2, 14.3 + h]], 0.06, col);
    g.fillStyle = 'rgba(20,14,8,.55)';
    for (let q = 0.4; q < h - 0.3; q += 0.42) for (let u = 0.12; u < w - 0.15; u += 0.24) if (r() < 0.55) g.fillRect(x + u, 13 + q, 0.12, 0.18);
  }
  for (let i = 0; i < 5; i++) { const y = 18 + i * 1.1; g.strokeStyle = '#1b1510'; g.lineWidth = 0.05; g.beginPath(); g.moveTo(-7.2, y + r()); g.quadraticCurveTo(0, y - 1.6, 7.2, y + r()); g.stroke(); }
  // Halftone falling off from the edges.
  g.fillStyle = 'rgba(24,16,10,.6)';
  for (let y = 13; y < 25; y += 0.26) for (let x = -7.2; x < 7.2; x += 0.26) {
    const d = Math.hypot(x, y - 19.4) / 7.4, q = 0.17 * Math.max(0, d - 0.45); if (q > 0.01) { g.beginPath(); g.arc(x + ((y / 0.26) % 2 < 1 ? 0.13 : 0), y, q, 0, 7); g.fill(); }
  }
  const ink = '#14100c', shape = (fill, fn) => { g.fillStyle = fill; g.beginPath(); fn(g); g.closePath(); g.fill(); };
  shape(ink, () => { g.moveTo(-5.8, 13); g.bezierCurveTo(-5.2, 15.4, -3.5, 15.8, -3.2, 17); g.bezierCurveTo(-3.9, 21.5, -2.6, 24.1, 0, 24.3); g.bezierCurveTo(2.6, 24.1, 3.9, 21.5, 3.2, 17); g.bezierCurveTo(3.5, 15.8, 5.2, 15.4, 5.8, 13); });
  shape('#3a2f24', () => { g.moveTo(-2.5, 16.6); g.bezierCurveTo(-3.1, 21, -2, 23.2, 0, 23.4); g.bezierCurveTo(2, 23.2, 3.1, 21, 2.5, 16.6); });
  shape('#8d8462', () => { g.moveTo(-1.3, 15.4); g.bezierCurveTo(-2.7, 17.4, -2.6, 20.8, -1.7, 21.6); g.bezierCurveTo(-0.7, 22.1, 0.7, 22.1, 1.7, 21.6); g.bezierCurveTo(2.6, 20.8, 2.7, 17.4, 1.3, 15.4); });
  shape('rgba(20,14,8,.45)', () => { g.moveTo(0.35, 15.4); g.bezierCurveTo(0.5, 18, 0.4, 20, 0.5, 21.9); g.bezierCurveTo(1.2, 21.9, 1.6, 21.7, 1.7, 21.6); g.bezierCurveTo(2.6, 20.8, 2.7, 17.4, 1.3, 15.4); });
  for (const s of [-1, 1]) {
    line([[s * 2.1, 20.6], [s * 3.1, 21.4]], 0.32, '#241c14'); line([[s * 1.9, 17], [s * 3, 16.7]], 0.32, '#241c14');
    disc(s * 1.18, 19.6, 1.05, ink); disc(s * 1.18, 19.6, 0.9, '#6b6455'); disc(s * 1.18, 19.6, 0.76, '#2a0f08');
    disc(s * 1.18, 19.55, 0.62, s < 0 ? css(C.hazard) : '#7a2415'); disc(s * 1.18 + 0.08, 19.45, 0.4, s < 0 ? '#e8c25a' : '#a8351c');
    poly([[s * 1.18 - 0.5, 19.75], [s * 1.18 - 0.05, 20.2], [s * 1.18 + 0.1, 20.1], [s * 1.18 - 0.4, 19.6]], 'rgba(240,225,190,.65)');
    g.lineCap = 'butt'; const hose = (w, col, dash) => { g.setLineDash(dash || []); g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(s * 0.9, 16.5); g.bezierCurveTo(s * 2.4, 16.2, s * 2.2, 14.6, s * 4.4, 13); g.stroke(); g.setLineDash([]); };
    hose(0.95, ink); hose(0.75, '#5b5240'); hose(0.75, '#1d1711', [0.1, 0.16]);
  }
  line([[0.75, 20.3], [1.1, 19.7], [0.95, 19.4], [1.5, 18.9]], 0.05, '#e8dcc0'); line([[1.1, 19.7], [1.7, 19.9]], 0.04, '#e8dcc0');
  disc(0, 16.7, 1.22, ink); disc(0, 16.7, 1.06, '#77705a'); disc(0, 16.7, 0.84, '#2b241b');
  for (let k = -2; k <= 2; k++) line([[-0.62, 16.7 + k * 0.26], [0.62, 16.7 + k * 0.26]], 0.1, '#8f866b');
  g.restore();
  line([[-6.7, 13.2], [6.7, 13.2], [7.1, 21.4], [4.2, 24.9], [-4.2, 24.9], [-7.1, 21.4], [-6.7, 13.2]], 0.14, '#17120d');

  // Hazard-striped approaches to the shots.
  const approach = (x0, y0, x1, y1, w, col) => {
    const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy);
    g.save(); g.translate(x0, y0); g.rotate(Math.atan2(dy, dx)); g.beginPath(); g.rect(0, -w / 2, l, w); g.clip();
    g.fillStyle = col; g.fillRect(0, -w / 2, l, w); g.fillStyle = '#15120e';
    for (let k = -3; k < l + 3; k += 1) { g.beginPath(); g.moveTo(k, -w / 2); g.lineTo(k + 0.5, -w / 2); g.lineTo(k + 0.5 + w, w / 2); g.lineTo(k + w, w / 2); g.fill(); }
    g.restore();
  };
  approach(-4.2, 23.1, -4.85, 25.2, 2.0, css(C.teal)); approach(4.2, 23.1, 4.85, 25.2, 2.0, css(C.blood));
  approach(-1.9, 26.3, 1.9, 26.3, 0.55, css(C.hazard));
  approach(10.15, 1, 10.15, 36, 0.3, css(C.hazard)); approach(11.35, 1, 11.35, 36, 0.3, css(C.hazard));
  for (let y = 7; y < 34; y += 4) stencil(g, S, '^', 10.75, y, 1.3, css(C.bone, 0.8));

  // Lettering, tags and stencilled notices.
  stencil(g, S, 'PinniN', 0, 11.55, 2.9, '#14100c', { rot: -0.02 }); stencil(g, S, 'PinniN', -0.07, 11.66, 2.9, css(C.hazard), { rot: -0.02 });
  for (let i = 0; i < 9; i++) { const x = -3.2 + r() * 6.2; line([[x, 10.4], [x, 10.3 - r() * 1.3]], 0.05 + r() * 0.05, css(C.hazard, 0.85)); }
  stencil(g, S, 'RUST DISTRICT', 0, 9.2, 0.95, css(C.bone));
  stencil(g, S, 'HACK', -8.35, 19.1, 1.05, css(C.hazard), { rot: Math.PI / 2 }); stencil(g, S, 'HACK', 8.35, 19.1, 1.05, css(C.hazard), { rot: -Math.PI / 2 });
  stencil(g, S, 'BLACK ICE', 0, 25.45, 0.75, css(C.bone));
  stencil(g, S, 'SECTOR 09', -5.6, 7, 0.55, css(C.bone, 0.6), { rot: -0.52 }); stencil(g, S, 'NO CREDIT NO ENTRY', 5.7, 7, 0.45, css(C.blood), { rot: 0.52 });
  stencil(g, S, 'DANGER 40000 V', -6.6, 32.8, 0.55, css(C.hazard), { rot: 0.3 });
  const tag = (x, y, s, col, w) => {   // loose spray-can scrawl
    g.strokeStyle = col; g.lineCap = g.lineJoin = 'round';
    for (const [lw, a] of [[w * 1.9, 0.22], [w, 0.85]]) { const q = rng(Math.round(x * 100 + y * 7) + 999); g.globalAlpha = a; g.lineWidth = lw; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 9; k++) g.quadraticCurveTo(x + (k + q()) * s * 0.5, y + (q() - 0.5) * 3.2 * s, x + (k + 1) * s * 0.42, y + (q() - 0.5) * 1.7 * s); g.stroke(); }
    g.globalAlpha = 1;
  };
  tag(-6.4, 37.3, 0.75, css(C.teal), 0.13); tag(4.2, 34.6, 0.8, css(C.blood), 0.14); tag(-2.2, 31.8, 0.9, css(C.bone), 0.1); tag(-9.4, 25.2, 0.35, css(C.blood), 0.1); tag(-1.6, 7.6, 0.75, css(C.blood), 0.1);
  for (const [x, y] of [[5.2, 14.2], [-6.2, 23.4]]) for (let k = 0; k < 26; k++) { g.fillStyle = '#14100c'; g.fillRect(x + k * 0.05, y, r() * 0.045, 0.5); }

  weather(g, c.width, c.height, { grime: 0.7, chips: 0.9, scratches: 420, scale: 1.3 });
  // Dark ball-swirl wear around the flippers and lanes.
  g.save(); g.globalCompositeOperation = 'multiply';
  for (const [x, y, rad] of [[0, 5, 6], [-8.9, 24, 4], [8.9, 24, 4], [0, 34, 8]]) { const q = g.createRadialGradient(x, y, 0.5, x, y, rad); q.addColorStop(0, 'rgba(70,58,44,.75)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
  g.restore();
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

export const greaseMap = () => texture(pixels((i) => [255, 255 * (0.42 + 0.45 * NA[i] + 0.15 * NC[i]), 90 * smooth(0.6, 0.75, NB[i]), 255]), { color: false, repeat: 2 });

// Wired safety glass with grime creeping in from the frame and one bullet hole.
export function platformArt(C) {
  const S = 90, w = 10.6 * S, h = 11.4 * S, [c, g] = canvas(w, h), r = rng(8);
  g.fillStyle = 'rgba(52,58,48,.38)'; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(28,26,22,.8)'; g.lineWidth = 2.2;
  for (let k = -h; k < w + h; k += 44) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + h, h); g.moveTo(k, h); g.lineTo(k + h, 0); g.stroke(); }
  const e = g.createRadialGradient(w / 2, h / 2, w * 0.3, w / 2, h / 2, w * 0.72); e.addColorStop(0, 'rgba(30,22,14,0)'); e.addColorStop(1, 'rgba(30,20,12,.85)'); g.fillStyle = e; g.fillRect(0, 0, w, h);
  const hx = 7.9 * S, hy = 5.2 * S; g.strokeStyle = 'rgba(225,225,205,.75)';
  for (let i = 0; i < 17; i++) { let a = r() * 7, x = hx, y = hy; g.lineWidth = 0.8 + r() * 1.6; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { a += (r() - 0.5) * 0.7; x += Math.cos(a) * 34 * r() + Math.cos(a) * 10; y += Math.sin(a) * 34 * r() + Math.sin(a) * 10; g.lineTo(x, y); } g.stroke(); }
  g.fillStyle = '#0c0a08'; g.beginPath(); g.arc(hx, hy, 9, 0, 7); g.fill();
  g.setTransform(S, 0, 0, -S, 5.3 * S, 41.8 * S);
  stencil(g, S, 'THE GRID', 0.1, 36, 1.5, css(C.bone, 0.95), { rot: 0.03 });
  g.strokeStyle = css(C.hazard); g.lineWidth = 0.26; g.beginPath(); g.moveTo(-2.6, 38.9); g.lineTo(-4.1, 40.5); g.moveTo(-4.1, 39.5); g.lineTo(-4.1, 40.5); g.lineTo(-3.1, 40.5); g.stroke();
  weather(g, w, h, { grime: 0.35, chips: 0, scratches: 70 });
  return texture(c);
}

// Expanded steel mesh for ramp floors.
export function meshArt() {
  const [c, g] = canvas(256, 256);
  g.strokeStyle = '#8b8172'; g.lineWidth = 15;
  for (let y = -64; y <= 320; y += 64) for (let x = -64; x <= 320; x += 128) for (const o of [0, 64]) {
    g.beginPath(); g.moveTo(x + o, y + (o ? 32 : 0)); g.lineTo(x + o + 64, y + (o ? 0 : 32)); g.moveTo(x + o, y + (o ? 32 : 64)); g.lineTo(x + o + 64, y + (o ? 64 : 32)); g.stroke();
  }
  g.globalCompositeOperation = 'source-atop'; g.globalAlpha = 0.9; g.drawImage(CHIPS, 0, 0); g.drawImage(GRIME, 0, 0);
  return texture(c, { repeat: 1 / 1.6 });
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
  weather(g, w, h, { grime: 0.8, chips: 1, scratches: 26, scale: 0.7, seed });
  return texture(c);
}

// Round lamp lens or bumper cap with a stencilled mark.
export function capArt(label, bg, { stripes = false, seed = 5 } = {}) {
  const [c, g] = canvas(256, 256);
  g.fillStyle = css(bg); g.fillRect(0, 0, 256, 256);
  if (stripes) { g.fillStyle = '#17130f'; for (let k = 0; k < 12; k += 2) { g.beginPath(); g.moveTo(128, 128); g.arc(128, 128, 180, (k * Math.PI) / 6, ((k + 1) * Math.PI) / 6); g.fill(); } g.fillStyle = css(bg); g.beginPath(); g.arc(128, 128, 78, 0, 7); g.fill(); }
  g.fillStyle = '#17120d'; g.font = `${label.length > 1 ? 104 : 190}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, 128, 138);
  weather(g, 256, 256, { grime: 0.6, chips: 0.9, scratches: 14, scale: 0.5, seed });
  return texture(c);
}

// Alley wall behind the machine: stained blockwork, posters, graffiti.
export function wallArt(C) {
  const W = 2048, H = 1024, [c, g] = canvas(W, H), r = rng(21);
  g.fillStyle = '#4b443a'; g.fillRect(0, 0, W, H);
  for (let y = 0; y < H; y += 44) for (let x = (y / 44) % 2 ? -50 : 0; x < W; x += 100) { const v = 48 + r() * 34; g.fillStyle = `rgb(${v * 1.05},${v * 0.95},${v * 0.8})`; g.fillRect(x + 2, y + 2, 96, 40); }
  const poster = (x, y, w, h, bg, big, small) => {
    g.save(); g.translate(x, y); g.rotate((r() - 0.5) * 0.12); g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = '#18120d'; g.textAlign = 'center';
    let s = h * 0.34; g.font = `${s}px ${FONT}`; while (g.measureText(big).width > w * 0.88) g.font = `${(s -= 2)}px ${FONT}`;
    g.fillText(big, w / 2, h * 0.52); g.font = `${h * 0.08}px ${FONT}`; g.fillText(small, w / 2, h * 0.7); g.fillRect(w * 0.08, h * 0.78, w * 0.84, h * 0.04); g.restore();
  };
  for (let i = 0; i < 15; i++) { const p = [['OBEY', 'CURFEW 22:00'], ['WANTED', 'ORGAN DEBT'], ['SELL', 'YOUR MEMORY'], ['MEAT', 'IS OBSOLETE'], ['VOTE', 'NOBODY']][i % 5]; poster(60 + (i * 137) % 1850, 480 + r() * 260, 130 + r() * 50, 190 + r() * 60, ['#b7a57f', '#9c2a1c', '#c08d24', '#7f8a78'][i % 4], ...p); }
  g.lineCap = g.lineJoin = 'round';
  for (let i = 0; i < 9; i++) { g.strokeStyle = css([C.teal, C.blood, C.hazard, C.bone][i % 4], 0.75); g.lineWidth = 8 + r() * 10; let x = r() * W, y = 420 + r() * 380; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 10; k++) g.quadraticCurveTo(x + r() * 70, y + (r() - 0.5) * 240, (x += 28), y + (r() - 0.5) * 120); g.stroke(); }
  weather(g, W, H, { grime: 1, chips: 0.5, scratches: 60, scale: 1.6 });
  return texture(c);
}

// Soft round shadow for machines that skip live shadows.
export function blobArt() {
  const [c, g] = canvas(64, 64), q = g.createRadialGradient(32, 32, 4, 32, 32, 31);
  q.addColorStop(0, 'rgba(0,0,0,.75)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64);
  return texture(c);
}

export function smokeArt() {
  const c = pixels((i, x, y) => { const d = Math.hypot(x - 256, y - 256) / 256; return [200, 185, 160, 255 * smooth(0.35, 0.9, NA[i]) * smooth(1, 0.2, d)]; });
  return texture(c);
}
