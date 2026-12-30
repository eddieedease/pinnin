// Canvas helpers for textures painted in code.
import * as THREE from 'three';

export const css = (hex, a = 1) => `rgba(${hex >> 16},${(hex >> 8) & 255},${hex & 255},${a})`;
export const rng = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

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

// Soft round shadow for machines that skip live shadows.
export function blobArt() {
  const [c, g] = canvas(64, 64), q = g.createRadialGradient(32, 32, 4, 32, 32, 31);
  q.addColorStop(0, 'rgba(0,0,0,.75)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64);
  return texture(c);
}
