// Procedural 4-Instrument Omakase Lo-Fi Jazz BGM + Dynamic Fever Groove + ASMR Sushi SFX
class OmakaseAudio {
  constructor() {
    this.ctx = null;
    this.bgmBus = null;
    this.sfxBus = null;
    this.noiseBuf = null;
    this.enabled = true;
    this.bgmEnabled = true;
    this.bgmTimer = null;
    this.step = 0;
    this.fever = false;
  }

  init() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();

      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.ratio.value = 3;
      comp.connect(this.ctx.destination);

      // Warm lowpass bus for cozy Lo-Fi BGM
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 3600;
      this.bgmBus = this.ctx.createGain();
      this.bgmBus.gain.value = 0.72;
      this.bgmBus.connect(lp);
      lp.connect(comp);

      this.sfxBus = this.ctx.createGain();
      this.sfxBus.gain.value = 0.95;
      this.sfxBus.connect(comp);

      // Prebuild short noise buffer for lo-fi brush hi-hat & bamboo click
      const len = Math.floor(this.ctx.sampleRate * 0.08);
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  toggleSfx() {
    this.enabled = !this.enabled;
    if (!this.enabled) this.stopBgm();
    return this.enabled;
  }

  toggleBgm() {
    this.bgmEnabled = !this.bgmEnabled;
    if (!this.bgmEnabled) this.stopBgm();
    else if (this.enabled) this.startBgm();
    return this.bgmEnabled;
  }

  setFever(active) {
    if (this.fever === active) return;
    this.fever = active;
    if (this.bgmTimer && this.enabled && this.bgmEnabled) {
      this.startBgm(true);
    }
  }

  // ---- BGM Instruments ----
  _playRhodesChord(freqs, now, dur = 1.15, vol = 0.042) {
    freqs.forEach((f, idx) => {
      const t = now + idx * 0.018; // gentle warm roll
      const osc = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc2.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      osc2.frequency.setValueAtTime(f * 1.002, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
      osc.connect(g);
      osc2.connect(g);
      g.connect(this.bgmBus);
      osc.start(t);
      osc2.start(t);
      osc.stop(t + dur + 0.02);
      osc2.stop(t + dur + 0.02);
    });
  }

  _playKoto(freq, now, vol = 0.068, dur = 0.34) {
    const osc = this.ctx.createOscillator();
    const harm = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    harm.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    harm.frequency.setValueAtTime(freq * 2, now);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0008, now + dur);

    const hg = this.ctx.createGain();
    hg.gain.setValueAtTime(vol * 0.28, now);
    hg.gain.exponentialRampToValueAtTime(0.0008, now + dur * 0.55);

    osc.connect(g);
    harm.connect(hg);
    hg.connect(this.bgmBus);
    g.connect(this.bgmBus);
    osc.start(now);
    harm.start(now);
    osc.stop(now + dur + 0.02);
    harm.stop(now + dur + 0.02);
  }

  _playBass(freq, now, vol = 0.095, dur = 0.32) {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(g);
    g.connect(this.bgmBus);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  _playKick(now, vol = 0.11) {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.11);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(g);
    g.connect(this.bgmBus);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  _playBrush(now, accent = false) {
    if (!this.noiseBuf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = accent ? 5500 : 7000;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(accent ? 0.032 : 0.016, now);
    g.gain.exponentialRampToValueAtTime(0.0008, now + (accent ? 0.06 : 0.035));
    src.connect(hp);
    hp.connect(g);
    g.connect(this.bgmBus);
    src.start(now);
    src.stop(now + 0.07);
  }

  _playWoodRim(now, vol = 0.035) {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(840, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.035);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    osc.connect(g);
    g.connect(this.bgmBus);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  startBgm(keepStep = false) {
    if (!this.enabled || !this.bgmEnabled) return;
    this.init();
    if (!this.ctx) return;
    this.stopBgm();
    if (!keepStep) this.step = 0;

    // 4-Bar Omakase Lo-Fi Jazz Progression: Cmaj7 -> Am7 -> Dm9 -> G13
    const chords = [
      [261.63, 329.63, 392.00, 493.88], // Cmaj7
      [220.00, 261.63, 329.63, 392.00], // Am7
      [293.66, 349.23, 440.00, 659.25], // Dm9
      [196.00, 246.94, 329.63, 349.23], // G13
    ];
    const bassLine = [
      130.81, null, null, 130.81, 196.00, null, 164.81, null, // C -> G -> E
      110.00, null, null, 110.00, 164.81, null, 130.81, null, // A -> E -> C
      146.83, null, null, 146.83, 220.00, null, 174.61, null, // D -> A -> F
      98.00,  null, null, 98.00,  146.83, null, 123.47, null, // G -> D -> B
    ];
    // Cozy pentatonic Japanese cafe melody (32 eighth-note steps)
    const melody = [
      523.25, null, 659.25, 587.33, 523.25, null, 392.00, null,
      440.00, null, 523.25, 587.33, 659.25, null, 523.25, null,
      587.33, null, 659.25, 783.99, 659.25, 587.33, 523.25, null,
      493.88, null, 587.33, 523.25, 440.00, null, 392.00, null,
    ];
    // Sparkling high octave counter-notes during Fever Mode!
    const feverSpark = [
      1046.5, null, 783.99, null, 1046.5, 1174.7, 1318.5, null,
      880.0,  null, 1046.5, null, 1318.5, null,   1046.5, null,
      1174.7, null, 1318.5, null, 1568.0, 1318.5, 1174.7, null,
      987.77, null, 1174.7, null, 1046.5, 987.77, 783.99, null,
    ];

    const stepMs = this.fever ? 220 : 268;
    this.bgmTimer = setInterval(() => {
      if (!this.enabled || !this.bgmEnabled || !this.ctx || this.ctx.state !== 'running') return;
      const s = this.step % 32;
      const bar = Math.floor(s / 8);
      const beatInBar = s % 8;
      const now = this.ctx.currentTime + 0.015;

      // 1. Warm Rhodes Piano on beat 1 and gentle syncopated comp on beat 3.5
      if (beatInBar === 0) {
        this._playRhodesChord(chords[bar], now, this.fever ? 0.9 : 1.25, this.fever ? 0.048 : 0.038);
      } else if (beatInBar === 5) {
        this._playRhodesChord(chords[bar], now, 0.55, 0.024);
      }

      // 2. Upright Bass
      if (bassLine[s]) {
        this._playBass(bassLine[s], now, this.fever ? 0.11 : 0.09, 0.34);
      }

      // 3. Koto / Marimba Melody + Fever Sparkle
      if (melody[s]) {
        this._playKoto(melody[s], now, 0.062, 0.36);
      }
      if (this.fever && feverSpark[s]) {
        this._playKoto(feverSpark[s], now + 0.01, 0.038, 0.24);
      }

      // 4. Cozy Lo-Fi Cafe Percussion
      if (beatInBar === 0 || (this.fever && beatInBar === 4)) {
        this._playKick(now, this.fever ? 0.125 : 0.095);
      }
      if (beatInBar === 2 || beatInBar === 6) {
        this._playWoodRim(now, this.fever ? 0.042 : 0.028);
      }
      if (beatInBar % 2 === 1 || this.fever) {
        this._playBrush(now, beatInBar === 2 || beatInBar === 6);
      }

      this.step++;
    }, stepMs);
  }

  stopBgm() {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  // ---- Crisp ASMR Sushi SFX ----
  playDrop() {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    // Bamboo chopstick "clack"
    const click = this.ctx.createOscillator();
    const cg = this.ctx.createGain();
    click.type = 'triangle';
    click.frequency.setValueAtTime(1150, now);
    click.frequency.exponentialRampToValueAtTime(420, now + 0.035);
    cg.gain.setValueAtTime(0.08, now);
    cg.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
    click.connect(cg);
    cg.connect(this.sfxBus);
    click.start(now);
    click.stop(now + 0.045);

    // Soft bouncy plop
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now + 0.02);
    osc.frequency.exponentialRampToValueAtTime(155, now + 0.1);
    gain.gain.setValueAtTime(0.11, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(gain);
    gain.connect(this.sfxBus);
    osc.start(now + 0.02);
    osc.stop(now + 0.12);
  }

  playMerge(tier = 1, chain = 1) {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const base = 310 * Math.pow(1.08, tier) * Math.min(1.45, 1 + (chain - 1) * 0.1);

    // Sub-bass pop punch for tier 4+ merges
    if (tier >= 4) {
      const sub = this.ctx.createOscillator();
      const sg = this.ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(145 + tier * 8, now);
      sub.frequency.exponentialRampToValueAtTime(46, now + 0.16);
      sg.gain.setValueAtTime(tier >= 7 ? 0.25 : 0.17, now);
      sg.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      sub.connect(sg);
      sg.connect(this.sfxBus);
      sub.start(now);
      sub.stop(now + 0.19);
    }

    const ratios = tier >= 7 ? [1, 1.25, 1.5, 2.0, 2.5] : tier >= 4 ? [1, 1.25, 1.5, 2.0] : [1, 1.25, 1.5];
    ratios.forEach((r, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = i >= 3 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(base * r, now + i * 0.034);
      gain.gain.setValueAtTime(tier >= 6 ? 0.15 : 0.12, now + i * 0.034);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.034 + 0.25);
      osc.connect(gain);
      gain.connect(this.sfxBus);
      osc.start(now + i * 0.034);
      osc.stop(now + i * 0.034 + 0.27);
    });
  }

  playVipDeliver() {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + i * 0.048);
      gain.gain.setValueAtTime(0.16, now + i * 0.048);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.048 + 0.32);
      osc.connect(gain);
      gain.connect(this.sfxBus);
      osc.start(now + i * 0.048);
      osc.stop(now + i * 0.048 + 0.34);
    });
  }

  playDangerBeep() {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.09);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain);
    gain.connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  playGameOver() {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    [320, 240, 170].forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now + i * 0.12);
      gain.gain.setValueAtTime(0.09, now + i * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.12 + 0.22);
      osc.connect(gain);
      gain.connect(this.sfxBus);
      osc.start(now + i * 0.12);
      osc.stop(now + i * 0.12 + 0.24);
    });
  }
}

export const sfx = new OmakaseAudio();
