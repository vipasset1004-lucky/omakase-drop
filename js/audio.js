// Procedural Cozy Omakase Cafe Audio Engine (BGM + ASMR Merge Pops)
class OmakaseAudio {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.bgmEnabled = true;
    this.bgmTimer = null;
    this.step = 0;
  }

  init() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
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

  startBgm() {
    if (!this.enabled || !this.bgmEnabled) return;
    this.init();
    if (!this.ctx) return;
    this.stopBgm();

    // Warm pentatonic koto/marimba groove
    const notes = [
      392.0, 440.0, 523.25, 587.33,
      659.25, 587.33, 523.25, 440.0,
      329.63, 392.0, 440.0, 523.25,
      587.33, 523.25, 440.0, 392.0,
    ];
    this.bgmTimer = setInterval(() => {
      if (!this.enabled || !this.bgmEnabled || !this.ctx) return;
      const now = this.ctx.currentTime;
      const freq = notes[this.step % notes.length];
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.036, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.24);
      this.step++;
    }, 260);
  }

  stopBgm() {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  playDrop() {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.08);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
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
      sub.frequency.setValueAtTime(140 + tier * 8, now);
      sub.frequency.exponentialRampToValueAtTime(45, now + 0.16);
      sg.gain.setValueAtTime(tier >= 7 ? 0.26 : 0.17, now);
      sg.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      sub.connect(sg);
      sg.connect(this.ctx.destination);
      sub.start(now);
      sub.stop(now + 0.19);
    }

    const ratios = tier >= 7 ? [1, 1.25, 1.5, 2.0, 2.5] : tier >= 4 ? [1, 1.25, 1.5, 2.0] : [1, 1.25, 1.5];
    ratios.forEach((r, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = i >= 3 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(base * r, now + i * 0.036);
      gain.gain.setValueAtTime(tier >= 6 ? 0.16 : 0.13, now + i * 0.036);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.036 + 0.24);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + i * 0.036);
      osc.stop(now + i * 0.036 + 0.26);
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
      osc.frequency.setValueAtTime(f, now + i * 0.05);
      gain.gain.setValueAtTime(0.17, now + i * 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.05 + 0.3);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + i * 0.05);
      osc.stop(now + i * 0.05 + 0.32);
    });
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
      gain.gain.setValueAtTime(0.1, now + i * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.12 + 0.22);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + i * 0.12);
      osc.stop(now + i * 0.12 + 0.24);
    });
  }
}

export const sfx = new OmakaseAudio();
