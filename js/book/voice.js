// Once Upon a Tilt sounds: a music box, folding paper, a small toy orchestra.
const HZ = (n) => 440 * 2 ** ((n - 69) / 12);
const chime = (s, n, gain = 0.22, delay = 0, dur = 0.9) => { const f = HZ(n); s.tone('sine', f, f, dur, gain, delay); s.tone('sine', f * 3.01, f * 3, dur * 0.35, gain * 0.32, delay); s.tone('sine', f * 6.2, f * 6.2, 0.05, gain * 0.3, delay); };
const rustle = (s, gain, dur = 0.12, freq = 3200, delay = 0) => { s.hiss(dur, freq, 0.7, gain, delay); s.hiss(dur * 0.5, freq * 1.7, 1, gain * 0.6, delay + dur * 0.3); };
const thud = (s, f, gain) => { s.tone('sine', f * 2, f, 0.09, gain); rustle(s, gain * 0.35, 0.03, 1400); };
const strings = (s, notes, gain, delay = 0, dur = 1.4) => notes.forEach((n, i) => { for (const d of [0.997, 1.003]) s.tone('triangle', HZ(n) * d, HZ(n) * d, dur, gain, delay + i * 0.02); });
const horn = (s, notes, gain, delay = 0, dur = 0.5) => notes.forEach((n) => { s.tone('sawtooth', HZ(n), HZ(n), dur, gain * 0.35, delay); s.tone('triangle', HZ(n), HZ(n), dur, gain, delay); });
// The tune the music box is winding through. Every hit plays the next note.
const TUNE = [74, 78, 81, 78, 83, 81, 78, 74, 76, 79, 83, 79, 86, 83, 81, 78, 74, 78, 81, 86, 85, 81, 83, 79, 78, 76, 74, 76];
let step = 0;
const next = (s, gain, delay) => chime(s, TUNE[step++ % TUNE.length], gain, delay);

export const bookVoice = {
  grit: 0,
  play(s, name, v, id) {
    switch (name) {
      case 'flipUp': thud(s, 92, 0.45); rustle(s, 0.12, 0.04); break;
      case 'flipDown': thud(s, 74, 0.2); break;
      case 'ratchet': s.hiss(0.015, 4200, 5, 0.22); chime(s, 62 + (step++ % 12), 0.05, 0, 0.1); break;
      case 'plunge': step = 0; thud(s, 60, 0.55); rustle(s, 0.25, 0.35, 1600); for (let i = 0; i < 6; i++) chime(s, 74 + [0, 4, 7, 12, 16, 19][i], 0.08, 0.05 + i * 0.05, 0.4); break;
      case 'bumper': if (!s.every(name, 0.04)) return; if (String(id).startsWith('knight')) { s.tone('sine', 190, 85, 0.2, 0.5); s.hiss(0.09, 1800, 0.8, 0.22); s.hiss(0.05, 2200, 0.9, 0.15, 0.07); } else { rustle(s, 0.28, 0.14, 2600); s.tone('triangle', 260, 160, 0.08, 0.3); } next(s, 0.13); break;
      case 'sling': if (!s.every(name, 0.05)) return; rustle(s, 0.25, 0.07); thud(s, 130, 0.3); next(s, 0.12); break;
      case 'target': rustle(s, 0.14, 0.05); if (String(id).startsWith('lantern')) { s.hiss(0.3, 900, 0.7, 0.12); [74, 81, 86].forEach((n, i) => chime(s, n, 0.2, i * 0.08, 1.2)); } else next(s, 0.26); break;
      case 'drop': thud(s, 88, 0.6); s.tone('triangle', 210, 90, 0.14, 0.4); s.hiss(0.12, 700, 0.8, 0.3); next(s, 0.18, 0.06); break;
      case 'wall': if (!s.every(name, 0.05)) return; s.hiss(0.025, 1700, 1.1, Math.min(0.2, v / 380)); s.tone('sine', 280, 190, 0.05, Math.min(0.12, v / 700)); break;
      case 'spinner': { const n = Math.min(14, 3 + Math.floor(v / 9)); for (let i = 0; i < n; i++) rustle(s, 0.2 * (1 - i / (n + 3)), 0.03, 3800 - i * 90, i * (0.035 + i * 0.004)); break; }
      case 'star': next(s, 0.2); chime(s, 98, 0.05, 0.04, 0.5); break;
      case 'wish': [86, 90, 93, 98, 102].forEach((n, i) => chime(s, n, 0.13, i * 0.06, 1.2)); break;
      case 'inlane': chime(s, 81, 0.16); chime(s, 86, 0.16, 0.08); break;
      case 'outlane': [77, 73, 70].forEach((n, i) => chime(s, n, 0.18, i * 0.14)); break;
      case 'orbit': rustle(s, 0.12, 0.45, 1500); break;
      case 'ramp': for (let i = 0; i < 7; i++) { rustle(s, 0.08, 0.04, 2400 + i * 200, i * 0.05); chime(s, [74, 76, 78, 81, 83, 86, 90][i], 0.09, i * 0.05, 0.4); } break;
      case 'railEnd': if (/^(river|stair|wing)/.test(id)) strings(s, [62, 66, 69, 74], 0.06); else thud(s, 100, 0.18); break;
      case 'mover': s.tone('sawtooth', 130, 58, 0.55, 0.32); s.tone('sawtooth', 137, 52, 0.6, 0.26, 0.04); s.hiss(0.6, 500, 0.7, 0.3); rustle(s, 0.3, 0.12, 2000); break;
      case 'scoop': thud(s, 58, 0.45); chime(s, 69, 0.16, 0.08); break;
      case 'fold': for (let i = 0; i < 9; i++) rustle(s, 0.2, 0.06, 1800 + Math.random() * 1800, i * 0.09); break;
      case 'lift': for (let i = 0; i < 8; i++) chime(s, [62, 66, 69, 74, 78, 81, 86, 90][i], 0.08, i * 0.06, 0.4); break;
      case 'page': s.hiss(1.0, 1300, 0.5, 0.42, 0.1); s.hiss(0.7, 3600, 0.6, 0.22, 0.35); thud(s, 70, 0.3); for (let i = 0; i < 8; i++) { rustle(s, 0.16, 0.05, 2600, 1.5 + i * 0.09); next(s, 0.12, 1.5 + i * 0.1); } break;
      case 'award': horn(s, [62, 66, 69], 0.12, 0, 0.22); horn(s, [62, 66, 69], 0.12, 0.2, 0.14); horn(s, [66, 69, 74], 0.14, 0.36, 0.8); [86, 90, 93, 98].forEach((n, i) => chime(s, n, 0.12, 0.4 + i * 0.07)); break;
      case 'ending': [[62, 66, 69, 74], [67, 71, 74, 79], [69, 73, 76, 81], [74, 78, 81, 86]].forEach((c, i) => { strings(s, c, 0.09, i * 0.38, 1.3); horn(s, c.slice(0, 3), 0.07, i * 0.38, 0.35); }); TUNE.slice(0, 16).forEach((n, i) => chime(s, n + 12, 0.1, 0.1 + i * 0.1)); break;
      case 'saved': [74, 78, 81, 86].forEach((n, i) => chime(s, n, 0.18, i * 0.08)); break;
      case 'lost': rustle(s, 0.25, 0.5, 900); [74, 73, 70, 66].forEach((n, i) => chime(s, n, 0.18, i * 0.24, 1.3)); break;
      case 'over': [81, 78, 74, 76, 73, 69, 74].forEach((n, i) => chime(s, n, 0.18, 0.6 + i * (0.24 + i * 0.035), 1.8)); strings(s, [50, 57, 62, 66], 0.07, 0.6, 3); break;
      case 'nudge': s.tone('sine', 88, 46, 0.14, 0.6); rustle(s, 0.25, 0.1, 700); break;
      case 'menu': rustle(s, 0.12, 0.05); chime(s, 86, 0.08, 0, 0.25); break;
      case 'start': rustle(s, 0.3, 0.6, 1500); TUNE.slice(0, 8).forEach((n, i) => chime(s, n, 0.16, 0.25 + i * 0.13)); strings(s, [50, 57, 62], 0.07, 0.25, 2.2); break;
    }
  },
  ambience(s, out) {
    // Night air through an open window.
    for (const [freq, rate, level] of [[300, 0.06, 0.035], [1300, 0.09, 0.01]]) {
      const { g } = s.loop(freq, 0.5, out), lfo = s.ctx.createOscillator(), depth = s.ctx.createGain();
      g.gain.value = level; depth.gain.value = level * 0.7; lfo.frequency.value = rate; lfo.connect(depth).connect(g.gain); lfo.start();
    }
  },
  // The music box remembers a few bars by itself.
  idle(s) { const at = Math.floor(Math.random() * 5) * 4; TUNE.slice(at, at + 5).forEach((n, i) => chime(s, n + 12, 0.028, i * 0.3, 1.5)); },
};
