class DriveAudioEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private hornOscA: OscillatorNode | null = null;
  private hornOscB: OscillatorNode | null = null;
  private hornGain: GainNode | null = null;

  private sirenOsc: OscillatorNode | null = null;
  private sirenLfo: OscillatorNode | null = null;
  private sirenGain: GainNode | null = null;

  private engineOscMain: OscillatorNode | null = null;
  private engineOscSub: OscillatorNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private engineGain: GainNode | null = null;
  private engineActive = false;

  private ensureContext(): AudioContext | null {
    if (!this.enabled || typeof window === "undefined") return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setEnabled(val: boolean) {
    this.enabled = val;
    if (!val) {
      this.stopHorn();
      this.stopSiren();
      this.stopEngine();
    }
  }

  public updateEngineRpm(speedKmh: number, throttle: number, isElectric: boolean, active: boolean) {
    if (!this.enabled || !active || !this.ctx || this.ctx.state !== "running") {
      if (this.engineGain && this.ctx) {
        this.engineGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.08);
      }
      return;
    }

    if (!this.engineActive) {
      const filter = this.ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 260;

      const gain = this.ctx.createGain();
      gain.gain.value = 0.001;

      const oscMain = this.ctx.createOscillator();
      oscMain.type = isElectric ? "sine" : "sawtooth";
      oscMain.frequency.value = 54;

      const oscSub = this.ctx.createOscillator();
      oscSub.type = "triangle";
      oscSub.frequency.value = 108;

      oscMain.connect(filter);
      oscSub.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);

      oscMain.start();
      oscSub.start();

      this.engineOscMain = oscMain;
      this.engineOscSub = oscSub;
      this.engineFilter = filter;
      this.engineGain = gain;
      this.engineActive = true;
    }

    if (this.engineOscMain && this.engineOscSub && this.engineFilter && this.engineGain) {
      const now = this.ctx.currentTime;
      const ratio = Math.min(1, speedKmh / 110);
      if (isElectric) {
        this.engineOscMain.type = "sine";
        const baseFreq = 95 + ratio * 310 + throttle * 25;
        this.engineOscMain.frequency.setTargetAtTime(baseFreq, now, 0.08);
        this.engineOscSub.frequency.setTargetAtTime(baseFreq * 2.02, now, 0.08);
        this.engineFilter.frequency.setTargetAtTime(600 + ratio * 900, now, 0.08);
        this.engineGain.gain.setTargetAtTime(0.008 + ratio * 0.022, now, 0.08);
      } else {
        this.engineOscMain.type = "sawtooth";
        // Simulate 4-speed automatic gear stepping
        const gearCycle = (speedKmh % 32) / 32;
        const rpmFreq = 46 + gearCycle * 52 + ratio * 38 + throttle * 16;
        this.engineOscMain.frequency.setTargetAtTime(rpmFreq, now, 0.07);
        this.engineOscSub.frequency.setTargetAtTime(rpmFreq * 1.98, now, 0.07);
        this.engineFilter.frequency.setTargetAtTime(220 + throttle * 260 + ratio * 340, now, 0.08);
        this.engineGain.gain.setTargetAtTime(0.015 + throttle * 0.02 + ratio * 0.014, now, 0.09);
      }
    }
  }

  public unlockFromGesture() {
    this.ensureContext();
  }

  public stopEngine() {
    if (!this.engineActive || !this.ctx || !this.engineGain) return;
    const now = this.ctx.currentTime;
    try {
      this.engineGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
      this.engineOscMain?.stop(now + 0.1);
      this.engineOscSub?.stop(now + 0.1);
    } catch {
      // ignore
    }
    this.engineOscMain = null;
    this.engineOscSub = null;
    this.engineFilter = null;
    this.engineGain = null;
    this.engineActive = false;
  }

  public startHorn() {
    const ctx = this.ensureContext();
    if (!ctx || this.hornOscA) return;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.09, ctx.currentTime + 0.04);
    gain.connect(ctx.destination);

    const oscA = ctx.createOscillator();
    oscA.type = "sawtooth";
    oscA.frequency.value = 415;

    const oscB = ctx.createOscillator();
    oscB.type = "triangle";
    oscB.frequency.value = 523;

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 1100;

    oscA.connect(filter);
    oscB.connect(filter);
    filter.connect(gain);

    oscA.start();
    oscB.start();
    this.hornOscA = oscA;
    this.hornOscB = oscB;
    this.hornGain = gain;
  }

  public stopHorn() {
    if (!this.hornOscA || !this.ctx || !this.hornGain) return;
    const now = this.ctx.currentTime;
    try {
      this.hornGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
      this.hornOscA.stop(now + 0.06);
      this.hornOscB?.stop(now + 0.06);
    } catch {
      // ignore
    }
    this.hornOscA = null;
    this.hornOscB = null;
    this.hornGain = null;
  }

  public startSiren() {
    const ctx = this.ensureContext();
    if (!ctx || this.sirenOsc) return;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.055, ctx.currentTime + 0.06);
    gain.connect(ctx.destination);

    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.value = 760;

    const lfo = ctx.createOscillator();
    lfo.type = "sine";
    lfo.frequency.value = 1.9;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 180;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 1800;

    osc.connect(filter);
    filter.connect(gain);

    osc.start();
    lfo.start();
    this.sirenOsc = osc;
    this.sirenLfo = lfo;
    this.sirenGain = gain;
  }

  public stopSiren() {
    if (!this.sirenOsc || !this.ctx || !this.sirenGain) return;
    const now = this.ctx.currentTime;
    try {
      this.sirenGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
      this.sirenOsc.stop(now + 0.1);
      this.sirenLfo?.stop(now + 0.1);
    } catch {
      // ignore
    }
    this.sirenOsc = null;
    this.sirenLfo = null;
    this.sirenGain = null;
  }

  public playBlinkerTick(high: boolean) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = high ? 920 : 680;
    gain.gain.setValueAtTime(0.024, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.035);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.04);
  }

  public playDoorSound(open: boolean) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(open ? 180 : 120, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(open ? 280 : 75, ctx.currentTime + 0.09);
    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.11);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.12);
  }

  public playCoinChime() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.setValueAtTime(1174.66, now + 0.065);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.23);
  }

  public playRadarFlash() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "square";
    osc.frequency.setValueAtTime(1450, now);
    osc.frequency.setValueAtTime(980, now + 0.07);
    gain.gain.setValueAtTime(0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  public playFeedback(tone: "ok" | "bad") {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = tone === "ok" ? "sine" : "sawtooth";
    osc.frequency.setValueAtTime(tone === "ok" ? 587 : 220, ctx.currentTime);
    if (tone === "ok") {
      osc.frequency.setValueAtTime(784, ctx.currentTime + 0.09);
    }
    gain.gain.setValueAtTime(0.045, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.22);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.24);
  }

  public playRailBell() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(1046.5, now);
    osc.frequency.setValueAtTime(783.99, now + 0.14);
    gain.gain.setValueAtTime(0.055, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.35);
  }

  public playCrash(intensity01 = 0.7) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const vol = Math.max(0.05, Math.min(0.28, 0.08 + intensity01 * 0.2));

    // Low chassis thud
    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    subOsc.type = "triangle";
    subOsc.frequency.setValueAtTime(140, now);
    subOsc.frequency.exponentialRampToValueAtTime(34, now + 0.26);
    subGain.gain.setValueAtTime(vol, now);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
    subOsc.connect(subGain);
    subGain.connect(ctx.destination);
    subOsc.start(now);
    subOsc.stop(now + 0.3);

    // Metallic/glass crunch noise burst
    const len = Math.floor(ctx.sampleRate * 0.28);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.08));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 950;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(vol * 0.85, now);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.27);
    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);
  }

  public playCountdownBeep(isGo: boolean) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = isGo ? "sawtooth" : "sine";
    osc.frequency.setValueAtTime(isGo ? 880 : 440, now);
    gain.gain.setValueAtTime(isGo ? 0.08 : 0.055, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + (isGo ? 0.42 : 0.18));
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + (isGo ? 0.44 : 0.2));
  }
}

export const driveAudio = new DriveAudioEngine();
