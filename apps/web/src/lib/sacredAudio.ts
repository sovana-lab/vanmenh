/**
 * Zero-external-asset Web Audio API procedural soundscape, Ngũ Cung temple music & haptic synthesizer
 * Inspired by Vietnamese court & temple acoustics:
 * - Nhạc nền Ngũ Cung Tĩnh Thất (Đàn Tranh / Khánh đồng Hò - Xự - Xang - Xê - Cống - Líu + tiếng chuông chùa trầm)
 * - Khánh đồng / Chuông đồng (Pentatonic harmonics mapped to 12 Earthly Branches)
 * - Phách gỗ lim (Warm carved ironwood transient)
 * - Lẫy đồng 30° (Mechanical astrolabe gear detent tick)
 * - Ấn Sắc Mệnh Chi Bảo (Deep drum swell + vermilion seal thud)
 * - Đồng xu Cảnh Hưng Thông Bảo (Metallic bronze coin bounce)
 */

const AUDIO_PREF_KEY = 'vanmenh.sacredAudioEnabled.v1';

// Vietnamese Ngũ Cung frequencies (Hz) across D4–G5 warm register (Hò - Xự - Xang - Xê - Cống - Líu)
const PENTATONIC_HZ = [293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99] as const;

// Contemplative temple phrases (indices into PENTATONIC_HZ)
const SANCTUARY_MOTIFS: readonly (readonly number[])[] = [
  [0, 2, 3, 5],
  [5, 3, 2, 0],
  [2, 3, 4, 3],
  [0, 3, 5, 6],
  [4, 3, 2, 1],
  [2, 5, 3, 0],
];

interface AmbientGraphNodes {
  drone1: OscillatorNode;
  drone2: OscillatorNode;
  lfo: OscillatorNode;
  lfoGain: GainNode;
  masterGain: GainNode;
  echoDelay: DelayNode;
  echoFeedback: GainNode;
  echoFilter: BiquadFilterNode;
  melodyTimer: ReturnType<typeof setInterval> | null;
  activeNoteStops: Set<() => void>;
}

class SacredAudioEngine {
  private ctx: AudioContext | null = null;
  private enabled = false;
  private ambientNodes: AmbientGraphNodes | null = null;
  private chargeStopFn: (() => void) | null = null;
  private motifStep = 0;
  private lastHoverGlintMs = 0;
  private gestureListenersBound = false;

  constructor() {
    if (typeof window !== 'undefined') {
      try {
        this.enabled = window.localStorage.getItem(AUDIO_PREF_KEY) === '1';
      } catch {
        this.enabled = false;
      }
      this.bindFirstGestureUnlock();
    }
  }

  private bindFirstGestureUnlock(): void {
    if (this.gestureListenersBound || typeof window === 'undefined') return;
    this.gestureListenersBound = true;

    const resumeIfEnabled = () => {
      if (!this.enabled) return;
      const ctx = this.ensureContext();
      if (ctx && !this.ambientNodes) {
        this.startSubtleAmbience();
      }
    };

    window.addEventListener('pointerdown', resumeIfEnabled, { passive: true });
    window.addEventListener('keydown', resumeIfEnabled, { passive: true });
    window.addEventListener('touchstart', resumeIfEnabled, { passive: true });
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public toggle(): boolean {
    this.setEnabled(!this.enabled);
    return this.enabled;
  }

  public setEnabled(next: boolean): void {
    this.enabled = next;
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(AUDIO_PREF_KEY, next ? '1' : '0');
      } catch {
        // Ignore storage errors
      }
    }
    if (next) {
      this.ensureContext();
      this.startSubtleAmbience();
      this.playBellHarmonic(0, 0.16);
    } else {
      this.stopCharge();
      this.stopAmbience();
    }
  }

  private isReducedMotion(): boolean {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  private ensureContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  private schedulePluckedSilkNote(
    ctx: AudioContext,
    dest: AudioNode,
    echoIn: AudioNode,
    freq: number,
    startTime: number,
    gainPeak: number,
    durationSec: number,
    stopRegistry: Set<() => void>,
  ): void {
    try {
      const oscMain = ctx.createOscillator();
      const oscOvertone = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const noteGain = ctx.createGain();

      oscMain.type = 'triangle';
      oscMain.frequency.setValueAtTime(freq, startTime);
      // Subtle đàn tranh pitch bend bloom (+12 cents settling to root)
      oscMain.frequency.setValueAtTime(freq * 1.007, startTime + 0.04);
      oscMain.frequency.exponentialRampToValueAtTime(freq, startTime + 0.32);

      oscOvertone.type = 'sine';
      oscOvertone.frequency.setValueAtTime(freq * 2, startTime);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(Math.min(2600, freq * 4.2), startTime);
      filter.frequency.exponentialRampToValueAtTime(Math.max(380, freq * 1.35), startTime + durationSec);

      noteGain.gain.setValueAtTime(0.0001, startTime);
      noteGain.gain.linearRampToValueAtTime(gainPeak, startTime + 0.028);
      noteGain.gain.exponentialRampToValueAtTime(0.0002, startTime + durationSec);

      const overtoneGain = ctx.createGain();
      overtoneGain.gain.value = 0.28;

      oscMain.connect(filter);
      oscOvertone.connect(overtoneGain);
      overtoneGain.connect(filter);
      filter.connect(noteGain);
      noteGain.connect(dest);
      noteGain.connect(echoIn);

      oscMain.start(startTime);
      oscOvertone.start(startTime);
      oscMain.stop(startTime + durationSec + 0.05);
      oscOvertone.stop(startTime + durationSec + 0.05);

      const stopFn = () => {
        try {
          oscMain.stop();
          oscOvertone.stop();
          noteGain.disconnect();
        } catch {
          // Ignore already stopped
        }
      };
      stopRegistry.add(stopFn);
      oscMain.onended = () => {
        stopRegistry.delete(stopFn);
      };
    } catch {
      // Ignore transient Web Audio scheduling errors
    }
  }

  private scheduleDistantTempleBell(
    ctx: AudioContext,
    dest: AudioNode,
    echoIn: AudioNode,
    startTime: number,
    stopRegistry: Set<() => void>,
  ): void {
    try {
      // Warm low bronze temple bell (D3 = 146.83 Hz + inharmonic shimmer)
      const partials = [
        { ratio: 1.0, amp: 0.032, decay: 3.1 },
        { ratio: 1.502, amp: 0.016, decay: 2.3 },
        { ratio: 2.004, amp: 0.011, decay: 1.8 },
      ];
      for (const p of partials) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(146.83 * p.ratio, startTime);
        gain.gain.setValueAtTime(0.0001, startTime);
        gain.gain.linearRampToValueAtTime(p.amp, startTime + 0.045);
        gain.gain.exponentialRampToValueAtTime(0.0001, startTime + p.decay);
        osc.connect(gain);
        gain.connect(dest);
        gain.connect(echoIn);
        osc.start(startTime);
        osc.stop(startTime + p.decay + 0.06);

        const stopFn = () => {
          try {
            osc.stop();
            gain.disconnect();
          } catch {
            // Ignore
          }
        };
        stopRegistry.add(stopFn);
        osc.onended = () => {
          stopRegistry.delete(stopFn);
        };
      }
    } catch {
      // Ignore scheduling errors
    }
  }

  private startSubtleAmbience(): void {
    const ctx = this.ensureContext();
    if (!ctx || this.ambientNodes) return;
    try {
      const masterGain = ctx.createGain();
      const droneFilter = ctx.createBiquadFilter();
      const drone1 = ctx.createOscillator();
      const drone2 = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();

      // Warm sanctuary courtyard echo network
      const echoDelay = ctx.createDelay(1.0);
      const echoFeedback = ctx.createGain();
      const echoFilter = ctx.createBiquadFilter();

      echoDelay.delayTime.value = 0.36;
      echoFeedback.gain.value = 0.32;
      echoFilter.type = 'lowpass';
      echoFilter.frequency.value = 1450;

      echoDelay.connect(echoFilter);
      echoFilter.connect(echoFeedback);
      echoFeedback.connect(echoDelay);
      echoFilter.connect(masterGain);

      // Deep D2 + A2 temple drone with slow incense-like breathing LFO
      drone1.type = 'sine';
      drone1.frequency.value = 73.42; // D2
      drone2.type = 'triangle';
      drone2.frequency.value = 110.0; // A2 fifth

      droneFilter.type = 'lowpass';
      droneFilter.frequency.value = 210;

      lfo.type = 'sine';
      lfo.frequency.value = 0.11;
      lfoGain.gain.value = 45;
      lfo.connect(lfoGain);
      lfoGain.connect(droneFilter.frequency);

      const droneGain = ctx.createGain();
      droneGain.gain.value = 0.22;

      drone1.connect(droneFilter);
      drone2.connect(droneFilter);
      droneFilter.connect(droneGain);
      droneGain.connect(masterGain);

      masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
      masterGain.gain.exponentialRampToValueAtTime(0.11, ctx.currentTime + 1.1);
      masterGain.connect(ctx.destination);

      drone1.start();
      drone2.start();
      lfo.start();

      const activeNoteStops = new Set<() => void>();

      const playPhrase = () => {
        if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
        const motif = SANCTUARY_MOTIFS[this.motifStep % SANCTUARY_MOTIFS.length]!;
        const baseNow = this.ctx.currentTime + 0.04;

        if (this.motifStep % 4 === 0) {
          this.scheduleDistantTempleBell(this.ctx, masterGain, echoDelay, baseNow, activeNoteStops);
        }

        // Play a gentle 3-to-4-note pentatonic phrase spaced like plucked Đàn Tranh silk strings
        const noteCount = this.isReducedMotion() ? 2 : motif.length;
        for (let i = 0; i < noteCount; i++) {
          const noteIdx = motif[i] ?? 0;
          const hz = PENTATONIC_HZ[noteIdx] ?? 293.66;
          const offset = i * 0.58 + (i === noteCount - 1 ? 0.12 : 0);
          const peak = i === 0 ? 0.042 : 0.032;
          this.schedulePluckedSilkNote(
            this.ctx,
            masterGain,
            echoDelay,
            hz,
            baseNow + offset,
            peak,
            1.65,
            activeNoteStops,
          );
        }
        this.motifStep = (this.motifStep + 1) % 24;
      };

      // Trigger opening phrase shortly after enabling, then loop calmly every 3.4s
      const initialKick = setTimeout(playPhrase, 180);
      const melodyTimer = setInterval(() => {
        clearTimeout(initialKick);
        playPhrase();
      }, 3400);

      this.ambientNodes = {
        drone1,
        drone2,
        lfo,
        lfoGain,
        masterGain,
        echoDelay,
        echoFeedback,
        echoFilter,
        melodyTimer,
        activeNoteStops,
      };
    } catch {
      this.ambientNodes = null;
    }
  }

  private stopAmbience(): void {
    if (!this.ambientNodes) return;
    const nodes = this.ambientNodes;
    this.ambientNodes = null;

    if (nodes.melodyTimer !== null) {
      clearInterval(nodes.melodyTimer);
    }

    if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      nodes.masterGain.gain.setTargetAtTime(0.0001, now, 0.12);
      setTimeout(() => {
        for (const stopNote of nodes.activeNoteStops) {
          stopNote();
        }
        nodes.activeNoteStops.clear();
        try {
          nodes.drone1.stop();
          nodes.drone2.stop();
          nodes.lfo.stop();
          nodes.echoFeedback.disconnect();
          nodes.echoDelay.disconnect();
          nodes.masterGain.disconnect();
        } catch {
          // Ignore stop errors
        }
      }, 280);
    } catch {
      // Ignore teardown errors
    }
  }

  public triggerHaptic(pattern: number | number[] = 10): void {
    if (this.isReducedMotion()) return;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(pattern);
      } catch {
        // Ignore unsupported vibration
      }
    }
  }

  /** Delicate silk/gold harmonic glint on hover micro-interactions (throttled) */
  public playHoverGlint(branchHint = 2): void {
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (nowMs - this.lastHoverGlintMs < 150) return;
    this.lastHoverGlintMs = nowMs;

    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freq = (PENTATONIC_HZ[((branchHint % 6) + 6) % 6] ?? 440) * 2;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.014, now);
    gain.gain.exponentialRampToValueAtTime(0.0003, now + 0.11);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  /** Tactile swipe / scroll-flip cadence when rotating sequential Kim Sách cards */
  public playSwipeWhoosh(direction: -1 | 1 = 1): void {
    this.triggerHaptic(8);
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const startHz = direction > 0 ? 260 : 340;
    const endHz = direction > 0 ? 390 : 230;
    osc.frequency.setValueAtTime(startHz, now);
    osc.frequency.exponentialRampToValueAtTime(endHz, now + 0.085);
    gain.gain.setValueAtTime(0.032, now);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.095);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  /** Crisp 30-degree bronze gear detent click when rotating astrolabe rings */
  public playBronzeDetent(): void {
    this.triggerHaptic(6);
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(920, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.028);

    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.032);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.035);
  }

  /** Warm carved ironwood tap (phách gỗ lim) for UI navigation & card selection */
  public playWoodblockTap(): void {
    this.triggerHaptic(8);
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(480, now);
    osc.frequency.exponentialRampToValueAtTime(190, now + 0.065);

    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.075);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  /** Singing bronze bell chime (khánh đồng) mapped to 12 Earthly Branches */
  public playBellHarmonic(branchIndex = 0, volume = 0.09): void {
    this.triggerHaptic(10);
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const baseFreq = PENTATONIC_HZ[((branchIndex % 6) + 6) % 6] ?? 392.0;

    [1, 2.01, 2.98].forEach((ratio, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(baseFreq * ratio, now);

      const amp = volume / (idx * 1.9 + 1);
      const decay = 0.85 / (idx * 0.6 + 1);
      gain.gain.setValueAtTime(amp, now);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + decay);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + decay + 0.04);
    });
  }

  /** Rising energy harmonic during press-and-hold on Ấn Sắc Mệnh Chi Bảo */
  public startSealCharge(): void {
    this.stopCharge();
    this.triggerHaptic([8, 30, 8]);
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(130.81, now);
    osc.frequency.exponentialRampToValueAtTime(293.66, now + 1.2);

    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.085, now + 1.15);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);

    this.chargeStopFn = () => {
      try {
        const t = ctx.currentTime;
        gain.gain.setTargetAtTime(0.0001, t, 0.04);
        osc.stop(t + 0.12);
      } catch {
        // Ignore already stopped
      }
    };
  }

  public stopCharge(): void {
    if (this.chargeStopFn) {
      this.chargeStopFn();
      this.chargeStopFn = null;
    }
  }

  /** Deep ceremonial drum & bronze gong impact when locking the birth chart */
  public playSealImpact(): void {
    this.stopCharge();
    this.triggerHaptic([16, 35, 24]);
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Low ceremonial drum thud
    const drumOsc = ctx.createOscillator();
    const drumGain = ctx.createGain();
    drumOsc.type = 'sine';
    drumOsc.frequency.setValueAtTime(145, now);
    drumOsc.frequency.exponentialRampToValueAtTime(46, now + 0.42);
    drumGain.gain.setValueAtTime(0.18, now);
    drumGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.55);
    drumOsc.connect(drumGain);
    drumGain.connect(ctx.destination);
    drumOsc.start(now);
    drumOsc.stop(now + 0.58);

    // Golden bell shimmer overtone
    this.playBellHarmonic(4, 0.11);
  }

  /** Antique bronze coin clink (Cảnh Hưng Thông Bảo) scaled by bounce impact */
  public playCoinBounce(intensity = 0.7): void {
    const clamped = Math.max(0.15, Math.min(1, intensity));
    if (clamped > 0.45) {
      this.triggerHaptic(7);
    }
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    [1680, 2490].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * (0.96 + Math.random() * 0.08), now);
      gain.gain.setValueAtTime(0.055 * clamped * (idx === 0 ? 1 : 0.6), now);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.16);
    });
  }
}

export const sacredAudio = new SacredAudioEngine();
