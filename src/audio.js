// All sound is synthesised with WebAudio - no asset downloads, works offline.
export function createAudio() {
  let ctx = null, master = null, noiseBuf = null, muted = localStorage.getItem('ll.muted') === '1';
  let lastThud = 0;

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.9;
    const comp = ctx.createDynamicsCompressor();
    master.connect(comp); comp.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    ambience();
  }

  const now = () => ctx.currentTime;
  function out(pan = 0) {
    if (!ctx.createStereoPanner) return master;
    const p = ctx.createStereoPanner();
    p.pan.value = Math.max(-1, Math.min(1, pan));
    p.connect(master);
    return p;
  }
  function tone(freq, dur, { type = 'sine', vol = 0.2, at = 0, slide = 0, pan = 0, attack = 0.005 } = {}) {
    const t = now() + at, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * slide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(out(pan));
    o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(dur, { vol = 0.2, at = 0, freq = 1000, q = 1, type = 'lowpass', slide = 0, pan = 0, attack = 0.004 } = {}) {
    const t = now() + at, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; s.loop = true;
    f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
    if (slide) f.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(out(pan));
    s.start(t, Math.random()); s.stop(t + dur + 0.05);
  }

  function ambience() {
    // conveyor hum + air-conditioning wash
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; s.loop = true; f.type = 'lowpass'; f.frequency.value = 260; g.gain.value = 0.11;
    s.connect(f); f.connect(g); g.connect(master); s.start();
    const o = ctx.createOscillator(), og = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
    o.type = 'triangle'; o.frequency.value = 58; og.gain.value = 0.035;
    lfo.frequency.value = 7; lg.gain.value = 0.012; lfo.connect(lg); lg.connect(og.gain);
    o.connect(og); og.connect(master); o.start(); lfo.start();
  }

  const api = {
    init,
    get muted() { return muted; },
    toggleMute() {
      muted = !muted;
      localStorage.setItem('ll.muted', muted ? '1' : '0');
      if (master) master.gain.setTargetAtTime(muted ? 0 : 0.9, now(), 0.03);
      return muted;
    },
    thud(speed, x, kind) {
      if (!ctx || ctx.state !== 'running') return;
      const t = performance.now();
      if (t - lastThud < 55) return;
      lastThud = t;
      const v = Math.min(1, speed / 7), pan = x / 8;
      tone(kind === 'metal' ? 120 : 85, 0.16 + v * 0.1, { vol: 0.12 + v * 0.3, slide: 0.45, pan });
      noise(0.09, { vol: 0.05 + v * 0.16, freq: kind === 'metal' ? 2600 : 700, pan });
      if (kind === 'metal') tone(410 + Math.random() * 80, 0.25, { vol: 0.02 + v * 0.04, type: 'triangle', pan });
    },
    chime() {
      if (!ctx) return;
      [659, 523, 392].forEach((f, i) => { tone(f, 0.9, { vol: 0.12, at: i * 0.28 }); tone(f * 2, 0.6, { vol: 0.03, at: i * 0.28 }); });
    },
    tick() { if (ctx) tone(880, 0.05, { vol: 0.07, type: 'triangle' }); },
    deny() { if (ctx) { tone(200, 0.12, { vol: 0.14, type: 'square' }); tone(150, 0.18, { vol: 0.14, type: 'square', at: 0.11 }); } },
    select() {
      if (!ctx) return;
      tone(520, 0.09, { vol: 0.16, type: 'triangle' }); tone(780, 0.14, { vol: 0.14, type: 'triangle', at: 0.06 });
      noise(0.45, { vol: 0.14, freq: 500, slide: 6, type: 'bandpass', q: 1.2 });
    },
    riser(dur, level) {
      if (!ctx) return;
      const t = now(), o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(110, t);
      o.frequency.exponentialRampToValueAtTime(220 + level * 90, t + dur);
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(300, t);
      f.frequency.exponentialRampToValueAtTime(2400, t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.09, t + dur);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.06);
      o.connect(f); f.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.1);
      // rattling
      const n = Math.floor(dur * 14);
      for (let i = 0; i < n; i++) noise(0.04, { vol: 0.04 + (i / n) * 0.08, freq: 1800, type: 'bandpass', q: 2, at: (i / n) * dur });
    },
    pop() {
      if (!ctx) return;
      tone(300, 0.18, { vol: 0.3, slide: 3 });
      noise(0.12, { vol: 0.22, freq: 3200, type: 'highpass' });
      tone(1250, 0.06, { vol: 0.1, type: 'square' });
    },
    lose() {
      if (!ctx) return;
      [392, 370, 349, 262].forEach((f, i) => tone(f, i === 3 ? 0.5 : 0.2, { vol: 0.12, type: 'triangle', at: i * 0.17, slide: i === 3 ? 0.8 : 1 }));
    },
    win(level) {
      if (!ctx) return;
      const scale = [523, 659, 784, 1047, 1319, 1568, 2093];
      const n = Math.min(scale.length, 2 + level);
      for (let i = 0; i < n; i++) {
        tone(scale[i], 0.3, { vol: 0.15, type: 'triangle', at: i * 0.09 });
        tone(scale[i] * 2, 0.2, { vol: 0.04, at: i * 0.09 });
      }
      if (level >= 3) {
        const at = n * 0.09;
        [523, 659, 784, 1047].forEach((f) => tone(f, 1.2, { vol: 0.1, type: 'sawtooth', at, attack: 0.03 }));
        noise(1.2, { vol: 0.08, freq: 6000, type: 'highpass', at });
      }
      if (level >= 4) for (let i = 0; i < 16; i++) tone(1568 + Math.random() * 1500, 0.12, { vol: 0.05, at: 0.6 + i * 0.09 });
    },
    coin(i) { if (ctx) tone(1200 + (i % 5) * 110, 0.07, { vol: 0.05, type: 'triangle' }); },
  };
  return api;
}
