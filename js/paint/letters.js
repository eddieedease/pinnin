// A hand-built graffiti alphabet. Every letter is a few thick, angular strokes, so the same shapes can become
// a finished piece (block, outline, fill, shine, drips) or a quick marker tag.
import { canvas, css, rng } from '../canvas.js';
import { weather } from '../grunge.js';

// [width, strokes]. Top is 0, bottom is 1.3.
const GLYPHS = {
  A: [1, [[[-0.02, 1.34], [0.36, 0.06], [0.66, 0.06], [1.04, 1.34]], [[0.1, 0.92], [1.0, 0.84]]]],
  B: [1, [[[0.12, 1.24], [0.12, 0.08], [0.74, 0.08], [0.9, 0.34], [0.68, 0.62], [0.12, 0.64]], [[0.62, 0.62], [1.0, 0.9], [0.8, 1.22], [-0.1, 1.24]]]],
  C: [1, [[[1.04, 0.3], [0.78, 0.06], [0.3, 0.08], [0.06, 0.4], [0.1, 0.95], [0.36, 1.24], [0.82, 1.22], [1.06, 0.94]]]],
  D: [1, [[[-0.08, 0.1], [0.66, 0.08], [1.0, 0.45], [0.96, 0.9], [0.66, 1.24], [-0.04, 1.24]], [[0.16, 0.1], [0.16, 1.24]]]],
  E: [0.98, [[[1.06, 0.02], [0.14, 0.12], [0.14, 1.22], [1.1, 1.3]], [[0.14, 0.68], [0.9, 0.6]]]],
  F: [0.95, [[[1.08, 0.02], [0.14, 0.12], [0.1, 1.38]], [[0.14, 0.7], [0.88, 0.62]]]],
  G: [1.04, [[[1.06, 0.3], [0.8, 0.06], [0.3, 0.08], [0.06, 0.4], [0.1, 0.95], [0.36, 1.24], [0.94, 1.22], [0.96, 0.7], [0.56, 0.72]]]],
  H: [1, [[[0.14, -0.06], [0.1, 1.36]], [[0.9, -0.06], [0.94, 1.36]], [[0.1, 0.74], [0.94, 0.58]]]],
  I: [0.5, [[[0.26, -0.06], [0.24, 1.36]]]],
  K: [1, [[[0.14, -0.06], [0.12, 1.36]], [[1.0, 0.0], [0.3, 0.68], [1.08, 1.36]]]],
  L: [0.9, [[[0.16, -0.08], [0.14, 1.2], [1.06, 1.28]]]],
  M: [1.25, [[[0.06, 1.36], [0.14, 0.1], [0.62, 0.84], [1.1, 0.1], [1.2, 1.36]]]],
  N: [1.02, [[[0.06, 1.36], [0.14, 0.12], [0.86, 1.18], [0.92, -0.06]]]],
  O: [1.04, [[[0.3, 0.06], [0.76, 0.06], [1.02, 0.4], [0.98, 0.95], [0.72, 1.24], [0.28, 1.24], [0.04, 0.92], [0.08, 0.38], [0.3, 0.06], [0.6, 0.06]]]],
  P: [1, [[[0.1, 1.38], [0.14, 0.08], [0.78, 0.08], [1.0, 0.38], [0.76, 0.76], [0.14, 0.8]]]],
  R: [1, [[[0.1, 1.36], [0.14, 0.08], [0.76, 0.08], [0.98, 0.36], [0.74, 0.7], [0.14, 0.74]], [[0.48, 0.72], [1.1, 1.36]]]],
  S: [1, [[[1.06, 0.18], [0.76, 0.06], [0.24, 0.1], [0.06, 0.36], [0.26, 0.6], [0.8, 0.7], [0.98, 0.95], [0.78, 1.22], [0.22, 1.24], [-0.08, 1.06]]]],
  T: [0.98, [[[-0.08, 0.18], [1.08, 0.06]], [[0.5, 0.12], [0.46, 1.38]]]],
  U: [1, [[[0.1, -0.06], [0.1, 0.9], [0.34, 1.22], [0.72, 1.22], [0.94, 0.9], [0.92, -0.06]]]],
  W: [1.3, [[[0.02, -0.06], [0.24, 1.2], [0.64, 0.42], [1.02, 1.2], [1.28, -0.06]]]],
  X: [1, [[[0.0, -0.04], [1.04, 1.36]], [[1.02, -0.06], [-0.04, 1.36]]]],
  V: [1, [[[0.0, -0.06], [0.48, 1.26], [1.02, -0.06]]]],
  Y: [1, [[[0.0, -0.04], [0.5, 0.66], [1.02, -0.06]], [[0.5, 0.6], [0.44, 1.38]]]],
  i: [0.46, [[[0.22, 0.52], [0.2, 1.34]], [[0.24, 0.06], [0.23, 0.3]]]],
  n: [0.92, [[[0.12, 1.34], [0.12, 0.48]], [[0.12, 0.78], [0.46, 0.52], [0.8, 0.66], [0.84, 1.34]]]],
};
const THICK = 0.3, INK = '#0d0b10';
const shade = (hex, k) => { const to = k > 0 ? 255 : 0, f = (s) => Math.round(((hex >> s) & 255) * (1 - Math.abs(k)) + to * Math.abs(k)); return `rgb(${f(16)},${f(8)},${f(0)})`; };
export const widthOf = (l) => (GLYPHS[l] ? GLYPHS[l][0] : 0.5);

// Draw a letter as solid shape, grown by `o` on all sides. Stroke ends are cut at a sharp angle.
function solid(g, l, size, o, color) {
  const [, strokes] = GLYPHS[l], half = THICK / 2; g.save(); g.scale(size, size); g.transform(1, 0, -0.13, 1, 0.08, 0); g.fillStyle = g.strokeStyle = color; g.lineJoin = 'miter'; g.miterLimit = 2.6; g.lineCap = 'butt';
  for (const s of strokes) {
    g.lineWidth = THICK + o * 2; g.beginPath(); s.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.stroke();
    for (const [end, prev, turn] of [[s[0], s[1], 1], [s.at(-1), s.at(-2), -1]]) {
      const dx = end[0] - prev[0], dy = end[1] - prev[1], d = Math.hypot(dx, dy), ux = dx / d, uy = dy / d, nx = -uy * half, ny = ux * half;
      g.beginPath(); g.moveTo(end[0] + nx - ux * 0.03, end[1] + ny - uy * 0.03); g.lineTo(end[0] - nx - ux * 0.03, end[1] - ny - uy * 0.03); g.lineTo(end[0] - nx * turn * 1.25 + ux * 0.19, end[1] - ny * turn * 1.25 + uy * 0.19); g.closePath(); g.fill(); if (o) { g.lineWidth = o * 2; g.stroke(); }
    }
  }
  g.restore();
}
const arrow = (g, x, y, a, s, color, o) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = g.strokeStyle = color; g.lineJoin = 'miter'; g.lineWidth = o * 2; g.beginPath(); [[-1.2, -0.16], [-0.1, -0.2], [-0.2, -0.52], [0.75, 0], [-0.2, 0.52], [-0.1, 0.2], [-1.0, 0.16]].forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0] * s, p[1] * s)); g.closePath(); g.fill(); if (o) g.stroke(); g.restore(); };

// One letter of a piece, in steps: fog, outline glow, block, ink, fill, dirt, shine, drips. color null = only a chalk sketch.
export function letter(g, l, x, y, size, color, { seed = 1, second = null, rot = 0, fog = true, glow = '#d9d2c0', drips = 2, arrows = false } = {}) {
  const r = rng(seed * 71 + 13), pad = size * 0.9, w = widthOf(l) * size, W = Math.ceil(w + pad * 2), H = Math.ceil(size * 1.3 + pad * 2);
  g.save(); g.translate(x, y); g.rotate(rot); g.translate(-pad - w / 2, -pad - size * 0.65);
  const on = (ctx, o, col, dx = 0, dy = 0) => { ctx.save(); ctx.translate(pad + dx, pad + dy); solid(ctx, l, size, o, col); if (arrows) arrow(ctx, w * (arrows > 0 ? 1.12 : -0.14), size * (arrows > 0 ? 1.2 : 0.16), arrows > 0 ? 0.35 : Math.PI + 0.3, size * 0.42, col, o * size); ctx.restore(); };
  if (color === null) {   // a rough sketch in chalk: outline only
    const [c, q] = canvas(W, H); on(q, 0.04, 'rgb(226,218,200)'); q.globalCompositeOperation = 'destination-out'; on(q, 0.014, '#000');
    q.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 260; i++) { q.globalAlpha = 0.7; q.beginPath(); q.arc(r() * W, r() * H, 1 + r() * size * 0.022, 0, 7); q.fill(); } g.drawImage(c, 0, 0); g.restore(); return;
  }
  const dx = size * 0.011, dy = size * 0.013, N = 9;
  if (fog) { g.save(); g.shadowColor = css(color, 0.55); g.shadowBlur = size * 0.3; on(g, 0.04, css(color, 0.5)); g.restore(); for (let i = 0; i < 90; i++) { const a = r() * 6.3, d = size * (0.55 + r() * 0.45); g.globalAlpha = 0.25 + r() * 0.5; g.fillStyle = css(color); g.beginPath(); g.arc(W / 2 + Math.cos(a) * d, H / 2 + Math.sin(a) * d, size * (0.003 + r() * r() * 0.016), 0, 7); g.fill(); } g.globalAlpha = 1; }
  if (glow) { on(g, 0.115, glow); on(g, 0.1, glow, dx * N, dy * N); }
  for (let k = N; k >= 0; k--) on(g, 0.06, INK, k * dx, k * dy);
  for (let k = N; k > 1; k--) on(g, 0.012, shade(color, -0.62 + k * 0.012), k * dx, k * dy);
  on(g, 0.055, INK);
  // The fill is painted on a sheet of its own, so dirt and highlights stay inside the letter.
  const [c, q] = canvas(W, H); on(q, 0, '#fff'); q.globalCompositeOperation = 'source-in';
  const f = q.createLinearGradient(0, pad, size * 0.25, pad + size * 1.3); f.addColorStop(0, shade(color, 0.34)); f.addColorStop(0.42, css(color)); f.addColorStop(0.7, second === null ? shade(color, -0.25) : css(second)); f.addColorStop(1, shade(second ?? color, -0.45)); q.fillStyle = f; q.fillRect(0, 0, W, H);
  q.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < 5; i++) { const bx = pad + r() * w, by = pad + size * (0.5 + r() * 0.8), br = size * (0.08 + r() * 0.16), b = q.createRadialGradient(bx, by, 0, bx, by, br); b.addColorStop(0, css(second ?? 0x0d0b10, 0.55)); b.addColorStop(1, css(second ?? 0x0d0b10, 0)); q.fillStyle = b; q.fillRect(bx - br, by - br, br * 2, br * 2); }
  for (let i = 0; i < 130; i++) { q.globalAlpha = 0.3 + r() * 0.5; q.fillStyle = r() < 0.5 ? '#f2ead8' : INK; const s = size * (0.002 + r() * r() * 0.014); q.beginPath(); q.arc(pad + r() * w, pad + r() * size * 1.3, s, 0, 7); q.fill(); } q.globalAlpha = 1;
  // Slashes across the letter, as if cut with a cap.
  q.strokeStyle = 'rgba(13,11,16,.5)'; q.lineWidth = size * 0.018; for (let i = 0; i < 3; i++) { const sy = pad + size * (0.25 + i * 0.4 + r() * 0.1); q.beginPath(); q.moveTo(pad - 10, sy + size * 0.1); q.lineTo(pad + w + 10, sy - size * 0.06); q.stroke(); }
  weather(q, W, H, { grime: 0.28, chips: 0.5, scratches: 12, scale: 0.55, seed: seed + 3 }); g.drawImage(c, 0, 0);
  // Rim light: the letter minus itself, shifted.
  const [e, z] = canvas(W, H); on(z, -0.022, '#fffaf0'); z.globalCompositeOperation = 'destination-out'; on(z, -0.018, '#000', size * 0.022, size * 0.026); g.globalAlpha = 0.9; g.drawImage(e, 0, 0); g.globalAlpha = 1;
  const low = GLYPHS[l][1].flat().filter((p) => p[1] > 1.1); for (let i = 0; i < drips && low.length; i++) { const p = low[Math.floor(r() * low.length)], px = pad + p[0] * size + (r() - 0.5) * size * 0.16 - size * 0.08, py = pad + p[1] * size, len = size * (0.14 + r() * 0.4); g.strokeStyle = r() < 0.35 ? INK : shade(color, -0.1); g.lineCap = 'round'; g.lineWidth = size * (0.012 + r() * 0.014); g.beginPath(); g.moveTo(px, py); g.lineTo(px, py + len); g.stroke(); g.lineWidth *= 1.7; g.beginPath(); g.moveTo(px, py + len - 1); g.lineTo(px, py + len); g.stroke(); }
  g.restore();
}

// A whole word, letters locked into each other. colors: one or a list; null in the list leaves a sketch.
export function piece(g, text, cx, cy, size, colors, o = {}) {
  const r = rng((o.seed || 1) * 17), list = [...text], tight = o.tight ?? 0.98, all = list.reduce((a, l) => a + widthOf(l) * size * tight + size * 0.16, 0); let x = cx - all / 2;
  list.forEach((l, i) => { const w = widthOf(l) * size * tight + size * 0.16, big = 1 + (r() - 0.5) * 0.14; if (GLYPHS[l]) letter(g, l, x + w / 2, cy + (r() - 0.5) * size * 0.14, size * big, Array.isArray(colors) ? colors[i % colors.length] : colors, { ...o, seed: (o.seed || 1) * 9 + i, rot: (r() - 0.5) * 0.14, arrows: o.arrows ? (i === 0 ? -1 : i === list.length - 1 ? 1 : 0) : 0 }); x += w; });
}

// A marker tag: the same letters as one nervous line, with a halo of overspray, a line under it and a few drips.
export function tag(g, text, cx, cy, size, color, { seed = 1, rot = -0.08, w = 0.09, drips = 2, line = true } = {}) {
  const r = rng(seed * 37 + 5), step = 0.86, all = [...text].reduce((a, l) => a + widthOf(l) * step + 0.04, 0); g.save(); g.translate(cx, cy); g.rotate(rot); g.scale(size, size); g.transform(1, 0, -0.25, 1, 0, 0); g.translate(-all / 2, -0.65); g.strokeStyle = color; g.lineCap = g.lineJoin = 'round';
  const draw = (width, alpha) => { const q = rng(seed * 91); g.globalAlpha = alpha; g.lineWidth = width; let x = 0; for (const l of text) { for (const s of (GLYPHS[l] || [0, []])[1]) { g.beginPath(); s.forEach((p, i) => { const px = x + p[0] * step + (q() - 0.5) * 0.09, py = p[1] * (0.96 + q() * 0.1) + (q() - 0.5) * 0.07; g[i ? 'lineTo' : 'moveTo'](px, py); }); g.stroke(); } x += widthOf(l) * step + 0.04; } if (line) { g.beginPath(); g.moveTo(-0.2, 1.62 + q() * 0.1); g.quadraticCurveTo(all * 0.5, 1.5, all + 0.35, 1.44); g.lineTo(all + 0.05, 1.62); g.stroke(); } };
  draw(w * 2.6, 0.13); draw(w * 1.6, 0.22); draw(w, 0.92);
  for (let i = 0; i < drips; i++) { const x = r() * all, l = 0.2 + r() * 0.6; g.globalAlpha = 0.9; g.lineWidth = w * 0.4; g.beginPath(); g.moveTo(x, 1.25); g.lineTo(x + l * 0.25, 1.25 + l); g.stroke(); }
  g.restore();
}
