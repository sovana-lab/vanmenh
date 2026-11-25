/**
 * Zero-external-asset Web Audio API procedural soundscape & tactile haptic synthesizer
 * Inspired by Vietnamese court & temple acoustics:
 * - Khánh đồng / Chuông đồng (Pentatonic Hò - Xự - Xang - Xê - Cống harmonics)
 * - Phách gỗ lim (Warm carved ironwood transient)
 * - Lẫy đồng 30° (Mechanical astrolabe gear detent tick)
 * - Ấn Sắc Mệnh Chi Bảo (Deep drum swell + vermilion seal thud)
 * - Đồng xu Cảnh Hưng Thông Bảo (Metallic bronze coin bounce)
 */

const AUDIO_PREF_KEY = 'vanmenh.sacredAudioEnabled.v1';

// Vietnamese Ngũ Cung frequencies (Hz) around D4-D5 warm register
const PENTATONIC_HZ = [293.66, 329.63, 392.0, 440.0, 523.25, 587.33] as const;

class SacredAudioEngine {
  private ctx: AudioContext | null = null;
  private enabled = false;
  private ambientNodes: { osc1: OscillatorNode; osc2: OscillatorNode; gain: GainNode } | null = null;
  private chargeStopFn: (() => void) | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      try {
        this.enabled = window.localStorage.getItem(AUDIO_PREF_KEY) === '1';
      } catch {
        this.enabled = false;
      }
    }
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
      this.playBellHarmonic(0, 0.22);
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

  private startSubtleAmbience(): void {
    const ctx = this.ensureContext();
    if (!ctx || this.ambientNodes || this.isReducedMotion()) return;
    try {
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc1.type = 'sine';
      osc1.frequency.value = 110; // Deep A2 sanctuary resonance
      osc2.type = 'triangle';
      osc2.frequency.value = 164.81; // Fifth E3 harmonic

      filter.type = 'lowpass';
      filter.frequency.value = 240;

      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.018, ctx.currentTime + 1.4);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc1.start();
      osc2.start();
      this.ambientNodes = { osc1, osc2, gain };
    } catch {
      this.ambientNodes = null;
    }
  }

  private stopAmbience(): void {
    if (!this.ambientNodes || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      this.ambientNodes.gain.gain.setTargetAtTime(0.0001, now, 0.15);
      const nodes = this.ambientNodes;
      this.ambientNodes = null;
      setTimeout(() => {
        try {
          nodes.osc1.stop();
          nodes.osc2.stop();
          nodes.gain.disconnect();
        } catch {
          // Ignore stop errors
        }
      }, 320);
    } catch {
      this.ambientNodes = null;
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

  /** Rising energy harmonic during 1.2s press-and-hold on Ấn Sắc Mệnh Chi Bảo */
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
