// Halo City: bright, clean electronics. A glassy arpeggio, a soft pulse and a few long bell notes.
import { line } from '../music.js';

const DAY = [[43, [59, 62, 66, 69]], [45, [59, 61, 64, 69]], [47, [62, 66, 69, 73]], [42, [57, 61, 64, 69]]];
const SKY = [[40, [55, 59, 62, 66]], [43, [55, 59, 62, 66]], [38, [57, 61, 64, 66]], [45, [57, 61, 64, 69]]];
const DAY_LEAD = line(`F#5:8 D5:4 E5:4 | E5:12 C#5:4 | D5:8 F#5:4 A5:4 | F#5:12 E5:4 | B5:8 A5:4 F#5:4 | E5:12 -:4 | F#5:6 E5:6 D5:4 | C#5:12 -:4`);
const SKY_LEAD = line(`G5:6 F#5:6 E5:4 | D5:12 B4:4 | A5:6 F#5:6 E5:4 | E5:8 C#5:8 | B5:6 A5:6 G5:4 | F#5:12 D5:4 | E5:6 F#5:6 A5:4 | A5:12 -:4`);
const PARTS = ['dawn', 'day', 'walk', 'sky', 'glide', 'day', 'sky'];
const ARP = [0, 2, 1, 3, 2, 4, 3, 1, 0, 2, 1, 3, 4, 3, 2, 1];   // 4 is the first note again, an octave up

const bell = (m, k, s, len, g, pan = 0) => m.fm(k, s, len, g, { ratio: 3.5, bite: 0.55, decay: 0.9, echo: 0.4, room: 0.4, pan });

export const cityTune = {
  bpm: 116, steps: 16, swing: 0, level: 0.26, echo: 3, bars: PARTS.length * 8,
  bar(m, n, hot) {
    const part = PARTS[n >> 3], i = n % 8, sky = part === 'sky', still = !hot && (part === 'glide' || (part === 'dawn' && i < 4));
    const [bass, chord] = (sky || part === 'glide' ? SKY : DAY)[i % 4];

    // The pad breathes with the beat.
    for (const [j, k] of chord.entries()) for (let s = 0; s < 16; s += 4) m.note(k, s + 0.4, 3.1, still ? 0.05 : 0.042, { wave: 'sawtooth', fine: [-7, 7], a: still ? 0.06 : 0.14, r: 0.07, cut: sky ? 1500 : 1000, pan: j % 2 ? 0.4 : -0.4, room: 0.4 });
    // The arpeggio opens up over eight bars.
    const open = 900 + (i + 1) * (part === 'dawn' ? 220 : 330);
    for (let s = 0; s < 16; s++) { const j = ARP[s]; m.note((j === 4 ? chord[0] + 12 : chord[j]) + 12, s, 0.6, s % 4 ? 0.075 : 0.1, { wave: 'square', cut: open, cutTo: 500, sweep: 0.06, q: 2, decay: 0.07, r: 0.03, echo: 0.3, pan: s % 2 ? 0.35 : -0.35 }); }

    if (still) m.note(bass, 0, 15, 0.26, { wave: 'triangle', a: 0.05, r: 0.2 });
    else {
      for (let s = 0; s < 16; s += 4) { m.kick(s, 0.55, { low: 46, dur: 0.075 }); m.hit(s + 2, 0.03, 8000, 0.7, 0.16, { filter: 'highpass' }); }
      for (const s of [2, 3, 6, 10, 11, 14]) m.note(bass + (s === 11 || s === 14 ? 12 : 0), s, 0.85, 0.34, { wave: 'triangle', fine: [0, 4], cut: 700, r: 0.03 });
      for (const s of [4, 12]) m.hit(s, 0.05, 1700, 0.9, 0.24, { room: 0.45 });
      for (let s = 1; s < 16; s += 2) m.hit(s, 0.012, 9500, 0.8, 0.055, { filter: 'highpass', pan: 0.4 });
    }
    const lead = part === 'day' ? DAY_LEAD[i] : sky ? SKY_LEAD[i] : [];
    for (const [s, k, len] of lead) { bell(m, k, s, len, 0.17); if (sky) bell(m, k - 12, s, len, 0.09, 0.3); }
    if (part === 'glide') for (const s of [0, 6, 12]) bell(m, chord[(s / 6 + i) % 4] + 24, s, 6, 0.09, s === 6 ? 0.5 : -0.5);
    if (hot) for (let s = 0; s < 16; s += 2) m.note(chord[(s / 2) % 4] + 24, s, 0.7, 0.05, { wave: 'triangle', decay: 0.06, r: 0.04, echo: 0.3, pan: s % 4 ? 0.6 : -0.6 });
  },
};
