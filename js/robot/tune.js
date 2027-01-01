// Hangar Six: a Saturday-morning robot theme. Galloping bass, big brass chords and a melody that wants to fly.
import { line } from '../music.js';

const VERSE = [[40, [59, 64, 67]], [36, [60, 64, 67]], [38, [57, 62, 66]], [35, [59, 62, 66]]];
const CHORUS = [[36, [60, 64, 67]], [38, [62, 66, 69]], [40, [59, 64, 67]], [43, [59, 62, 67]], [36, [60, 64, 67]], [38, [62, 66, 69]], [40, [59, 64, 68]], [40, [59, 64, 68]]];
const VERSE_LEAD = line(`E5:3 G5:3 F#5:2 E5:4 B4:4 | C5:3 E5:3 D5:2 C5:8 | D5:3 F#5:3 E5:2 D5:4 A4:4 | B4:8 D5:4 F#5:4 | E5:3 G5:3 B5:2 A5:4 G5:4 | E5:6 G5:2 E5:8 | F#5:3 A5:3 G5:2 F#5:4 D5:4 | B4:12 -:4`);
const CHORUS_LEAD = line(`G5:6 E5:2 G5:4 C6:4 | A5:6 F#5:2 A5:4 D6:4 | B5:8 G5:4 E5:4 | D5:4 G5:4 B5:8 | C6:6 B5:2 A5:4 G5:4 | A5:6 B5:2 A5:4 F#5:4 | G#5:12 B5:4 | E6:12 -:4`);
const PARTS = ['boot', 'verse', 'chorus', 'verse', 'drive', 'chorus'];

export const robotTune = {
  bpm: 138, steps: 16, swing: 0, level: 0.24, echo: 3, bars: PARTS.length * 8,
  bar(m, n, hot) {
    const part = PARTS[n >> 3], i = n % 8, up = part === 'chorus', soft = !hot && part === 'boot' && i < 4, [bass, chord] = up ? CHORUS[i] : VERSE[i % 4];
    // Galloping bass: one long, two short.
    if (soft) m.note(bass, 0, 15, 0.26, { wave: 'sawtooth', cut: 320, a: 0.05, r: 0.15 });
    else for (let s = 0; s < 16; s++) if (s % 4 !== 1) m.note(bass + (s % 8 === 6 ? 12 : 0), s, s % 4 ? 0.8 : 1.7, s % 4 ? 0.24 : 0.32, { wave: 'sawtooth', cut: 900, cutTo: 320, sweep: 0.07, r: 0.03, fine: [0, 6] });
    if (!soft) {
      for (const s of up ? [0, 4, 8, 12] : [0, 6, 8]) m.kick(s, 0.6, { low: 48, dur: 0.07 });
      for (const s of [4, 12]) { m.hit(s, 0.07, 1900, 0.8, 0.34, { room: 0.4 }); m.hit(s, 0.03, 5200, 0.7, 0.16, { filter: 'highpass' }); }
      for (let s = 0; s < 16; s += 2) m.hit(s, s % 4 ? 0.035 : 0.014, 8500, 0.8, s % 4 ? 0.09 : 0.06, { filter: 'highpass', pan: 0.3 });
      if (i === 7) for (const [k, s] of [12, 13, 14, 15].entries()) m.note(50 - k * 3, s, 0.7, 0.36, { wave: 'sine', slide: 7, r: 0.05 });
    }
    // Brass: stabs in the verse, long and proud in the chorus.
    for (const [j, k] of chord.entries()) {
      const o = { wave: 'sawtooth', fine: [-8, 8], cut: up ? 1900 : 1300, a: 0.02, r: 0.07, pan: [-0.35, 0, 0.35][j], room: 0.35 };
      if (soft || up) m.note(k, 0, 14, soft ? 0.045 : 0.062, { ...o, a: soft ? 0.25 : 0.03 }); else for (const s of [0, 3, 6, 11]) m.note(k, s, 1.1, 0.055, o);
    }
    // Cockpit computer in the background.
    if (!up) for (let s = 0; s < 16; s += 2) m.note(chord[[0, 2, 1, 2][(s / 2) % 4]] + 24, s, 0.5, 0.032, { wave: 'square', cut: 2600, decay: 0.05, r: 0.03, echo: 0.35, pan: s % 4 ? 0.6 : -0.6 });
    const lead = part === 'verse' ? VERSE_LEAD[i] : up ? CHORUS_LEAD[i] : [];
    for (const [s, k, len] of lead) { m.note(k, s, len * 0.92, 0.085, { wave: 'sawtooth', fine: [-5, 5], cut: 3200, a: 0.015, r: 0.06, vib: 14, echo: 0.3, room: 0.3 }); if (up) m.note(k - 12, s, len * 0.92, 0.05, { wave: 'square', cut: 1800, a: 0.015, r: 0.06, pan: -0.3 }); }
    if (part === 'drive') for (const [s, k] of [[0, 2], [3, 1], [6, 0], [8, 2], [11, 1], [14, 2]]) m.note(chord[k] + 12, s, 1.6, 0.075, { wave: 'square', cut: 700 + i * 260, r: 0.05, echo: 0.3 });
    if (hot) for (let s = 0; s < 16; s++) m.note(chord[s % 3] + 24, s, 0.5, 0.034, { wave: 'sawtooth', cut: 3600, decay: 0.05, r: 0.03, pan: s % 2 ? 0.7 : -0.7 });
  },
};
