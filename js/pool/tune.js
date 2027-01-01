// Long Weekend: breezy city pop with an electric piano, a busy bass and a cutting guitar.
import { line } from '../music.js';

// [bass, chord], and a second pair when the chord changes halfway.
const VERSE = [[34, [57, 62, 65, 72]], [36, [58, 62, 65, 67]], [33, [55, 60, 64, 67]], [38, [57, 60, 64, 65]],
  [31, [58, 62, 65, 69]], [36, [58, 62, 65, 69]], [29, [57, 60, 64, 67]], [36, [58, 60, 63, 67], 29, [57, 60, 63, 67]]];
const CHORUS = [[34, [57, 62, 65, 69]], [33, [55, 60, 64, 67]], [31, [58, 62, 65, 69]], [29, [57, 60, 64, 67]],
  [34, [57, 62, 65, 69]], [33, [55, 60, 64, 67], 38, [54, 60, 64, 69]], [31, [58, 62, 65, 69]], [36, [58, 62, 65, 69]]];
const VERSE_LEAD = line(`C5:3 D5:3 F5:4 D5:2 C5:4 | A4:3 C5:3 D5:6 -:4 | C5:3 D5:3 E5:4 D5:2 C5:4 | A4:10 -:6 |
  Bb4:3 C5:3 D5:4 F5:2 G5:4 | F5:3 D5:3 C5:6 -:4 | E5:3 C5:3 A4:6 G4:4 | G4:6 Bb4:2 C5:4 Eb5:4`);
const CHORUS_LEAD = line(`F5:2 F5:2 -:2 D5:2 F5:4 A5:4 | G5:6 E5:4 C5:6 | D5:2 D5:2 -:2 Bb4:2 D5:4 F5:4 | E5:6 C5:4 A4:6 |
  D5:2 F5:2 A5:4 C6:4 A5:4 | G5:4 E5:4 F#5:4 A5:4 | Bb5:6 A5:4 G5:6 | F5:8 G5:4 -:4`);
const PARTS = ['intro', 'verse', 'chorus', 'beach', 'verse', 'chorus'];

const piano = (m, n, s, len, g) => m.fm(n, s, len, g, { ratio: 1, bite: 0.9, decay: 0.75, room: 0.25, pan: -0.2 });
const marimba = (m, n, s, g, pan) => m.fm(n, s, 2, g, { ratio: 4, bite: 0.5, decay: 0.16, echo: 0.25, room: 0.2, pan });

export const poolTune = {
  bpm: 102, steps: 16, swing: 0.14, level: 0.34, echo: 6, bars: PARTS.length * 8,
  bar(m, n, hot) {
    const part = PARTS[n >> 3], i = n % 8, chorus = part === 'chorus', beach = part === 'beach' && !hot;
    const [bass, chord, bass2 = bass, chord2 = chord] = (chorus ? CHORUS : VERSE)[i];
    const low = (s) => (s < 8 ? bass : bass2), keys = (s) => (s < 8 ? chord : chord2);

    for (const [s, len, g] of beach ? [[0, 8, 0.15], [8, 8, 0.11]] : [[0, 5, 0.15], [7, 2, 0.1], [10, 5, 0.12]]) for (const k of keys(s)) piano(m, k, s, len, g);
    const groove = beach ? [[0, 0, 7], [8, 0, 6]] : [[0, 0, 2], [3, 0, 1], [6, 12, 1], [8, 0, 2], [11, 7, 1], [13, 12, 1], [14, 0, 2]];
    for (const [s, up, len] of groove) m.note(low(s) + 12 + up, s, len * 0.85, 0.34, { wave: 'sawtooth', cut: 1100, cutTo: 260, sweep: 0.07, q: 2, decay: 0.3, sustain: 0.4, r: 0.03 });

    if (!beach) {
      for (const s of [0, 7, 10]) m.kick(s, 0.55);
      for (const s of [4, 12]) { m.hit(s, 0.055, 1900, 0.6, 0.42, { room: 0.35 }); m.note(54, s, 0.5, 0.22, { slide: 7, decay: 0.05, r: 0.03 }); }
      for (let s = 0; s < 16; s++) m.hit(s, s === 14 ? 0.07 : 0.018, 8500, 0.8, s % 4 === 2 ? 0.2 : s % 2 ? 0.07 : 0.12, { pan: 0.25, filter: 'highpass' });
      for (const s of [2, 3, 6, 10, 11, 14]) for (const k of keys(s).slice(1)) m.note(k + 12, s, 0.5, 0.035, { wave: 'sawtooth', cut: 1500, filter: 'highpass', decay: 0.035, r: 0.02, pan: 0.55 });
      if (i === 7) for (const [s, k] of [[13, 57], [14, 53], [15, 48]]) m.note(k, s, 1, 0.3, { slide: 9, decay: 0.09, r: 0.05, room: 0.2 });
    } else {
      // On the beach: just keys, a shaker and a marimba wandering up and down the chord.
      for (let s = 0; s < 16; s += 2) { m.hit(s, 0.03, 6500, 1, s % 4 ? 0.1 : 0.05, { a: 0.02, pan: 0.3 }); marimba(m, keys(s)[[0, 1, 2, 3, 2, 1, 2, 3][s / 2]] + 12, s, 0.15, s % 4 ? -0.3 : 0.3); }
    }
    if (part === 'verse') for (const [s, k, len] of VERSE_LEAD[i]) m.note(k, s, len * 0.9, 0.15, { wave: 'sawtooth', fine: [-6, 6], a: 0.03, cut: 900, cutTo: 2100, vib: 14, r: 0.07, echo: 0.3, room: 0.3 });
    if (chorus) for (const [s, k, len] of CHORUS_LEAD[i]) { marimba(m, k, s, 0.26, -0.15); m.note(k, s, len * 0.85, 0.1, { wave: 'triangle', a: 0.02, vib: 10, echo: 0.3, room: 0.3 }); }
    if (hot) for (let s = 0; s < 16; s += 2) marimba(m, keys(s)[(s / 2) % 4] + 24, s, 0.09, s % 4 ? 0.5 : -0.5);
  },
};
