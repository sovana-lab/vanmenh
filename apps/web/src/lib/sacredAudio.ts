/**
 * Zero-external-asset Web Audio API procedural soundscape, Ngũ Cung temple music & haptic synthesizer
 * Inspired by Vietnamese court & temple acoustics:
 * - Nhạc nền Ngũ Cung Tĩnh Thất: Đàn Tranh thập lục + Tiêu trúc ngân + Đại Hồng Chung & hòa âm trầm hương
 * - Khánh đồng / Chuông đồng (Pentatonic harmonics mapped to 12 Earthly Branches)
 * - Phách gỗ lim (Warm carved ironwood transient)
 * - Lẫy đồng 30° (Mechanical astrolabe gear detent tick)
 * - Ấn Sắc Mệnh Chi Bảo (Deep drum swell + vermilion seal thud)
 * - Đồng xu Cảnh Hưng Thông Bảo (Metallic bronze coin bounce)
 */

const AUDIO_PREF_KEY = 'vanmenh.sacredAudioEnabled.v1';

// Vietnamese Ngũ Cung frequencies (Hz) across D4–A5 warm midrange register (Hò - Xự - Xang - Xê - Cống - Líu)
const PENTATONIC_HZ = [293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99] as const;

// Contemplative Vietnamese temple motifs (indices into PENTATONIC_HZ)
const SANCTUARY_MOTIFS: readonly (readonly number[])[] = [
  [0, 2, 3, 5],
  [5, 3, 2, 0],
  [2, 3, 4, 5],
  [0, 3, 5, 6],
  [5, 4, 3, 2],
  [2, 5, 3, 0],
];

interface AmbientGraphNodes {
  drone1: OscillatorNode;
  drone2: OscillatorNode;
  drone3: OscillatorNode;
  lfo: OscillatorNode;
  lfoGain: GainNode;
  masterGain: GainNode;
  compressor: DynamicsCompressorNode;
  echoDelay: DelayNode;
  echoFeedback: GainNode;
  echoFilter: BiquadFilterNode;
  echoWetGain: GainNode;
  melodyTimer: ReturnType<typeof setInterval> | null;
  activeNoteStops: Set<() => void>;
  gainRamped: boolean;
  startMelodyLoop: () => void;
  pauseMelodyLoop: () => void;
  activateRunning: () => void;
}

type AudioStateListener = (enabled: boolean, playing: boolean) => void;

const GESTURE_UNLOCK_EVENTS = ['click', 'touchend', 'pointerup', 'keydown'] as const;
const SILENT_AUDIO_SRC = '/audio/silence.wav';
const TARGET_MASTER_GAIN = 0.82;

class SacredAudioEngine {
  private ctx: AudioContext | null = null;
  private enabled = false;
  private ambientNodes: AmbientGraphNodes | null = null;
  private chargeStopFn: (() => void) | null = null;
  private motifStep = 0;
  private lastHoverGlintMs = 0;
  private lastScrollTickMs = 0;
  private gestureListenersBound = false;
  private boundGestureHandler: ((ev?: Event) => void) | null = null;
  private unlockedThisGestureTurn = false;
  private unlockedResetTimer: ReturnType<typeof setTimeout> | null = null;
  private visibilityListenersBound = false;
  private pausedByVisibility = false;
  private openingPhrasePlayed = false;
  private silentAudioEl: HTMLAudioElement | null = null;
  private silentAudioUnlocked = false;
  private listeners = new Set<AudioStateListener>();

  constructor() {
    if (typeof window !== 'undefined') {
      try {
        // Default OFF on fresh visits so group-shared links never auto-blare audio before explicit user opt-in
        const stored = window.localStorage.getItem(AUDIO_PREF_KEY);
        this.enabled = stored === '1';
      } catch {
        this.enabled = false;
      }
      this.bindLifecycleListeners();
      if (this.enabled) {
        this.bindGestureUnlock();
      }
    }
  }

  public subscribe(listener: AudioStateListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emitChange(): void {
    const playing = this.isPlaying();
    for (const fn of this.listeners) {
      try {
        fn(this.enabled, playing);
      } catch {
        // Ignore subscriber error
      }
    }
  }

  private configureAudioSession(): void {
    if (typeof navigator === 'undefined') return;
    const nav = navigator as Navigator & {
      audioSession?: { type: string };
    };
    if (nav.audioSession && typeof nav.audioSession === 'object') {
      try {
        if (nav.audioSession.type !== 'playback') {
          nav.audioSession.type = 'playback';
        }
      } catch {
        // Ignore unsupported audioSession mutation
      }
    }
  }

  private unlockSilentHtmlAudio(): void {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return;
    if (this.silentAudioUnlocked) return;
    try {
      if (!this.silentAudioEl) {
        const el = new Audio(SILENT_AUDIO_SRC) as HTMLAudioElement & { playsInline?: boolean };
        el.preload = 'auto';
        el.loop = false;
        el.playsInline = true;
        el.setAttribute('playsinline', '');
        el.setAttribute('webkit-playsinline', '');
        // Keep unmuted (PCM samples in silence.wav are zero-amplitude) so iOS routes Web Audio through playback channel
        el.muted = false;
        el.volume = 0.01;
        this.silentAudioEl = el;
      }
      const playPromise = this.silentAudioEl.play();
      if (playPromise && typeof playPromise.then === 'function') {
        void playPromise
          .then(() => {
            this.silentAudioUnlocked = true;
            if (this.ctx?.state === 'running') {
              this.removeGestureUnlock();
            }
          })
          .catch(() => undefined);
      } else {
        this.silentAudioUnlocked = true;
      }
    } catch {
      // Ignore HTMLAudio errors in headless/restricted environments
    }
  }

  private isContextSuspendedOrInterrupted(ctx: AudioContext): boolean {
    const state = ctx.state as AudioContextState | 'interrupted';
    return state === 'suspended' || state === 'interrupted';
  }

  private unlockAndStartAmbience(): void {
    if (!this.enabled) return;
    this.configureAudioSession();
    this.unlockSilentHtmlAudio();
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (!this.ambientNodes) {
      this.startSubtleAmbience();
    }
    if (ctx.state === 'running') {
      this.ambientNodes?.activateRunning();
      this.removeGestureUnlock();
      this.emitChange();
      return;
    }
    if (this.isContextSuspendedOrInterrupted(ctx)) {
      void ctx
        .resume()
        .then(() => {
          if (!this.enabled) return;
          if (!this.ambientNodes) {
            this.startSubtleAmbience();
          }
          if (this.ctx?.state === 'running') {
            this.ambientNodes?.activateRunning();
            this.removeGestureUnlock();
          }
          this.emitChange();
        })
        .catch(() => undefined);
    }
  }

  private bindGestureUnlock(): void {
    if (this.gestureListenersBound || typeof window === 'undefined') return;
    this.gestureListenersBound = true;

    const resumeIfEnabled = (ev?: Event) => {
      if (!this.enabled) return;
      if (
        ev &&
        ev.type !== 'click' &&
        typeof Element !== 'undefined' &&
        ev.target instanceof Element &&
        ev.target.closest('[data-sacred-audio-toggle]')
      ) {
        return;
      }
      const wasPlaying = this.isPlaying();
      this.unlockAndStartAmbience();
      const fromOtherElement =
        Boolean(ev) &&
        typeof Element !== 'undefined' &&
        ev!.target instanceof Element &&
        !ev!.target.closest('[data-sacred-audio-toggle]');
      if (!wasPlaying && this.ctx && !fromOtherElement) {
        this.unlockedThisGestureTurn = true;
        if (this.unlockedResetTimer !== null) {
          clearTimeout(this.unlockedResetTimer);
        }
        this.unlockedResetTimer = setTimeout(() => {
          this.unlockedThisGestureTurn = false;
          this.unlockedResetTimer = null;
        }, 120);
      }
    };
    this.boundGestureHandler = resumeIfEnabled;

    for (const evt of GESTURE_UNLOCK_EVENTS) {
      window.addEventListener(evt, resumeIfEnabled, { passive: true });
    }
  }

  private removeGestureUnlock(): void {
    if (!this.gestureListenersBound || typeof window === 'undefined' || !this.boundGestureHandler) {
      return;
    }
    for (const evt of GESTURE_UNLOCK_EVENTS) {
      window.removeEventListener(evt, this.boundGestureHandler);
    }
    this.gestureListenersBound = false;
    this.boundGestureHandler = null;
  }

  private bindLifecycleListeners(): void {
    if (this.visibilityListenersBound || typeof window === 'undefined' || typeof document === 'undefined') {
      return;
    }
    this.visibilityListenersBound = true;

    const handleHide = () => {
      if (!this.ambientNodes || !this.ctx) return;
      this.pausedByVisibility = true;
      this.ambientNodes.pauseMelodyLoop();
      if (this.ctx.state === 'running') {
        void this.ctx.suspend().catch(() => undefined);
      }
      this.emitChange();
    };

    const handleVisible = () => {
      if (!this.enabled) return;
      if (!this.ctx && !this.pausedByVisibility) return;
      if (
        this.pausedByVisibility ||
        !this.ctx ||
        this.isContextSuspendedOrInterrupted(this.ctx)
      ) {
        this.pausedByVisibility = false;
        this.unlockAndStartAmbience();
      }
    };

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        handleHide();
      } else if (document.visibilityState === 'visible') {
        handleVisible();
      }
    });
    window.addEventListener('pagehide', handleHide);
    window.addEventListener('pageshow', handleVisible);
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public isPlaying(): boolean {
    return Boolean(this.enabled && this.ctx && this.ctx.state === 'running' && this.ambientNodes);
  }

  public toggle(): boolean {
    if (this.unlockedThisGestureTurn) {
      this.unlockedThisGestureTurn = false;
      if (this.unlockedResetTimer !== null) {
        clearTimeout(this.unlockedResetTimer);
        this.unlockedResetTimer = null;
      }
      if (!this.isPlaying()) {
        this.setEnabled(true);
      } else {
        this.emitChange();
      }
      return true;
    }
    if (this.enabled && !this.isPlaying()) {
      this.setEnabled(true);
      return true;
    }
    this.setEnabled(!this.enabled);
    return this.enabled;
  }

  public setEnabled(next: boolean): void {
    this.enabled = next;
    this.pausedByVisibility = false;
    this.unlockedThisGestureTurn = false;
    if (this.unlockedResetTimer !== null) {
      clearTimeout(this.unlockedResetTimer);
      this.unlockedResetTimer = null;
    }
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(AUDIO_PREF_KEY, next ? '1' : '0');
      } catch {
        // Ignore storage errors
      }
    }
    if (next) {
      this.openingPhrasePlayed = false;
      this.motifStep = 0;
      this.bindGestureUnlock();
      this.unlockAndStartAmbience();
    } else {
      this.removeGestureUnlock();
      this.stopCharge();
      this.stopAmbience();
    }
    this.emitChange();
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
    if (this.isContextSuspendedOrInterrupted(this.ctx)) {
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
      // Authentic Đàn Tranh pitch bloom ("nhấn nhá" +14 cents settling to root)
      oscMain.frequency.setValueAtTime(freq * 1.008, startTime + 0.035);
      oscMain.frequency.exponentialRampToValueAtTime(freq, startTime + 0.34);

      oscOvertone.type = 'sine';
      oscOvertone.frequency.setValueAtTime(freq * 2, startTime);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(Math.min(4200, freq * 5.2), startTime);
      filter.frequency.exponentialRampToValueAtTime(Math.max(680, freq * 2.2), startTime + durationSec);

      noteGain.gain.setValueAtTime(0.0001, startTime);
      noteGain.gain.linearRampToValueAtTime(gainPeak, startTime + 0.022);
      noteGain.gain.exponentialRampToValueAtTime(0.0004, startTime + durationSec);

      const overtoneGain = ctx.createGain();
      overtoneGain.gain.value = 0.42;

      oscMain.connect(filter);
      oscOvertone.connect(overtoneGain);
      overtoneGain.connect(filter);
      filter.connect(noteGain);
      noteGain.connect(dest);
      noteGain.connect(echoIn);

      oscMain.start(startTime);
      oscOvertone.start(startTime);
      oscMain.stop(startTime + durationSec + 0.06);
      oscOvertone.stop(startTime + durationSec + 0.06);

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

  /** Warm Vietnamese Tiêu / Sáo Trúc breathy sustained melody note with gentle vibrato */
  private scheduleBambooFluteNote(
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
      const osc = ctx.createOscillator();
      const harmonic = ctx.createOscillator();
      const vib = ctx.createOscillator();
      const vibGain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      const env = ctx.createGain();
      const harmGain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * 0.994, startTime);
      osc.frequency.exponentialRampToValueAtTime(freq, startTime + 0.22);

      harmonic.type = 'triangle';
      harmonic.frequency.setValueAtTime(freq * 2, startTime);
      harmGain.gain.value = 0.24;

      vib.type = 'sine';
      vib.frequency.value = 5.1;
      vibGain.gain.setValueAtTime(0.2, startTime);
      vibGain.gain.linearRampToValueAtTime(freq * 0.0085, startTime + 0.55);

      vib.connect(vibGain);
      vibGain.connect(osc.frequency);

      filter.type = 'lowpass';
      filter.frequency.value = Math.min(2600, freq * 3.6);

      env.gain.setValueAtTime(0.0001, startTime);
      env.gain.linearRampToValueAtTime(gainPeak, startTime + 0.28);
      env.gain.setValueAtTime(gainPeak * 0.88, startTime + durationSec * 0.58);
      env.gain.exponentialRampToValueAtTime(0.0004, startTime + durationSec);

      osc.connect(filter);
      harmonic.connect(harmGain);
      harmGain.connect(filter);
      filter.connect(env);
      env.connect(dest);
      env.connect(echoIn);

      osc.start(startTime);
      harmonic.start(startTime);
      vib.start(startTime);
      osc.stop(startTime + durationSec + 0.06);
      harmonic.stop(startTime + durationSec + 0.06);
      vib.stop(startTime + durationSec + 0.06);

      const stopFn = () => {
        try {
          osc.stop();
          harmonic.stop();
          vib.stop();
          env.disconnect();
        } catch {
          // Ignore
        }
      };
      stopRegistry.add(stopFn);
      osc.onended = () => {
        stopRegistry.delete(stopFn);
      };
    } catch {
      // Ignore scheduling errors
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
      // Upward-weighted Đại Hồng Chung & Khánh Đồng (220–660 Hz) so laptop & mobile micro-speakers project clearly
      const partials = [
        { freq: 220.0, amp: 0.28, decay: 3.6 },
        { freq: 293.66, amp: 0.22, decay: 3.1 },
        { freq: 441.2, amp: 0.16, decay: 2.4 },
        { freq: 659.25, amp: 0.1, decay: 1.8 },
      ];
      for (const p of partials) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(p.freq, startTime);
        gain.gain.setValueAtTime(0.0001, startTime);
        gain.gain.linearRampToValueAtTime(p.amp, startTime + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0003, startTime + p.decay);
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
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -10;
      compressor.knee.value = 12;
      compressor.ratio.value = 4;
      compressor.attack.value = 0.005;
      compressor.release.value = 0.18;

      const masterGain = ctx.createGain();
      const droneFilter = ctx.createBiquadFilter();
      const drone1 = ctx.createOscillator();
      const drone2 = ctx.createOscillator();
      const drone3 = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();

      // Sanctuary courtyard echo network routed directly to compressor (not attenuated twice by masterGain)
      const echoDelay = ctx.createDelay(1.0);
      const echoFeedback = ctx.createGain();
      const echoFilter = ctx.createBiquadFilter();
      const echoWetGain = ctx.createGain();

      echoDelay.delayTime.value = 0.35;
      echoFeedback.gain.value = 0.36;
      echoFilter.type = 'lowpass';
      echoFilter.frequency.value = 2100;
      echoWetGain.gain.value = 0.42;

      echoDelay.connect(echoFilter);
      echoFilter.connect(echoFeedback);
      echoFeedback.connect(echoDelay);
      echoFilter.connect(echoWetGain);
      echoWetGain.connect(compressor);

      // Upward-weighted sanctuary drone (220 Hz A3 + 293.66 Hz D4 + 440 Hz A4 shimmer) for mobile/laptop speaker projection
      drone1.type = 'sine';
      drone1.frequency.value = 220.0; // A3
      drone2.type = 'triangle';
      drone2.frequency.value = 293.66; // D4
      drone3.type = 'sine';
      drone3.frequency.value = 440.0; // A4 shimmer

      droneFilter.type = 'lowpass';
      droneFilter.frequency.value = 820;

      lfo.type = 'sine';
      lfo.frequency.value = 0.12;
      lfoGain.gain.value = 140;
      lfo.connect(lfoGain);
      lfoGain.connect(droneFilter.frequency);

      const droneGain = ctx.createGain();
      droneGain.gain.value = 0.16;
      const drone3Gain = ctx.createGain();
      drone3Gain.gain.value = 0.22;

      drone1.connect(droneFilter);
      drone2.connect(droneFilter);
      drone3.connect(drone3Gain);
      drone3Gain.connect(droneFilter);
      droneFilter.connect(droneGain);
      droneGain.connect(masterGain);

      masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
      masterGain.connect(compressor);
      compressor.connect(ctx.destination);

      drone1.start();
      drone2.start();
      drone3.start();
      lfo.start();

      const activeNoteStops = new Set<() => void>();

      const playPhrase = () => {
        if (!this.enabled || !this.ctx || !this.ambientNodes) return;
        if (this.ctx.state !== 'running') {
          if (this.isContextSuspendedOrInterrupted(this.ctx)) {
            void this.ctx.resume().catch(() => undefined);
          }
          return;
        }
        this.openingPhrasePlayed = true;
        const motif = SANCTUARY_MOTIFS[this.motifStep % SANCTUARY_MOTIFS.length]!;
        const baseNow = this.ctx.currentTime + 0.03;

        if (this.motifStep % 3 === 0) {
          this.scheduleDistantTempleBell(this.ctx, masterGain, echoDelay, baseNow, activeNoteStops);
        }

        // Sustained Tiêu trúc melody note on alternate phrases (kept active regardless of prefers-reduced-motion)
        if (this.motifStep % 2 === 1) {
          const fluteIdx = motif[motif.length - 1] ?? 3;
          const fluteHz = PENTATONIC_HZ[fluteIdx] ?? 440.0;
          this.scheduleBambooFluteNote(
            this.ctx,
            masterGain,
            echoDelay,
            fluteHz,
            baseNow + 0.16,
            0.26,
            2.4,
            activeNoteStops,
          );
        }

        // Plucked Đàn Tranh silk-bronze pentatonic arpeggio
        const noteCount = motif.length;
        for (let i = 0; i < noteCount; i++) {
          const noteIdx = motif[i] ?? 0;
          const hz = PENTATONIC_HZ[noteIdx] ?? 293.66;
          const offset = i * 0.56 + (i === noteCount - 1 ? 0.1 : 0);
          const peak = i === 0 ? 0.42 : 0.36;
          this.schedulePluckedSilkNote(
            this.ctx,
            masterGain,
            echoDelay,
            hz,
            baseNow + offset,
            peak,
            2.4,
            activeNoteStops,
          );
        }
        this.motifStep = (this.motifStep + 1) % 24;
      };

      const startMelodyLoop = () => {
        if (!this.ambientNodes || this.ambientNodes.melodyTimer !== null) return;
        this.ambientNodes.melodyTimer = setInterval(() => {
          playPhrase();
        }, 3200);
      };

      const pauseMelodyLoop = () => {
        if (!this.ambientNodes) return;
        if (this.ambientNodes.melodyTimer !== null) {
          clearInterval(this.ambientNodes.melodyTimer);
          this.ambientNodes.melodyTimer = null;
        }
      };

      const activateRunning = () => {
        if (!this.enabled || !this.ctx || !this.ambientNodes || this.ctx.state !== 'running') return;
        const now = this.ctx.currentTime;
        if (!this.ambientNodes.gainRamped) {
          this.ambientNodes.gainRamped = true;
          masterGain.gain.cancelScheduledValues(now);
          masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), now);
          masterGain.gain.linearRampToValueAtTime(TARGET_MASTER_GAIN, now + 0.45);
        }
        if (!this.openingPhrasePlayed) {
          playPhrase();
        }
        startMelodyLoop();
      };

      // Ensure masterGain ramp + opening phrase fire cleanly once AudioContext transitions to 'running'
      ctx.onstatechange = () => {
        if (this.enabled && this.ctx?.state === 'running') {
          this.ambientNodes?.activateRunning();
          this.removeGestureUnlock();
        } else if (this.enabled && this.ctx && this.isContextSuspendedOrInterrupted(this.ctx)) {
          this.bindGestureUnlock();
        }
        this.emitChange();
      };

      this.ambientNodes = {
        drone1,
        drone2,
        drone3,
        lfo,
        lfoGain,
        masterGain,
        compressor,
        echoDelay,
        echoFeedback,
        echoFilter,
        echoWetGain,
        melodyTimer: null,
        activeNoteStops,
        gainRamped: false,
        startMelodyLoop,
        pauseMelodyLoop,
        activateRunning,
      };

      if (ctx.state === 'running') {
        activateRunning();
      }
    } catch {
      this.ambientNodes = null;
    }
  }

  private stopAmbience(): void {
    if (!this.ambientNodes) return;
    const nodes = this.ambientNodes;
    this.ambientNodes = null;

    nodes.pauseMelodyLoop();

    if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      nodes.masterGain.gain.setTargetAtTime(0.0001, now, 0.1);
      nodes.echoWetGain.gain.setTargetAtTime(0.0001, now, 0.08);
      setTimeout(() => {
        for (const stopNote of nodes.activeNoteStops) {
          stopNote();
        }
        nodes.activeNoteStops.clear();
        try {
          nodes.drone1.stop();
          nodes.drone2.stop();
          nodes.drone3.stop();
          nodes.lfo.stop();
          nodes.echoFeedback.disconnect();
          nodes.echoFilter.disconnect();
          nodes.echoDelay.disconnect();
          nodes.echoWetGain.disconnect();
          nodes.masterGain.disconnect();
          nodes.compressor.disconnect();
        } catch {
          // Ignore stop errors
        }
      }, 260);
    } catch {
      // Ignore teardown errors
    }
  }

  public triggerHaptic(pattern: number | number[] = 10): void {
    if (this.isReducedMotion()) return;
    if (
      typeof navigator !== 'undefined' &&
      typeof navigator.vibrate === 'function' &&
      navigator.userActivation?.hasBeenActive
    ) {
      try {
        navigator.vibrate(pattern);
      } catch {
        // Ignore unsupported vibration
      }
    }
  }

  /** Subtle bamboo scroll tick when scrolling long Sắc Phong chapters */
  public playScrollBambooTick(): void {
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (nowMs - this.lastScrollTickMs < 240) return;
    this.lastScrollTickMs = nowMs;

    if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(290, now + 0.026);
    gain.gain.setValueAtTime(0.028, now);
    gain.gain.exponentialRampToValueAtTime(0.0003, now + 0.032);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.036);
  }

  /** Delicate silk/gold harmonic glint on hover micro-interactions (throttled) */
  public playHoverGlint(branchHint = 2): void {
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (nowMs - this.lastHoverGlintMs < 140) return;
    this.lastHoverGlintMs = nowMs;

    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const freq = (PENTATONIC_HZ[((branchHint % 6) + 6) % 6] ?? 440) * 1.5;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.036, now);
    gain.gain.exponentialRampToValueAtTime(0.0004, now + 0.13);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  /** Tactile swipe / scroll-flip cadence when rotating sequential Kim Sách cards */
  public playSwipeWhoosh(direction: -1 | 1 = 1): void {
    this.triggerHaptic(8);
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    const startHz = direction > 0 ? 270 : 410;
    const endHz = direction > 0 ? 440 : 250;
    osc.frequency.setValueAtTime(startHz, now);
    osc.frequency.exponentialRampToValueAtTime(endHz, now + 0.11);
    gain.gain.setValueAtTime(0.085, now);
    gain.gain.exponentialRampToValueAtTime(0.0006, now + 0.125);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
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
    osc.frequency.setValueAtTime(980, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.034);

    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.04);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.045);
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
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(210, now + 0.07);

    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.08);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.085);
  }

  /** Singing bronze bell chime (khánh đồng) mapped to 12 Earthly Branches */
  public playBellHarmonic(branchIndex = 0, volume = 0.16): void {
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

      const amp = volume / (idx * 1.8 + 1);
      const decay = 0.95 / (idx * 0.55 + 1);
      gain.gain.setValueAtTime(amp, now);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + decay);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + decay + 0.05);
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
    osc.frequency.setValueAtTime(146.83, now);
    osc.frequency.exponentialRampToValueAtTime(293.66, now + 1.2);

    gain.gain.setValueAtTime(0.02, now);
    gain.gain.linearRampToValueAtTime(0.15, now + 1.15);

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
    drumOsc.frequency.setValueAtTime(165, now);
    drumOsc.frequency.exponentialRampToValueAtTime(52, now + 0.44);
    drumGain.gain.setValueAtTime(0.26, now);
    drumGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.56);
    drumOsc.connect(drumGain);
    drumGain.connect(ctx.destination);
    drumOsc.start(now);
    drumOsc.stop(now + 0.6);

    // Golden bell shimmer overtone
    this.playBellHarmonic(4, 0.18);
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
      gain.gain.setValueAtTime(0.11 * clamped * (idx === 0 ? 1 : 0.65), now);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.18);
    });
  }
}

export const sacredAudio = new SacredAudioEngine();
