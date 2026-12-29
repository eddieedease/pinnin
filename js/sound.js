// All sound is synthesised with Web Audio: relays, scrap metal, alarms, and a low city hum.
export class Sound {
  constructor() {
    this.ctx = null; this.last = {};
    try { this.muted = localStorage.getItem('edpin-muted') === '1'; } catch { this.muted = false; }
  }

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

    // Everything passes a little grit, plus a send into a concrete-room echo.
    this.bus = c.createWaveShaper();
    this.bus.curve = Float32Array.from({ length: 257 }, (_, i) => Math.tanh((i / 128 - 1) * 2.2) / Math.tanh(2.2));
    this.bus.connect(this.master);
    const ir = c.createBuffer(2, c.sampleRate * 1.6, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const q = ir.getChannelData(ch); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * (1 - i / q.length) ** 3.5; }
    const room = c.createConvolver(), wet = c.createGain(); room.buffer = ir; wet.gain.value = 0.22;
    this.bus.connect(room).connect(wet).connect(this.master);

    // Continuous layers: ball on the table, ball on wire, city hum.
    const loop = (freq, q) => {
      const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      s.buffer = this.noiseBuf; s.loop = true; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0;
      s.connect(f).connect(g).connect(this.master); s.start(); return { f, g };
    };
    this.roll = loop(260, 0.8); this.wire = loop(1900, 5); this.air = loop(140, 0.5);
    this.hum = c.createGain(); this.hum.gain.value = 0;
    const low = c.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 130; low.Q.value = 4;
    for (const [f, type] of [[41.2, 'sawtooth'], [41.6, 'sawtooth'], [61.9, 'square']]) { const o = c.createOscillator(); o.type = type; o.frequency.value = f; o.connect(low); o.start(); }
    const lfo = c.createOscillator(), depth = c.createGain(); lfo.frequency.value = 0.07; depth.gain.value = 60; lfo.connect(depth).connect(low.frequency); lfo.start();
    low.connect(this.hum).connect(this.master);
    this.nextClank = c.currentTime + 4;
  }

  toggle() {
    this.muted = !this.muted;
    try { localStorage.setItem('edpin-muted', this.muted ? '1' : '0'); } catch { /* private mode */ }
    if (this.ctx) this.master.gain.setTargetAtTime(this.muted ? 0 : 0.8, this.ctx.currentTime, 0.02);
    return this.muted;
  }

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

  play(name, v = 1) {
    if (!this.ctx || this.muted) return;
    switch (name) {
      case 'flipUp': this.hiss(0.05, 1500, 1, 0.5); this.tone('square', 150, 55, 0.07, 0.35); break;
      case 'flipDown': this.hiss(0.035, 800, 1, 0.22); this.tone('triangle', 95, 60, 0.05, 0.25); break;
      case 'ratchet': this.hiss(0.02, 2600, 4, 0.3); break;
      case 'plunge': this.tone('sawtooth', 90 + 60 * v, 40, 0.16, 0.5); this.hiss(0.22, 700, 0.8, 0.45); this.clang(310, 0.35, 0.14); break;
      case 'bumper': if (!this.every(name, 0.04)) return; this.tone('square', 210, 48, 0.12, 0.5); this.hiss(0.06, 2200, 0.8, 0.4); this.clang(420 + Math.random() * 90, 0.3, 0.16); break;
      case 'sling': if (!this.every(name, 0.05)) return; this.tone('sawtooth', 260, 70, 0.09, 0.42); this.hiss(0.05, 3000, 1, 0.4); break;
      case 'target': this.clang(620, 0.32, 0.24); this.hiss(0.03, 3500, 1, 0.25); break;
      case 'drop': this.tone('triangle', 170, 45, 0.16, 0.6); this.clang(240, 0.45, 0.24); this.hiss(0.08, 900, 0.8, 0.4); break;
      case 'wall': if (!this.every(name, 0.05)) return; this.hiss(0.03, 1100, 1.2, Math.min(0.3, v / 320)); this.clang(880, 0.09, Math.min(0.08, v / 1300)); break;
      case 'spinner': { const n = Math.min(14, 3 + Math.floor(v / 9)); for (let i = 0; i < n; i++) this.hiss(0.02, 3100 - i * 60, 6, 0.4 * (1 - i / (n + 4)), i * (0.035 + i * 0.004)); break; }
      case 'lane': case 'inlane': this.tone('square', 392, 390, 0.08, 0.1); this.tone('square', 587, 585, 0.13, 0.1, 0.07); this.hiss(0.02, 2400, 3, 0.2); break;
      case 'outlane': this.tone('sawtooth', 220, 82, 0.5, 0.24); break;
      case 'orbit': this.hiss(0.4, 1300, 1.5, 0.14); break;
      case 'ramp': this.tone('sawtooth', 110, 330, 0.4, 0.16); this.hiss(0.35, 2100, 3, 0.14); break;
      case 'railEnd': this.clang(330, 0.3, 0.2); this.hiss(0.04, 1500, 1, 0.3); break;
      case 'scoop': this.tone('square', 130, 38, 0.3, 0.4); this.clang(180, 0.7, 0.22); break;
      case 'lift': for (let i = 0; i < 9; i++) this.hiss(0.03, 900 + i * 130, 4, 0.35, i * 0.045); this.tone('sawtooth', 60, 210, 0.45, 0.22); break;
      case 'gridDrain': this.tone('triangle', 180, 90, 0.2, 0.25); break;
      case 'award': [220, 277, 330, 440].forEach((f, i) => { this.tone('sawtooth', f, f, 0.2, 0.14, i * 0.08); this.tone('square', f / 2, f / 2, 0.2, 0.1, i * 0.08); }); this.clang(500, 0.6, 0.12, 0.32); break;
      case 'jackpot': for (let i = 0; i < 4; i++) { this.tone('sawtooth', 330, 660, 0.24, 0.18, i * 0.3); this.tone('square', 165, 330, 0.24, 0.12, i * 0.3); } this.clang(150, 1.4, 0.3); this.tone('sine', 90, 32, 0.8, 0.6); break;
      case 'saved': [330, 330, 494].forEach((f, i) => this.tone('square', f, f, 0.1, 0.14, i * 0.11)); break;
      case 'lost': this.tone('sawtooth', 165, 41, 0.95, 0.3); this.tone('sawtooth', 157, 39, 0.95, 0.3); this.hiss(0.6, 300, 0.7, 0.35); break;
      case 'over': [196, 185, 147, 98].forEach((f, i) => { this.tone('sawtooth', f, f * 0.98, 0.5, 0.2, 0.5 + i * 0.36); this.tone('square', f / 2, f / 2, 0.5, 0.12, 0.5 + i * 0.36); }); this.clang(110, 2, 0.3, 1.9); break;
      case 'nudge': this.tone('sine', 75, 38, 0.14, 0.7); this.hiss(0.08, 240, 0.8, 0.5); break;
      case 'menu': this.hiss(0.025, 1900, 3, 0.3); this.tone('square', 240, 200, 0.04, 0.1); break;
      case 'start': this.tone('sawtooth', 55, 220, 0.7, 0.28); this.clang(260, 0.9, 0.24, 0.1); [220, 330, 440].forEach((f, i) => this.tone('square', f, f, 0.12, 0.1, 0.45 + i * 0.1)); break;
    }
  }

  // Continuous layers follow the balls every frame.
  update(balls, running) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, set = (p, v, k = 0.05) => p.setTargetAtTime(v, t, k);
    let field = 0, rail = 0;
    if (running) for (const b of balls) {
      if (b.rail) rail = Math.max(rail, Math.abs(b.v)); else if (!b.held) field = Math.max(field, Math.hypot(b.vx, b.vy));
    }
    set(this.roll.g.gain, Math.min(0.32, field / 330)); set(this.roll.f.frequency, 170 + field * 3);
    set(this.wire.g.gain, Math.min(0.24, rail / 260)); set(this.wire.f.frequency, 1100 + rail * 22);
    set(this.hum.gain, running ? 0.075 : 0.05, 0.6); set(this.air.g.gain, 0.05, 1);
    if (t > this.nextClank) { this.nextClank = t + 7 + Math.random() * 14; if (!this.muted) this.clang(90 + Math.random() * 130, 1.8, 0.035); }
  }
}
