// Synthesised sound with Web Audio. What it plays comes from each table's voice.js:
//   { grit, play(sound, name, v, id) }
// The background music is in music.js and each table's tune.js.
import { Music } from './music.js';

const MODES = ['all', 'effects', 'off'];

export class Sound {
  constructor() {
    this.ctx = null; this.last = {};
    this.mode = 'all';
    try { this.mode = MODES.find((m) => m === localStorage.getItem('edpin-sound')) || (localStorage.getItem('edpin-muted') === '1' ? 'off' : 'all'); } catch { /* private mode */ }
  }

  get muted() { return this.mode === 'off'; }
  get musicLevel() { return this.mode === 'all' ? 1 : 0; }

  // Browsers only allow audio after a key press or click, so this runs on the first one.
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const c = this.ctx = new AudioContext();
    this.master = c.createGain(); this.master.gain.value = this.muted ? 0 : 0.8;
    const limit = c.createDynamicsCompressor(); limit.threshold.value = -14; limit.ratio.value = 8; limit.attack.value = 0.002; limit.release.value = 0.15;
    this.meter = c.createAnalyser();
    this.master.connect(limit).connect(this.meter).connect(c.destination);

    const len = c.sampleRate * 2;
    this.noiseBuf = c.createBuffer(1, len, c.sampleRate);
    const d = this.noiseBuf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;

    // Everything passes one bus, plus a send into a room echo.
    this.bus = c.createWaveShaper();
    this.bus.connect(this.master);
    const ir = c.createBuffer(2, c.sampleRate * 1.6, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const q = ir.getChannelData(ch); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * (1 - i / q.length) ** 3.5; }
    const room = c.createConvolver(), wet = c.createGain(); room.buffer = ir; wet.gain.value = 0.22;
    this.bus.connect(room).connect(wet).connect(this.master);

    // Music skips the limiter, or every loud hit would make it duck.
    this.musicOut = c.createGain(); this.musicOut.gain.value = this.musicLevel; this.musicOut.connect(c.destination);
    this.music = new Music(c, this.musicOut, this.noiseBuf, ir);
    this.use(this.voice, this.tune);
  }

  // Switch to another table's sounds.
  use(voice, tune) {
    this.voice = voice; this.tune = tune;
    if (!this.ctx) return;
    this.bus.curve = voice.grit ? Float32Array.from({ length: 257 }, (_, i) => Math.tanh((i / 128 - 1) * voice.grit) / Math.tanh(voice.grit)) : null;
    this.music.use(tune);
  }

  // Everything, effects only, or silence.
  toggle() {
    this.mode = MODES[(MODES.indexOf(this.mode) + 1) % MODES.length];
    try { localStorage.setItem('edpin-sound', this.mode); } catch { /* private mode */ }
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(this.muted ? 0 : 0.8, t, 0.02); this.musicOut.gain.setTargetAtTime(this.musicLevel, t, 0.05);
  }
  // Nothing plays while the page is out of sight.
  sleep(hidden) { if (this.ctx) hidden ? this.ctx.suspend() : this.ctx.resume(); }

  env(node, t, dur, gain) {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    node.connect(g).connect(this.bus);
  }
  hiss(dur, freq, q, gain, delay = 0, type = 'bandpass') {
    const c = this.ctx, t = c.currentTime + delay, s = c.createBufferSource(), f = c.createBiquadFilter();
    s.buffer = this.noiseBuf; f.type = type; f.frequency.value = freq; f.Q.value = q;
    s.connect(f); this.env(f, t, dur, gain); s.start(t, Math.random()); s.stop(t + dur + 0.02);
  }
  tone(type, f0, f1, dur, gain, delay = 0) {
    const c = this.ctx, t = c.currentTime + delay, o = c.createOscillator();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    this.env(o, t, dur, gain); o.start(t); o.stop(t + dur + 0.02);
  }
  // Struck scrap metal: inharmonic partials with the high ones dying first.
  clang(base, dur, gain, delay = 0) {
    const f = base * (0.96 + Math.random() * 0.08);
    [1, 1.52, 2.76, 4.13, 5.4].forEach((r, i) => this.tone(i ? 'sine' : 'triangle', f * r, f * r * 0.995, dur / (1 + i * 0.6), gain / (1 + i * 0.5), delay));
  }

  // Limit how often one sound can retrigger.
  every(key, gap) {
    const t = this.ctx.currentTime;
    if (t - (this.last[key] ?? -1) < gap) return false;
    this.last[key] = t; return true;
  }

  play(name, v = 1, id) {
    if (!this.ctx || this.muted) return;
    this.voice.play(this, name, v, id);
  }

  // Every frame. A ball rolls silently over the table, and ticks softly over the joints of a wire rail.
  update(balls, running, { hot, paused }) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    if (this.musicLevel) this.music.update(hot, paused);
    if (!running || this.muted) return;
    const rail = Math.max(0, ...balls.map((b) => (b.rail && !b.held ? Math.abs(b.v) : 0)));
    if (rail > 3 && this.every('rail', Math.max(0.07, 2.6 / rail))) this.tone('sine', 1500 + Math.random() * 250, 1300, 0.03, Math.min(0.05, 0.015 + rail / 1600));
  }
}
