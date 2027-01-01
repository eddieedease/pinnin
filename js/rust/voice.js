// Rust District sounds: relays, scrap metal, alarms, and a low city hum.
export const rustVoice = {
  grit: 2.2,
  play(s, name, v) {
    switch (name) {
      case 'flipUp': s.hiss(0.05, 1500, 1, 0.5); s.tone('square', 150, 55, 0.07, 0.35); break;
      case 'flipDown': s.hiss(0.035, 800, 1, 0.22); s.tone('triangle', 95, 60, 0.05, 0.25); break;
      case 'ratchet': s.hiss(0.02, 2600, 4, 0.3); break;
      case 'plunge': s.tone('sawtooth', 90 + 60 * v, 40, 0.16, 0.5); s.hiss(0.22, 700, 0.8, 0.45); s.clang(310, 0.35, 0.14); break;
      case 'bumper': if (!s.every(name, 0.04)) return; s.tone('square', 210, 48, 0.12, 0.5); s.hiss(0.06, 2200, 0.8, 0.4); s.clang(420 + Math.random() * 90, 0.3, 0.16); break;
      case 'sling': if (!s.every(name, 0.05)) return; s.tone('sawtooth', 260, 70, 0.09, 0.42); s.hiss(0.05, 3000, 1, 0.4); break;
      case 'target': s.clang(620, 0.32, 0.24); s.hiss(0.03, 3500, 1, 0.25); break;
      case 'drop': s.tone('triangle', 170, 45, 0.16, 0.6); s.clang(240, 0.45, 0.24); s.hiss(0.08, 900, 0.8, 0.4); break;
      case 'wall': if (!s.every(name, 0.05)) return; s.hiss(0.03, 1100, 1.2, Math.min(0.3, v / 320)); s.clang(880, 0.09, Math.min(0.08, v / 1300)); break;
      case 'spinner': { const n = Math.min(14, 3 + Math.floor(v / 9)); for (let i = 0; i < n; i++) s.hiss(0.02, 3100 - i * 60, 6, 0.4 * (1 - i / (n + 4)), i * (0.035 + i * 0.004)); break; }
      case 'lane': case 'inlane': s.tone('square', 392, 390, 0.08, 0.1); s.tone('square', 587, 585, 0.13, 0.1, 0.07); s.hiss(0.02, 2400, 3, 0.2); break;
      case 'outlane': s.tone('sawtooth', 220, 82, 0.5, 0.24); break;
      case 'orbit': s.hiss(0.4, 1300, 1.5, 0.14); break;
      case 'ramp': s.tone('sawtooth', 110, 330, 0.4, 0.16); s.hiss(0.35, 2100, 3, 0.14); break;
      case 'railEnd': s.clang(330, 0.3, 0.2); s.hiss(0.04, 1500, 1, 0.3); break;
      case 'scoop': s.tone('square', 130, 38, 0.3, 0.4); s.clang(180, 0.7, 0.22); break;
      case 'lift': for (let i = 0; i < 9; i++) s.hiss(0.03, 900 + i * 130, 4, 0.35, i * 0.045); s.tone('sawtooth', 60, 210, 0.45, 0.22); break;
      case 'gridDrain': s.tone('triangle', 180, 90, 0.2, 0.25); break;
      case 'award': [220, 277, 330, 440].forEach((f, i) => { s.tone('sawtooth', f, f, 0.2, 0.14, i * 0.08); s.tone('square', f / 2, f / 2, 0.2, 0.1, i * 0.08); }); s.clang(500, 0.6, 0.12, 0.32); break;
      case 'jackpot': for (let i = 0; i < 4; i++) { s.tone('sawtooth', 330, 660, 0.24, 0.18, i * 0.3); s.tone('square', 165, 330, 0.24, 0.12, i * 0.3); } s.clang(150, 1.4, 0.3); s.tone('sine', 90, 32, 0.8, 0.6); break;
      case 'charge': s.clang(240 + v * 70, 0.5, 0.3); s.tone('sawtooth', 55 * v, 110 * v, 0.35, 0.16); break;
      case 'grab': s.clang(150, 0.9, 0.34); s.tone('sawtooth', 50, 100, 1.1, 0.2); s.tone('square', 100, 101, 1.2, 0.07); break;
      case 'release': s.tone('sawtooth', 100, 32, 0.28, 0.24); s.hiss(0.14, 900, 1, 0.3); s.clang(200, 0.5, 0.22, 0.25); break;
      case 'weld': for (let i = 0; i < 12; i++) s.hiss(0.03 + Math.random() * 0.04, 4200 + Math.random() * 2500, 2, 0.24, 0.2 + i * 0.05); s.clang(380, 0.8, 0.22, 0.85); [196, 247, 294, 392].forEach((f, i) => s.tone('sawtooth', f, f, 0.22, 0.11, 0.85 + i * 0.07)); break;
      case 'engine': for (let i = 0; i < 3; i++) s.tone('sawtooth', 42, 50, 0.1, 0.3, i * 0.16); s.tone('sawtooth', 48, 168, 0.8, 0.34, 0.5); s.tone('square', 24, 84, 0.8, 0.24, 0.5); s.tone('sawtooth', 150, 62, 0.7, 0.28, 1.3); s.hiss(0.9, 420, 0.8, 0.3, 0.5); break;
      case 'board': s.hiss(0.03, 2200, 4, 0.35); s.tone('square', 330, 330, 0.05, 0.12); s.tone('square', 247, 247, 0.07, 0.12, 0.05); break;
      case 'step': s.tone('square', 440, 440, 0.06, 0.13); s.tone('square', 660, 660, 0.1, 0.13, 0.06); break;
      case 'alarm': for (let i = 0; i < 4; i++) { s.tone('sawtooth', 620, 415, 0.28, 0.16, i * 0.3); s.tone('square', 310, 207, 0.28, 0.08, i * 0.3); } break;
      case 'bank': for (let i = 0; i < 10; i++) s.clang(900 + i * 70, 0.12, 0.09, i * 0.045); s.clang(210, 1.2, 0.3, 0.45); [220, 330, 440, 660].forEach((f, i) => s.tone('sawtooth', f, f, 0.4, 0.12, 0.45 + i * 0.07)); break;
      case 'blown': s.tone('sawtooth', 220, 55, 0.6, 0.28); s.hiss(0.4, 500, 0.8, 0.3); break;
      case 'saved': [330, 330, 494].forEach((f, i) => s.tone('square', f, f, 0.1, 0.14, i * 0.11)); break;
      case 'lost': s.tone('sawtooth', 165, 41, 0.95, 0.3); s.tone('sawtooth', 157, 39, 0.95, 0.3); s.hiss(0.6, 300, 0.7, 0.35); break;
      case 'over': [196, 185, 147, 98].forEach((f, i) => { s.tone('sawtooth', f, f * 0.98, 0.5, 0.2, 0.5 + i * 0.36); s.tone('square', f / 2, f / 2, 0.5, 0.12, 0.5 + i * 0.36); }); s.clang(110, 2, 0.3, 1.9); break;
      case 'nudge': s.tone('sine', 75, 38, 0.14, 0.7); s.hiss(0.08, 240, 0.8, 0.5); break;
      case 'menu': s.hiss(0.025, 1900, 3, 0.3); s.tone('square', 240, 200, 0.04, 0.1); break;
      case 'start': s.tone('sawtooth', 55, 220, 0.7, 0.28); s.clang(260, 0.9, 0.24, 0.1); [220, 330, 440].forEach((f, i) => s.tone('square', f, f, 0.12, 0.1, 0.45 + i * 0.1)); break;
    }
  },
};
