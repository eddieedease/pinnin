// Rust District: slow and heavy. A distorted bass riff, a limping beat and scrap metal for percussion.
import { line } from '../music.js';

const RIFF = [[[0, 40, 3], [3, 40, 1], [6, 40, 2], [8, 43, 2], [10, 40, 2], [12, 41, 4]], [[0, 40, 3], [3, 40, 1], [6, 40, 2], [8, 38, 2], [10, 38, 1], [11, 40, 4]]];
const CHORDS = [40, 36, 33, 35];   // E, C, A, B: roots for the power chords
const LEAD = line(`B4:6 A4:2 G4:8 | E4:10 G4:2 A4:4 | C5:6 B4:2 A4:8 | B4:10 -:2 D5:4 | E5:6 D5:2 B4:8 | G4:10 E4:2 G4:4 | A4:6 C5:2 E5:8 | D#5:8 B4:8`);
const PARTS = ['riff', 'lead', 'riff', 'yard', 'lead'];

const scrap = (m, s, f, g, pan) => { for (const [r, v] of [[1, 1], [1.52, 0.6], [2.76, 0.45]]) m.note(69 + 12 * Math.log2((f * r) / 440), s, 0.4, g * v, { wave: 'triangle', decay: 0.13 / r, r: 0.1, room: 0.5, pan }); };

export const rustTune = {
  bpm: 84, steps: 16, swing: 0.1, level: 0.26, echo: 6, bars: PARTS.length * 8,
  bar(m, n, hot) {
    const part = PARTS[n >> 3], i = n % 8, lead = part === 'lead', yard = part === 'yard' && !hot, root = CHORDS[i % 4];

    if (lead) {
      for (const [s, len] of [[0, 5], [6, 1], [8, 5], [14, 2]]) for (const k of [root, root + 7, root + 12]) m.note(k, s, len * 0.9, 0.17, { wave: 'sawtooth', dirt: true, r: 0.04 });
      for (const [s, k, len] of LEAD[i]) m.note(k, s, len * 0.92, 0.13, { wave: 'square', fine: [-9, 8], a: 0.02, cut: 1900, q: 1.5, vib: 18, r: 0.1, echo: 0.35, room: 0.3 });
    } else if (!yard) {
      for (const [s, k, len] of RIFF[i % 2]) { m.note(k, s, len * 0.85, 0.5, { wave: 'sawtooth', cut: 1500, cutTo: 420, q: 4, dirt: true, r: 0.03 }); m.note(k - 12, s, len * 0.85, 0.2, { r: 0.04 }); }
    }
    // A cold wind of two detuned notes, always a little out of tune.
    if (!lead) for (const k of [52, 59, i % 4 === 3 ? 65 : 64]) m.note(k, 0, 15.5, yard ? 0.045 : 0.026, { wave: 'sawtooth', fine: [-12, 11], a: 0.5, r: 0.3, cut: 500, cutTo: yard ? 1300 : 800, sweep: 0.8, room: 0.5 });

    for (const s of yard ? [0] : [0, 3, 10]) m.kick(s, 0.75, { low: 43, dur: 0.11 });
    if (!yard || i > 3) for (const s of [4, 12]) { m.hit(s, 0.075, 1500, 0.5, 0.55, { room: 0.4 }); m.note(50, s, 0.5, 0.3, { slide: 8, decay: 0.06, r: 0.04 }); }
    for (let s = 0; s < 16; s += hot ? 1 : 2) m.hit(s, s === 6 ? 0.08 : 0.025, 6200, 0.9, s % 4 === 2 ? 0.15 : 0.085, { pan: -0.3 });
    if (i % 2) scrap(m, 14, 410, 0.11, 0.5);
    if (i % 4 === 2) scrap(m, 7, 655, 0.07, -0.5);
    if (yard) { for (const s of [0, 3, 6, 9, 12]) scrap(m, s, [330, 392, 330, 494, 440][s / 3], 0.07, s % 2 ? 0.4 : -0.4); m.note(28 + 12, 0, 12, 0.24, { wave: 'triangle', a: 0.02, r: 0.3 }); }
    if (i === 7 && !yard) for (const [s, k] of [[12, 52], [13, 52], [14, 47], [15, 43]]) m.note(k, s, 1, 0.4, { slide: 8, decay: 0.1, r: 0.06, room: 0.2 });
  },
};
