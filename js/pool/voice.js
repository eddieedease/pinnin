// Long Weekend sounds: marimba, electric piano, splashes, surf and the odd gull.
const HZ = (n) => 440 * 2 ** ((n - 69) / 12);
const SCALE = [65, 67, 69, 72, 74, 77, 79, 81];   // F major pentatonic
const marimba = (s, n, gain = 0.3, delay = 0, dur = 0.45) => { const f = HZ(n); s.tone('sine', f, f, dur, gain, delay); s.tone('sine', f * 3.93, f * 3.9, dur * 0.22, gain * 0.4, delay); s.hiss(0.012, 2600, 1, gain * 0.25, delay); };
const piano = (s, notes, gain = 0.12, delay = 0, dur = 1.1) => notes.forEach((n, i) => { const f = HZ(n), d = delay + i * 0.012; s.tone('triangle', f, f, dur, gain, d); s.tone('sine', f * 2.003, f * 2, dur * 0.7, gain * 0.5, d); s.tone('sine', f * 7.01, f * 7, 0.09, gain * 0.35, d); });
const thud = (s, f, gain) => { s.tone('sine', f * 2.2, f, 0.09, gain); s.hiss(0.03, 1200, 0.9, gain * 0.5); };
const splash = (s, gain) => { s.hiss(0.5, 1500, 0.6, gain); s.hiss(0.9, 3800, 0.7, gain * 0.5, 0.05); s.tone('sine', 420, 90, 0.18, gain); for (let i = 0; i < 6; i++) { const f = 500 + Math.random() * 900; s.tone('sine', f, f * 1.7, 0.07, gain * 0.35, 0.22 + i * 0.07 + Math.random() * 0.05); } };
const bubbles = (s, n, gain) => { for (let i = 0; i < n; i++) { const f = 260 + Math.random() * 500; s.tone('sine', f, f * 1.9, 0.08, gain, i * 0.07); } };
let step = 0;

export const poolVoice = {
  grit: 0,
  play(s, name, v, id) {
    switch (name) {
      case 'flipUp': thud(s, 88, 0.5); break;
      case 'flipDown': thud(s, 70, 0.25); break;
      case 'ratchet': marimba(s, 53 + (step++ % 12), 0.1, 0, 0.12); break;
      case 'plunge': step = 0; thud(s, 60, 0.6); s.hiss(0.35, 900, 0.7, 0.3); s.tone('sine', 180, 520, 0.3, 0.2); break;
      case 'bumper': if (!s.every(name, 0.04)) return; s.tone('sine', 240, 130, 0.13, 0.5); s.hiss(0.05, 800, 0.8, 0.35); marimba(s, SCALE[step++ % 8] + 12, 0.2); break;
      case 'sling': if (!s.every(name, 0.05)) return; thud(s, 120, 0.4); marimba(s, 65 + (step++ % 2) * 7, 0.22); break;
      case 'target': marimba(s, SCALE[(step += 3) % 8] + 12, 0.32); s.hiss(0.02, 2400, 1, 0.2); break;
      case 'drop': thud(s, 100, 0.5); marimba(s, 77, 0.28); marimba(s, 81, 0.28, 0.06); break;
      case 'wall': if (!s.every(name, 0.05)) return; s.hiss(0.025, 1400, 1.2, Math.min(0.22, v / 380)); s.tone('sine', 320, 210, 0.05, Math.min(0.14, v / 700)); break;
      case 'lane': case 'inlane': marimba(s, 77, 0.25); marimba(s, 84, 0.25, 0.08); break;
      case 'outlane': [74, 72, 69].forEach((n, i) => marimba(s, n, 0.24, i * 0.11)); break;
      case 'orbit': s.hiss(0.5, 1100, 1, 0.14); s.tone('sine', 300, 700, 0.35, 0.09); break;
      case 'ramp': SCALE.slice(0, 6).forEach((n, i) => marimba(s, n + 12, 0.16, i * 0.05, 0.25)); break;
      case 'railEnd': if (id === 'dive') { piano(s, [77, 81, 84], 0.1, 0.1); break; } thud(s, 95, 0.3); if (id === 'coast') piano(s, [65, 69, 72, 76], 0.1); break;
      case 'splash': splash(s, 0.42 * v); break;
      case 'scoop': thud(s, 55, 0.5); s.tone('square', 392, 392, 0.12, 0.09, 0.12); s.tone('square', 494, 494, 0.12, 0.09, 0.12); s.tone('square', 392, 392, 0.25, 0.09, 0.3); s.tone('square', 494, 494, 0.25, 0.09, 0.3); break;
      case 'lift': for (let i = 0; i < 10; i++) marimba(s, 53 + i * 2, 0.12, i * 0.05, 0.16); break;
      case 'pump': bubbles(s, 9, 0.2); break;
      case 'award': piano(s, [65, 69, 72, 76], 0.13); piano(s, [70, 74, 77, 81], 0.13, 0.28); break;
      case 'ladder': [[70, 74, 77, 81], [72, 76, 79, 83], [69, 72, 76, 79], [77, 81, 84, 88]].forEach((k, i) => piano(s, k, 0.13, i * 0.24, 1)); SCALE.forEach((n, i) => marimba(s, n + 12, 0.18, 0.1 + i * 0.1)); break;
      case 'duck': s.clang(980, 0.35, 0.2); marimba(s, SCALE[(step += 2) % 8] + 12, 0.3, 0.04); s.tone('square', 520, 300, 0.09, 0.08, 0.1); s.tone('square', 480, 280, 0.09, 0.08, 0.21); break;
      case 'tick': s.hiss(0.09, 3200, 2, 0.25); s.hiss(0.14, 2600, 2, 0.25, 0.09); [77, 81, 84, 89].forEach((n, i) => marimba(s, n, 0.24, 0.16 + i * 0.07)); break;
      case 'golden': [[65, 69, 72, 76], [70, 74, 77, 81], [67, 70, 74, 77], [72, 76, 79, 82], [65, 72, 77, 81]].forEach((k, i) => piano(s, k, 0.13, i * 0.42, 1.6)); [84, 81, 79, 77, 79, 81, 84, 89, 86, 84].forEach((n, i) => marimba(s, n, 0.2, i * 0.21)); break;
      case 'saved': marimba(s, 72, 0.3); marimba(s, 77, 0.3, 0.1); marimba(s, 81, 0.3, 0.2); break;
      case 'lost': piano(s, [70, 73, 77, 80], 0.12); piano(s, [65, 69, 72], 0.12, 0.5, 1.6); break;
      case 'over': [[70, 74, 77, 81], [69, 72, 76, 79], [67, 70, 74, 77], [65, 69, 72, 76]].forEach((k, i) => piano(s, k, 0.12, 0.6 + i * 0.5, 1.6)); break;
      case 'nudge': s.tone('sine', 90, 48, 0.14, 0.6); s.hiss(0.08, 300, 0.8, 0.35); break;
      case 'menu': marimba(s, 77, 0.18, 0, 0.15); break;
      case 'start': piano(s, [65, 69, 72, 76, 79], 0.12, 0, 1.6); SCALE.forEach((n, i) => marimba(s, n + 12, 0.17, 0.12 + i * 0.06)); break;
    }
  },
  ambience(s, out) {
    // Two slow swells of surf that drift in and out of step.
    for (const [freq, rate, level] of [[420, 0.11, 0.05], [900, 0.073, 0.028]]) {
      const { g } = s.loop(freq, 0.4, out), lfo = s.ctx.createOscillator(), depth = s.ctx.createGain();
      g.gain.value = level; depth.gain.value = level * 0.8; lfo.frequency.value = rate; lfo.connect(depth).connect(g.gain); lfo.start();
    }
  },
  idle(s) { const f = 1500 + Math.random() * 400; for (let i = 0; i < 3; i++) s.tone('sine', f * 1.25, f * 0.85, 0.22, 0.02, i * 0.3); },
};
