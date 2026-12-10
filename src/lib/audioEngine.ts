class ComfortAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private rainGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private isEnabled = false;
  private noteTimer: number | null = null;
  private stepIndex = 0;

  // Tender lullaby progression (Hz): Fmaj7 -> Dm9 -> Bbmaj7 -> C6
  private readonly chords = [
    [349.23, 440.0, 523.25, 659.25],
    [293.66, 349.23, 440.0, 659.25],
    [233.08, 349.23, 440.0, 587.33],
    [261.63, 329.63, 440.0, 523.25],
  ];

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.0001;
      this.masterGain.connect(this.ctx.destination);

      this.rainGain = this.ctx.createGain();
      this.rainGain.gain.value = 0.14;
      this.rainGain.connect(this.masterGain);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.22;
      this.musicGain.connect(this.masterGain);

      this.setupRainNoise();
    }
    return this.ctx;
  }

  private setupRainNoise(): void {
    if (!this.ctx || !this.rainGain) return;
    const bufferSize = this.ctx.sampleRate * 3;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);

    // Pink-ish noise for soft distant rain on a studio window
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.035;
      b6 = white * 0.115926;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 1150;
    filter.Q.value = 0.4;

    noise.connect(filter);
    filter.connect(this.rainGain);
    noise.start();
  }

  private playFeltNote(freq: number, duration = 3.2): void {
    if (!this.ctx || !this.musicGain || !this.isEnabled) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const sub = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const env = this.ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);

    sub.type = "triangle";
    sub.frequency.setValueAtTime(freq * 0.5, now);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(950, now);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(0.16, now + 0.08);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(filter);
    sub.connect(filter);
    filter.connect(env);
    env.connect(this.musicGain);

    osc.start(now);
    sub.start(now);
    osc.stop(now + duration + 0.05);
    sub.stop(now + duration + 0.05);
  }

  public toggle(enable: boolean): boolean {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return false;

    this.isEnabled = enable;
    if (enable) {
      if (ctx.state === "suspended") {
        void ctx.resume();
      }
      this.masterGain.gain.cancelScheduledValues(ctx.currentTime);
      this.masterGain.gain.linearRampToValueAtTime(0.75, ctx.currentTime + 1.2);
      this.startLoop();
    } else {
      this.masterGain.gain.cancelScheduledValues(ctx.currentTime);
      this.masterGain.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.6);
      this.stopLoop();
    }
    return this.isEnabled;
  }

  public setDucking(ducked: boolean): void {
    if (!this.ctx || !this.masterGain || !this.isEnabled) return;
    this.masterGain.gain.linearRampToValueAtTime(
      ducked ? 0.18 : 0.75,
      this.ctx.currentTime + 0.4
    );
  }

  private startLoop(): void {
    if (this.noteTimer !== null) return;
    const tick = () => {
      if (!this.isEnabled) return;
      const chordIdx = Math.floor(this.stepIndex / 4) % this.chords.length;
      const noteIdx = this.stepIndex % 4;
      const freq = this.chords[chordIdx][noteIdx];
      this.playFeltNote(freq, 3.6);
      this.stepIndex++;
      this.noteTimer = window.setTimeout(tick, 1450 + Math.random() * 250);
    };
    tick();
  }

  private stopLoop(): void {
    if (this.noteTimer !== null) {
      clearTimeout(this.noteTimer);
      this.noteTimer = null;
    }
  }
}

export const comfortAudio = new ComfortAudioEngine();
