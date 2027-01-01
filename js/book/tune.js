// Once Upon a Tilt: a storybook waltz for music box, plucked strings and a wooden flute.
import { line } from '../music.js';

// [bass, chord]
const D = [38, [57, 62, 66]], Bm = [35, [59, 62, 66]], Em = [40, [59, 64, 67]], A = [33, [57, 61, 64]], A7 = [33, [55, 61, 64]], G = [43, [59, 62, 67]], Fm = [42, [57, 61, 66]], F7 = [42, [58, 61, 64]];
const DAY = [D, Bm, Em, A, G, D, Em, A7, D, Bm, G, A, G, D, A7, D];
const NIGHT = [Bm, Fm, G, D, Em, Bm, F7, F7, Bm, Fm, G, D, Em, A7, D, A7];
const DAY_TUNE = line(`D5:4 F#5:4 A5:4 | B5:6 A5:2 F#5:4 | E5:4 G5:4 B5:4 | A5:12 | D6:6 C#6:2 B5:4 | A5:4 F#5:4 D5:4 | G5:4 F#5:4 E5:4 | A4:8 -:4 |
  D5:4 F#5:4 A5:4 | B5:6 A5:2 F#5:4 | G5:4 B5:4 D6:4 | C#6:8 A5:4 | B5:6 A5:2 G5:4 | F#5:4 A5:4 D5:4 | E5:8 C#5:4 | D5:12`);
const NIGHT_TUNE = line(`F#5:8 D5:4 | C#5:12 | B4:4 D5:4 G5:4 | F#5:12 | G5:8 E5:4 | D5:6 C#5:2 B4:4 | A#4:8 C#5:4 | F#5:12 |
  D6:8 B5:4 | A5:8 C#6:4 | B5:4 G5:4 D5:4 | A5:12 | G5:4 F#5:4 E5:4 | E5:6 F#5:2 G5:4 | F#5:12 | E5:12`);
const PARTS = ['box', 'waltz', 'night', 'dream', 'waltz'];

const box = (m, k, s, g, pan = 0) => m.fm(k, s, 6, g, { ratio: 5, bite: 0.3, decay: 0.55, room: 0.4, echo: 0.12, pan });
const pluck = (m, k, s, g, pan = 0) => m.note(k, s, 1.5, g, { wave: 'triangle', fine: [-3, 3], cut: 2200, cutTo: 500, sweep: 0.08, decay: 0.11, r: 0.06, room: 0.3, pan });

export const bookTune = {
  bpm: 124, steps: 12, swing: 0, level: 0.5, echo: 4, bars: PARTS.length * 16,
  bar(m, n, hot) {
    const part = PARTS[n >> 4], i = n % 16, night = part === 'night', waltz = part === 'waltz';
    const [bass, chord] = (night ? NIGHT : DAY)[i], tune = (night ? NIGHT_TUNE : DAY_TUNE)[i];

    // Oom-pah-pah, unless the box plays alone.
    if (part !== 'box' || i > 7) {
      pluck(m, bass + 12, 0, 0.4);
      for (const s of [4, 8]) for (const k of chord) pluck(m, k, s, 0.1, 0.3);
    }
    if (part === 'box') for (const [s, k] of tune) { box(m, k + 12, s, 0.15); if (s === 0) box(m, chord[0], s, 0.12, -0.3); }
    if (part === 'dream') {   // the box winds up and down the chords while the tune sleeps
      const up = [chord[0], chord[1], chord[2], chord[0] + 12, chord[2], chord[1]];
      up.forEach((k, j) => box(m, (i % 2 ? up[5 - j] : k) + 12, j * 2, j ? 0.1 : 0.14, j % 2 ? 0.35 : -0.35));
      if (i % 4 === 3) box(m, tune[0][1] + 12, 0, 0.13);
    }
    if (waltz || night) {
      for (const [s, k, len] of tune) m.note(k, s, len * 0.94, 0.16, { wave: 'triangle', a: 0.045, vib: 13, r: 0.09, room: 0.4, echo: 0.12, pan: -0.1 });
      if (waltz) for (const [s, k] of tune) box(m, k + 12, s, 0.07, 0.35);
    }
    // Soft strings underneath.
    if (part !== 'box') for (const [j, k] of chord.entries()) m.note(k, 0, 11.5, night ? 0.045 : 0.032, { wave: 'sawtooth', fine: [-8, 8], a: 0.22, r: 0.16, cut: night ? 900 : 1200, room: 0.5, pan: j - 1 ? 0.4 * (j - 1) : 0 });
    if (waltz || hot) for (const s of [4, 8]) m.hit(s, 0.03, 7500, 1.2, 0.07, { pan: 0.4 });
    if (hot) {   // a dragon is near: drums, and busy strings
      m.kick(0, 0.6, { low: 62, dur: 0.16, room: 0.3 }); if (i % 2) m.kick(8, 0.35, { low: 62, dur: 0.14, room: 0.3 });
      for (let s = 0; s < 12; s += 2) pluck(m, chord[(s / 2) % 3] + 12, s, 0.12, s % 4 ? 0.5 : -0.5);
    }
  },
};
