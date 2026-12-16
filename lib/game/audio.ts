export class BackroomsAudio {
  private ctx: AudioContext | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private ambienceDuckGain: GainNode | null = null;
  private indoorReverbNode: ConvolverNode | null = null;
  private indoorReverbSendGain: GainNode | null = null;
  private muffleFilter: BiquadFilterNode | null = null;
  private masterGain: GainNode | null = null;
  private ventGain: GainNode | null = null;
  private outdoorWindGain: GainNode | null = null;
  private staticGain: GainNode | null = null;
  private staticFilter: BiquadFilterNode | null = null;
  private droneGain: GainNode | null = null;
  private infraGain: GainNode | null = null;
  private infraOscA: OscillatorNode | null = null;
  private infraOscB: OscillatorNode | null = null;
  private breathGain: GainNode | null = null;
  private menuDroneGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private indoorReverbEnabled = true;

  private muted = false;
  private inventoryMuffled = false;
  private started = false;
  private studioIntroPlayed = false;
  private nextMonitorBeepTime = 0;
  private nextMenuEcgTime = 0;
  private nextMenuPaStaticTime = 3.2;
  private nextDripTime = 1.8;
  private nextClankTime = 6.5;
  private nextBreathTime = 0;
  private nextWhisperTime = 4.0;
  private nextChaseHeartTime = 0;
  private nextChasePercTime = 0;
  private chasePercStep = 0;

  private listenerX = 0;
  private listenerY = 1.68;
  private listenerZ = 0;

  public unlock(): void {
    if (typeof window === 'undefined') return;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;

        this.ctx = new AudioCtx();

        const compressor = this.ctx.createDynamicsCompressor();
        compressor.threshold.setValueAtTime(-14, this.ctx.currentTime);
        compressor.knee.setValueAtTime(18, this.ctx.currentTime);
        compressor.ratio.setValueAtTime(8, this.ctx.currentTime);
        compressor.attack.setValueAtTime(0.005, this.ctx.currentTime);
        compressor.release.setValueAtTime(0.2, this.ctx.currentTime);
        this.compressor = compressor;

        this.muffleFilter = this.ctx.createBiquadFilter();
        this.muffleFilter.type = 'lowpass';
        this.muffleFilter.frequency.setValueAtTime(20000, this.ctx.currentTime);
        this.muffleFilter.Q.setValueAtTime(0.7, this.ctx.currentTime);

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.setValueAtTime(this.muted ? 0 : 0.45, this.ctx.currentTime);

        compressor.connect(this.muffleFilter);
        this.muffleFilter.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);

        this.ambienceDuckGain = this.ctx.createGain();
        this.ambienceDuckGain.gain.setValueAtTime(1.0, this.ctx.currentTime);
        this.ambienceDuckGain.connect(compressor);

        // Lightweight procedural tiled-hospital slap-echo / early reflection impulse
        try {
          const irLen = Math.floor(this.ctx.sampleRate * 0.42);
          const irBuf = this.ctx.createBuffer(2, irLen, this.ctx.sampleRate);
          for (let ch = 0; ch < 2; ch++) {
            const data = irBuf.getChannelData(ch);
            for (let i = 0; i < irLen; i++) {
              const t = i / irLen;
              const decay = Math.pow(1 - t, 2.75);
              const earlyTap =
                i === Math.floor(irLen * 0.09) || i === Math.floor(irLen * 0.21) ? 0.5 : 0;
              data[i] = ((Math.random() * 2 - 1) * 0.38 + earlyTap) * decay;
            }
          }
          this.indoorReverbNode = this.ctx.createConvolver();
          this.indoorReverbNode.buffer = irBuf;
          this.indoorReverbSendGain = this.ctx.createGain();
          this.indoorReverbSendGain.gain.setValueAtTime(0.18, this.ctx.currentTime);
          this.indoorReverbSendGain.connect(this.indoorReverbNode);
          this.indoorReverbNode.connect(compressor);
        } catch {
          this.indoorReverbNode = null;
          this.indoorReverbSendGain = null;
        }

        this.createNoiseBuffer();
        this.setupAmbience(this.ambienceDuckGain);
      }

      if (this.ctx && this.ctx.state === 'suspended') {
        const resumePromise = this.ctx.resume();
        if (resumePromise && typeof resumePromise.catch === 'function') {
          resumePromise.catch(() => {
            // Audio resume can wait for a subsequent user gesture without breaking gameplay
          });
        }
      }

      // iOS Safari unlock: schedule a silent 1-sample buffer on user gesture
      if (this.ctx) {
        try {
          const silent = this.ctx.createBuffer(1, 1, 22050);
          const src = this.ctx.createBufferSource();
          src.buffer = silent;
          src.connect(this.ctx.destination);
          src.start(0);
        } catch {
          // Ignore if context is already active or closed
        }
      }
    } catch {
      // Never block gameplay entry if Web Audio fails to initialize
    }
  }

  private createNoiseBuffer(): void {
    if (!this.ctx) return;
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    // 1800 Hz 1-pole low-pass filter so white-noise effects sound warm and atmospheric
    const rc = 1 / (2 * Math.PI * 1800);
    const dt = 1 / sampleRate;
    const alpha = dt / (rc + dt);
    let lastOut = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      lastOut = lastOut + alpha * (white - lastOut);
      data[i] = Math.max(-1, Math.min(1, lastOut * 1.65));
    }
    this.noiseBuffer = buffer;
  }

  private setupAmbience(destination: AudioNode): void {
    if (!this.ctx || !this.noiseBuffer || this.started) return;
    this.started = true;
    const now = this.ctx.currentTime;

    // 1. Cold Hospital Ventilation Airflow + Duct Resonance
    this.ventGain = this.ctx.createGain();
    this.ventGain.gain.setValueAtTime(0.0, now);
    this.ventGain.connect(destination);

    // 1b. Outdoor Misty Pine Compound Wind Loop
    this.outdoorWindGain = this.ctx.createGain();
    this.outdoorWindGain.gain.setValueAtTime(0.0, now);
    this.outdoorWindGain.connect(destination);

    const windSource = this.ctx.createBufferSource();
    windSource.buffer = this.noiseBuffer;
    windSource.loop = true;
    const windBp = this.ctx.createBiquadFilter();
    windBp.type = 'bandpass';
    windBp.frequency.setValueAtTime(420, now);
    windBp.Q.setValueAtTime(1.85, now);
    const windLow = this.ctx.createBiquadFilter();
    windLow.type = 'lowpass';
    windLow.frequency.setValueAtTime(950, now);
    windSource.connect(windBp).connect(windLow).connect(this.outdoorWindGain);
    windSource.start(now);

    const airSource = this.ctx.createBufferSource();
    airSource.buffer = this.noiseBuffer;
    airSource.loop = true;

    const airBand = this.ctx.createBiquadFilter();
    airBand.type = 'bandpass';
    airBand.frequency.setValueAtTime(290, now);
    airBand.Q.setValueAtTime(0.95, now);

    const airLow = this.ctx.createBiquadFilter();
    airLow.type = 'lowpass';
    airLow.frequency.setValueAtTime(620, now);

    const airSubGain = this.ctx.createGain();
    airSubGain.gain.value = 0.6;
    airSource.connect(airBand).connect(airLow).connect(airSubGain).connect(this.ventGain);
    airSource.start(now);

    const ductOsc = this.ctx.createOscillator();
    ductOsc.type = 'sine';
    ductOsc.frequency.setValueAtTime(98, now);
    const ductGain = this.ctx.createGain();
    ductGain.gain.value = 0.12;
    ductOsc.connect(ductGain).connect(this.ventGain);
    ductOsc.start(now);

    // 2. Proximity VHS / Tape Interference Noise
    const staticSource = this.ctx.createBufferSource();
    staticSource.buffer = this.noiseBuffer;
    staticSource.loop = true;

    this.staticFilter = this.ctx.createBiquadFilter();
    this.staticFilter.type = 'bandpass';
    this.staticFilter.frequency.setValueAtTime(1900, now);
    this.staticFilter.Q.setValueAtTime(0.8, now);

    this.staticGain = this.ctx.createGain();
    this.staticGain.gain.setValueAtTime(0.0, now);

    staticSource.connect(this.staticFilter).connect(this.staticGain).connect(destination);
    staticSource.start(now);

    // 3. Eerie Dissonant Chase Drone
    this.droneGain = this.ctx.createGain();
    this.droneGain.gain.setValueAtTime(0.0, now);
    this.droneGain.connect(destination);

    const droneA = this.ctx.createOscillator();
    droneA.type = 'sawtooth';
    droneA.frequency.setValueAtTime(49.0, now);
    const droneB = this.ctx.createOscillator();
    droneB.type = 'sawtooth';
    droneB.frequency.setValueAtTime(51.91, now);

    const droneFilter = this.ctx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.value = 185;

    droneA.connect(droneFilter);
    droneB.connect(droneFilter);
    droneFilter.connect(this.droneGain);
    droneA.start(now);
    droneB.start(now);

    // 4. Continuous Sub-Bass Infrasound Dread Drone (32 Hz & 37 Hz beating at 5 Hz)
    this.infraGain = this.ctx.createGain();
    this.infraGain.gain.setValueAtTime(0.0, now);
    this.infraGain.connect(destination);

    this.infraOscA = this.ctx.createOscillator();
    this.infraOscA.type = 'sine';
    this.infraOscA.frequency.setValueAtTime(32.0, now);

    this.infraOscB = this.ctx.createOscillator();
    this.infraOscB.type = 'sine';
    this.infraOscB.frequency.setValueAtTime(37.2, now);

    const infraFilter = this.ctx.createBiquadFilter();
    infraFilter.type = 'lowpass';
    infraFilter.frequency.value = 65;

    this.infraOscA.connect(infraFilter);
    this.infraOscB.connect(infraFilter);
    infraFilter.connect(this.infraGain);
    this.infraOscA.start(now);
    this.infraOscB.start(now);

    // 5. Breath Gain Channel
    this.breathGain = this.ctx.createGain();
    this.breathGain.gain.setValueAtTime(0.24, now);
    this.breathGain.connect(destination);

    // 6. Haunting Menu Soundscape Drone (Minor Fifth + Hollow Choir-Like Pad)
    this.menuDroneGain = this.ctx.createGain();
    this.menuDroneGain.gain.setValueAtTime(0.0, now);
    this.menuDroneGain.connect(destination);

    const mFilter = this.ctx.createBiquadFilter();
    mFilter.type = 'lowpass';
    mFilter.frequency.setValueAtTime(220, now);
    mFilter.connect(this.menuDroneGain);

    [55.0, 82.41, 110.5].forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      osc.type = idx === 2 ? 'triangle' : 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      const subG = this.ctx.createGain();
      subG.gain.value = idx === 0 ? 0.38 : idx === 1 ? 0.24 : 0.14;
      osc.connect(subG).connect(mFilter);
      osc.start(now);
    });
  }

  /**
   * Sync Web Audio API AudioListener with the player's camera world transform.
   */
  public updateListener(
    px: number,
    py: number,
    pz: number,
    fx: number,
    fy: number,
    fz: number,
    ux: number,
    uy: number,
    uz: number
  ): void {
    this.listenerX = px;
    this.listenerY = py;
    this.listenerZ = pz;
    if (!this.ctx) return;

    const listener = this.ctx.listener;
    const now = this.ctx.currentTime;
    if (listener.positionX) {
      listener.positionX.setValueAtTime(px, now);
      listener.positionY.setValueAtTime(py, now);
      listener.positionZ.setValueAtTime(pz, now);
      listener.forwardX.setValueAtTime(fx, now);
      listener.forwardY.setValueAtTime(fy, now);
      listener.forwardZ.setValueAtTime(fz, now);
      listener.upX.setValueAtTime(ux, now);
      listener.upY.setValueAtTime(uy, now);
      listener.upZ.setValueAtTime(uz, now);
    } else if (typeof listener.setPosition === 'function') {
      listener.setPosition(px, py, pz);
      listener.setOrientation(fx, fy, fz, ux, uy, uz);
    }
  }

  public triggerDucking(depth = 0.34, holdSec = 0.75, releaseSec = 0.85): void {
    if (!this.ctx || !this.ambienceDuckGain) return;
    const now = this.ctx.currentTime;
    const clamped = Math.max(0.12, Math.min(0.95, depth));
    this.ambienceDuckGain.gain.cancelScheduledValues(now);
    this.ambienceDuckGain.gain.setValueAtTime(this.ambienceDuckGain.gain.value, now);
    this.ambienceDuckGain.gain.linearRampToValueAtTime(clamped, now + 0.045);
    this.ambienceDuckGain.gain.setValueAtTime(clamped, now + holdSec);
    this.ambienceDuckGain.gain.linearRampToValueAtTime(1.0, now + holdSec + releaseSec);
  }

  private createSpatialPanner(
    x: number,
    y: number,
    z: number,
    refDistance = 1.8,
    maxDistance = 28,
    rolloffFactor = 1.3,
    occluded = false
  ): AudioNode | null {
    if (!this.ctx || !this.compressor) return null;
    const panner = this.ctx.createPanner();
    panner.panningModel = 'HRTF';
    panner.distanceModel = 'inverse';
    panner.refDistance = refDistance;
    panner.maxDistance = maxDistance;
    panner.rolloffFactor = rolloffFactor;
    panner.coneInnerAngle = 360;
    panner.coneOuterAngle = 360;

    const now = this.ctx.currentTime;
    if (panner.positionX) {
      panner.positionX.setValueAtTime(x, now);
      panner.positionY.setValueAtTime(y, now);
      panner.positionZ.setValueAtTime(z, now);
    } else {
      panner.setPosition(x, y, z);
    }

    panner.connect(this.compressor);
    if (this.indoorReverbSendGain && this.indoorReverbEnabled) {
      panner.connect(this.indoorReverbSendGain);
    }

    if (occluded) {
      const muffle = this.ctx.createBiquadFilter();
      muffle.type = 'lowpass';
      muffle.frequency.setValueAtTime(540, now);
      muffle.Q.setValueAtTime(0.75, now);

      const atten = this.ctx.createGain();
      atten.gain.setValueAtTime(0.46, now);

      muffle.connect(atten).connect(panner);
      return muffle;
    }

    return panner;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.ctx && this.masterGain) {
      const target = muted ? 0 : this.inventoryMuffled ? 0.22 : 0.45;
      this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.04);
    }
  }

  public setInventoryMuffled(muffled: boolean): void {
    if (this.inventoryMuffled === muffled) return;
    this.inventoryMuffled = muffled;
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.muffleFilter) {
      this.muffleFilter.frequency.setTargetAtTime(muffled ? 320 : 20000, now, 0.08);
      this.muffleFilter.Q.setTargetAtTime(muffled ? 2.4 : 0.7, now, 0.08);
    }
    if (this.masterGain) {
      const target = this.muted ? 0 : muffled ? 0.22 : 0.45;
      this.masterGain.gain.setTargetAtTime(target, now, 0.08);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public updateAmbience(
    active: boolean,
    flickerFactor: number,
    proximityIntensity: number,
    chasing: boolean,
    exhausted: boolean,
    lowStamina: boolean,
    dreadSwell = 0,
    sanity = 100,
    chaseProximity = 0,
    isOutdoor = false
  ): void {
    if (!this.ctx || !this.ventGain || !this.staticGain || !this.droneGain || !this.infraGain) {
      return;
    }
    const now = this.ctx.currentTime;
    this.indoorReverbEnabled = !isOutdoor;
    if (this.indoorReverbSendGain) {
      this.indoorReverbSendGain.gain.setTargetAtTime(isOutdoor ? 0.03 : 0.24, now, 0.25);
    }

    if (!active) {
      this.ventGain.gain.setTargetAtTime(0, now, 0.08);
      if (this.outdoorWindGain) this.outdoorWindGain.gain.setTargetAtTime(0, now, 0.08);
      this.staticGain.gain.setTargetAtTime(0, now, 0.08);
      this.droneGain.gain.setTargetAtTime(0, now, 0.08);
      this.infraGain.gain.setTargetAtTime(0, now, 0.12);
      return;
    }

    if (this.menuDroneGain) {
      this.menuDroneGain.gain.setTargetAtTime(0, now, 0.18);
    }

    // Crossfade indoor cold hospital ventilation vs. open misty pine courtyard wind
    const targetVent = isOutdoor
      ? 0.008
      : chasing
        ? 0.015
        : 0.055 + (1 - flickerFactor) * 0.015;
    this.ventGain.gain.setTargetAtTime(targetVent, now, 0.18);
    if (this.outdoorWindGain) {
      const targetWind = isOutdoor ? (chasing ? 0.025 : 0.065 + Math.sin(now * 0.4) * 0.012) : 0.004;
      this.outdoorWindGain.gain.setTargetAtTime(targetWind, now, 0.25);
    }

    // Subtle VHS / tape interference as Entity or dread intensifies
    const sanityFactor = Math.max(0, 1 - sanity / 100);
    const targetStatic =
      Math.pow(proximityIntensity, 1.45) * (chasing ? 0.16 : 0.065) +
      sanityFactor * 0.022;
    this.staticGain.gain.setTargetAtTime(targetStatic, now, 0.08);
    if (this.staticFilter) {
      this.staticFilter.frequency.setTargetAtTime(1400 + proximityIntensity * 2200, now, 0.1);
    }

    // Dissonant chase drone
    const targetDrone = chasing
      ? 0.16 + proximityIntensity * 0.18
      : proximityIntensity * 0.065;
    this.droneGain.gain.setTargetAtTime(targetDrone, now, 0.12);

    // Continuous barely-audible Sub-Bass Infrasound Drone (32–42 Hz) swelling before scares
    const targetInfra = Math.min(
      0.28,
      0.03 + dreadSwell * 0.16 + proximityIntensity * 0.14 + sanityFactor * 0.06
    );
    this.infraGain.gain.setTargetAtTime(targetInfra, now, 0.25);
    if (this.infraOscA && this.infraOscB) {
      this.infraOscA.frequency.setTargetAtTime(31.5 + dreadSwell * 5.0, now, 0.3);
      this.infraOscB.frequency.setTargetAtTime(36.8 + dreadSwell * 6.5, now, 0.3);
    }

    // Layered Chase Heartbeat & Industrial Horror Percussion
    if (chasing) {
      const chaseBpm = Math.min(185, 140 + chaseProximity * 45);
      if (now >= this.nextChaseHeartTime) {
        this.playChaseHeartbeat(chaseProximity);
        this.nextChaseHeartTime = now + 60 / chaseBpm;
      }
      if (now >= this.nextChasePercTime) {
        this.playChasePercussion(chaseProximity);
        this.nextChasePercTime = now + 30 / chaseBpm;
      }
    }

    // 3D Spatial Water Drip Echoes from surrounding pipes (suppressed during chase)
    if (!chasing && now >= this.nextDripTime) {
      const ang = Math.random() * Math.PI * 2;
      const r = 4 + Math.random() * 10;
      this.playWaterDrip(
        this.listenerX + Math.cos(ang) * r,
        3.1,
        this.listenerZ + Math.sin(ang) * r
      );
      this.nextDripTime = now + 2.3 + Math.random() * 3.6;
    }

    // 3D Spatial Far-Off Metallic Pipe Clank (suppressed during chase)
    if (!chasing && now >= this.nextClankTime) {
      const ang = Math.random() * Math.PI * 2;
      const r = 9 + Math.random() * 12;
      this.playDistantMetalClank(
        this.listenerX + Math.cos(ang) * r,
        2.4,
        this.listenerZ + Math.sin(ang) * r
      );
      this.nextClankTime = now + 9.0 + Math.random() * 10.5;
    }

    // Spectral 3D whispered echoes when sanity drops or hiding in the dark
    if ((sanity < 68 || dreadSwell > 0.35) && now >= this.nextWhisperTime) {
      const ang = Math.random() * Math.PI * 2;
      const r = 2.6 + Math.random() * 5.5;
      this.playWhisperEcho(
        this.listenerX + Math.cos(ang) * r,
        this.listenerY + (Math.random() - 0.5) * 0.5,
        this.listenerZ + Math.sin(ang) * r,
        Math.min(1, 0.35 + sanityFactor * 0.65 + dreadSwell * 0.4)
      );
      this.nextWhisperTime = now + 4.8 + Math.random() * 5.5;
    }

    // Heart-monitor / ECG proximity beep
    if (proximityIntensity > 0.08 && now >= this.nextMonitorBeepTime) {
      this.playMonitorBeep(proximityIntensity, chasing);
      const bpm = chasing ? 132 + proximityIntensity * 62 : 54 + proximityIntensity * 88;
      this.nextMonitorBeepTime = now + 60 / bpm;
    }

    // Heavy breathing when exhausted or stamina critically low
    if ((exhausted || lowStamina) && now >= this.nextBreathTime) {
      this.playBreath(exhausted ? 0.28 : 0.14);
      this.nextBreathTime = now + (exhausted ? 0.78 : 1.05);
    }
  }

  public updateMenuAmbience(active: boolean): void {
    if (!this.ctx || !this.menuDroneGain || !this.ventGain || !this.infraGain) return;
    const now = this.ctx.currentTime;

    if (!active) {
      this.menuDroneGain.gain.setTargetAtTime(0, now, 0.18);
      return;
    }

    this.menuDroneGain.gain.setTargetAtTime(0.08, now, 0.65);
    this.ventGain.gain.setTargetAtTime(0.036, now, 0.45);
    this.infraGain.gain.setTargetAtTime(0.032, now, 0.55);

    // Faint distant hospital ECG pulse on the menu
    if (now >= this.nextMenuEcgTime) {
      this.playMenuHeartPulse();
      this.nextMenuEcgTime = now + 1.38;
    }

    // Intermittent distant hospital PA static crackle
    if (now >= this.nextMenuPaStaticTime) {
      this.playDistantPaStatic();
      this.nextMenuPaStaticTime = now + 5.5 + Math.random() * 6.5;
    }
  }

  private playMenuHeartPulse(): void {
    if (!this.ctx || !this.compressor) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(988, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.028, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.095);
    osc.connect(gain).connect(this.compressor);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  private playDistantPaStatic(): void {
    if (!this.ctx || !this.noiseBuffer || !this.compressor) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1650 + Math.random() * 600, now);
    bp.Q.value = 3.2;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.045, now + 0.06);
    g.gain.setValueAtTime(0.032, now + 0.34);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.72);

    src.connect(bp).connect(g).connect(this.compressor);
    src.start(now, Math.random() * 0.6, 0.75);
  }

  public playUiHover(): void {
    if (!this.ctx || !this.compressor || this.muted) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(740, now);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.028);

    gain.gain.setValueAtTime(0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.032);

    osc.connect(gain).connect(this.compressor);
    osc.start(now);
    osc.stop(now + 0.038);
  }

  public playUiSelect(heavy = false): void {
    if (!this.ctx || !this.compressor || this.muted) return;
    const now = this.ctx.currentTime;

    // Metallic relay click + deep cold thud
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(heavy ? 135 : 220, now);
    osc.frequency.exponentialRampToValueAtTime(heavy ? 38 : 74, now + (heavy ? 0.24 : 0.1));

    gain.gain.setValueAtTime(heavy ? 0.22 : 0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.28 : 0.12));

    osc.connect(gain).connect(this.compressor);
    osc.start(now);
    osc.stop(now + (heavy ? 0.3 : 0.14));

    const tick = this.ctx.createOscillator();
    const tGain = this.ctx.createGain();
    tick.type = 'square';
    tick.frequency.setValueAtTime(1280, now);
    tick.frequency.exponentialRampToValueAtTime(420, now + 0.025);
    tGain.gain.setValueAtTime(0.06, now);
    tGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.03);
    tick.connect(tGain).connect(this.compressor);
    tick.start(now);
    tick.stop(now + 0.035);
  }

  public playStudioIntro(unlockIfNeeded = false): void {
    if (this.studioIntroPlayed || this.muted) return;
    if (unlockIfNeeded) {
      this.unlock();
    }
    if (!this.ctx || !this.compressor) return;
    if (!unlockIfNeeded && this.ctx.state !== 'running') return;

    this.studioIntroPlayed = true;
    const now = this.ctx.currentTime;

    // 1. Deep 42Hz sub-bass dread drone swelling through the linger beat
    const subOsc = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(42, now);
    subOsc.frequency.linearRampToValueAtTime(40.5, now + 4.4);

    subGain.gain.setValueAtTime(0.001, now);
    subGain.gain.linearRampToValueAtTime(0.38, now + 0.85);
    subGain.gain.setValueAtTime(0.36, now + 3.1);
    subGain.gain.exponentialRampToValueAtTime(0.0008, now + 4.65);

    subOsc.connect(subGain).connect(this.compressor);
    subOsc.start(now);
    subOsc.stop(now + 4.7);

    // 84Hz octave warmth so the 42Hz drone translates cleanly on small laptop/phone speakers
    const warmOsc = this.ctx.createOscillator();
    const warmFilter = this.ctx.createBiquadFilter();
    const warmGain = this.ctx.createGain();
    warmOsc.type = 'triangle';
    warmOsc.frequency.setValueAtTime(84, now);
    warmOsc.frequency.linearRampToValueAtTime(81, now + 4.2);
    warmFilter.type = 'lowpass';
    warmFilter.frequency.setValueAtTime(160, now);

    warmGain.gain.setValueAtTime(0.001, now);
    warmGain.gain.linearRampToValueAtTime(0.095, now + 0.9);
    warmGain.gain.exponentialRampToValueAtTime(0.0008, now + 4.4);

    warmOsc.connect(warmFilter).connect(warmGain).connect(this.compressor);
    warmOsc.start(now);
    warmOsc.stop(now + 4.5);

    // 2. Faint overhead electrical fluorescent buzz (60Hz fundamental + 120Hz/180Hz ballast harmonics)
    const buzzGain = this.ctx.createGain();
    buzzGain.gain.setValueAtTime(0.0005, now);
    buzzGain.gain.linearRampToValueAtTime(0.036, now + 0.45);
    buzzGain.gain.setValueAtTime(0.034, now + 3.2);
    buzzGain.gain.exponentialRampToValueAtTime(0.0004, now + 4.5);

    const buzzFilter = this.ctx.createBiquadFilter();
    buzzFilter.type = 'bandpass';
    buzzFilter.frequency.setValueAtTime(240, now);
    buzzFilter.Q.setValueAtTime(1.4, now);
    buzzFilter.connect(buzzGain).connect(this.compressor);

    [60, 120, 180, 300].forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'sawtooth' : 'square';
      osc.frequency.setValueAtTime(freq, now);
      const g = this.ctx.createGain();
      g.gain.value = idx === 0 ? 0.35 : idx === 1 ? 0.4 : 0.16;
      osc.connect(g).connect(buzzFilter);
      osc.start(now);
      osc.stop(now + 4.6);
    });

    // Subtle fluorescent tube starter pings synced to the initial flicker
    [0.06, 0.46, 0.72].forEach((offset, idx) => {
      if (!this.ctx || !this.compressor) return;
      const ping = this.ctx.createOscillator();
      const pg = this.ctx.createGain();
      ping.type = 'sine';
      ping.frequency.setValueAtTime(1320 + idx * 140, now + offset);
      pg.gain.setValueAtTime(0.0005, now + offset);
      pg.gain.linearRampToValueAtTime(0.018, now + offset + 0.015);
      pg.gain.exponentialRampToValueAtTime(0.0004, now + offset + 0.18);
      ping.connect(pg).connect(this.compressor);
      ping.start(now + offset);
      ping.stop(now + offset + 0.2);
    });

    if (this.noiseBuffer) {
      const air = this.ctx.createBufferSource();
      air.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2200, now);
      bp.Q.setValueAtTime(2.8, now);

      const aGain = this.ctx.createGain();
      aGain.gain.setValueAtTime(0.0005, now);
      aGain.gain.linearRampToValueAtTime(0.018, now + 0.35);
      aGain.gain.exponentialRampToValueAtTime(0.0004, now + 4.2);

      air.connect(bp).connect(aGain).connect(this.compressor);
      air.start(now, 0, 4.3);
    }
  }

  public playWaterDrip(x: number, y: number, z: number): void {
    if (!this.ctx) return;
    const panner = this.createSpatialPanner(x, y, z, 2.2, 24, 1.15);
    if (!panner) return;
    const now = this.ctx.currentTime;

    const triggerDrop = (offset: number, vol: number) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const base = 760 + Math.random() * 340;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base, now + offset);
      osc.frequency.exponentialRampToValueAtTime(base * 1.98, now + offset + 0.048);

      gain.gain.setValueAtTime(0.001, now + offset);
      gain.gain.linearRampToValueAtTime(vol, now + offset + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.095);

      osc.connect(gain).connect(panner);
      osc.start(now + offset);
      osc.stop(now + offset + 0.11);
    };

    const baseVol = 0.08 + Math.random() * 0.05;
    triggerDrop(0, baseVol);
    triggerDrop(0.19, baseVol * 0.36);
  }

  public playDistantMetalClank(x: number, y: number, z: number): void {
    if (!this.ctx) return;
    const panner = this.createSpatialPanner(x, y, z, 3.0, 34, 1.0);
    if (!panner) return;
    const now = this.ctx.currentTime;
    const partials = [184, 309, 521];
    const baseVol = 0.065 + Math.random() * 0.04;

    partials.forEach((freq, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = i === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq + (Math.random() - 0.5) * 14, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(baseVol / (i + 1), now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 1.45 - i * 0.25);

      osc.connect(gain).connect(panner);
      osc.start(now);
      osc.stop(now + 1.5);
    });
  }

  public playLockerSlam(x: number, y: number, z: number): void {
    if (!this.ctx || !this.noiseBuffer) return;
    const panner = this.createSpatialPanner(x, y, z, 2.2, 28, 1.15);
    if (!panner) return;
    const now = this.ctx.currentTime;

    // 1. Hollow metal cabinet impact resonance
    const impactFreqs = [92, 168, 287];
    impactFreqs.forEach((f, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 0.72, now + 0.35);

      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.28 / (idx + 1), now + 0.006);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.65 - idx * 0.14);
      osc.connect(g).connect(panner);
      osc.start(now);
      osc.stop(now + 0.7);
    });

    // 2. Sharp metallic slam transient + latch rattle
    const slamNoise = this.ctx.createBufferSource();
    slamNoise.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1100, now);
    bp.Q.value = 1.3;
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.32, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    slamNoise.connect(bp).connect(nGain).connect(panner);
    slamNoise.start(now, 0, 0.2);
  }

  public playChairScrape(x: number, y: number, z: number): void {
    if (!this.ctx || !this.noiseBuffer) return;
    const panner = this.createSpatialPanner(x, y, z, 2.0, 26, 1.2);
    if (!panner) return;
    const now = this.ctx.currentTime;

    // Squealing rubber/chrome leg friction on hospital linoleum
    const squeal = this.ctx.createOscillator();
    squeal.type = 'sawtooth';
    squeal.frequency.setValueAtTime(340, now);
    squeal.frequency.linearRampToValueAtTime(490, now + 0.18);
    squeal.frequency.linearRampToValueAtTime(280, now + 0.44);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(620, now);
    filter.Q.value = 3.6;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);

    squeal.connect(filter).connect(gain).connect(panner);
    squeal.start(now);
    squeal.stop(now + 0.5);

    const grit = this.ctx.createBufferSource();
    grit.buffer = this.noiseBuffer;
    const gritFilter = this.ctx.createBiquadFilter();
    gritFilter.type = 'bandpass';
    gritFilter.frequency.value = 880;
    gritFilter.Q.value = 2.0;
    const gGain = this.ctx.createGain();
    gGain.gain.setValueAtTime(0.11, now);
    gGain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    grit.connect(gritFilter).connect(gGain).connect(panner);
    grit.start(now, Math.random() * 0.5, 0.45);
  }

  public playLightPop(x: number, y: number, z: number): void {
    if (!this.ctx || !this.noiseBuffer) return;
    const panner = this.createSpatialPanner(x, y, z, 2.4, 28, 1.1);
    if (!panner) return;
    const now = this.ctx.currentTime;

    // Electrical ballast snap + glass filament pop
    const snap = this.ctx.createBufferSource();
    snap.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1850;
    const sGain = this.ctx.createGain();
    sGain.gain.setValueAtTime(0.32, now);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    snap.connect(hp).connect(sGain).connect(panner);
    snap.start(now, 0, 0.11);

    const buzz = this.ctx.createOscillator();
    buzz.type = 'sawtooth';
    buzz.frequency.setValueAtTime(120, now);
    buzz.frequency.exponentialRampToValueAtTime(52, now + 0.16);
    const bGain = this.ctx.createGain();
    bGain.gain.setValueAtTime(0.14, now);
    bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    buzz.connect(bGain).connect(panner);
    buzz.start(now);
    buzz.stop(now + 0.2);
  }

  public playPhantomSting(x: number, y: number, z: number): void {
    if (!this.ctx || !this.compressor) return;
    const panner = this.createSpatialPanner(x, y, z, 2.5, 32, 0.9);
    if (!panner) return;
    const now = this.ctx.currentTime;

    // Sharp theatrical metallic sting + eerie decaying shimmer
    const freqs = [220, 311.13, 622.25, 1185];
    freqs.forEach((f, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 0.94, now + 1.1);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.22 / (idx + 1), now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 1.25);

      osc.connect(g).connect(panner);
      osc.start(now);
      osc.stop(now + 1.3);
    });

    // Sub-bass thud straight to compressor
    const sub = this.ctx.createOscillator();
    const subG = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(74, now);
    sub.frequency.exponentialRampToValueAtTime(28, now + 0.55);
    subG.gain.setValueAtTime(0.45, now);
    subG.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
    sub.connect(subG).connect(this.compressor);
    sub.start(now);
    sub.stop(now + 0.7);
  }

  public playWhisperEcho(x: number, y: number, z: number, intensity: number): void {
    if (!this.ctx || !this.noiseBuffer) return;
    const panner = this.createSpatialPanner(x, y, z, 1.5, 16, 1.35);
    if (!panner) return;
    const now = this.ctx.currentTime;

    const triggerSyllable = (offset: number, formantHz: number, dur: number, vol: number) => {
      if (!this.ctx || !this.noiseBuffer) return;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const formant = this.ctx.createBiquadFilter();
      formant.type = 'bandpass';
      formant.frequency.setValueAtTime(formantHz, now + offset);
      formant.frequency.linearRampToValueAtTime(formantHz * 0.78, now + offset + dur);
      formant.Q.value = 4.8;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, now + offset);
      gain.gain.linearRampToValueAtTime(vol, now + offset + dur * 0.28);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + dur);

      src.connect(formant).connect(gain).connect(panner);
      src.start(now + offset, Math.random() * 0.8, dur + 0.04);
    };

    const vol = 0.085 * Math.max(0.25, Math.min(1, intensity));
    triggerSyllable(0, 1250 + Math.random() * 450, 0.34, vol);
    triggerSyllable(0.22, 920 + Math.random() * 350, 0.42, vol * 0.68);
    triggerSyllable(0.54, 1120 + Math.random() * 300, 0.38, vol * 0.35);
  }

  private playMonitorBeep(intensity: number, chasing: boolean): void {
    if (!this.ctx || !this.compressor) return;
    const now = this.ctx.currentTime;
    const vol = Math.min(0.18, 0.035 + intensity * 0.14);

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(chasing ? 1174.66 : 1046.5, now);

    const dur = chasing ? 0.13 : 0.085;
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.008);
    gain.gain.setValueAtTime(vol, now + dur * 0.65);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    osc.connect(gain).connect(this.compressor);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  public playEntityDrag(x: number, y: number, z: number, distance: number): void {
    if (!this.ctx || !this.noiseBuffer) return;
    if (distance > 22) return;
    const panner = this.createSpatialPanner(x, y, z, 2.0, 22, 1.3);
    if (!panner) return;
    const now = this.ctx.currentTime;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(420, now);
    filter.frequency.linearRampToValueAtTime(240, now + 0.24);
    filter.Q.value = 1.4;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    src.connect(filter).connect(gain).connect(panner);
    src.start(now, Math.random() * 0.5, 0.3);
  }

  private playBreath(volume: number): void {
    if (!this.ctx || !this.noiseBuffer || !this.breathGain) return;
    const now = this.ctx.currentTime;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(520, now);
    filter.frequency.linearRampToValueAtTime(340, now + 0.45);
    filter.Q.value = 1.6;

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(volume, now + 0.12);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.55);

    src.connect(filter).connect(env).connect(this.breathGain);
    src.start(now);
    src.stop(now + 0.6);
  }

  private playChaseHeartbeat(intensity: number): void {
    if (!this.ctx || !this.compressor) return;
    const now = this.ctx.currentTime;
    const vol = Math.min(0.85, 0.38 + intensity * 0.45);

    // S1 (lub)
    const osc1 = this.ctx.createOscillator();
    const g1 = this.ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(54, now);
    osc1.frequency.exponentialRampToValueAtTime(36, now + 0.08);

    g1.gain.setValueAtTime(0.001, now);
    g1.gain.linearRampToValueAtTime(vol, now + 0.012);
    g1.gain.exponentialRampToValueAtTime(0.001, now + 0.095);

    osc1.connect(g1).connect(this.compressor);
    osc1.start(now);
    osc1.stop(now + 0.11);

    // S2 (dub) ~0.13s later
    const t2 = now + 0.13;
    const osc2 = this.ctx.createOscillator();
    const g2 = this.ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(64, t2);
    osc2.frequency.exponentialRampToValueAtTime(44, t2 + 0.07);

    g2.gain.setValueAtTime(0.001, t2);
    g2.gain.linearRampToValueAtTime(vol * 0.72, t2 + 0.01);
    g2.gain.exponentialRampToValueAtTime(0.001, t2 + 0.085);

    osc2.connect(g2).connect(this.compressor);
    osc2.start(t2);
    osc2.stop(t2 + 0.1);
  }

  private playChasePercussion(intensity: number): void {
    if (!this.ctx || !this.compressor) return;
    const now = this.ctx.currentTime;
    this.chasePercStep = (this.chasePercStep + 1) % 4;

    if (this.chasePercStep === 0 || this.chasePercStep === 2) {
      // Low industrial thud
      const thud = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      thud.type = 'triangle';
      thud.frequency.setValueAtTime(78, now);
      thud.frequency.exponentialRampToValueAtTime(30, now + 0.12);
      g.gain.setValueAtTime(0.24 * (0.5 + intensity * 0.5), now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      thud.connect(g).connect(this.compressor);
      thud.start(now);
      thud.stop(now + 0.16);
    } else {
      // Metallic industrial clank
      if (!this.noiseBuffer) return;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1600;
      bp.Q.value = 3.5;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.18 * (0.5 + intensity * 0.5), now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      src.connect(bp).connect(g).connect(this.compressor);
      src.start(now, 0, 0.1);
    }
  }

  public playAggroSting(killerKind: 'eel' | 'centipede' | 'shark'): void {
    if (!this.ctx || !this.compressor) return;
    this.triggerDucking(0.28, 0.7, 0.9);
    const now = this.ctx.currentTime;

    // 1. Dissonant Horror Violin / Insectoid Screech (detuned cluster of 3 high-pitch saws)
    const screechCluster =
      killerKind === 'centipede'
        ? [1320, 1465, 1980]
        : killerKind === 'shark'
          ? [740, 815, 1085]
          : [980, 1040, 1310];
    screechCluster.forEach((freq, idx) => {
      if (!this.ctx || !this.compressor) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.linearRampToValueAtTime(freq * 1.15, now + 0.08);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.45, now + 0.85);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(2400 + idx * 300, now);
      filter.Q.value = 3.6;

      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.24, now + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.82);

      osc.connect(filter).connect(g).connect(this.compressor);
      osc.start(now);
      osc.stop(now + 0.85);
    });

    // 2. Heavy Sub-Bass Impact Boom (chest-thump sub transient from 85 Hz down to 22 Hz)
    const sub = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(85, now);
    sub.frequency.exponentialRampToValueAtTime(22, now + 0.95);

    subGain.gain.setValueAtTime(0.85, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 1.15);

    sub.connect(subGain).connect(this.compressor);
    sub.start(now);
    sub.stop(now + 1.2);
  }

  public playMonsterBurstLunge(
    killerKind: 'eel' | 'centipede' | 'shark',
    x: number,
    y: number,
    z: number,
    occluded = false
  ): void {
    if (!this.ctx || !this.compressor) return;
    this.triggerDucking(0.45, 0.45, 0.7);
    const panner = this.createSpatialPanner(x, y, z, 2.5, 28, 1.1, occluded);
    if (!panner) return;
    const now = this.ctx.currentTime;

    if (killerKind === 'centipede') {
      // Violent insectoid shriek + frenzied chitin mandible snap
      this.playCentipedeShriek(x, y, z, occluded);
      this.playCentipedeChitter(x, y, z, 4, occluded, true);
    } else if (killerKind === 'shark') {
      // Guttural crimson-jawed shark lunge roar
      const roar = this.ctx.createOscillator();
      const roarGain = this.ctx.createGain();
      roar.type = 'sawtooth';
      roar.frequency.setValueAtTime(145, now);
      roar.frequency.exponentialRampToValueAtTime(52, now + 0.68);
      roarGain.gain.setValueAtTime(0.45, now);
      roarGain.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
      roar.connect(roarGain).connect(panner);
      roar.start(now);
      roar.stop(now + 0.75);
    } else {
      // Rapid wet throat hiss & serpentine lunge whoosh
      if (this.noiseBuffer) {
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(2200, now);
        bp.frequency.exponentialRampToValueAtTime(450, now + 0.65);
        bp.Q.value = 2.4;

        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.55, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
        src.connect(bp).connect(g).connect(panner);
        src.start(now, 0, 0.72);
      }
    }
  }

  public playPropImpact(x: number, y: number, z: number, metallic: boolean): void {
    if (!this.ctx || !this.noiseBuffer) return;
    const panner = this.createSpatialPanner(x, y, z, 3.2, 32, 1.1);
    if (!panner) return;
    const now = this.ctx.currentTime;

    // 1. Heavy low impact thud
    const thump = this.ctx.createOscillator();
    const thumpGain = this.ctx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(140, now);
    thump.frequency.exponentialRampToValueAtTime(38, now + 0.22);
    thumpGain.gain.setValueAtTime(0.68, now);
    thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    thump.connect(thumpGain).connect(panner);
    thump.start(now);
    thump.stop(now + 0.3);

    // 2. Metallic clatter burst
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = metallic ? 1750 : 920;
    bp.Q.value = 2.0;

    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.52, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    noise.connect(bp).connect(nGain).connect(panner);
    noise.start(now, Math.random() * 0.3, 0.45);

    // 3. Metallic pipe / frame ringing
    if (metallic) {
      [640, 1120, 1850].forEach((freq, idx) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq + Math.random() * 80, now + idx * 0.02);
        g.gain.setValueAtTime(0.18, now + idx * 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.02 + 0.38);
        osc.connect(g).connect(panner);
        osc.start(now + idx * 0.02);
        osc.stop(now + idx * 0.02 + 0.4);
      });
    }
  }

  public playEelWallSlam(x: number, y: number, z: number): void {
    if (!this.ctx || !this.noiseBuffer) return;
    const panner = this.createSpatialPanner(x, y, z, 3.5, 30, 1.2);
    if (!panner) return;
    const now = this.ctx.currentTime;

    const sub = this.ctx.createOscillator();
    const sG = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(95, now);
    sub.frequency.exponentialRampToValueAtTime(32, now + 0.28);
    sG.gain.setValueAtTime(0.72, now);
    sG.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    sub.connect(sG).connect(panner);
    sub.start(now);
    sub.stop(now + 0.35);

    const wet = this.ctx.createBufferSource();
    wet.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(420, now);
    bp.Q.value = 1.2;
    const wG = this.ctx.createGain();
    wG.gain.setValueAtTime(0.48, now);
    wG.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    wet.connect(bp).connect(wG).connect(panner);
    wet.start(now, 0, 0.28);
  }

  public playFootstep(sprinting: boolean, crouching = false, inWater = false): void {
    if (!this.ctx || !this.noiseBuffer || !this.compressor) return;
    const now = this.ctx.currentTime;
    const crouchScale = crouching ? 0.35 : 1.0;

    const thump = this.ctx.createOscillator();
    const thumpGain = this.ctx.createGain();
    thump.type = 'sine';
    const baseFreq = sprinting ? 132 : 108;
    thump.frequency.setValueAtTime(baseFreq + Math.random() * 18, now);
    thump.frequency.exponentialRampToValueAtTime(42, now + 0.065);

    thumpGain.gain.setValueAtTime((sprinting ? 0.07 : 0.04) * crouchScale, now);
    thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

    thump.connect(thumpGain).connect(this.compressor);
    thump.start(now);
    thump.stop(now + 0.09);

    const scuff = this.ctx.createBufferSource();
    scuff.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = inWater ? (sprinting ? 1750 : 1220) : sprinting ? 1350 : 960;
    filter.Q.value = inWater ? 0.85 : 1.2;
    const scuffGain = this.ctx.createGain();
    const waterScale = inWater ? (sprinting ? 2.1 : 1.35) : 1.0;
    scuffGain.gain.setValueAtTime((sprinting ? 0.032 : 0.016) * crouchScale * waterScale, now);
    scuffGain.gain.exponentialRampToValueAtTime(0.001, now + (inWater ? 0.16 : 0.07));

    scuff.connect(filter).connect(scuffGain).connect(this.compressor);
    if (this.indoorReverbSendGain && this.indoorReverbEnabled) {
      scuffGain.connect(this.indoorReverbSendGain);
    }
    scuff.start(now, Math.random() * 0.8, inWater ? 0.18 : 0.08);
  }

  public playFlashlightClick(on: boolean): void {
    if (!this.ctx || !this.compressor) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(on ? 1550 : 1120, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.03);

    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);

    osc.connect(gain).connect(this.compressor);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  public playFusePickup(count: number, total: number): void {
    if (!this.ctx || !this.compressor) return;
    const now = this.ctx.currentTime;

    const freqs = [880 + count * 40, 1318.5 + count * 50];
    freqs.forEach((f, idx) => {
      if (!this.ctx || !this.compressor) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.075);
      gain.gain.setValueAtTime(0.13, now + idx * 0.075);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.075 + 0.22);
      osc.connect(gain).connect(this.compressor);
      osc.start(now + idx * 0.075);
      osc.stop(now + idx * 0.075 + 0.25);
    });

    if (count >= total) {
      this.playExitUnlocked();
    }
  }

  public playExitUnlocked(): void {
    if (!this.ctx || !this.compressor) return;
    const now = this.ctx.currentTime + 0.18;
    const notes = [523.25, 659.25];
    notes.forEach((freq, idx) => {
      if (!this.ctx || !this.compressor) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.22);
      gain.gain.setValueAtTime(0.16, now + idx * 0.22);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.22 + 1.1);
      osc.connect(gain).connect(this.compressor);
      osc.start(now + idx * 0.22);
      osc.stop(now + idx * 0.22 + 1.15);
    });
  }

  public silenceForJumpscare(): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const channels = [
      this.ventGain,
      this.staticGain,
      this.droneGain,
      this.infraGain,
      this.breathGain,
    ];
    for (const ch of channels) {
      if (ch) {
        ch.gain.cancelScheduledValues(now);
        ch.gain.setValueAtTime(0, now);
      }
    }
  }

  public playEelSlither(
    x: number,
    y: number,
    z: number,
    distance: number,
    occluded = false
  ): void {
    if (!this.ctx || !this.noiseBuffer || distance > 24) return;
    const panner = this.createSpatialPanner(x, y, z, 2.4, 24, 1.2, occluded);
    if (!panner) return;
    const now = this.ctx.currentTime;

    // 1. Heavy wet serpentine drag + tile friction
    const squelch = this.ctx.createBufferSource();
    squelch.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(340, now);
    bp.frequency.linearRampToValueAtTime(620, now + 0.14);
    bp.frequency.linearRampToValueAtTime(210, now + 0.34);
    bp.Q.value = 2.4;

    const sGain = this.ctx.createGain();
    sGain.gain.setValueAtTime(0.001, now);
    sGain.gain.linearRampToValueAtTime(0.24, now + 0.06);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);

    squelch.connect(bp).connect(sGain).connect(panner);
    squelch.start(now, Math.random() * 0.6, 0.38);

    // 2. Massive sub-bass body weight tremor
    const sub = this.ctx.createOscillator();
    const subG = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(58, now);
    sub.frequency.exponentialRampToValueAtTime(32, now + 0.28);
    subG.gain.setValueAtTime(0.18, now);
    subG.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    sub.connect(subG).connect(panner);
    sub.start(now);
    sub.stop(now + 0.32);
  }

  public playEelVocal(
    x: number,
    y: number,
    z: number,
    intensity = 0.7,
    occluded = false
  ): void {
    if (!this.ctx || !this.noiseBuffer) return;
    const panner = this.createSpatialPanner(x, y, z, 2.2, 26, 1.15, occluded);
    if (!panner) return;
    const now = this.ctx.currentTime;

    // Wet breathless human throat rattle
    const rasp = this.ctx.createBufferSource();
    rasp.buffer = this.noiseBuffer;
    const formant = this.ctx.createBiquadFilter();
    formant.type = 'bandpass';
    formant.frequency.setValueAtTime(580, now);
    formant.frequency.linearRampToValueAtTime(940, now + 0.22);
    formant.frequency.linearRampToValueAtTime(420, now + 0.56);
    formant.Q.value = 4.2;

    const rGain = this.ctx.createGain();
    rGain.gain.setValueAtTime(0.001, now);
    rGain.gain.linearRampToValueAtTime(0.22 * intensity, now + 0.08);
    rGain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);

    rasp.connect(formant).connect(rGain).connect(panner);
    rasp.start(now, Math.random() * 0.5, 0.62);

    const cord = this.ctx.createOscillator();
    cord.type = 'sawtooth';
    cord.frequency.setValueAtTime(118, now);
    cord.frequency.linearRampToValueAtTime(165, now + 0.2);
    cord.frequency.exponentialRampToValueAtTime(76, now + 0.58);

    const cordFilter = this.ctx.createBiquadFilter();
    cordFilter.type = 'lowpass';
    cordFilter.frequency.value = 460;

    const cGain = this.ctx.createGain();
    cGain.gain.setValueAtTime(0.001, now);
    cGain.gain.linearRampToValueAtTime(0.14 * intensity, now + 0.06);
    cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);

    cord.connect(cordFilter).connect(cGain).connect(panner);
    cord.start(now);
    cord.stop(now + 0.6);
  }

  /**
   * Spatialized 3D tiny chitin claw taps scuttling rapidly across hospital tiles/walls/ceiling.
   */
  public playCentipedeSkitter(
    x: number,
    y: number,
    z: number,
    distance: number,
    occluded = false,
    fast = false
  ): void {
    if (!this.ctx || !this.noiseBuffer || distance > 25) return;
    const panner = this.createSpatialPanner(x, y, z, 2.0, 25, 1.2, occluded);
    if (!panner) return;
    const now = this.ctx.currentTime;
    const tapCount = fast ? 6 : 4;
    const tapSpacing = fast ? 0.028 : 0.044;

    for (let i = 0; i < tapCount; i++) {
      const t = now + i * tapSpacing + Math.random() * 0.012;
      const tap = this.ctx.createBufferSource();
      tap.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2400 + Math.random() * 1400, t);
      bp.Q.value = 3.2;

      const g = this.ctx.createGain();
      const peak = (fast ? 0.22 : 0.14) * (0.75 + Math.random() * 0.45);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(peak, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.032);

      tap.connect(bp).connect(g).connect(panner);
      tap.start(t, Math.random() * 0.4, 0.036);
    }
  }

  /**
   * Rapid, hair-raising clicking/chittering mandible sound (3D HRTF PannerNode).
   */
  public playCentipedeChitter(
    x: number,
    y: number,
    z: number,
    distance: number,
    occluded = false,
    intense = false
  ): void {
    if (!this.ctx || !this.noiseBuffer || distance > 26) return;
    const panner = this.createSpatialPanner(x, y, z, 2.2, 26, 1.15, occluded);
    if (!panner) return;
    const now = this.ctx.currentTime;
    const clicks = intense ? 6 : 4;
    const stride = intense ? 0.034 : 0.056;

    for (let i = 0; i < clicks; i++) {
      const t = now + i * stride + Math.random() * 0.01;
      const osc = this.ctx.createOscillator();
      const bp = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      const baseF = 1650 + Math.random() * 1150;
      osc.frequency.setValueAtTime(baseF, t);
      osc.frequency.exponentialRampToValueAtTime(baseF * 0.42, t + 0.028);

      bp.type = 'bandpass';
      bp.frequency.value = 2600 + i * 180;
      bp.Q.value = 2.8;

      g.gain.setValueAtTime(intense ? 0.34 : 0.21, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.032);
      osc.connect(bp).connect(g).connect(panner);
      osc.start(t);
      osc.stop(t + 0.036);

      // Dry chitin click transient
      const snap = this.ctx.createBufferSource();
      snap.buffer = this.noiseBuffer;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 3200;
      const sg = this.ctx.createGain();
      sg.gain.setValueAtTime(intense ? 0.25 : 0.14, t);
      sg.gain.exponentialRampToValueAtTime(0.001, t + 0.022);
      snap.connect(hp).connect(sg).connect(panner);
      snap.start(t, Math.random() * 0.3, 0.025);
    }
  }

  /**
   * Sharp insectoid shriek emitted when alerted by sound, flashlight, or bursting from ambush.
   */
  public playCentipedeShriek(
    x: number,
    y: number,
    z: number,
    occluded = false
  ): void {
    if (!this.ctx || !this.noiseBuffer) return;
    const panner = this.createSpatialPanner(x, y, z, 2.5, 30, 1.08, occluded);
    if (!panner) return;
    const now = this.ctx.currentTime;

    const carrier = this.ctx.createOscillator();
    const mod = this.ctx.createOscillator();
    const modGain = this.ctx.createGain();
    const bp = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();

    carrier.type = 'sawtooth';
    carrier.frequency.setValueAtTime(1280, now);
    carrier.frequency.linearRampToValueAtTime(2650, now + 0.09);
    carrier.frequency.exponentialRampToValueAtTime(790, now + 0.52);

    mod.type = 'square';
    mod.frequency.setValueAtTime(94, now);
    modGain.gain.setValueAtTime(420, now);

    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2550, now);
    bp.Q.value = 2.4;

    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.38, now + 0.022);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.56);

    mod.connect(modGain).connect(carrier.frequency);
    carrier.connect(bp).connect(g).connect(panner);
    mod.start(now);
    carrier.start(now);
    mod.stop(now + 0.58);
    carrier.stop(now + 0.58);

    // Hissing chitin air burst
    const hiss = this.ctx.createBufferSource();
    hiss.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.value = 3400;
    hp.Q.value = 1.6;
    const hg = this.ctx.createGain();
    hg.gain.setValueAtTime(0.26, now);
    hg.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    hiss.connect(hp).connect(hg).connect(panner);
    hiss.start(now, 0, 0.38);
  }

  public playItemPickup(
    kind: 'flashlight' | 'battery' | 'key' | 'bottle' | 'eraser',
    keyCount = 0,
    totalKeys = 5
  ): void {
    if (!this.ctx || !this.compressor) return;
    if (kind === 'key') {
      this.playFusePickup(keyCount, totalKeys);
      return;
    }
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    if (kind === 'flashlight') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(640, now);
      osc.frequency.exponentialRampToValueAtTime(980, now + 0.06);
      g.gain.setValueAtTime(0.18, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    } else if (kind === 'battery') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(720, now);
      osc.frequency.setValueAtTime(920, now + 0.05);
      g.gain.setValueAtTime(0.14, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(kind === 'bottle' ? 1140 : 320, now);
      osc.frequency.exponentialRampToValueAtTime(kind === 'bottle' ? 1480 : 180, now + 0.07);
      g.gain.setValueAtTime(0.13, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    }
    osc.connect(g).connect(this.compressor);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  public playDistractionImpact(
    x: number,
    y: number,
    z: number,
    kind: 'bottle' | 'eraser'
  ): void {
    if (!this.ctx || !this.noiseBuffer) return;
    const panner = this.createSpatialPanner(x, y, z, 3.0, 38, 0.95);
    if (!panner) return;
    const now = this.ctx.currentTime;

    if (kind === 'bottle') {
      // Loud glass shatter burst + high shimmering shards
      const burst = this.ctx.createBufferSource();
      burst.buffer = this.noiseBuffer;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 1850;
      const bG = this.ctx.createGain();
      bG.gain.setValueAtTime(0.75, now);
      bG.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      burst.connect(hp).connect(bG).connect(panner);
      burst.start(now, 0, 0.36);

      [2150, 3290, 4420, 5600].forEach((freq, i) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq + Math.random() * 240, now + i * 0.025);
        g.gain.setValueAtTime(0.18, now + i * 0.025);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.025 + 0.24);
        osc.connect(g).connect(panner);
        osc.start(now + i * 0.025);
        osc.stop(now + i * 0.025 + 0.26);
      });
    } else {
      // Heavy dull chalkboard eraser thud
      const thud = this.ctx.createOscillator();
      const tG = this.ctx.createGain();
      thud.type = 'sine';
      thud.frequency.setValueAtTime(160, now);
      thud.frequency.exponentialRampToValueAtTime(52, now + 0.14);
      tG.gain.setValueAtTime(0.45, now);
      tG.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      thud.connect(tG).connect(panner);
      thud.start(now);
      thud.stop(now + 0.2);
    }
  }

  public playEelJumpscare(): void {
    if (!this.ctx || !this.compressor || !this.noiseBuffer) return;
    // Restore breath channel for post-jumpscare if needed; Stage 1 (0..0.4s) is DEAD SILENCE
    const hitTime = this.ctx.currentTime + 0.4;

    // 1. Massive Sub-Bass Drop
    const sub = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(125, hitTime);
    sub.frequency.exponentialRampToValueAtTime(24, hitTime + 1.15);
    subGain.gain.setValueAtTime(0.98, hitTime);
    subGain.gain.exponentialRampToValueAtTime(0.001, hitTime + 1.85);
    sub.connect(subGain).connect(this.compressor);
    sub.start(hitTime);
    sub.stop(hitTime + 1.9);

    // 2. Distorted Wet Human-Eel Throat Screech
    const carrier = this.ctx.createOscillator();
    const mod = this.ctx.createOscillator();
    const modGain = this.ctx.createGain();
    const shriekGain = this.ctx.createGain();

    carrier.type = 'sawtooth';
    carrier.frequency.setValueAtTime(620, hitTime);
    carrier.frequency.linearRampToValueAtTime(980, hitTime + 0.18);
    carrier.frequency.exponentialRampToValueAtTime(210, hitTime + 1.6);

    mod.type = 'square';
    mod.frequency.setValueAtTime(73, hitTime);
    modGain.gain.setValueAtTime(480, hitTime);

    shriekGain.gain.setValueAtTime(0.66, hitTime);
    shriekGain.gain.exponentialRampToValueAtTime(0.001, hitTime + 1.75);

    mod.connect(modGain).connect(carrier.frequency);
    carrier.connect(shriekGain).connect(this.compressor);
    mod.start(hitTime);
    carrier.start(hitTime);
    mod.stop(hitTime + 1.8);
    carrier.stop(hitTime + 1.8);

    // 3. Wet Jaw Unhinge & Noise Blast
    const burst = this.ctx.createBufferSource();
    burst.buffer = this.noiseBuffer;
    const burstFilter = this.ctx.createBiquadFilter();
    burstFilter.type = 'bandpass';
    burstFilter.frequency.setValueAtTime(840, hitTime);
    burstFilter.Q.value = 0.8;
    const burstGain = this.ctx.createGain();
    burstGain.gain.setValueAtTime(0.92, hitTime);
    burstGain.gain.exponentialRampToValueAtTime(0.001, hitTime + 1.7);

    burst.connect(burstFilter).connect(burstGain).connect(this.compressor);
    burst.start(hitTime);
    burst.stop(hitTime + 1.75);
  }

  public playCentipedeJumpscare(): void {
    if (!this.ctx || !this.compressor || !this.noiseBuffer) return;
    // Stage 1 (0..0.4s) is DEAD SILENCE
    const hitTime = this.ctx.currentTime + 0.4;

    // 1. Massive Sub-Bass Swarm Impact
    const sub = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(140, hitTime);
    sub.frequency.exponentialRampToValueAtTime(26, hitTime + 1.0);
    subGain.gain.setValueAtTime(0.95, hitTime);
    subGain.gain.exponentialRampToValueAtTime(0.001, hitTime + 1.7);
    sub.connect(subGain).connect(this.compressor);
    sub.start(hitTime);
    sub.stop(hitTime + 1.75);

    // 2. Piercing FM Insectoid Shriek
    const carrier = this.ctx.createOscillator();
    const mod = this.ctx.createOscillator();
    const modGain = this.ctx.createGain();
    const shriekGain = this.ctx.createGain();
    carrier.type = 'sawtooth';
    carrier.frequency.setValueAtTime(1480, hitTime);
    carrier.frequency.linearRampToValueAtTime(2560, hitTime + 0.14);
    carrier.frequency.exponentialRampToValueAtTime(640, hitTime + 1.55);

    mod.type = 'square';
    mod.frequency.setValueAtTime(108, hitTime);
    modGain.gain.setValueAtTime(560, hitTime);

    shriekGain.gain.setValueAtTime(0.58, hitTime);
    shriekGain.gain.exponentialRampToValueAtTime(0.001, hitTime + 1.65);

    mod.connect(modGain).connect(carrier.frequency);
    carrier.connect(shriekGain).connect(this.compressor);
    mod.start(hitTime);
    carrier.start(hitTime);
    mod.stop(hitTime + 1.7);
    carrier.stop(hitTime + 1.7);

    // 3. Frenzied Mandible Snaps & Swarming Chitin Claws over Lens
    for (let i = 0; i < 12; i++) {
      const t = hitTime + i * 0.085;
      const snap = this.ctx.createBufferSource();
      snap.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2200 + (i % 3) * 650, t);
      bp.Q.value = 2.0;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.55 * (1 - i * 0.055), t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.065);
      snap.connect(bp).connect(g).connect(this.compressor);
      snap.start(t, Math.random() * 0.3, 0.07);
    }

    // 4. Wet Gore & Lens Splatter Burst
    const burst = this.ctx.createBufferSource();
    burst.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.value = 1050;
    hp.Q.value = 0.85;
    const bG = this.ctx.createGain();
    bG.gain.setValueAtTime(0.88, hitTime);
    bG.gain.exponentialRampToValueAtTime(0.001, hitTime + 1.45);
    burst.connect(hp).connect(bG).connect(this.compressor);
    burst.start(hitTime);
    burst.stop(hitTime + 1.5);
  }

  public playSharkWaterRipple(
    x: number,
    y: number,
    z: number,
    distance: number,
    occluded = false
  ): void {
    if (!this.ctx || !this.noiseBuffer || distance > 22) return;
    const panner = this.createSpatialPanner(x, y, z, 2.0, 22, 1.25, occluded);
    if (!panner) return;
    const now = this.ctx.currentTime;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'bandpass';
    lp.frequency.setValueAtTime(280, now);
    lp.frequency.linearRampToValueAtTime(520, now + 0.14);
    lp.frequency.linearRampToValueAtTime(220, now + 0.34);
    lp.Q.value = 2.2;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.18, now + 0.06);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.38);

    src.connect(lp).connect(g).connect(panner);
    src.start(now, Math.random() * 0.5, 0.4);
  }

  public playSharkSplashBreach(x: number, y: number, z: number): void {
    if (!this.ctx || !this.noiseBuffer || !this.compressor) return;
    const panner = this.createSpatialPanner(x, y, z, 2.6, 30, 1.05);
    if (!panner) return;
    const now = this.ctx.currentTime;

    // 1. Heavy floor-liquid eruption burst
    const splash = this.ctx.createBufferSource();
    splash.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(980, now);
    bp.frequency.exponentialRampToValueAtTime(240, now + 0.65);
    bp.Q.value = 0.85;
    const sG = this.ctx.createGain();
    sG.gain.setValueAtTime(0.88, now);
    sG.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
    splash.connect(bp).connect(sG).connect(panner);
    splash.start(now, 0, 0.76);

    // 2. Bone-snap jaw crack + guttural shark roar
    const sub = this.ctx.createOscillator();
    const subG = this.ctx.createGain();
    sub.type = 'sawtooth';
    sub.frequency.setValueAtTime(155, now);
    sub.frequency.exponentialRampToValueAtTime(34, now + 0.62);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 380;
    subG.gain.setValueAtTime(0.75, now);
    subG.gain.exponentialRampToValueAtTime(0.001, now + 0.68);
    sub.connect(lp).connect(subG).connect(panner);
    sub.start(now);
    sub.stop(now + 0.7);
  }

  public playSharkSubmerge(x: number, y: number, z: number): void {
    if (!this.ctx || !this.noiseBuffer) return;
    const panner = this.createSpatialPanner(x, y, z, 2.2, 24, 1.2);
    if (!panner) return;
    const now = this.ctx.currentTime;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(680, now);
    lp.frequency.exponentialRampToValueAtTime(140, now + 0.55);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.32, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
    src.connect(lp).connect(g).connect(panner);
    src.start(now, 0, 0.6);
  }

  public playSharkJumpscare(): void {
    if (!this.ctx || !this.compressor || !this.noiseBuffer) return;
    // Stage 1 (0..0.4s) is DEAD SILENCE
    const hitTime = this.ctx.currentTime + 0.4;

    // 1. Catastrophic Sub-Bass Breach Slam
    const sub = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(135, hitTime);
    sub.frequency.exponentialRampToValueAtTime(22, hitTime + 1.25);
    subGain.gain.setValueAtTime(1.0, hitTime);
    subGain.gain.exponentialRampToValueAtTime(0.001, hitTime + 1.9);
    sub.connect(subGain).connect(this.compressor);
    sub.start(hitTime);
    sub.stop(hitTime + 1.95);

    // 2. Predator Jaw Snap + Distorted Human-Shark Roar
    const roar = this.ctx.createOscillator();
    const mod = this.ctx.createOscillator();
    const modG = this.ctx.createGain();
    const rG = this.ctx.createGain();
    roar.type = 'sawtooth';
    roar.frequency.setValueAtTime(340, hitTime);
    roar.frequency.linearRampToValueAtTime(610, hitTime + 0.14);
    roar.frequency.exponentialRampToValueAtTime(78, hitTime + 1.65);

    mod.type = 'square';
    mod.frequency.setValueAtTime(58, hitTime);
    modG.gain.setValueAtTime(360, hitTime);

    rG.gain.setValueAtTime(0.74, hitTime);
    rG.gain.exponentialRampToValueAtTime(0.001, hitTime + 1.8);

    mod.connect(modG).connect(roar.frequency);
    roar.connect(rG).connect(this.compressor);
    mod.start(hitTime);
    roar.start(hitTime);
    mod.stop(hitTime + 1.85);
    roar.stop(hitTime + 1.85);

    // 3. Flesh-Tear & Crimson Splash Noise Burst + Rapid Jaw Clamp Clicks
    const tear = this.ctx.createBufferSource();
    tear.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1150, hitTime);
    bp.Q.value = 0.7;
    const tG = this.ctx.createGain();
    tG.gain.setValueAtTime(0.95, hitTime);
    tG.gain.exponentialRampToValueAtTime(0.001, hitTime + 1.65);
    tear.connect(bp).connect(tG).connect(this.compressor);
    tear.start(hitTime);
    tear.stop(hitTime + 1.7);
  }

  public playPeripheralWhisper(side: -1 | 1): void {
    if (!this.ctx || !this.noiseBuffer) return;
    // Spawn breath right behind the player's left or right ear
    const panner = this.createSpatialPanner(
      this.listenerX + side * 0.42,
      this.listenerY + 0.05,
      this.listenerZ + 0.28,
      0.5,
      6,
      1.0
    );
    if (!panner) return;
    const now = this.ctx.currentTime;

    const whisper = this.ctx.createBufferSource();
    whisper.buffer = this.noiseBuffer;
    const formant = this.ctx.createBiquadFilter();
    formant.type = 'bandpass';
    formant.frequency.setValueAtTime(1750, now);
    formant.frequency.exponentialRampToValueAtTime(780, now + 0.34);
    formant.Q.value = 5.4;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.32, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.38);

    whisper.connect(formant).connect(g).connect(panner);
    whisper.start(now, Math.random() * 0.4, 0.42);
  }

  public playMimicFootstep(x: number, y: number, z: number): void {
    if (!this.ctx || !this.noiseBuffer) return;
    const panner = this.createSpatialPanner(x, y, z, 1.4, 14, 1.3);
    if (!panner) return;
    const now = this.ctx.currentTime;

    const thump = this.ctx.createOscillator();
    const thumpGain = this.ctx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(112 + Math.random() * 14, now);
    thump.frequency.exponentialRampToValueAtTime(44, now + 0.07);
    thumpGain.gain.setValueAtTime(0.18, now);
    thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    thump.connect(thumpGain).connect(panner);
    thump.start(now);
    thump.stop(now + 0.1);

    const scuff = this.ctx.createBufferSource();
    scuff.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1040;
    bp.Q.value = 1.4;
    const sG = this.ctx.createGain();
    sG.gain.setValueAtTime(0.09, now);
    sG.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    scuff.connect(bp).connect(sG).connect(panner);
    scuff.start(now, Math.random() * 0.6, 0.09);
  }

  public playDoorKnock(x: number, y: number, z: number): void {
    if (!this.ctx || !this.noiseBuffer) return;
    const panner = this.createSpatialPanner(x, y, z, 1.8, 18, 1.15);
    if (!panner) return;
    const now = this.ctx.currentTime;

    [0, 0.17, 0.35].forEach((offset, idx) => {
      if (!this.ctx || !this.noiseBuffer) return;
      const knock = this.ctx.createOscillator();
      const kG = this.ctx.createGain();
      knock.type = 'triangle';
      knock.frequency.setValueAtTime(155 - idx * 8, now + offset);
      knock.frequency.exponentialRampToValueAtTime(52, now + offset + 0.065);
      kG.gain.setValueAtTime(0.42, now + offset);
      kG.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.085);
      knock.connect(kG).connect(panner);
      knock.start(now + offset);
      knock.stop(now + offset + 0.1);

      const tap = this.ctx.createBufferSource();
      tap.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 620;
      bp.Q.value = 2.0;
      const tG = this.ctx.createGain();
      tG.gain.setValueAtTime(0.24, now + offset);
      tG.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.055);
      tap.connect(bp).connect(tG).connect(panner);
      tap.start(now + offset, 0, 0.065);
    });
  }

  public playPhantomHum(x: number, y: number, z: number): void {
    if (!this.ctx) return;
    const panner = this.createSpatialPanner(x, y, z, 2.2, 22, 1.15);
    if (!panner) return;
    const now = this.ctx.currentTime;

    const notes = [329.63, 392.0, 311.13];
    notes.forEach((freq, i) => {
      if (!this.ctx) return;
      const t = now + i * 0.65;
      const osc = this.ctx.createOscillator();
      const lp = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.linearRampToValueAtTime(freq * 0.985, t + 0.6);
      lp.type = 'lowpass';
      lp.frequency.value = 780;
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.095, t + 0.14);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.62);
      osc.connect(lp).connect(g).connect(panner);
      osc.start(t);
      osc.stop(t + 0.65);
    });
  }

  public playMirrorReflectionScare(): void {
    if (!this.ctx || !this.compressor) return;
    const now = this.ctx.currentTime;

    // Icy glass screech + tight dissonant spike
    [1380, 1465, 2240].forEach((freq, idx) => {
      if (!this.ctx || !this.compressor) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = idx === 2 ? 'sine' : 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.65, now + 0.45);
      g.gain.setValueAtTime(0.18, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
      osc.connect(g).connect(this.compressor);
      osc.start(now);
      osc.stop(now + 0.5);
    });
  }

  public playCurfewPaBroadcast(): void {
    if (!this.ctx || !this.compressor || !this.noiseBuffer) return;
    this.triggerDucking(0.26, 3.6, 1.0);
    const now = this.ctx.currentTime;

    // Bandpass loudspeaker distortion bus
    const hornBp = this.ctx.createBiquadFilter();
    hornBp.type = 'bandpass';
    hornBp.frequency.value = 1150;
    hornBp.Q.value = 1.65;
    const hornGain = this.ctx.createGain();
    hornGain.gain.value = 0.42;
    hornBp.connect(hornGain).connect(this.compressor);

    // 1. Crackling PA relay click + static hiss
    const staticSrc = this.ctx.createBufferSource();
    staticSrc.buffer = this.noiseBuffer;
    const stGain = this.ctx.createGain();
    stGain.gain.setValueAtTime(0.24, now);
    stGain.gain.setValueAtTime(0.14, now + 0.3);
    stGain.gain.exponentialRampToValueAtTime(0.001, now + 4.4);
    staticSrc.connect(stGain).connect(hornBp);
    staticSrc.start(now, 0, 4.45);

    // 2. Vintage Vietnamese 3-note chime ("Tình... tang... tính...") + echo repeat
    const chimes = [587.33, 739.99, 880.0];
    chimes.forEach((freq, idx) => {
      if (!this.ctx) return;
      const t = now + 0.14 + idx * 0.28;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.28, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.62);
      osc.connect(g).connect(hornBp);
      osc.start(t);
      osc.stop(t + 0.65);
    });

    // 3. Urgent civil curfew wail siren swell across compound speakers
    const siren = this.ctx.createOscillator();
    const sGain = this.ctx.createGain();
    siren.type = 'sawtooth';
    siren.frequency.setValueAtTime(340, now + 1.05);
    siren.frequency.linearRampToValueAtTime(640, now + 2.45);
    siren.frequency.linearRampToValueAtTime(310, now + 4.1);
    sGain.gain.setValueAtTime(0.001, now + 1.05);
    sGain.gain.linearRampToValueAtTime(0.22, now + 1.85);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 4.35);
    siren.connect(sGain).connect(hornBp);
    siren.start(now + 1.05);
    siren.stop(now + 4.4);
  }

  public playGeneratorStart(x: number, y: number, z: number): void {
    if (!this.ctx || !this.noiseBuffer) return;
    this.triggerDucking(0.38, 1.25, 0.9);
    const panner = this.createSpatialPanner(x, y, z, 2.2, 34, 1.0);
    if (!panner) return;
    const now = this.ctx.currentTime;

    // Heavy breaker throw clunk
    const clunk = this.ctx.createOscillator();
    const cG = this.ctx.createGain();
    clunk.type = 'square';
    clunk.frequency.setValueAtTime(160, now);
    clunk.frequency.exponentialRampToValueAtTime(48, now + 0.12);
    cG.gain.setValueAtTime(0.32, now);
    cG.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    clunk.connect(cG).connect(panner);
    clunk.start(now);
    clunk.stop(now + 0.16);

    // Diesel starter chug -> steady hum
    const engine = this.ctx.createOscillator();
    const lp = this.ctx.createBiquadFilter();
    const eG = this.ctx.createGain();
    engine.type = 'sawtooth';
    engine.frequency.setValueAtTime(36, now + 0.08);
    engine.frequency.linearRampToValueAtTime(58, now + 0.55);
    engine.frequency.linearRampToValueAtTime(92, now + 1.45);
    lp.type = 'lowpass';
    lp.frequency.value = 340;
    eG.gain.setValueAtTime(0.01, now + 0.08);
    eG.gain.linearRampToValueAtTime(0.34, now + 0.55);
    eG.gain.exponentialRampToValueAtTime(0.001, now + 2.2);
    engine.connect(lp).connect(eG).connect(panner);
    engine.start(now + 0.08);
    engine.stop(now + 2.25);
  }

  public playFlareIgnite(x: number, y: number, z: number): void {
    if (!this.ctx || !this.noiseBuffer) return;
    const panner = this.createSpatialPanner(x, y, z, 1.5, 24, 1.1);
    if (!panner) return;
    const now = this.ctx.currentTime;

    // Sharp striker pop
    const strike = this.ctx.createOscillator();
    const stG = this.ctx.createGain();
    strike.type = 'triangle';
    strike.frequency.setValueAtTime(720, now);
    strike.frequency.exponentialRampToValueAtTime(180, now + 0.09);
    stG.gain.setValueAtTime(0.28, now);
    stG.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    strike.connect(stG).connect(panner);
    strike.start(now);
    strike.stop(now + 0.12);

    // Sustained phosphor burn hiss
    const hiss = this.ctx.createBufferSource();
    hiss.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 3400;
    bp.Q.value = 1.2;
    const hG = this.ctx.createGain();
    hG.gain.setValueAtTime(0.01, now);
    hG.gain.linearRampToValueAtTime(0.26, now + 0.08);
    hG.gain.exponentialRampToValueAtTime(0.002, now + 3.2);
    hiss.connect(bp).connect(hG).connect(panner);
    hiss.start(now, 0, 3.25);
  }

  public playRevolverShot(): void {
    if (!this.ctx || !this.compressor || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    // 1. Deafening .38 caliber muzzle crack
    const crack = this.ctx.createBufferSource();
    crack.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1650, now);
    bp.frequency.exponentialRampToValueAtTime(240, now + 0.32);
    bp.Q.value = 0.7;
    const cG = this.ctx.createGain();
    cG.gain.setValueAtTime(1.0, now);
    cG.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
    crack.connect(bp).connect(cG).connect(this.compressor);
    crack.start(now, 0, 0.5);

    // 2. Heavy gun-punch low thump
    const thump = this.ctx.createOscillator();
    const tG = this.ctx.createGain();
    thump.type = 'triangle';
    thump.frequency.setValueAtTime(195, now);
    thump.frequency.exponentialRampToValueAtTime(34, now + 0.16);
    tG.gain.setValueAtTime(0.95, now);
    tG.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
    thump.connect(tG).connect(this.compressor);
    thump.start(now);
    thump.stop(now + 0.22);

    // 3. Long metallic hospital corridor echo tail
    const echo = this.ctx.createBufferSource();
    echo.buffer = this.noiseBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(920, now + 0.08);
    lp.frequency.exponentialRampToValueAtTime(180, now + 1.4);
    const eG = this.ctx.createGain();
    eG.gain.setValueAtTime(0.001, now);
    eG.gain.linearRampToValueAtTime(0.32, now + 0.09);
    eG.gain.exponentialRampToValueAtTime(0.001, now + 1.45);
    echo.connect(lp).connect(eG).connect(this.compressor);
    echo.start(now + 0.04, 0, 1.45);
  }

  public playSharkSwarmPanicSplash(x: number, y: number, z: number): void {
    if (!this.ctx || !this.compressor || !this.noiseBuffer) return;
    const panner = this.createSpatialPanner(x, y, z, 3.0, 42, 0.9);
    const dest = panner || this.compressor;
    const now = this.ctx.currentTime;

    // 3 staggered chaotic water-thrashing splashes for the 32-shark scatter
    for (let i = 0; i < 4; i++) {
      const t0 = now + i * 0.18;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1150 - i * 140, t0);
      bp.frequency.exponentialRampToValueAtTime(260, t0 + 0.72);
      bp.Q.value = 0.85;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(0.75 - i * 0.1, t0 + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.82);
      src.connect(bp).connect(g).connect(dest);
      src.start(t0, Math.random() * 0.3, 0.85);
    }
  }

  public playPiranhaFrenzyBite(x: number, y: number, z: number): void {
    if (!this.ctx || !this.compressor || !this.noiseBuffer) return;
    const panner = this.createSpatialPanner(x, y, z, 1.0, 26, 0.9);
    const dest = panner || this.compressor;
    const now = this.ctx.currentTime;

    // 1. Rapid metallic razor-teeth biting clicks (3 staggered snaps)
    for (let i = 0; i < 3; i++) {
      const t0 = now + i * 0.055 + Math.random() * 0.025;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      const f = 2250 + Math.random() * 1450;
      osc.frequency.setValueAtTime(f, t0);
      osc.frequency.exponentialRampToValueAtTime(420, t0 + 0.036);
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(0.28, t0 + 0.004);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.042);
      osc.connect(g).connect(dest);
      osc.start(t0);
      osc.stop(t0 + 0.048);

      // Sharp flesh-snap noise transient
      const snap = this.ctx.createBufferSource();
      snap.buffer = this.noiseBuffer;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.value = 3200 + Math.random() * 900;
      hp.Q.value = 2.6;
      const sG = this.ctx.createGain();
      sG.gain.setValueAtTime(0.2, t0);
      sG.gain.exponentialRampToValueAtTime(0.001, t0 + 0.032);
      snap.connect(hp).connect(sG).connect(dest);
      snap.start(t0, Math.random() * 0.4, 0.04);
    }

    // 2. Boiling ankle-water splash burst
    const splash = this.ctx.createBufferSource();
    splash.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1650, now);
    bp.frequency.exponentialRampToValueAtTime(540, now + 0.24);
    bp.Q.value = 0.9;
    const spG = this.ctx.createGain();
    spG.gain.setValueAtTime(0.001, now);
    spG.gain.linearRampToValueAtTime(0.38, now + 0.02);
    spG.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    splash.connect(bp).connect(spG).connect(dest);
    splash.start(now, Math.random() * 0.5, 0.28);
  }

  public playPiranhaWaterBoil(x: number, y: number, z: number, intense: boolean): void {
    if (!this.ctx || !this.compressor || !this.noiseBuffer) return;
    const panner = this.createSpatialPanner(x, y, z, 1.5, 24, 0.85);
    const dest = panner || this.compressor;
    const now = this.ctx.currentTime;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(intense ? 1450 : 920, now);
    bp.frequency.exponentialRampToValueAtTime(intense ? 480 : 340, now + 0.28);
    bp.Q.value = 1.25;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(intense ? 0.34 : 0.14, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    src.connect(bp).connect(g).connect(dest);
    src.start(now, Math.random() * 0.6, 0.34);
  }

  public playPaperMapRustle(): void {
    if (!this.ctx || !this.compressor || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(2100, now);
    hp.frequency.linearRampToValueAtTime(2900, now + 0.16);
    hp.Q.value = 1.5;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.14, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    src.connect(hp).connect(g).connect(this.compressor);
    src.start(now, Math.random() * 0.3, 0.24);
  }

  public playInventoryToggle(opening: boolean): void {
    if (!this.ctx || !this.compressor) return;
    const now = this.ctx.currentTime;

    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(opening ? 760 : 540, now);
      bp.frequency.exponentialRampToValueAtTime(opening ? 380 : 880, now + 0.16);
      bp.Q.value = 1.6;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.11, now + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.18);
      src.connect(bp).connect(g).connect(this.compressor);
      src.start(now, 0, 0.2);
    }
  }

  public playSedativeUse(): void {
    if (!this.ctx || !this.compressor) return;
    const now = this.ctx.currentTime;

    // Soft pill bottle rattle + calming warm exhale tone
    const calmOsc = this.ctx.createOscillator();
    const calmGain = this.ctx.createGain();
    calmOsc.type = 'sine';
    calmOsc.frequency.setValueAtTime(196, now + 0.08);
    calmOsc.frequency.exponentialRampToValueAtTime(130.8, now + 0.85);
    calmGain.gain.setValueAtTime(0.001, now + 0.08);
    calmGain.gain.linearRampToValueAtTime(0.18, now + 0.18);
    calmGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.95);
    calmOsc.connect(calmGain).connect(this.compressor);
    calmOsc.start(now + 0.08);
    calmOsc.stop(now + 1.0);

    if (this.noiseBuffer) {
      const exhale = this.ctx.createBufferSource();
      exhale.buffer = this.noiseBuffer;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(920, now);
      lp.frequency.exponentialRampToValueAtTime(320, now + 0.75);
      const eg = this.ctx.createGain();
      eg.gain.setValueAtTime(0.001, now);
      eg.gain.linearRampToValueAtTime(0.09, now + 0.08);
      eg.gain.exponentialRampToValueAtTime(0.0008, now + 0.8);
      exhale.connect(lp).connect(eg).connect(this.compressor);
      exhale.start(now, 0.15, 0.85);
    }
  }

  public playDoorCreak(
    x: number,
    y: number,
    z: number,
    opening: boolean,
    isSlam = false
  ): void {
    if (!this.ctx || !this.noiseBuffer) return;
    const panner = this.createSpatialPanner(x, y, z, 1.6, 20, 1.2);
    if (!panner) return;
    const now = this.ctx.currentTime;

    if (isSlam) {
      this.triggerDucking(0.45, 0.25, 0.5);
      const thump = this.ctx.createOscillator();
      const tG = this.ctx.createGain();
      thump.type = 'sine';
      thump.frequency.setValueAtTime(118, now);
      thump.frequency.exponentialRampToValueAtTime(32, now + 0.18);
      tG.gain.setValueAtTime(0.68, now);
      tG.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      thump.connect(tG).connect(panner);
      thump.start(now);
      thump.stop(now + 0.24);

      const rattle = this.ctx.createBufferSource();
      rattle.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 680;
      bp.Q.value = 1.8;
      const rG = this.ctx.createGain();
      rG.gain.setValueAtTime(0.42, now);
      rG.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      rattle.connect(bp).connect(rG).connect(panner);
      rattle.start(now, 0, 0.26);
      return;
    }

    // Metallic latch click + long wooden/rusty hinge creak
    const latch = this.ctx.createOscillator();
    const lG = this.ctx.createGain();
    latch.type = 'triangle';
    latch.frequency.setValueAtTime(980, now);
    latch.frequency.exponentialRampToValueAtTime(280, now + 0.035);
    lG.gain.setValueAtTime(0.16, now);
    lG.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
    latch.connect(lG).connect(panner);
    latch.start(now);
    latch.stop(now + 0.05);

    const creak = this.ctx.createOscillator();
    const bp = this.ctx.createBiquadFilter();
    const cG = this.ctx.createGain();
    creak.type = 'sawtooth';
    creak.frequency.setValueAtTime(opening ? 245 : 310, now + 0.04);
    creak.frequency.linearRampToValueAtTime(opening ? 335 : 195, now + 0.36);
    bp.type = 'bandpass';
    bp.frequency.value = 820;
    bp.Q.value = 5.0;
    cG.gain.setValueAtTime(0.001, now + 0.04);
    cG.gain.linearRampToValueAtTime(0.11, now + 0.09);
    cG.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    creak.connect(bp).connect(cG).connect(panner);
    creak.start(now + 0.04);
    creak.stop(now + 0.45);
  }

  public playDoorBash(x: number, y: number, z: number): void {
    if (!this.ctx || !this.noiseBuffer) return;
    this.triggerDucking(0.32, 0.45, 0.75);
    const panner = this.createSpatialPanner(x, y, z, 2.5, 32, 1.05);
    if (!panner) return;
    const now = this.ctx.currentTime;

    const slam = this.ctx.createOscillator();
    const sG = this.ctx.createGain();
    slam.type = 'sine';
    slam.frequency.setValueAtTime(130, now);
    slam.frequency.exponentialRampToValueAtTime(28, now + 0.3);
    sG.gain.setValueAtTime(0.82, now);
    sG.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    slam.connect(sG).connect(panner);
    slam.start(now);
    slam.stop(now + 0.36);

    const wood = this.ctx.createBufferSource();
    wood.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 920;
    bp.Q.value = 1.4;
    const wG = this.ctx.createGain();
    wG.gain.setValueAtTime(0.65, now);
    wG.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    wood.connect(bp).connect(wG).connect(panner);
    wood.start(now, 0, 0.38);
  }

  public playLeverPull(x: number, y: number, z: number): void {
    if (!this.ctx) return;
    const panner = this.createSpatialPanner(x, y, z, 1.5, 16, 1.2);
    if (!panner) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(290, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.14);
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(g).connect(panner);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  public playEscapeSiren(): void {
    if (!this.ctx || !this.compressor) return;
    this.triggerDucking(0.24, 3.2, 1.2);
    const now = this.ctx.currentTime;

    // 1. Compound floodlight relay clunk
    const relay = this.ctx.createOscillator();
    const rG = this.ctx.createGain();
    relay.type = 'square';
    relay.frequency.setValueAtTime(180, now);
    relay.frequency.exponentialRampToValueAtTime(52, now + 0.12);
    rG.gain.setValueAtTime(0.32, now);
    rG.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    relay.connect(rG).connect(this.compressor);
    relay.start(now);
    relay.stop(now + 0.17);

    // 2. Twin wailing escape klaxon horns
    [0, 1.35].forEach((offset) => {
      if (!this.ctx || !this.compressor) return;
      const t = now + offset;
      const horn = this.ctx.createOscillator();
      const bp = this.ctx.createBiquadFilter();
      const hG = this.ctx.createGain();
      horn.type = 'sawtooth';
      horn.frequency.setValueAtTime(360, t);
      horn.frequency.linearRampToValueAtTime(620, t + 0.65);
      horn.frequency.linearRampToValueAtTime(340, t + 1.22);
      bp.type = 'bandpass';
      bp.frequency.value = 1150;
      bp.Q.value = 1.6;
      hG.gain.setValueAtTime(0.001, t);
      hG.gain.linearRampToValueAtTime(0.26, t + 0.15);
      hG.gain.exponentialRampToValueAtTime(0.001, t + 1.25);
      horn.connect(bp).connect(hG).connect(this.compressor);
      horn.start(t);
      horn.stop(t + 1.3);
    });

    // 3. Bittersweet warm string/pad swell as gate opens
    [220.0, 261.63, 329.63].forEach((freq) => {
      if (!this.ctx || !this.compressor) return;
      const pad = this.ctx.createOscillator();
      const lp = this.ctx.createBiquadFilter();
      const pG = this.ctx.createGain();
      pad.type = 'triangle';
      pad.frequency.setValueAtTime(freq, now + 0.4);
      lp.type = 'lowpass';
      lp.frequency.value = 680;
      pG.gain.setValueAtTime(0.001, now + 0.4);
      pG.gain.linearRampToValueAtTime(0.11, now + 1.6);
      pG.gain.exponentialRampToValueAtTime(0.001, now + 4.4);
      pad.connect(lp).connect(pG).connect(this.compressor);
      pad.start(now + 0.4);
      pad.stop(now + 4.5);
    });
  }

  public playJumpscare(): void {
    this.playEelJumpscare();
  }

  public dispose(): void {
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
    this.compressor = null;
    this.ambienceDuckGain = null;
    this.indoorReverbNode = null;
    this.indoorReverbSendGain = null;
    this.muffleFilter = null;
    this.masterGain = null;
    this.ventGain = null;
    this.outdoorWindGain = null;
    this.staticGain = null;
    this.droneGain = null;
    this.infraGain = null;
    this.infraOscA = null;
    this.infraOscB = null;
    this.breathGain = null;
    this.menuDroneGain = null;
    this.started = false;
  }
}
