export type SoundCue =
  | "hover"
  | "click"
  | "open"
  | "close"
  | "next"
  | "chapter"
  | "on"
  | "off"
  | "tick"
  | "glitch"
  | "key"
  | "scatter"
  | "settle"
  | "drop";

const STORAGE_KEY = "dg-sound";

const CHORD_PROGRESSION: readonly (readonly number[])[] = [
  [50, 53, 57, 64], // 01 HELLO — Dm9
  [46, 50, 53, 57], // 02 IDENTITY — Bbmaj7
  [43, 46, 50, 57], // 03 DISCIPLINE — Gm9
  [41, 45, 48, 55], // 04 SELECTED WORK — Fmaj9
  [50, 53, 55, 57], // 05 MANIFESTO — Dm11
  [46, 50, 53, 60], // 06 SERVICES — Bbadd9
  [48, 50, 55, 62], // 07 ABOUT — Csus2/9
  [50, 53, 57, 64], // 08 CONTACT — Dm9
];

const CHORD_GAINS = [0.42, 0.22, 0.2, 0.12];

const CUE_GAINS: Record<SoundCue, number> = {
  hover: 1.7,
  click: 1.8,
  open: 3.3,
  close: 3.1,
  next: 5.5,
  chapter: 3.85,
  on: 3.3,
  off: 4.2,
  tick: 1.7,
  glitch: 3.4,
  key: 1.6,
  scatter: 2.2,
  settle: 2.6,
  drop: 1.5,
};

function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function createPinkNoiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99765 * b0 + white * 0.099046;
    b1 = 0.963 * b1 + white * 0.2965164;
    b2 = 0.57 * b2 + white * 1.0526913;
    data[i] = b0 + b1 + b2 + white * 0.1848;
  }
  let sq = 0;
  for (let i = 0; i < len; i++) sq += data[i] * data[i];
  const scale = 0.3 / Math.sqrt(sq / Math.max(1, len));
  for (let i = 0; i < len; i++) data[i] *= scale;
  return buf;
}

function createReverbConvolver(ctx: AudioContext): ConvolverNode {
  const len = Math.floor(ctx.sampleRate * 1.6);
  const fadeOut = 0.15 * ctx.sampleRate;
  const ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = ir.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const t = i / ctx.sampleRate;
      lp += (Math.random() * 2 - 1 - lp) * 0.35;
      const env = Math.exp(-t / 0.55) * (t < 0.012 ? t / 0.012 : 1) * Math.min(1, (len - i) / fadeOut);
      data[i] = lp * env;
    }
  }
  const conv = ctx.createConvolver();
  conv.buffer = ir;
  return conv;
}

interface PadVoice {
  stop: (at: number, fadeSec?: number) => void;
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private uiBus: GainNode | null = null;
  private ambientBus: GainNode | null = null;
  private ambientDuck: GainNode | null = null;
  private reverbBus: GainNode | null = null;
  private padFilter: BiquadFilterNode | null = null;
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private enabled = false;
  private wantActive = false;
  private chapterIdx = 0;
  private activeChordIdx = -1;
  private chordStart = -10;
  private chordFadeIn = 3.2;
  private voices: PadVoice[] = [];
  private chapterTimer = 0;
  private ducked = false;

  private lastHoverTick = 0;
  private lastKey = -10;
  private lastChapter = -10;
  private lastPhysics = -10;
  private nextRunAllowed = 0;

  private lastScrollTime = 0;
  private scrollSmooth = 0;
  private lastScrollSent = -1;
  private extraVel = 0;

  private gestureBound = false;
  private visibilityBound = false;
  private listeners = new Set<(on: boolean) => void>();

  private notify(): void {
    if (typeof document !== "undefined") {
      document.documentElement.classList.toggle("sound-on", this.enabled);
    }
    this.listeners.forEach((fn) => fn(this.enabled));
  }

  public subscribe(fn: (on: boolean) => void): () => void {
    this.listeners.add(fn);
    fn(this.enabled);
    return () => {
      this.listeners.delete(fn);
    };
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  private persist(on: boolean): void {
    try {
      localStorage.setItem(STORAGE_KEY, on ? "1" : "0");
    } catch {
      // Ignore storage errors
    }
  }

  private readPersisted(): boolean {
    try {
      return localStorage.getItem(STORAGE_KEY) === "1";
    } catch {
      return false;
    }
  }

  private buildGraph(): AudioContext | null {
    if (typeof window === "undefined") return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    const ctx = new AudioCtx({ latencyHint: "interactive" });

    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -6;
    comp.knee.value = 3;
    comp.ratio.value = 20;
    comp.attack.value = 0.002;
    comp.release.value = 0.12;

    const masterLP = ctx.createBiquadFilter();
    masterLP.type = "lowpass";
    masterLP.frequency.value = 7000;
    masterLP.Q.value = 0.5;

    const masterGain = ctx.createGain();
    masterGain.gain.value = 0;
    masterGain.connect(masterLP).connect(comp).connect(ctx.destination);

    const reverb = createReverbConvolver(ctx);
    const reverbBus = ctx.createGain();
    reverbBus.gain.value = 1;
    const wetGain = ctx.createGain();
    wetGain.gain.value = 0.32;
    reverbBus.connect(reverb).connect(wetGain).connect(masterGain);

    const uiBus = ctx.createGain();
    uiBus.gain.value = 0.55;
    uiBus.connect(masterGain);
    const uiToReverb = ctx.createGain();
    uiToReverb.gain.value = 0.22;
    uiBus.connect(uiToReverb).connect(reverbBus);

    const ambientDuck = ctx.createGain();
    ambientDuck.gain.value = this.ducked ? 0 : 1;
    const ambientBus = ctx.createGain();
    ambientBus.gain.value = 0.075;
    ambientBus.connect(ambientDuck).connect(masterGain);

    const ambToReverb = ctx.createGain();
    ambToReverb.gain.value = 0.55;
    ambientDuck.connect(ambToReverb).connect(reverbBus);

    const padFilter = ctx.createBiquadFilter();
    padFilter.type = "lowpass";
    padFilter.frequency.value = 620;
    padFilter.Q.value = 0.6;
    padFilter.connect(ambientBus);

    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.06;
    const lfoDepth = ctx.createGain();
    lfoDepth.gain.value = 120;
    lfo.connect(lfoDepth).connect(padFilter.frequency);
    lfo.start();

    const noise = createPinkNoiseBuffer(ctx, 3);
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = noise;
    windSrc.loop = true;

    const windHP = ctx.createBiquadFilter();
    windHP.type = "highpass";
    windHP.frequency.value = 150;
    windHP.Q.value = 0.5;

    const windLP = ctx.createBiquadFilter();
    windLP.type = "lowpass";
    windLP.frequency.value = 300;
    windLP.Q.value = 0.3;

    const windGain = ctx.createGain();
    windGain.gain.value = 0;
    windSrc.connect(windHP).connect(windLP).connect(windGain).connect(ambientBus);
    windSrc.start();

    this.ctx = ctx;
    this.masterGain = masterGain;
    this.uiBus = uiBus;
    this.ambientBus = ambientBus;
    this.ambientDuck = ambientDuck;
    this.reverbBus = reverbBus;
    this.padFilter = padFilter;
    this.windGain = windGain;
    this.windFilter = windLP;
    this.noiseBuffer = noise;

    if (!this.visibilityBound && typeof document !== "undefined") {
      this.visibilityBound = true;
      document.addEventListener("visibilitychange", () => {
        if (!this.ctx) return;
        if (document.hidden) {
          this.ctx.suspend().catch(() => {});
          return;
        }
        if (this.enabled) {
          this.ctx.resume().catch(() => {});
          window.setTimeout(() => {
            if (this.enabled && !document.hidden && this.ctx && this.ctx.state !== "running") {
              this.bindGestureUnlock();
            }
          }, 400);
        }
      });
    }

    ctx.addEventListener("statechange", () => {
      if (this.wantActive && ctx.state !== "running" && !document.hidden) {
        this.bindGestureUnlock();
      }
    });

    return ctx;
  }

  private bindGestureUnlock(): void {
    if (this.gestureBound || typeof window === "undefined") return;
    this.gestureBound = true;
    const events = ["pointerdown", "pointerup", "touchend", "click", "keydown"];
    const unbind = () => {
      this.gestureBound = false;
      events.forEach((ev) => window.removeEventListener(ev, onGesture, true));
    };
    const onGesture = (e: Event) => {
      if (e.type === "pointerdown" && (e as PointerEvent).pointerType !== "mouse") return;
      const ua = (navigator as unknown as { userActivation?: { isActive: boolean } }).userActivation;
      if (ua && !ua.isActive) return;
      if (!this.wantActive) {
        unbind();
        return;
      }
      this.ensureRunning().then(() => {
        if (this.ctx?.state === "running") unbind();
      });
    };
    events.forEach((ev) => window.addEventListener(ev, onGesture, true));
  }

  private waitForRunning(ctx: AudioContext, timeoutMs: number): Promise<void> {
    return new Promise((resolve) => {
      if (ctx.state === "running") {
        resolve();
        return;
      }
      const done = () => {
        ctx.removeEventListener("statechange", onState);
        window.clearTimeout(tid);
        resolve();
      };
      const onState = () => {
        if (ctx.state === "running") done();
      };
      const tid = window.setTimeout(done, timeoutMs);
      ctx.addEventListener("statechange", onState);
    });
  }

  private async ensureRunning(): Promise<void> {
    if (!this.ctx) {
      if (!this.buildGraph()) return;
    }
    const ctx = this.ctx!;
    if (this.activeChordIdx !== this.chapterIdx) {
      this.crossfadeChord(this.chapterIdx, this.activeChordIdx < 0 ? 4 : 2);
    }
    const now = ctx.currentTime;
    if (this.masterGain) {
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
      this.masterGain.gain.linearRampToValueAtTime(0.9, now + 1.2);
    }
    if (ctx.state !== "running") {
      ctx.resume().catch(() => {});
      await this.waitForRunning(ctx, 400);
    }
    if (this.wantActive && ctx.state !== "running") {
      this.bindGestureUnlock();
    }
  }

  private crossfadeChord(idx: number, fadeIn = 3.2): void {
    const ctx = this.ctx;
    const padFilter = this.padFilter;
    if (!ctx || !padFilter) return;

    window.clearTimeout(this.chapterTimer);
    this.chapterTimer = 0;

    const now = ctx.currentTime;
    const elapsed = now - this.chordStart;
    const fadeOut = elapsed < this.chordFadeIn ? Math.max(0.5, (4 * elapsed) / this.chordFadeIn) : 4;

    this.voices.forEach((v) => v.stop(now, fadeOut));
    this.chordStart = now;
    this.chordFadeIn = fadeIn;
    this.activeChordIdx = idx;

    const chord = CHORD_PROGRESSION[idx % CHORD_PROGRESSION.length];
    this.voices = chord.map((midi, voiceIdx) => {
      const freq = midiToHz(midi);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(CHORD_GAINS[voiceIdx] ?? 0.12, now + fadeIn);

      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.value = freq;
      osc.connect(gain);

      let shimmer: OscillatorNode | null = null;
      if (voiceIdx > 0) {
        shimmer = ctx.createOscillator();
        shimmer.type = "triangle";
        shimmer.frequency.value = freq * 1.0029;
        const sg = ctx.createGain();
        sg.gain.value = 0.32;
        shimmer.connect(sg).connect(gain);
      }

      gain.connect(padFilter);
      osc.start(now);
      shimmer?.start(now);

      return {
        stop: (at: number, rel = 4) => {
          gain.gain.cancelScheduledValues(at);
          gain.gain.setValueAtTime(gain.gain.value, at);
          gain.gain.linearRampToValueAtTime(0, at + rel);
          osc.stop(at + rel + 0.1);
          shimmer?.stop(at + rel + 0.1);
        },
      };
    });
  }

  private createPanBus(xNorm: number, gainVal: number): AudioNode {
    const ctx = this.ctx!;
    const g = ctx.createGain();
    g.gain.value = gainVal;
    if ("createStereoPanner" in ctx) {
      const p = ctx.createStereoPanner();
      p.pan.value = Math.max(-0.8, Math.min(0.8, xNorm));
      g.connect(p).connect(this.uiBus!);
    } else {
      g.connect(this.uiBus!);
    }
    return g;
  }

  private tone(
    type: OscillatorType,
    f0: number,
    f1: number,
    at: number,
    amp: number,
    atk: number,
    rel: number,
    dest: AudioNode,
    glide = rel
  ): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, f0), at);
    if (f1 !== f0) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), at + Math.max(0.005, glide));
    }
    const g = ctx.createGain();
    g.gain.setValueAtTime(1e-4, at);
    g.gain.linearRampToValueAtTime(amp, at + atk);
    g.gain.exponentialRampToValueAtTime(1e-4, at + atk + rel);
    osc.connect(g).connect(dest);
    osc.start(at);
    osc.stop(at + atk + rel + 0.05);
  }

  private air(
    at: number,
    dur: number,
    amp: number,
    f0: number,
    f1: number,
    q: number,
    dest: AudioNode,
    peakAt = dur * 0.5
  ): void {
    const ctx = this.ctx!;
    if (!this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.Q.value = q;
    bp.frequency.setValueAtTime(Math.max(40, f0), at);
    bp.frequency.exponentialRampToValueAtTime(Math.max(40, f1), at + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(1e-4, at);
    g.gain.linearRampToValueAtTime(amp, at + Math.max(0.001, peakAt));
    g.gain.exponentialRampToValueAtTime(1e-4, at + dur);
    src.connect(bp).connect(g).connect(dest);
    src.start(at, Math.random() * 2);
    src.stop(at + dur + 0.05);
  }

  public enable(remember = true, quiet = false): void {
    this.enabled = true;
    this.wantActive = true;
    if (remember) this.persist(true);
    this.ensureRunning().then(() => {
      if (!quiet) this.ui("on");
    });
    this.notify();
  }

  public disable(opts: { quiet?: boolean; remember?: boolean } = {}): void {
    window.clearTimeout(this.chapterTimer);
    this.chapterTimer = 0;
    if (this.ctx) {
      if (!opts.quiet) this.ui("off");
      const now = this.ctx.currentTime;
      if (this.masterGain) {
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
        this.masterGain.gain.linearRampToValueAtTime(0, now + 0.6);
      }
      const ctxRef = this.ctx;
      window.setTimeout(() => {
        if (!this.enabled && ctxRef.state === "running") {
          ctxRef.suspend().catch(() => {});
        }
      }, 900);
    }
    this.enabled = false;
    this.wantActive = false;
    if (opts.remember !== false) this.persist(false);
    this.notify();
  }

  public setEnabled(next: boolean, remember = true, quiet = false): void {
    if (next) this.enable(remember, quiet);
    else this.disable({ remember, quiet });
  }

  public toggle(): void {
    if (this.enabled) this.disable();
    else this.enable();
  }

  public restore(): void {
    if (this.readPersisted()) {
      this.wantActive = true;
      this.enabled = true;
      this.notify();
      this.bindGestureUnlock();
    }
  }

  public ui(cue: SoundCue, xNorm = 0.5, pitch = 1, force = false): void {
    const ctx = this.ctx;
    if (!ctx || !this.enabled || ctx.state !== "running") return;
    const t = ctx.currentTime + 0.005;

    if (
      (cue === "hover" && t - this.lastHoverTick < 0.06) ||
      (cue === "tick" && !force && t - this.lastHoverTick < 0.05) ||
      (cue === "key" && t - this.lastKey < 0.085) ||
      (cue === "chapter" && t - this.lastChapter < 2.5) ||
      (cue === "drop" && t - this.lastPhysics < 0.07) ||
      (cue === "scatter" && t - this.lastPhysics < 0.07) ||
      (cue === "settle" && t - this.lastPhysics < 0.25)
    ) {
      return;
    }

    const pan = cue === "chapter" ? (Math.random() - 0.5) * 0.6 : (xNorm - 0.5) * 1.2;
    const dest = this.createPanBus(pan, CUE_GAINS[cue]);
    const jitter = 1 + (Math.random() - 0.5) * 0.06;

    switch (cue) {
      case "hover":
        this.lastHoverTick = t;
        this.tone("sine", 1760 * jitter, 1320 * jitter, t, 0.045, 0.005, 0.07, dest, 0.05);
        this.air(t, 0.028, 0.014, 2200, 1900, 1.4, dest, 0.004);
        break;
      case "key": {
        const vel = t - this.lastKey < 0.25 ? 0.55 : 1;
        this.lastKey = t;
        this.tone("triangle", 560 * jitter, 410 * jitter, t, 0.06 * vel, 0.005, 0.05, dest, 0.04);
        this.air(t, 0.028, 0.018 * vel, 1300, 1000, 0.9, dest, 0.004);
        break;
      }
      case "tick":
        this.lastHoverTick = t;
        this.tone("triangle", 1180 * jitter * pitch, 820 * jitter * pitch, t, 0.05, 0.002, 0.06, dest);
        this.air(t, 0.02, 0.025, 3000, 2400, 1.2, dest, 0.001);
        break;
      case "click":
        this.tone("sine", 640 * jitter, 300 * jitter, t, 0.13, 0.004, 0.16, dest, 0.09);
        this.tone("triangle", 1280 * jitter, 900 * jitter, t, 0.02, 0.004, 0.05, dest);
        this.air(t, 0.03, 0.03, 1800, 1300, 0.8, dest, 0.004);
        break;
      case "open":
        this.air(t, 0.95, 0.2, 320, 1900, 0.9, dest, 0.5);
        this.tone("sine", 62, 96, t, 0.16, 0.25, 0.95, dest, 0.9);
        [587.33, 880, 1318.5].forEach((freq, i) =>
          this.tone("sine", freq, freq, t + 0.32 + i * 0.05, 0.028, 0.25, 1.6, dest)
        );
        break;
      case "close":
        this.air(t, 0.6, 0.17, 1800, 300, 0.9, dest, 0.16);
        this.tone("sine", 150, 55, t + 0.08, 0.14, 0.006, 0.3, dest, 0.22);
        break;
      case "next":
        this.air(t, 0.7, 0.15, 400, 1800, 0.9, dest, 0.35);
        [0, 3, 5, 7, 10, 12, 15, 17, 19, 22].forEach((semi, i) => {
          const hz = midiToHz(62 + semi);
          this.tone("sine", hz, hz, t + i * 0.035, 0.03, 0.006, 0.09, dest);
        });
        break;
      case "on":
        [62, 69, 74, 76].forEach((midi, i) => {
          const hz = midiToHz(midi);
          this.tone("sine", hz, hz, t + i * 0.07, 0.055, 0.01, 0.9, dest);
          this.tone("triangle", hz * 2, hz * 2, t + i * 0.07, 0.008, 0.01, 0.5, dest);
        });
        break;
      case "off":
        [74, 69].forEach((midi, i) => {
          const hz = midiToHz(midi);
          this.tone("sine", hz, hz, t + i * 0.09, 0.04, 0.01, 0.6, dest);
        });
        break;
      case "glitch": {
        const bursts = 3 + Math.floor(Math.random() * 2);
        for (let i = 0; i < bursts; i++) {
          const at = t + i * 0.036 + Math.random() * 0.008;
          const f = 700 + Math.random() * 1500;
          this.tone("triangle", f, f * 0.72, at, 0.02, 0.003, 0.026, dest);
          this.air(at, 0.03, 0.06, f * 1.3, f, 2.5, dest, 0.003);
        }
        this.tone("triangle", 110 * jitter, 52 * jitter, t, 0.06, 0.004, 0.12, dest, 0.1);
        break;
      }
      case "scatter": {
        this.lastPhysics = t;
        const grains = 4 + Math.round(pitch * 3);
        for (let i = 0; i < grains; i++) {
          const at = t + Math.random() * 0.09;
          const f = (2100 + Math.random() * 2600) * pitch;
          this.tone("sine", f, f * 1.18, at, 0.012, 0.002, 0.045 + Math.random() * 0.05, dest);
        }
        this.air(t, 0.22, 0.03 * pitch, 900 * pitch, 3600 * pitch, 1.1, dest, 0.04);
        break;
      }
      case "drop":
        this.lastPhysics = t;
        this.tone("triangle", 520 * jitter, 340 * jitter, t, 0.045, 0.003, 0.055, dest, 0.03);
        this.air(t, 0.05, 0.02, 1500, 900, 0.9, dest, 0.003);
        break;
      case "settle":
        this.lastPhysics = t;
        this.tone("sine", midiToHz(74), midiToHz(74), t, 0.03, 0.01, 0.5, dest);
        this.tone("sine", midiToHz(81), midiToHz(81), t + 0.08, 0.025, 0.01, 0.7, dest);
        this.air(t, 0.3, 0.012, 3000, 1400, 1.2, dest, 0.02);
        break;
      case "chapter": {
        this.lastChapter = t;
        const chord = CHORD_PROGRESSION[this.chapterIdx % CHORD_PROGRESSION.length];
        const bell = midiToHz(chord[chord.length - 1] + 12);
        this.tone("sine", bell, bell, t, 0.03, 0.004, 1.5, dest);
        this.tone("sine", bell * 2.76, bell * 2.76, t, 0.008, 0.004, 0.6, dest);
        break;
      }
    }
  }

  public run(
    count: number,
    { rise = true, gap = 0.055, x = 0.5, spread = 0.6 }: { rise?: boolean; gap?: number; x?: number; spread?: number } = {}
  ): void {
    if (!this.ctx || !this.enabled || this.ctx.state !== "running") return;
    const now = performance.now();
    if (now < this.nextRunAllowed) return;
    this.nextRunAllowed = now + Math.max(1100, count * gap * 1000 + 600);
    for (let i = 0; i < count; i++) {
      const step = rise ? i : count - 1 - i;
      const pitch = Math.pow(2, (step * 2) / 12);
      const panX = x + (i / Math.max(1, count - 1) - 0.5) * spread;
      window.setTimeout(() => this.ui("tick", panX, pitch, true), i * gap * 1000);
    }
  }

  public scroll(speedPxPerSec: number): void {
    if (!this.ctx || !this.enabled || this.ctx.state !== "running") return;
    if (!this.windGain || !this.windFilter || !this.padFilter) return;

    const nowSec = performance.now() / 1000;
    const dt = Math.min(0.1, Math.max(1 / 240, nowSec - this.lastScrollTime));
    this.lastScrollTime = nowSec;

    const speed = Math.max(Math.abs(speedPxPerSec), Math.abs(this.extraVel) / dt);
    const maxSpeed = 3200;
    const norm = Math.min(1, Math.max(0, (speed - 200) / (maxSpeed - 200)));

    this.scrollSmooth += (norm - this.scrollSmooth) * (1 - Math.exp(-dt / (norm > this.scrollSmooth ? 0.14 : 0.4)));
    if (norm === 0 && this.scrollSmooth < 0.004) this.scrollSmooth = 0;

    if (Math.abs(this.scrollSmooth - this.lastScrollSent) < 0.004 && !(this.scrollSmooth === 0 && this.lastScrollSent !== 0)) {
      return;
    }
    this.lastScrollSent = this.scrollSmooth;
    const s = this.scrollSmooth;
    const t = this.ctx.currentTime;
    this.windGain.gain.setTargetAtTime(1.5 * Math.pow(s, 1.5), t, 0.06);
    this.windFilter.frequency.setTargetAtTime(300 + 900 * s, t, 0.08);
    this.padFilter.frequency.setTargetAtTime(560 + 500 * s, t, 0.2);
  }

  public chapter(chapterNum: number): void {
    const idx = Math.max(0, chapterNum - 1);
    if (idx === this.chapterIdx) return;
    this.chapterIdx = idx;
    if (!this.ctx || !this.enabled || this.ctx.state !== "running") return;

    if (!this.ducked) this.ui("chapter");
    window.clearTimeout(this.chapterTimer);
    this.chapterTimer = window.setTimeout(() => {
      this.chapterTimer = 0;
      if (this.ctx && this.enabled && this.ctx.state === "running" && this.chapterIdx !== this.activeChordIdx) {
        this.crossfadeChord(this.chapterIdx);
      }
    }, 350);
  }

  public duck(ducked: boolean): void {
    this.ducked = ducked;
    if (!this.ctx || !this.ambientDuck) return;
    const t = this.ctx.currentTime;
    this.ambientDuck.gain.cancelScheduledValues(t);
    this.ambientDuck.gain.setValueAtTime(this.ambientDuck.gain.value, t);
    this.ambientDuck.gain.linearRampToValueAtTime(ducked ? 0 : 1, t + (ducked ? 0.6 : 2.4));
  }

  public extra(vel: number): void {
    this.extraVel = vel;
  }

  // Compatibility helpers
  public playTick(freq = 520, _duration = 0.03): void {
    const pitch = Math.max(0.6, Math.min(2.0, freq / 600));
    this.ui("tick", 0.5, pitch);
  }

  public playChapterCut(): void {
    this.ui("chapter");
  }
}

export const soundEngine = new SoundEngine();
