class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientOscA: OscillatorNode | null = null;
  private ambientOscB: OscillatorNode | null = null;
  private filter: BiquadFilterNode | null = null;
  private enabled = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setEnabled(next: boolean): void {
    this.enabled = next;
    if (typeof document !== "undefined") {
      document.documentElement.classList.toggle("sound-on", next);
    }
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    if (next) {
      this.startAmbient();
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0.14, now, 0.25);
      this.playTick(660, 0.045);
    } else {
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0, now, 0.15);
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  private startAmbient(): void {
    const ctx = this.ctx;
    if (!ctx || !this.masterGain || this.ambientOscA) return;

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 240;
    filter.Q.value = 1.4;
    filter.connect(this.masterGain);
    this.filter = filter;

    const oscA = ctx.createOscillator();
    oscA.type = "sine";
    oscA.frequency.value = 55; // A1 sub pad
    const gainA = ctx.createGain();
    gainA.gain.value = 0.35;
    oscA.connect(gainA);
    gainA.connect(filter);
    oscA.start();

    const oscB = ctx.createOscillator();
    oscB.type = "triangle";
    oscB.frequency.value = 110.25; // subtle detuned octave
    const gainB = ctx.createGain();
    gainB.gain.value = 0.14;
    oscB.connect(gainB);
    gainB.connect(filter);
    oscB.start();

    this.ambientOscA = oscA;
    this.ambientOscB = oscB;
  }

  public playTick(freq = 520, duration = 0.03): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.55, now + duration);

    g.gain.setValueAtTime(0.16, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  public playChapterCut(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    if (this.filter) {
      this.filter.frequency.cancelScheduledValues(now);
      this.filter.frequency.setValueAtTime(520, now);
      this.filter.frequency.exponentialRampToValueAtTime(220, now + 0.35);
    }
    this.playTick(220, 0.08);
  }
}

export const soundEngine = new SoundEngine();
