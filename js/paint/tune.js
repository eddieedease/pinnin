// Wet Paint: a lazy street beat with warm keys, a round bass, a few record scratches and a whistled tune.
import { line } from '../music.js';

const LOOP = [[43, [58, 62, 65, 69]], [36, [58, 62, 64, 69]], [43, [58, 62, 65, 69]], [36, [58, 62, 64, 69]], [39, [58, 62, 65, 67]], [38, [60, 66, 69, 72]], [43, [58, 62, 65, 69]], [41, [57, 63, 67, 70]]];
const HOOK = line(`G5:3 -:1 Bb5:2 G5:2 -:2 F5:2 D5:4 | E5:6 D5:2 C5:4 -:4 | G5:3 -:1 Bb5:2 C6:2 -:2 D6:2 Bb5:4 | A5:6 G5:2 E5:4 -:4 |
  G5:4 F5:2 D5:2 Bb4:4 D5:4 | F#5:4 A5:4 C6:4 A5:4 | G5:8 -:2 D5:2 F5:4 | G5:10 -:6`);
const RIFF = line(`-:2 G4:1 Bb4:1 -:2 C5:2 -:2 Bb4:1 G4:1 -:4 | -:2 G4:1 Bb4:1 -:2 D5:2 C5:2 Bb4:2 -:4`);
const PARTS = ['beat', 'hook', 'riff', 'hook', 'corner', 'riff'];

const keys = (m, k, s, len, g) => m.fm(k, s, len, g, { ratio: 1, bite: 1.1, decay: 0.55, room: 0.2, pan: -0.25 });
const scratch = (m, s, up) => m.note(up ? 62 : 74, s, 0.9, 0.05, { wave: 'sawtooth', slide: up ? -14 : 12, cut: 1400, filter: 'bandpass', q: 3, decay: 0.06, pan: 0.45 });

export const paintTune = {
  bpm: 92, steps: 16, swing: 0.3, level: 0.33, echo: 3, bars: PARTS.length * 8,
  bar(m, n, hot) {
    const part = PARTS[n >> 3], i = n % 8, [bass, chord] = LOOP[i], corner = part === 'corner' && !hot;

    for (const [s, len, g] of corner ? [[0, 14, 0.13]] : [[0, 3, 0.12], [6, 2, 0.08], [10, 4, 0.11]]) for (const k of chord) keys(m, k, s, len, g);
    for (const [s, up, len] of corner ? [[0, 0, 6], [10, 7, 3]] : [[0, 0, 3], [3, 0, 1], [7, 12, 1], [10, 0, 2], [13, 7, 1], [14, 10, 2]]) m.note(bass + up, s, len * 0.9, 0.42, { wave: 'triangle', fine: [0, 5], cut: 900, cutTo: 350, decay: 0.35, sustain: 0.5, r: 0.04 });

    if (!corner || i > 3) {
      for (const s of i % 2 ? [0, 7, 10] : [0, 2, 10]) m.kick(s, 0.68, { low: 52, dur: 0.1 });
      for (const s of [4, 12]) { m.hit(s, 0.06, 1700, 0.6, 0.48, { room: 0.25 }); m.note(53, s, 0.4, 0.25, { slide: 6, decay: 0.05, r: 0.03 }); }
      if (i % 4 === 3) m.hit(15, 0.03, 1700, 0.6, 0.16);
    }
    for (let s = 0; s < 16; s += hot ? 1 : 2) m.hit(s, s === 14 ? 0.06 : 0.02, 7800, 0.8, s % 4 ? 0.15 : 0.1, { filter: 'highpass', pan: 0.2 });
    if (corner) for (const s of [4, 12]) m.note(81, s, 0.3, 0.05, { decay: 0.02, r: 0.02, room: 0.4, pan: -0.5 });   // finger snaps

    if (i % 4 === 3 && !corner) { scratch(m, 12, true); scratch(m, 13, false); scratch(m, 14, true); }
    if (part === 'hook') for (const [s, k, len] of HOOK[i]) m.note(k, s, len * 0.9, 0.11, { wave: 'sine', fine: [-4, 4], a: 0.03, slide: -1, vib: 16, r: 0.06, echo: 0.3, room: 0.35, pan: 0.1 });
    if (part === 'riff' || hot) for (const [s, k, len] of RIFF[i % 2]) m.note(k + (i === 5 ? -1 : 0), s, len * 0.6, 0.09, { wave: 'square', cut: 2400, cutTo: 700, sweep: 0.05, q: 3, decay: 0.1, r: 0.03, pan: -0.4, echo: 0.15 });
    if (hot) for (const s of [0, 8]) m.note(s ? 74 : 79, s, 7, 0.035, { wave: 'square', cut: 1500, a: 0.03, r: 0.05, pan: 0.5 });   // somewhere, a siren
  },
};
