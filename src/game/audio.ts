// ============================================================
// SOLINERGY — áudio procedural (WebAudio): synthwave + SFX
// ============================================================

class AudioEngine {
  ctx: AudioContext | null = null;
  master: GainNode | null = null;
  musicGain: GainNode | null = null;
  noiseBuf: AudioBuffer | null = null;
  muted = false;
  crisis = false;
  private timer: number | null = null;
  private step = 0;
  private nextTime = 0;
  private barRoot = 0;
  musicOn = false;

  init() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
      return;
    }
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.5;
      this.master.connect(this.ctx.destination);
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.16;
      this.musicGain.connect(this.master);
      const len = this.ctx.sampleRate * 0.5;
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    } catch {
      this.ctx = null;
    }
  }

  setMuted(m: boolean) {
    this.muted = m;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.5, this.ctx.currentTime, 0.05);
  }

  private tone(freq: number, dur: number, type: OscillatorType, vol: number, slideTo?: number, when = 0, dest?: AudioNode) {
    if (!this.ctx || !this.master) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(dest || this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  private noise(dur: number, vol: number, when = 0, freq = 3000, dest?: AudioNode) {
    if (!this.ctx || !this.master || !this.noiseBuf) return;
    const t0 = this.ctx.currentTime + when;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const f = this.ctx.createBiquadFilter();
    f.type = "highpass";
    f.frequency.value = freq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f).connect(g).connect(dest || this.master);
    src.start(t0);
    src.stop(t0 + dur + 0.05);
  }

  // ------- SFX -------
  click() { this.tone(700, 0.05, "square", 0.12, 900); }
  build() { this.tone(200, 0.12, "square", 0.2, 420); this.noise(0.1, 0.12, 0.02, 1200); }
  demolish() { this.tone(320, 0.22, "sawtooth", 0.2, 70); this.noise(0.25, 0.2, 0, 500); }
  cash() { this.tone(880, 0.08, "sine", 0.18); this.tone(1318, 0.14, "sine", 0.16, undefined, 0.07); }
  error() { this.tone(120, 0.16, "square", 0.2, 90); }
  good() { [523, 659, 784].forEach((f, i) => this.tone(f, 0.1, "triangle", 0.15, undefined, i * 0.06)); }
  alarm() { this.tone(520, 0.35, "sawtooth", 0.16, 880); this.tone(880, 0.35, "sawtooth", 0.12, 520, 0.3); }
  research() { this.tone(1046, 0.12, "sine", 0.14); this.tone(1568, 0.2, "sine", 0.12, undefined, 0.1); }
  levelup() { [392, 523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.14, "square", 0.12, undefined, i * 0.07)); }
  victory() { [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => this.tone(f, 0.22, "triangle", 0.16, undefined, i * 0.11)); this.noise(0.8, 0.06, 0.5, 2000); }
  unlock() { this.tone(330, 0.16, "square", 0.14, 660); this.tone(660, 0.2, "triangle", 0.12, undefined, 0.12); }
  blackout() { this.tone(220, 0.4, "sawtooth", 0.2, 55); this.noise(0.4, 0.2, 0, 300); }

  // ------- música -------
  startMusic() {
    if (this.timer !== null || !this.ctx) return;
    this.musicOn = true;
    this.step = 0;
    this.barRoot = 0;
    this.nextTime = this.ctx.currentTime + 0.1;
    this.timer = window.setInterval(() => this.schedule(), 90);
  }
  stopMusic() {
    if (this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
    }
    this.musicOn = false;
  }

  private schedule() {
    if (!this.ctx || !this.musicGain) return;
    const ahead = 0.28;
    while (this.nextTime < this.ctx.currentTime + ahead) {
      this.playStep(this.step, this.nextTime);
      this.nextTime += this.crisis ? 0.155 : 0.215;
      this.step++;
    }
  }

  private playStep(step: number, t0: number) {
    if (!this.ctx || !this.musicGain || !this.noiseBuf) return;
    const mg = this.musicGain;
    const when = Math.max(0, t0 - this.ctx.currentTime);
    const roots = [55, 43.65, 65.41, 49]; // Am F C G
    if (step % 16 === 0) this.barRoot = (this.barRoot + 1) % 4;
    const root = this.crisis ? 46.25 : roots[this.barRoot]; // tensão: Bb
    const s16 = step % 16;
    // baixo
    const bassPat = this.crisis ? [1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1] : [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 0];
    if (bassPat[s16]) {
      const oct = s16 % 8 === 6 ? 2 : 1;
      this.tone(root * 2 * oct, 0.16, "square", 0.5, undefined, when, mg);
    }
    // pad a cada 16 passos
    if (s16 === 0) {
      const chord = [1, 1.19, 1.5]; // minor
      const fifth = this.crisis ? 1.414 : 1.5;
      const notes = [root * 4 * chord[0], root * 4 * chord[1], root * 4 * fifth];
      for (const f of notes) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.value = f;
        const lp = this.ctx.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.value = this.crisis ? 1400 : 750;
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(0.11, t0 + 0.5);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 3.2);
        osc.connect(lp).connect(g).connect(mg);
        osc.start(t0);
        osc.stop(t0 + 3.3);
      }
    }
    // hat
    if (s16 % 2 === (this.crisis ? 0 : 1)) this.noise(0.03, this.crisis ? 0.1 : 0.055, when, 7000, mg);
    // arpejo brilhante ocasional
    if (!this.crisis && s16 === 12 && this.barRoot % 2 === 0) {
      [root * 8, root * 8 * 1.19, root * 8 * 1.5].forEach((f, i) => this.tone(f, 0.09, "triangle", 0.12, undefined, when + i * 0.055, mg));
    }
  }
}

export const audio = new AudioEngine();
