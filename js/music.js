// Background music, played live with Web Audio. Each table has a tune in <table>/tune.js:
//   { bpm, steps, swing, level, echo, bars, bar(m, n, hot) }
// bar() writes down one bar: n counts bars, hot is true during multiball and bonus tables.
// Notes are MIDI numbers, and time inside a bar is counted in steps (sixteenths).
const HZ = (n) => 440 * 2 ** ((n - 69) / 12);
const NAMES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const midi = (s) => { const [, n, acc, oct] = s.match(/^([A-G])([#b]?)(\d)$/); return 12 * (+oct + 1) + NAMES[n] + (acc === '#' ? 1 : acc === 'b' ? -1 : 0); };

// 'C5:3 -:1 D5:4 | ...' becomes one list of [step, note, length] per bar. A dash is a rest.
export const line = (text) => text.split('|').map((bar) => {
  let at = 0;
  return bar.trim().split(/\s+/).flatMap((s) => { const [n, len] = s.split(':'), from = at; at += +len; return n === '-' ? [] : [[from, midi(n), +len]]; });
});

export class Music {
  constructor(ctx, out, noise, room) {
    this.c = ctx; this.noise = noise; this.room = room;
    this.tone = ctx.createBiquadFilter(); this.tone.type = 'lowpass'; this.tone.frequency.value = 16000;   // muffled while paused
    this.out = ctx.createGain(); this.out.gain.value = 0.9;
    this.tone.connect(this.out).connect(out);
  }

  use(tune) {
    if (tune === this.tune) return;
    const c = this.c, t = c.currentTime, old = this.desk;
    if (old) { old.gain.setTargetAtTime(0, t, 0.25); setTimeout(() => old.disconnect(), 2000); }
    this.tune = tune; this.n = 0; this.next = t + (old ? 0.9 : 0.25); this.step = 60 / tune.bpm / 4;
    // One desk per tune: a dry mix, a room, an echo in time with the music, and a distortion pedal.
    const desk = this.desk = c.createGain(); desk.gain.value = tune.level; desk.connect(this.tone);
    const room = c.createConvolver(), roomIn = this.wet = c.createGain(); room.buffer = this.room; roomIn.gain.value = 0.5; roomIn.connect(room).connect(desk);
    const echo = this.echo = c.createDelay(2), back = c.createGain(), soft = c.createBiquadFilter();
    echo.delayTime.value = this.step * (tune.echo || 3); back.gain.value = 0.38; soft.type = 'lowpass'; soft.frequency.value = 2600;
    echo.connect(soft).connect(back).connect(echo); soft.connect(desk);
    const dirt = this.dirt = c.createWaveShaper(), cab = c.createBiquadFilter();
    dirt.curve = Float32Array.from({ length: 513 }, (_, i) => Math.tanh((i / 256 - 1) * 5) * 0.5); cab.type = 'lowpass'; cab.frequency.value = 2400;
    dirt.connect(cab).connect(desk);
  }

  // Called every frame: writes the next bar just before it starts.
  update(hot, paused) {
    if (!this.tune) return;
    const t = this.c.currentTime;
    if (paused !== this.paused) { this.paused = paused; this.tone.frequency.setTargetAtTime(paused ? 650 : 16000, t, 0.12); this.out.gain.setTargetAtTime(paused ? 0.55 : 0.9, t, 0.12); }
    if (this.next < t) this.next = t + 0.05;   // the browser was busy for a while
    if (this.next - t < 0.35) this.writeBar(hot);
  }
  writeBar(hot) { this.tune.bar(this, this.n++ % this.tune.bars, hot); this.next += this.tune.steps * this.step; }

  // Steps to seconds. Swing delays every second sixteenth.
  at(s) { const whole = Math.floor(s); return this.next + (s + (whole % 2 ? (this.tune.swing || 0) : 0)) * this.step; }

  // ---- Instruments ------------------------------------------------------------
  // Attack, hold, release. Options: wave, a, r, cut (and cutTo), q, fine, vib, pan, room, echo, dirt.
  note(n, s, len, gain, o = {}) {
    const c = this.c, t = this.at(s), end = t + len * this.step, a = o.a ?? 0.005, r = o.r ?? 0.08, stop = end + r * 4;
    const g = c.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + a);
    if (o.decay) g.gain.setTargetAtTime(gain * (o.sustain ?? 0), t + a, o.decay);
    g.gain.setTargetAtTime(0, Math.max(end, t + a), r);
    let into = g;
    if (o.cut) {
      const f = c.createBiquadFilter(); f.type = o.filter || 'lowpass'; f.Q.value = o.q ?? 0.7; f.frequency.setValueAtTime(o.cut, t);
      if (o.cutTo) f.frequency.setTargetAtTime(o.cutTo, t + a, o.sweep ?? 0.12);
      f.connect(g); into = f;
    }
    for (const fine of o.fine || [0]) {
      const w = c.createOscillator(); w.type = o.wave || 'sine'; w.frequency.value = HZ(n); w.detune.value = fine;
      if (o.slide) { w.frequency.setValueAtTime(HZ(n + o.slide), t); w.frequency.setTargetAtTime(HZ(n), t, 0.03); }
      if (o.vib) { const l = c.createOscillator(), d = c.createGain(); l.frequency.value = 5.2; d.gain.setValueAtTime(0, t); d.gain.linearRampToValueAtTime(o.vib, t + 0.5); l.connect(d).connect(w.detune); l.start(t); l.stop(stop); }
      w.connect(into); w.start(t); w.stop(stop);
    }
    this.send(g, o);
    return g;
  }
  // Bells and electric pianos: one sine bends another. ratio sets the colour, bite how hard it is struck.
  fm(n, s, len, gain, o = {}) {
    const c = this.c, t = this.at(s), f = HZ(n), dur = o.decay ?? 0.5, end = t + len * this.step, stop = Math.min(end + 0.5, t + dur * 7);
    const w = c.createOscillator(), mod = c.createOscillator(), depth = c.createGain(), g = c.createGain();
    w.frequency.value = f; mod.frequency.value = f * (o.ratio ?? 1);
    depth.gain.setValueAtTime(f * (o.bite ?? 1), t); depth.gain.setTargetAtTime(f * (o.bite ?? 1) * 0.12, t, dur * 0.35);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.003); g.gain.setTargetAtTime(0, t + 0.003, dur); g.gain.setTargetAtTime(0, Math.max(end, t + 0.01), 0.09);
    mod.connect(depth).connect(w.frequency); w.connect(g); w.start(t); mod.start(t); w.stop(stop); mod.stop(stop);
    this.send(g, o);
  }
  hit(s, dur, freq, q, gain, o = {}) {   // noise: hats, snares, shakers
    const c = this.c, t = this.at(s), b = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    b.buffer = this.noise; f.type = o.filter || 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + (o.a ?? 0.001)); g.gain.setTargetAtTime(0, t + (o.a ?? 0.001), dur);
    b.connect(f).connect(g); b.start(t, (s * 0.137 + this.n * 0.31) % 1.5); b.stop(t + dur * 7 + (o.a ?? 0)); this.send(g, o);
  }
  kick(s, gain, o = {}) {
    const c = this.c, t = this.at(s), w = c.createOscillator(), g = c.createGain(), low = o.low ?? 48;
    w.frequency.setValueAtTime(low * 3.6, t); w.frequency.setTargetAtTime(low, t, 0.022);
    g.gain.setValueAtTime(gain, t); g.gain.setTargetAtTime(0, t + 0.03, o.dur ?? 0.09);
    w.connect(g); w.start(t); w.stop(t + 0.7); this.send(g, o);
  }
  send(g, o) {
    let end = g;
    if (o.pan) { end = this.c.createStereoPanner(); end.pan.value = o.pan; g.connect(end); }
    end.connect(o.dirt ? this.dirt : this.desk);
    for (const [key, bus] of [['room', this.wet], ['echo', this.echo]]) if (o[key]) { const a = this.c.createGain(); a.gain.value = o[key]; end.connect(a).connect(bus); }
  }
}
