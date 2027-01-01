// Hangar Six sounds: servos, heavy steel and a clean cockpit computer.
const HZ = (n) => 440 * 2 ** ((n - 69) / 12), SCALE = [64, 67, 69, 71, 74, 76, 79, 81];   // E minor pentatonic, with a bright top
const beep = (s, n, gain = 0.12, delay = 0, dur = 0.09) => { const f = HZ(n); s.tone('square', f, f, dur, gain * 0.5, delay); s.tone('sine', f, f, dur * 1.6, gain, delay); };
const servo = (s, f0, f1, dur, gain, delay = 0) => { s.tone('sawtooth', f0, f1, dur, gain * 0.5, delay); s.tone('triangle', f0 * 2, f1 * 2.02, dur, gain * 0.6, delay); };
const thud = (s, gain, delay = 0) => { s.tone('sine', 130, 36, 0.24, gain, delay); s.hiss(0.05, 900, 0.8, gain * 0.5, delay); };
const steel = (s, f, gain, delay = 0) => { for (const [k, d] of [[1, 0.5], [2.32, 0.32], [4.25, 0.18]]) s.tone('sine', f * k, f * k * 0.995, d, gain / k, delay); };
const brass = (s, notes, gain, delay, dur) => notes.forEach((n) => { const f = HZ(n); for (const d of [0.996, 1.004]) s.tone('sawtooth', f * d, f * d, dur, gain, delay); });
let step = 0;

export const robotVoice = {
  grit: 0.15,
  play(s, name, v, id) {
    switch (name) {
      case 'flipUp': servo(s, 150, 420, 0.07, 0.2); thud(s, 0.32); break;
      case 'flipDown': servo(s, 320, 140, 0.07, 0.1); break;
      case 'ratchet': s.hiss(0.02, 2400, 2, 0.16); beep(s, 52 + (step++ % 12), 0.05, 0, 0.03); break;
      case 'plunge': step = 0; servo(s, 70, 520, 0.4, 0.24); s.hiss(0.45, 1500, 0.7, 0.24); break;
      case 'bumper': if (!s.every(name, 0.04)) return; thud(s, 0.4); s.hiss(0.1, 3200, 1, 0.16, 0.02); beep(s, SCALE[step++ % 8], 0.09); break;
      case 'sling': if (!s.every(name, 0.05)) return; servo(s, 500, 180, 0.07, 0.2); thud(s, 0.22); break;
      case 'target': if (id === 'shield' || id === 'core') return; steel(s, 520, 0.14); beep(s, SCALE[(step += 3) % 8] + 12, 0.09); break;
      case 'mover': steel(s, 380, 0.16); break;
      case 'crash': s.hiss(0.4, 1400, 0.7, 0.34); servo(s, 700, 60, 0.45, 0.2); thud(s, 0.4, 0.3); break;
      case 'wall': if (!s.every(name, 0.05)) return; s.tone('sine', 330, 240, 0.05, Math.min(0.14, v / 650)); s.hiss(0.02, 1900, 1.4, Math.min(0.15, v / 450)); break;
      case 'lane': case 'inlane': beep(s, 76, 0.12); beep(s, 81, 0.12, 0.07); break;
      case 'outlane': [71, 67, 64].forEach((n, i) => beep(s, n, 0.12, i * 0.11, 0.1)); break;
      case 'orbit': s.hiss(0.6, 1700, 1.2, 0.18); servo(s, 110, 330, 0.5, 0.08); break;
      case 'ramp': servo(s, 120, 620, 0.55, 0.14); s.hiss(0.4, 2400, 1, 0.1); break;
      case 'railEnd': steel(s, 300, 0.08); break;
      case 'scoop': servo(s, 300, 90, 0.35, 0.2); thud(s, 0.3, 0.3); for (let i = 0; i < 3; i++) beep(s, 76, 0.1, 0.45 + i * 0.12, 0.05); break;
      case 'lift': s.hiss(0.5, 1100, 0.6, 0.34); servo(s, 80, 700, 0.3, 0.26); break;
      case 'launch': beep(s, [0, 64, 71, 76][v], 0.2, 0, 0.2); if (v === 3) { beep(s, 80, 0.18, 0.08, 0.2); beep(s, 83, 0.18, 0.16, 0.3); } break;
      case 'charge': for (let i = 0; i < v + 1; i++) beep(s, 64 + i * 5, 0.13, i * 0.06, 0.1); s.tone('sawtooth', 55 * v, 110 * v, 0.4, 0.1); break;
      case 'hit': thud(s, 0.45 + v * 0.1); steel(s, 210 - v * 25, 0.16 + v * 0.03); s.hiss(0.14, 2200, 0.8, 0.2 + v * 0.05); break;
      case 'break': s.hiss(0.7, 3600, 0.7, 0.34); [91, 86, 83, 79, 74].forEach((n, i) => s.tone('triangle', HZ(n), HZ(n) * 0.9, 0.16, 0.13, i * 0.05)); thud(s, 0.6, 0.05); break;
      case 'warn': for (let i = 0; i < 4; i++) { beep(s, 74, 0.16, i * 0.32, 0.14); beep(s, 68, 0.16, i * 0.32 + 0.16, 0.14); } break;
      case 'blast': s.tone('sawtooth', 900, 50, 0.6, 0.3); s.hiss(0.9, 700, 0.6, 0.5); thud(s, 0.7, 0.1); break;
      case 'dodge': s.hiss(0.35, 2800, 1.1, 0.3); beep(s, 76, 0.14, 0.12); beep(s, 83, 0.14, 0.2, 0.2); break;
      case 'combo': thud(s, 0.5); thud(s, 0.6, 0.14); brass(s, [64, 71, 76], 0.05, 0.14, 0.4); break;
      case 'bell': for (const d of [0, 0.22, 0.44]) steel(s, 620, 0.16, d); break;
      case 'win': thud(s, 0.7); s.hiss(1.1, 500, 0.6, 0.4); [[64, 67, 71], [67, 71, 74], [69, 74, 78], [71, 76, 80]].forEach((k, i) => brass(s, k, 0.05, 0.25 + i * 0.16, i === 3 ? 0.9 : 0.15)); break;
      case 'squad': servo(s, 60, 900, 0.9, 0.2); s.hiss(0.9, 1800, 0.8, 0.26); [64, 71, 76, 83].forEach((n, i) => beep(s, n, 0.14, 0.3 + i * 0.08)); break;
      case 'parade': [[60, 64, 67], [62, 66, 69], [64, 68, 71], [64, 71, 76]].forEach((k, i) => brass(s, k, 0.06, 0.9 + i * 0.3, i === 3 ? 1.6 : 0.28)); break;
      case 'award': [64, 71, 76, 80].forEach((n, i) => beep(s, n + 12, 0.11, i * 0.06, 0.12)); brass(s, [64, 68, 71], 0.035, 0.05, 0.4); break;
      case 'bolt': s.tone('sine', HZ(SCALE[v % 8] + 12), HZ(SCALE[v % 8] + 12), 0.7, 0.2); s.tone('sine', HZ(SCALE[(v + 2) % 8] + 12), HZ(SCALE[(v + 2) % 8] + 12), 0.8, 0.12, 0.08); break;
      case 'saved': [64, 69, 76].forEach((n, i) => beep(s, n, 0.14, i * 0.08, 0.1)); break;
      case 'lost': servo(s, 330, 40, 1.1, 0.24); thud(s, 0.5, 1); break;
      case 'over': [[64, 67, 71], [60, 64, 67], [57, 60, 64], [64, 68, 71]].forEach((k, i) => brass(s, k, 0.05, 0.4 + i * 0.5, i === 3 ? 1.8 : 0.5)); break;
      case 'nudge': s.tone('sine', 80, 42, 0.15, 0.6); steel(s, 140, 0.08); break;
      case 'menu': beep(s, 76, 0.09, 0, 0.05); break;
      case 'start': servo(s, 40, 320, 1.3, 0.2); [64, 67, 71, 76, 83].forEach((n, i) => beep(s, n, 0.13, 0.5 + i * 0.09, 0.1)); brass(s, [52, 59, 64, 68], 0.05, 1.1, 1.3); break;
    }
  },
};
