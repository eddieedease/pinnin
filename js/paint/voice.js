// Wet Paint sounds: rattling spray cans, cartoon bonks, pigeons and a very tired siren.
const HZ = (n) => 440 * 2 ** ((n - 69) / 12);
const SCALE = [67, 70, 72, 74, 77, 79, 82, 84];   // G minor pentatonic
const keys = (s, n, gain = 0.18, delay = 0, dur = 0.5) => { const f = HZ(n); s.tone('triangle', f, f, dur, gain, delay); s.tone('sine', f * 2.01, f * 2, dur * 0.6, gain * 0.5, delay); s.tone('sine', f * 7, f * 7, 0.05, gain * 0.3, delay); };
const pop = (s, f, gain) => { s.tone('sine', f * 2.4, f, 0.07, gain); s.hiss(0.02, 1500, 0.9, gain * 0.5); };
const psst = (s, gain, dur = 0.16, delay = 0) => { s.hiss(dur, 6200, 0.9, gain, delay); s.hiss(dur * 0.8, 3400, 1.4, gain * 0.5, delay); };
const pea = (s, gain, delay = 0) => { s.tone('sine', 2300 + Math.random() * 700, 1900, 0.025, gain, delay); s.hiss(0.01, 4200, 3, gain * 0.6, delay); };   // the little ball in the can
const scratch = (s, gain, delay = 0) => { s.hiss(0.07, 1100, 3, gain, delay); s.tone('sawtooth', 240, 620, 0.07, gain * 0.25, delay); s.hiss(0.06, 2200, 3, gain * 0.8, delay + 0.09); s.tone('sawtooth', 560, 200, 0.07, gain * 0.25, delay + 0.09); };
const clap = (s, gain, delay = 0) => { for (const d of [0, 0.012, 0.026]) s.hiss(0.05, 1500, 0.9, gain, delay + d); };
let step = 0;

export const paintVoice = {
  grit: 1.1,
  play(s, name, v) {
    switch (name) {
      case 'flipUp': pop(s, 130, 0.5); s.hiss(0.02, 2600, 1, 0.16); break;
      case 'flipDown': pop(s, 95, 0.22); break;
      case 'ratchet': pea(s, 0.14); break;
      case 'plunge': step = 0; psst(s, 0.26, 0.3); s.tone('sine', 120, 420, 0.28, 0.25); break;
      case 'bumper': if (!s.every(name, 0.04)) return; pop(s, 180, 0.5); s.tone('triangle', 420, 190, 0.1, 0.22); keys(s, SCALE[step++ % 8], 0.12, 0, 0.25); break;
      case 'sling': if (!s.every(name, 0.05)) return; pop(s, 210, 0.38); psst(s, 0.1, 0.05); break;
      case 'target': pop(s, 260, 0.3); keys(s, SCALE[(step += 2) % 8], 0.15, 0, 0.3); break;
      case 'coo': for (const d of [0, 0.16]) s.tone('sine', 420, 340, 0.13, 0.16, d); s.hiss(0.05, 1900, 1, 0.12, 0.3); s.hiss(0.05, 1900, 1, 0.12, 0.38); break;
      case 'captive': pop(s, 320, 0.45); s.tone('triangle', 980, 940, 0.16, 0.12); break;
      case 'wall': if (!s.every(name, 0.05)) return; pop(s, 240, Math.min(0.14, v / 600)); break;
      case 'lane': case 'inlane': keys(s, 74, 0.15, 0, 0.3); keys(s, 79, 0.14, 0.07, 0.35); break;
      case 'outlane': [70, 67, 62].forEach((n, i) => keys(s, n, 0.14, i * 0.12)); break;
      case 'orbit': scratch(s, 0.16); break;
      case 'ramp': SCALE.slice(0, 6).forEach((n, i) => keys(s, n, 0.1, i * 0.05, 0.25)); break;
      case 'railEnd': pop(s, 150, 0.25); break;
      case 'scoop': for (let i = 0; i < 4; i++) { pop(s, 200 + i * 45, 0.24); s.tone('triangle', 300 + i * 70, 290 + i * 70, 0.07, 0.14, i * 0.09); } break;   // up the rungs
      case 'rattle': for (let i = 0; i < 7; i++) pea(s, 0.13, i * 0.075 + (i % 2) * 0.02); break;
      case 'can': for (let i = 0; i < 4; i++) pea(s, 0.13, i * 0.07); psst(s, 0.13, 0.12, 0.3); keys(s, SCALE[v + 1], 0.16, 0.05); break;
      case 'spray': psst(s, 0.3, 0.26); pea(s, 0.12, 0.02); break;
      case 'tag': clap(s, 0.25, 0.22); [0, 3, 7].forEach((d, i) => keys(s, 62 + [0, 3, 5, 7, 10][v - 1] + d, 0.14, 0.22 + i * 0.05, 0.6)); break;
      case 'siren': for (let i = 0; i < 5; i++) s.tone('square', i % 2 ? 520 : 690, i % 2 ? 505 : 670, 0.26, 0.055, i * 0.28); break;
      case 'honk': s.tone('sawtooth', 300, 285, 0.13, 0.16); s.tone('sawtooth', 378, 360, 0.13, 0.13); s.tone('sine', 180, 620, 0.16, 0.2, 0.12); break;
      case 'munch': for (let i = 0; i < 4; i++) s.hiss(0.06, 900 + (i % 2) * 500, 1.6, 0.26, i * 0.17); s.tone('sine', 190, 300, 0.25, 0.16, 0.75); break;
      case 'escape': s.tone('sine', 1300, 260, 0.5, 0.18); pop(s, 90, 0.5); [67, 70, 74, 79].forEach((n, i) => keys(s, n, 0.17, 0.5 + i * 0.08, 0.7)); break;
      case 'caught': for (const [d, n] of [[0, 62], [0.28, 61], [0.56, 60], [0.84, 59]]) s.tone('sawtooth', HZ(n), HZ(n) * 0.985, d > 0.8 ? 0.7 : 0.24, 0.12, d); break;
      case 'award': [67, 70, 74, 77, 79].forEach((n, i) => keys(s, n, 0.15, i * 0.06)); clap(s, 0.18, 0.32); break;
      case 'coat': psst(s, 0.24, 0.12); keys(s, SCALE[step++ % 8], 0.15, 0, 0.3); break;
      case 'party': scratch(s, 0.24); [[67, 70, 74, 77], [72, 76, 79, 82], [75, 79, 82, 86], [74, 79, 82, 86]].forEach((c, i) => c.forEach((n) => keys(s, n, 0.1, 0.25 + i * 0.35, 0.8))); for (let i = 0; i < 8; i++) clap(s, 0.15, 0.25 + i * 0.175); break;
      case 'saved': scratch(s, 0.18); keys(s, 74, 0.16, 0.18); keys(s, 79, 0.16, 0.27); break;
      case 'lost': [70, 67, 65, 62].forEach((n, i) => keys(s, n, 0.17, i * 0.17, 0.6)); break;
      case 'over': scratch(s, 0.2); [67, 65, 62, 58, 55].forEach((n, i) => keys(s, n, 0.17, 0.25 + i * 0.2, 0.9)); break;
      case 'nudge': pop(s, 62, 0.5); pea(s, 0.1, 0.05); pea(s, 0.1, 0.13); break;
      case 'menu': pea(s, 0.16); pea(s, 0.1, 0.05); break;
      case 'start': for (let i = 0; i < 5; i++) pea(s, 0.14, i * 0.08); psst(s, 0.24, 0.25, 0.45); [67, 70, 74, 77, 81].forEach((n, i) => keys(s, n, 0.13, 0.5 + i * 0.04, 1)); break;
    }
  },
};
