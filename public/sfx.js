// 音效：全部用 WebAudio 现场合成（不依赖任何外部素材，离线也能响）。
// 想换成现成的音效：把一段 9 秒的音频放进 public/sfx/soundtrack.mp3，就会整段替换合成音效。
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

export class Sfx {
  constructor() { this.ac = null; this.override = null; this.bus = null; this.t0 = 0; }

  async init() {
    if (this.ac) { if (this.ac.state !== 'running') await this.ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    const ac = this.ac = new AC({ latencyHint: 'interactive' });
    await ac.resume();
    this.master = ac.createGain(); this.master.gain.value = 0.8;
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -16; comp.knee.value = 12; comp.ratio.value = 10; comp.attack.value = 0.004; comp.release.value = 0.22;
    this.master.connect(comp); comp.connect(ac.destination);
    this.verb = ac.createConvolver(); this.verb.buffer = this._ir(2.4, 2.4);
    const vg = ac.createGain(); vg.gain.value = 0.55; this.verb.connect(vg); vg.connect(this.master);
    const n = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate); const d = n.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.noiseBuf = n;
    try {
      const r = await fetch('/sfx/soundtrack.mp3');
      if (r.ok && (r.headers.get('content-type') || '').includes('audio')) this.override = await ac.decodeAudioData(await r.arrayBuffer());
    } catch (e) { /* 没有就用合成的 */ }
  }

  get now() { return this.ac ? this.ac.currentTime : 0; }

  _ir(sec, decay) {
    const ac = this.ac, len = ac.sampleRate * sec, b = ac.createBuffer(2, len, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay); }
    return b;
  }
  _begin() {
    this.stop();
    const ac = this.ac;
    this.bus = ac.createGain(); this.bus.gain.value = 1; this.bus.connect(this.master);
    this.send = ac.createGain(); this.send.gain.value = 0.4; this.send.connect(this.verb);
    this.bus.connect(this.send);
  }
  stop() {
    if (!this.bus) return;
    const b = this.bus, s = this.send;
    b.gain.setTargetAtTime(0, this.ac.currentTime, 0.04);
    setTimeout(() => { try { b.disconnect(); s.disconnect(); } catch (e) {} }, 400);
    this.bus = null;
  }
  _env(param, t0, a, dur, rel, g) {
    param.setValueAtTime(0.0001, t0);
    param.linearRampToValueAtTime(g, t0 + a);
    const hold = Math.max(t0 + a, t0 + dur - rel);
    param.setValueAtTime(g, hold);
    param.exponentialRampToValueAtTime(0.0001, t0 + dur);
  }
  _noise(t0, dur, o = {}) {
    const ac = this.ac, { type = 'bandpass', f = 1000, f2 = null, q = 1, g = 0.4, a = 0.01, rel = null } = o;
    const s = ac.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true; s.loopStart = Math.random() * 2;
    const fl = ac.createBiquadFilter(); fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(f, t0);
    if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
    const gn = ac.createGain(); this._env(gn.gain, t0, a, dur, rel ?? dur * 0.6, g);
    s.connect(fl); fl.connect(gn); gn.connect(this.bus);
    s.start(t0); s.stop(t0 + dur + 0.05);
    return gn;
  }
  _tone(t0, dur, o = {}) {
    const ac = this.ac, { type = 'sine', f = 440, f2 = null, g = 0.3, a = 0.01, rel = null, det = 0, lp = null, vib = 0, vibHz = 6 } = o;
    const os = ac.createOscillator(); os.type = type; os.detune.value = det;
    os.frequency.setValueAtTime(f, t0); if (f2) os.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
    const gn = ac.createGain(); this._env(gn.gain, t0, a, dur, rel ?? dur * 0.5, g);
    let node = os;
    if (lp) { const fl = ac.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = lp; os.connect(fl); node = fl; }
    if (vib) { const l = ac.createOscillator(); l.frequency.value = vibHz; const lg = ac.createGain(); lg.gain.value = vib; l.connect(lg); lg.connect(os.frequency); l.start(t0); l.stop(t0 + dur + 0.05); }
    node.connect(gn); gn.connect(this.bus);
    os.start(t0); os.stop(t0 + dur + 0.05);
  }
  _brass(t0, dur, midi, g = 0.16) {
    const ac = this.ac;
    [-9, 0, 9].forEach(det => {
      const os = ac.createOscillator(); os.type = 'sawtooth'; os.frequency.value = mtof(midi); os.detune.value = det;
      const fl = ac.createBiquadFilter(); fl.type = 'lowpass'; fl.Q.value = 2;
      fl.frequency.setValueAtTime(500, t0); fl.frequency.exponentialRampToValueAtTime(3200, t0 + 0.09); fl.frequency.exponentialRampToValueAtTime(1500, t0 + dur);
      const gn = ac.createGain(); this._env(gn.gain, t0, 0.025, dur, Math.min(0.18, dur * 0.4), g / 3);
      os.connect(fl); fl.connect(gn); gn.connect(this.bus); os.start(t0); os.stop(t0 + dur + 0.05);
    });
  }
  _timp(t0, g = 0.7) {
    this._tone(t0, 0.5, { f: 150, f2: 62, g, a: 0.004, rel: 0.45 });
    this._noise(t0, 0.06, { type: 'lowpass', f: 900, g: g * 0.5, a: 0.002 });
  }
  _crash(t0, dur = 1.6, g = 0.3) { this._noise(t0, dur, { type: 'highpass', f: 5200, q: 0.5, g, a: 0.003, rel: dur }); }
  _crowd(t0, dur, level, peak = 0.3) {
    const ac = this.ac;
    const mk = (f, q, k) => {
      const s = ac.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true; s.loopStart = Math.random() * 3;
      const fl = ac.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.value = f; fl.Q.value = q;
      const am = ac.createGain(); am.gain.value = 0.7;
      const lfo = ac.createOscillator(); lfo.frequency.value = 5 + Math.random() * 4; const lg = ac.createGain(); lg.gain.value = 0.3; lfo.connect(lg); lg.connect(am.gain);
      const gn = ac.createGain();
      gn.gain.setValueAtTime(0.0001, t0);
      gn.gain.linearRampToValueAtTime(level * k, t0 + dur * peak);
      gn.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      s.connect(fl); fl.connect(am); am.connect(gn); gn.connect(this.bus);
      s.start(t0); s.stop(t0 + dur + 0.1); lfo.start(t0); lfo.stop(t0 + dur + 0.1);
    };
    mk(650, 0.7, 1); mk(1500, 0.9, 0.8); mk(3200, 1.2, 0.45);
  }
  _boom(t0, g = 1) {
    this._tone(t0, 1.5, { f: 120, f2: 28, g: 0.9 * g, a: 0.003, rel: 1.4 });
    this._tone(t0, 0.6, { f: 70, f2: 38, type: 'triangle', g: 0.5 * g, a: 0.003, rel: 0.5 });
    this._noise(t0, 1.3, { type: 'lowpass', f: 4000, f2: 120, g: 0.8 * g, a: 0.002, rel: 1.2 });
    this._noise(t0, 0.25, { type: 'highpass', f: 1500, g: 0.5 * g, a: 0.001, rel: 0.2 });
  }
  _crackle(t0, dur) {
    for (let t = t0; t < t0 + dur; t += 0.03 + Math.random() * 0.14)
      this._noise(t, 0.03 + Math.random() * 0.05, { type: 'highpass', f: 2500 + Math.random() * 3000, g: 0.18 * (1 - (t - t0) / dur) + 0.03, a: 0.001, rel: 0.03 });
  }
  _bell(t0, g = 0.35) {
    const base = 1180;
    [[1, 1, 1.5], [2.01, 0.55, 1.1], [2.76, 0.5, 0.9], [4.07, 0.32, 0.6], [5.43, 0.22, 0.45], [8.9, 0.1, 0.3]].forEach(([r, a, d]) => {
      this._tone(t0, d + 0.3, { f: base * r, g: g * a, a: 0.002, rel: d + 0.25 });
    });
    this._noise(t0, 0.05, { type: 'highpass', f: 3000, g: g * 0.8, a: 0.001, rel: 0.05 });
  }
  _beat(t0, g = 0.9) {
    this._tone(t0, 0.16, { f: 78, f2: 46, g, a: 0.004, rel: 0.14 });
    this._tone(t0 + 0.15, 0.14, { f: 70, f2: 42, g: g * 0.7, a: 0.004, rel: 0.12 });
  }
  _whoosh(t0, dur = 0.45, up = true, g = 0.35) {
    this._noise(t0, dur, { f: up ? 300 : 3500, f2: up ? 4200 : 300, q: 1.2, g, a: dur * 0.4, rel: dur * 0.5 });
  }
  _riser(t0, dur, g = 0.4) { this._noise(t0, dur, { type: 'bandpass', f: 400, f2: 7000, q: 2, g, a: dur * 0.9, rel: 0.05 }); }

  // —— 整段 9 秒开场 ——
  playIntro() {
    if (!this.ac) return 0;
    const ac = this.ac, T = ac.currentTime + 0.12;
    this._begin();
    if (this.override) {
      const s = ac.createBufferSource(); s.buffer = this.override; s.connect(this.bus); s.start(T);
      return T;
    }
    // 第一幕 0–2：英雄登场
    [[0.05, 0.22], [0.30, 0.22], [0.55, 0.22]].forEach(([t, d]) => [60, 64, 67, 72].forEach(m => this._brass(T + t, d, m, 0.13)));
    [[0.8, 0.7], [1.55, 0.42]].forEach(([t, d], i) => (i ? [72, 76, 79, 84] : [67, 71, 74, 79]).forEach(m => this._brass(T + t, d, m, 0.14)));
    [0, 0.55, 0.8, 1.2, 1.4, 1.55].forEach((t, i) => this._timp(T + t, 0.55 + (i === 5 ? 0.2 : 0)));
    this._crash(T, 1.8, 0.22); this._crash(T + 1.55, 0.7, 0.15);
    this._crowd(T, 2.1, 0.55, 0.35);
    // 第二幕 2–4：搞笑登场
    this._whoosh(T + 2.0, 0.5, true, 0.4);
    this._noise(T + 2.0, 0.55, { f: 700, f2: 2400, q: 1.5, g: 0.3, a: 0.15, rel: 0.25 });          // 观众惊呼 "哇"
    this._tone(T + 2.0, 0.7, { f: 380, f2: 1650, g: 0.28, a: 0.03, rel: 0.1, vib: 18, vibHz: 7 });   // 滑音上
    this._tone(T + 2.7, 0.55, { f: 1650, f2: 260, g: 0.28, a: 0.02, rel: 0.2, vib: 14, vibHz: 7 });  // 滑音下
    this._tone(T + 2.98, 0.32, { f: 180, f2: 520, g: 0.35, a: 0.01, rel: 0.2, type: 'triangle', vib: 30, vibHz: 14 }); // boing
    [3.06, 3.42].forEach(t => {                                                                          // 哇~哇~
      this._tone(T + t, 0.3, { type: 'sawtooth', f: 330, f2: 247, g: 0.14, a: 0.03, lp: 1100, vib: 10, vibHz: 6 });
    });
    this._crowd(T + 2.9, 1.1, 0.45, 0.6);
    this._riser(T + 3.4, 0.6, 0.45);
    // 第三幕 4–6：VS 爆发
    this._boom(T + 4.0, 1);
    this._crackle(T + 4.0, 1.4);
    this._crowd(T + 4.0, 2.2, 0.95, 0.12);
    this._noise(T + 4.0, 1.6, { type: 'lowpass', f: 160, g: 0.5, a: 0.02, rel: 1.4 });
    this._tone(T + 4.0, 0.9, { type: 'sawtooth', f: 220, f2: 55, g: 0.12, lp: 900, rel: 0.8 });
    this._crowd(T + 4.7, 1.5, 0.28, 0.4);
    this._tone(T + 5.2, 0.9, { type: 'sawtooth', f: 55, g: 0.08, lp: 260, a: 0.5, rel: 0.2 });
    // 第四幕 6–8：对峙
    let t = 6.0, gap = 0.78, n = 0;
    while (t < 7.9) { this._beat(T + t, 0.8 + n * 0.03); t += gap; gap = Math.max(0.3, gap * 0.9); n++; }
    this._tone(T + 6.0, 2.0, { type: 'sawtooth', f: 55, g: 0.12, lp: 300, a: 0.5, rel: 0.4 });
    this._tone(T + 6.0, 2.0, { type: 'sawtooth', f: 58.3, g: 0.1, lp: 280, a: 0.5, rel: 0.4 });
    this._tone(T + 6.0, 2.0, { type: 'sine', f: 311, g: 0.04, a: 0.8, rel: 0.4, vib: 6, vibHz: 5 });
    this._tone(T + 6.0, 2.0, { type: 'sine', f: 440, g: 0.035, a: 0.8, rel: 0.4, vib: 6, vibHz: 5.5 });
    this._crowd(T + 6.0, 2.0, 0.12, 0.5);
    [6.65, 7.25, 7.85].forEach(tt => { this._whoosh(T + tt - 0.12, 0.2, true, 0.25); this._timp(T + tt, 0.8); });
    this._riser(T + 7.0, 1.0, 0.5);
    // 第五幕 8–9：DING DING DING
    [8.0, 8.24, 8.48].forEach((tt, i) => this._bell(T + tt, 0.4 - i * 0.02));
    this._crowd(T + 8.0, 2.4, 0.95, 0.15);
    this._crash(T + 8.0, 1.4, 0.2);
    this._timp(T + 8.0, 0.9);
    return T;
  }

  playWin() {
    if (!this.ac) return;
    const T = this.ac.currentTime + 0.08;
    this._begin();
    this._timp(T, 0.9); this._crash(T, 1.6, 0.22);
    [[0, 0.18], [0.2, 0.18], [0.4, 0.18]].forEach(([t, d]) => [67, 72, 76, 79].forEach(m => this._brass(T + t, d, m, 0.13)));
    [72, 76, 79, 84].forEach(m => this._brass(T + 0.62, 1.1, m, 0.15));
    [67, 71, 74, 79].forEach(m => this._brass(T + 1.7, 0.4, m, 0.12));
    [72, 76, 79, 84, 88].forEach(m => this._brass(T + 2.15, 1.5, m, 0.15));
    this._timp(T + 0.62, 0.8); this._timp(T + 2.15, 1.0);
    this._bell(T + 0.62, 0.3); this._bell(T + 2.15, 0.3);
    this._crowd(T, 4.2, 0.65, 0.4);
  }

  playTest() {
    if (!this.ac) return;
    const T = this.ac.currentTime + 0.05;
    this._begin();
    [60, 64, 67, 72].forEach(m => this._brass(T, 0.4, m, 0.14));
    this._timp(T, 0.7);
    this._bell(T + 0.5, 0.4); this._bell(T + 0.74, 0.38);
    this._crowd(T, 1.2, 0.4, 0.3);
  }
}
