// Synthesised sound with Web Audio. What it plays comes from each table's voice.js:
//   { grit, play(sound, name, v, id), ambience(sound, out), idle(sound) }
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

    // Everything passes one bus, plus a send into a room echo.
    this.bus = c.createWaveShaper();
    this.bus.connect(this.master);
    const ir = c.createBuffer(2, c.sampleRate * 1.6, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const q = ir.getChannelData(ch); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * (1 - i / q.length) ** 3.5; }
    const room = c.createConvolver(), wet = c.createGain(); room.buffer = ir; wet.gain.value = 0.22;
    this.bus.connect(room).connect(wet).connect(this.master);

    // Continuous layers: ball on the table, ball on wire.
    const loop = (freq, q, out = this.master) => {
      const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      s.buffer = this.noiseBuf; s.loop = true; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0;
      s.connect(f).connect(g).connect(out); s.start(); return { f, g };
    };
    this.roll = loop(260, 0.8); this.wire = loop(1900, 5);
    this.loop = loop;
    this.use(this.voice);
  }

  // Switch to another table's sounds.
  use(voice) {
    this.voice = voice;
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime;
    this.bus.curve = voice.grit ? Float32Array.from({ length: 257 }, (_, i) => Math.tanh((i / 128 - 1) * voice.grit) / Math.tanh(voice.grit)) : null;
    this.background?.gain.setTargetAtTime(0, t, 0.4);
    this.backgrounds ||= new Map();
    if (!this.backgrounds.has(voice)) {
      const out = c.createGain(); out.gain.value = 0; out.connect(this.master);
      voice.ambience(this, out); this.backgrounds.set(voice, out);
    }
    this.background = this.backgrounds.get(voice);
    this.nextIdle = t + 4;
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

  play(name, v = 1, id) {
    if (!this.ctx || this.muted) return;
    this.voice.play(this, name, v, id);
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
    set(this.background.gain, running ? 1 : 0.7, 0.6);
    if (t > this.nextIdle) { this.nextIdle = t + 7 + Math.random() * 14; if (!this.muted) this.voice.idle(this); }
  }
}
