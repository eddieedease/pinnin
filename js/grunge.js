// Procedural grime shared by the rougher tables: noise, worn metal, concrete, chips and scratches.
import { canvas, texture, rng } from './canvas.js';

export const N = 512;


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
export let NA, NB, NC, GRIME, CHIPS;   // filled in by artSteps()
export const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const pixels = (fn) => {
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
export function wornMetal({ paint = 0x6d7275, wear = 0.42, stripes = 0, repeat = 1 / 9, shift = 0, dirt = 1 }) {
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
    const shade = 1 + dirt * ((0.62 + 0.5 * m) * (0.9 + 0.2 * fine) * (1 - 0.4 * smooth(0.55, 0.9, streak)) - 1);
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
