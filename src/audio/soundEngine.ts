const STADIUM_ROAR_URL = '/assets/aistudio/mrmark81-stadium-roar-concert-for-hire-message-me-471943_926371a4.mp3';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private stadiumRoarBuffer: AudioBuffer | null = null;
  private stadiumRoarLoading = false;
  private stadiumRoarRawPromise: Promise<ArrayBuffer | null> | null = null;

  // Continuous engine nodes
  private engineActive = false;
  private engineGain: GainNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private oscPrimary: OscillatorNode | null = null;
  private oscSub: OscillatorNode | null = null;
  private oscHarmonic: OscillatorNode | null = null;
  private lfoRumble: OscillatorNode | null = null;
  private lfoGain: GainNode | null = null;

  // Crowd ambience & supporter bus
  private crowdMasterGain: GainNode | null = null;
  private crowdAmbienceGain: GainNode | null = null;
  private crowdAmbienceFilter: BiquadFilterNode | null = null;
  private crowdSource: AudioBufferSourceNode | null = null;

  private muted = false;
  private crowdMuted = false;

  public preloadStadiumRoar(): void {
    if (!this.stadiumRoarRawPromise && typeof window !== 'undefined') {
      this.stadiumRoarRawPromise = fetch(STADIUM_ROAR_URL)
        .then((res) => (res.ok ? res.arrayBuffer() : null))
        .catch(() => null);
    }
  }

  public init(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : 0.65;
    this.masterGain.connect(this.ctx.destination);

    this.crowdMasterGain = this.ctx.createGain();
    this.crowdMasterGain.gain.value = this.crowdMuted ? 0 : 1.0;
    this.crowdMasterGain.connect(this.masterGain);

    // Pre-generate pink-like noise buffer (2.5 seconds) for crowd cheers, claps, wind & exhaust
    const sampleRate = this.ctx.sampleRate;
    const length = Math.floor(sampleRate * 2.5);
    this.noiseBuffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.09;
      b6 = white * 0.115926;
    }

    this.startEngineLoop();
    this.startCrowdAmbience();
    void this.decodeStadiumRoar();
  }

  private async decodeStadiumRoar(): Promise<void> {
    if (!this.ctx || this.stadiumRoarBuffer || this.stadiumRoarLoading) return;
    this.stadiumRoarLoading = true;
    try {
      this.preloadStadiumRoar();
      const raw = await this.stadiumRoarRawPromise;
      if (raw && this.ctx) {
        this.stadiumRoarBuffer = await this.ctx.decodeAudioData(raw.slice(0));
      }
    } catch {
      // Fallback to procedural crowd cheer if decoding fails
    } finally {
      this.stadiumRoarLoading = false;
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.65, this.ctx.currentTime, 0.05);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setCrowdMuted(muted: boolean): void {
    this.crowdMuted = muted;
    if (this.crowdMasterGain && this.ctx) {
      this.crowdMasterGain.gain.setTargetAtTime(muted ? 0 : 1.0, this.ctx.currentTime, 0.06);
    }
  }

  public isCrowdMuted(): boolean {
    return this.crowdMuted;
  }

  private startEngineLoop(): void {
    if (!this.ctx || !this.masterGain || this.engineActive) return;

    this.engineFilter = this.ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.value = 280;
    this.engineFilter.Q.value = 3.2;

    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0.0;

    // Sportbike inline-4 harmonic stack
    this.oscPrimary = this.ctx.createOscillator();
    this.oscPrimary.type = 'sawtooth';
    this.oscPrimary.frequency.value = 62;

    this.oscSub = this.ctx.createOscillator();
    this.oscSub.type = 'triangle';
    this.oscSub.frequency.value = 31;

    this.oscHarmonic = this.ctx.createOscillator();
    this.oscHarmonic.type = 'sawtooth';
    this.oscHarmonic.frequency.value = 124;

    const subGain = this.ctx.createGain();
    subGain.gain.value = 0.65;
    const harmGain = this.ctx.createGain();
    harmGain.gain.value = 0.28;

    // Cylinder firing flutter LFO
    this.lfoRumble = this.ctx.createOscillator();
    this.lfoRumble.type = 'sine';
    this.lfoRumble.frequency.value = 22;
    this.lfoGain = this.ctx.createGain();
    this.lfoGain.gain.value = 9;
    this.lfoRumble.connect(this.lfoGain);
    this.lfoGain.connect(this.oscPrimary.frequency);

    this.oscPrimary.connect(this.engineFilter);
    this.oscSub.connect(subGain);
    subGain.connect(this.engineFilter);
    this.oscHarmonic.connect(harmGain);
    harmGain.connect(this.engineFilter);

    this.engineFilter.connect(this.engineGain);
    this.engineGain.connect(this.masterGain);

    this.oscPrimary.start();
    this.oscSub.start();
    this.oscHarmonic.start();
    this.lfoRumble.start();
    this.engineActive = true;
  }

  private startCrowdAmbience(): void {
    if (!this.ctx || !this.crowdMasterGain || !this.noiseBuffer || this.crowdSource) return;

    this.crowdAmbienceFilter = this.ctx.createBiquadFilter();
    this.crowdAmbienceFilter.type = 'bandpass';
    this.crowdAmbienceFilter.frequency.value = 640;
    this.crowdAmbienceFilter.Q.value = 0.85;

    this.crowdAmbienceGain = this.ctx.createGain();
    this.crowdAmbienceGain.gain.value = 0.08;

    this.crowdSource = this.ctx.createBufferSource();
    this.crowdSource.buffer = this.noiseBuffer;
    this.crowdSource.loop = true;

    this.crowdSource.connect(this.crowdAmbienceFilter);
    this.crowdAmbienceFilter.connect(this.crowdAmbienceGain);
    this.crowdAmbienceGain.connect(this.crowdMasterGain);
    this.crowdSource.start();
  }

  /**
   * Adjusts stadium background crowd murmur based on race excitement (0..1)
   */
  public updateCrowdAmbience(excitement: number, isRacing: boolean): void {
    if (!this.ctx || !this.crowdAmbienceGain || !this.crowdAmbienceFilter) return;
    const now = this.ctx.currentTime;
    const level = Math.max(0, Math.min(1, excitement));
    const targetGain = isRacing ? 0.08 + level * 0.14 : 0.05;
    const targetFreq = isRacing ? 620 + level * 420 : 540;
    this.crowdAmbienceGain.gain.setTargetAtTime(targetGain, now, 0.2);
    this.crowdAmbienceFilter.frequency.setTargetAtTime(targetFreq, now, 0.25);
  }

  /**
   * Updates continuous motorcycle engine pitch & stadium ambience based on race speed (0..1)
   */
  public updateEngine(speedRatio: number, isRacing: boolean): void {
    if (!this.ctx || !this.engineActive || !this.oscPrimary || !this.oscSub || !this.oscHarmonic || !this.engineFilter || !this.engineGain || !this.lfoRumble) {
      return;
    }

    const now = this.ctx.currentTime;
    const clamped = Math.max(0, Math.min(1, speedRatio));

    if (!isRacing) {
      this.engineGain.gain.setTargetAtTime(0.0, now, 0.15);
      return;
    }

    // Idle at ~58Hz, screaming sportbike at ~230Hz
    const baseFreq = 58 + clamped * 172;
    this.oscPrimary.frequency.setTargetAtTime(baseFreq, now, 0.06);
    this.oscSub.frequency.setTargetAtTime(baseFreq * 0.5, now, 0.06);
    this.oscHarmonic.frequency.setTargetAtTime(baseFreq * 2.01, now, 0.06);
    this.lfoRumble.frequency.setTargetAtTime(18 + clamped * 44, now, 0.08);

    this.engineFilter.frequency.setTargetAtTime(240 + clamped * 1950, now, 0.07);
    this.engineGain.gain.setTargetAtTime(0.11 + clamped * 0.16, now, 0.08);
  }

  public playCountdownBeep(isGo: boolean): void {
    this.init();
    if (!this.ctx || !this.masterGain) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = isGo ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(isGo ? 880 : 440, now);
    if (isGo) {
      osc.frequency.exponentialRampToValueAtTime(1046.5, now + 0.15);
    }

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = isGo ? 3200 : 1600;

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(isGo ? 0.3 : 0.22, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (isGo ? 0.55 : 0.24));

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + (isGo ? 0.6 : 0.26));

    if (isGo) {
      this.playCrowdCheer(0.28, 1.4);
      this.playCrowdApplause(1.2, 0.22);
    }
  }

  public playCorrectBoost(combo = 1, team: 'red' | 'blue' = 'red'): void {
    this.init();
    if (!this.ctx || !this.masterGain) return;

    const now = this.ctx.currentTime;

    // 1. Sportbike throttle rev + gear shift snap
    const revOsc = this.ctx.createOscillator();
    const revGain = this.ctx.createGain();
    const revFilter = this.ctx.createBiquadFilter();
    revOsc.type = 'sawtooth';
    revOsc.frequency.setValueAtTime(95, now);
    revOsc.frequency.exponentialRampToValueAtTime(260, now + 0.22);
    revOsc.frequency.setValueAtTime(170, now + 0.24); // Gear up drop
    revOsc.frequency.exponentialRampToValueAtTime(340, now + 0.55);

    revFilter.type = 'lowpass';
    revFilter.frequency.setValueAtTime(450, now);
    revFilter.frequency.exponentialRampToValueAtTime(2800, now + 0.45);

    revGain.gain.setValueAtTime(0.001, now);
    revGain.gain.linearRampToValueAtTime(0.24, now + 0.05);
    revGain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);

    revOsc.connect(revFilter);
    revFilter.connect(revGain);
    revGain.connect(this.masterGain);
    revOsc.start(now);
    revOsc.stop(now + 0.68);

    // 2. Turbo exhaust whoosh
    if (this.noiseBuffer) {
      const whoosh = this.ctx.createBufferSource();
      whoosh.buffer = this.noiseBuffer;
      const wFilter = this.ctx.createBiquadFilter();
      wFilter.type = 'bandpass';
      wFilter.frequency.setValueAtTime(500, now);
      wFilter.frequency.exponentialRampToValueAtTime(2200, now + 0.35);
      wFilter.Q.value = 1.6;
      const wGain = this.ctx.createGain();
      wGain.gain.setValueAtTime(0.001, now);
      wGain.gain.linearRampToValueAtTime(0.22, now + 0.08);
      wGain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
      whoosh.connect(wFilter);
      wFilter.connect(wGain);
      wGain.connect(this.masterGain);
      whoosh.start(now);
      whoosh.stop(now + 0.52);
    }

    // 3. Crisp telemetry chime (pitch scales subtly with combo)
    const basePitch = 523.25 * Math.min(1.4, 1 + (combo - 1) * 0.06);
    [basePitch, basePitch * 1.25, basePitch * 1.5].forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.055;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.14, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.3);
    });

    // 4. Supporter crowd roar + applause + horn on streak
    this.playSupporterChant(team, combo >= 2);
  }

  public playWrongStall(): void {
    this.init();
    if (!this.ctx || !this.masterGain) return;

    const now = this.ctx.currentTime;

    // Engine bog-down / stall
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.32);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;

    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.38);

    // Exhaust backfire pop
    if (this.noiseBuffer) {
      const pop = this.ctx.createBufferSource();
      pop.buffer = this.noiseBuffer;
      const pFilter = this.ctx.createBiquadFilter();
      pFilter.type = 'lowpass';
      pFilter.frequency.value = 450;
      const pGain = this.ctx.createGain();
      pGain.gain.setValueAtTime(0.35, now + 0.06);
      pGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      pop.connect(pFilter);
      pFilter.connect(pGain);
      pGain.connect(this.masterGain);
      pop.start(now + 0.06);
      pop.stop(now + 0.2);
    }

    // Subtle wrong buzzer tone
    const buzz = this.ctx.createOscillator();
    const bGain = this.ctx.createGain();
    buzz.type = 'square';
    buzz.frequency.setValueAtTime(190, now);
    buzz.frequency.setValueAtTime(155, now + 0.12);
    const bFilter = this.ctx.createBiquadFilter();
    bFilter.type = 'lowpass';
    bFilter.frequency.value = 600;
    bGain.gain.setValueAtTime(0.09, now);
    bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    buzz.connect(bFilter);
    bFilter.connect(bGain);
    bGain.connect(this.masterGain);
    buzz.start(now);
    buzz.stop(now + 0.34);

    // Disappointed crowd groan
    this.playCrowdGroan();
  }

  public playCrowdCheer(intensity = 0.28, duration = 1.45): void {
    this.init();
    if (!this.ctx || !this.crowdMasterGain || !this.noiseBuffer) return;

    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    // Three formant bandpass layers simulate stadium roar + vocal cheering
    const lowRoar = this.ctx.createBiquadFilter();
    lowRoar.type = 'bandpass';
    lowRoar.frequency.setValueAtTime(480, now);
    lowRoar.frequency.linearRampToValueAtTime(840, now + duration * 0.4);
    lowRoar.Q.value = 0.9;

    const midVocal = this.ctx.createBiquadFilter();
    midVocal.type = 'bandpass';
    midVocal.frequency.setValueAtTime(1050, now);
    midVocal.frequency.linearRampToValueAtTime(1420, now + duration * 0.35);
    midVocal.Q.value = 1.6;

    const highCheer = this.ctx.createBiquadFilter();
    highCheer.type = 'bandpass';
    highCheer.frequency.setValueAtTime(1650, now);
    highCheer.frequency.linearRampToValueAtTime(2200, now + duration * 0.35);
    highCheer.Q.value = 1.4;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(intensity, now + 0.14);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(lowRoar);
    src.connect(midVocal);
    src.connect(highCheer);
    lowRoar.connect(gain);
    midVocal.connect(gain);
    highCheer.connect(gain);
    gain.connect(this.crowdMasterGain);

    src.start(now);
    src.stop(now + duration + 0.05);
  }

  public playCrowdApplause(duration = 1.5, intensity = 0.24): void {
    this.init();
    if (!this.ctx || !this.crowdMasterGain || !this.noiseBuffer) return;

    const now = this.ctx.currentTime;
    const clapCount = Math.floor(duration * 14);

    for (let i = 0; i < clapCount; i++) {
      const offset = (i / 14) + Math.random() * 0.05;
      const t = now + offset;
      const env = Math.sin((offset / duration) * Math.PI);
      if (env <= 0.05) continue;

      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1200 + Math.random() * 1400;
      filter.Q.value = 1.3;

      const gain = this.ctx.createGain();
      const peak = intensity * env * (0.45 + Math.random() * 0.55);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(peak, t + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.055);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.crowdMasterGain);

      const startSampleOffset = Math.random() * 1.4;
      src.start(t, startSampleOffset, 0.065);
    }
  }

  public playStadiumHorn(team: 'red' | 'blue' = 'red'): void {
    this.init();
    if (!this.ctx || !this.crowdMasterGain) return;

    const now = this.ctx.currentTime;
    const freqs = team === 'red' ? [220, 329.63] : [261.63, 392.0];

    freqs.forEach((f, idx) => {
      if (!this.ctx || !this.crowdMasterGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f * 0.96, now);
      osc.frequency.exponentialRampToValueAtTime(f, now + 0.06);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 950;
      filter.Q.value = 1.2;

      const gain = this.ctx.createGain();
      const peak = idx === 0 ? 0.11 : 0.075;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.04);
      gain.gain.setValueAtTime(peak, now + 0.28);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.crowdMasterGain);

      osc.start(now);
      osc.stop(now + 0.5);
    });
  }

  public playCrowdGroan(): void {
    this.init();
    if (!this.ctx || !this.crowdMasterGain || !this.noiseBuffer) return;

    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(760, now);
    filter.frequency.exponentialRampToValueAtTime(340, now + 0.95);
    filter.Q.value = 2.0;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.05);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.crowdMasterGain);

    src.start(now);
    src.stop(now + 1.1);
  }

  public playStadiumRoarSample(duration = 2.6, volume = 0.65): void {
    this.init();
    if (!this.ctx || !this.crowdMasterGain) return;

    if (!this.stadiumRoarBuffer) {
      void this.decodeStadiumRoar();
      // Immediate fallback while buffer decodes on very first play
      this.playCrowdCheer(0.32, Math.min(2.0, duration));
      return;
    }

    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.stadiumRoarBuffer;

    const bufDur = this.stadiumRoarBuffer.duration;
    // Start inside the energetic roar section (avoid quiet first 1.2s)
    const maxStart = Math.max(0, bufDur - duration - 0.5);
    const startOffset = maxStart > 1.5 ? 1.5 + Math.random() * Math.min(8, maxStart - 1.5) : 0;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.14);
    gain.gain.setValueAtTime(volume, now + Math.max(0.2, duration - 0.6));
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(gain);
    gain.connect(this.crowdMasterGain);

    src.start(now, startOffset, duration + 0.05);
  }

  public playSupporterChant(team: 'red' | 'blue', includeHorn = true): void {
    this.init();
    this.playStadiumRoarSample(2.6, 0.72);
    this.playCrowdApplause(1.5, 0.2);
    if (includeHorn) {
      this.playStadiumHorn(team);
    }
  }

  public playFinishFanfare(): void {
    this.init();
    if (!this.ctx || !this.masterGain) return;

    const now = this.ctx.currentTime;
    this.playStadiumRoarSample(4.6, 0.85);
    this.playCrowdApplause(2.6, 0.28);
    this.playStadiumHorn('red');

    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 2400;

      const t = now + idx * 0.11;
      const dur = idx === notes.length - 1 ? 0.9 : 0.25;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.16, t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + dur + 0.05);
    });
  }

  public playRefereeWhistle(doubleBeep = false): void {
    this.init();
    if (!this.ctx || !this.masterGain) return;

    const now = this.ctx.currentTime;
    const blasts = doubleBeep ? [0, 0.24] : [0];

    blasts.forEach((offset, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const start = now + offset;
      const dur = doubleBeep && idx === 1 ? 0.3 : 0.22;

      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      osc1.type = 'sine';
      osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(2780, start);
      osc2.frequency.setValueAtTime(3040, start);

      // Pea-whistle trill LFO (~38Hz)
      const trillLfo = this.ctx.createOscillator();
      const trillDepth = this.ctx.createGain();
      trillLfo.type = 'sine';
      trillLfo.frequency.value = 38;
      trillDepth.gain.value = 95;
      trillLfo.connect(trillDepth);
      trillDepth.connect(osc1.frequency);
      trillDepth.connect(osc2.frequency);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 2900;
      filter.Q.value = 1.5;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.24, start + 0.025);
      gain.gain.setValueAtTime(0.22, start + dur - 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, start + dur);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);

      osc1.start(start);
      osc2.start(start);
      trillLfo.start(start);

      osc1.stop(start + dur + 0.02);
      osc2.stop(start + dur + 0.02);
      trillLfo.stop(start + dur + 0.02);
    });
  }

  public playLifelineSound(): void {
    this.init();
    if (!this.ctx || !this.masterGain) return;

    const now = this.ctx.currentTime;
    [587.33, 880].forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.06;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.18, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  public playNitroBoostSound(): void {
    this.init();
    if (!this.ctx || !this.masterGain) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.45);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(600, now);
    filter.frequency.exponentialRampToValueAtTime(2800, now + 0.45);
    filter.Q.value = 1.4;

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.62);
  }

  public dispose(): void {
    try {
      this.oscPrimary?.stop();
      this.oscSub?.stop();
      this.oscHarmonic?.stop();
      this.lfoRumble?.stop();
      this.crowdSource?.stop();
      void this.ctx?.close();
    } catch {
      // Ignore cleanup errors
    }
    this.ctx = null;
    this.engineActive = false;
  }
}

export const soundEngine = new SoundEngine();
