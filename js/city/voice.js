// Halo City sounds: glass bells, soft synth chords and quiet electric motors.
const HZ = (n) => 440 * 2 ** ((n - 69) / 12);
const SCALE = [62, 64, 66, 69, 71, 74, 76, 78];   // D major pentatonic, with a lydian lift in the chords
const bell = (s, n, gain = 0.22, delay = 0, dur = 0.7) => { const f = HZ(n); s.tone('sine', f, f, dur, gain, delay); s.tone('sine', f * 2.76, f * 2.76, dur * 0.4, gain * 0.28, delay); s.tone('sine', f * 5.4, f * 5.4, dur * 0.12, gain * 0.2, delay); };
const pad = (s, notes, gain = 0.07, delay = 0, dur = 1.4) => notes.forEach((n) => { const f = HZ(n); s.tone('triangle', f * 0.997, f * 0.997, dur, gain, delay); s.tone('triangle', f * 1.004, f * 1.004, dur, gain, delay + 0.02); });
const click = (s, f, gain) => { s.tone('sine', f * 1.8, f, 0.06, gain); s.hiss(0.018, 3200, 1.2, gain * 0.5); };
const hum = (s, f0, f1, dur, gain, delay = 0) => { s.tone('sine', f0, f1, dur, gain, delay); s.tone('triangle', f0 * 2.01, f1 * 2.01, dur, gain * 0.35, delay); };
let step = 0;

export const cityVoice = {
  grit: 0,
  play(s, name, v, id) {
    switch (name) {
      case 'flipUp': click(s, 150, 0.45); hum(s, 220, 330, 0.07, 0.12); break;
      case 'flipDown': click(s, 110, 0.22); break;
      case 'ratchet': bell(s, 62 + (step++ % 12), 0.06, 0, 0.12); break;
      case 'plunge': step = 0; hum(s, 110, 660, 0.42, 0.24); s.hiss(0.4, 1800, 0.7, 0.18); break;
      case 'bumper': if (!s.every(name, 0.04)) return; hum(s, 520, 150, 0.12, 0.34); bell(s, SCALE[step++ % 8] + 12, 0.16, 0, 0.35); break;
      case 'sling': if (!s.every(name, 0.05)) return; click(s, 190, 0.35); bell(s, 74 + (step++ % 2) * 7, 0.12, 0, 0.2); break;
      case 'target': click(s, 300, 0.25); bell(s, SCALE[(step += 3) % 8] + 12, 0.22); break;
      case 'mover': click(s, 130, 0.4); hum(s, 390, 130, 0.35, 0.18); bell(s, 81, 0.18, 0.03); break;
      case 'wall': if (!s.every(name, 0.05)) return; s.tone('sine', 520, 380, 0.04, Math.min(0.12, v / 700)); s.hiss(0.02, 2600, 1.4, Math.min(0.14, v / 480)); break;
      case 'lane': case 'inlane': bell(s, 78, 0.18); bell(s, 85, 0.16, 0.07); break;
      case 'outlane': [74, 71, 66].forEach((n, i) => bell(s, n, 0.16, i * 0.12)); break;
      case 'orbit': s.hiss(0.6, 2400, 1.6, 0.1); hum(s, 260, 780, 0.5, 0.1); break;
      case 'ramp': SCALE.slice(0, 6).forEach((n, i) => bell(s, n + 12, 0.11, i * 0.055, 0.3)); hum(s, 180, 420, 0.5, 0.08); break;
      case 'railEnd': click(s, 160, 0.25); if (id === 'helix' || id === 'bridge') pad(s, [62, 66, 69, 73], 0.05); break;
      case 'scoop': hum(s, 200, 120, 0.3, 0.2); bell(s, 74, 0.2, 0.15); bell(s, 69, 0.2, 0.32); break;
      case 'lift': hum(s, 110, 320, 1.1, 0.16); break;
      case 'floor': bell(s, [69, 74, 78][v] ?? 69, 0.15, 0, 0.3); break;
      case 'ding': bell(s, 81, 0.26, 0, 1); bell(s, 78, 0.26, 0.18, 1.2); break;
      case 'call': for (const d of [0, 0.34]) { bell(s, 83, 0.13, d, 0.16); bell(s, 86, 0.13, d + 0.09, 0.2); } break;
      case 'turn': hum(s, 420, 90, 0.7, 0.16); hum(s, 90, 360, 0.8, 0.16, 0.6); break;
      // Every floor of the city sounds one note higher.
      case 'build': { const k = SCALE[(v - 1) % 5] + 12 * Math.floor((v - 1) / 5); click(s, 120, 0.35); [0, 4, 7, 12].forEach((d, i) => bell(s, k + d, 0.16, i * 0.07)); pad(s, [k - 12, k - 5], 0.05, 0.1); break; }
      case 'award': pad(s, [62, 66, 69, 73, 76], 0.055); [74, 78, 81, 85].forEach((n, i) => bell(s, n, 0.14, i * 0.08)); break;
      case 'window': bell(s, SCALE[step++ % 8] + 12, 0.2, 0, 0.5); click(s, 420, 0.12); break;
      case 'festival': [[62, 66, 69, 73], [64, 68, 71, 74], [67, 71, 74, 78], [62, 69, 74, 78]].forEach((k, i) => pad(s, k, 0.07, i * 0.5, 1.8)); for (let i = 0; i < 20; i++) bell(s, SCALE[(i * 3) % 8] + 12 + (i % 3 === 2 ? 12 : 0), 0.11, i * 0.11); break;
      case 'saved': [69, 74, 78].forEach((n, i) => bell(s, n, 0.2, i * 0.09)); break;
      case 'lost': pad(s, [59, 62, 66], 0.07); pad(s, [57, 61, 64], 0.07, 0.5, 1.8); break;
      case 'over': [[62, 66, 69, 73], [59, 62, 66, 69], [55, 59, 62, 66], [62, 66, 69, 74]].forEach((k, i) => pad(s, k, 0.07, 0.4 + i * 0.6, 1.9)); break;
      case 'nudge': s.tone('sine', 85, 45, 0.14, 0.55); s.hiss(0.07, 320, 0.8, 0.25); break;
      case 'menu': bell(s, 78, 0.12, 0, 0.18); break;
      case 'start': pad(s, [50, 57, 62, 66, 73], 0.06, 0, 2.2); SCALE.forEach((n, i) => bell(s, n + 12, 0.12, 0.15 + i * 0.07)); break;
    }
  },
  ambience(s, out) {
    // Air over the rooftops, and a far-off hum of traffic.
    for (const [freq, q, rate, level] of [[620, 0.5, 0.07, 0.022], [150, 2.5, 0.045, 0.05]]) {
      const { g } = s.loop(freq, q, out), lfo = s.ctx.createOscillator(), depth = s.ctx.createGain();
      g.gain.value = level; depth.gain.value = level * 0.6; lfo.frequency.value = rate; lfo.connect(depth).connect(g.gain); lfo.start();
    }
  },
  // A hover car passes by.
  idle(s) { const f = 170 + Math.random() * 90; hum(s, f, f * 1.35, 0.9, 0.022); hum(s, f * 1.35, f * 0.8, 1.1, 0.022, 0.85); },
};
