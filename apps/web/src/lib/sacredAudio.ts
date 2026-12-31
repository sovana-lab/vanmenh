/**
 * Real-recording Dual-Deck HTMLAudio Crossfade Player + Subtle Web Audio Ritual SFX & Haptics
 * - Zero network load on initial page visit (decks created lazily with preload='none', src assigned only on enable)
 * - Smooth ~1.0s stepped crossfade between 4 real ambient recordings (Cổ Cầm, Mưa Đêm, Chuông Xoay, Suối Rừng)
 * - Smooth TTS ducking (20% volume) and clean visibilitychange pause/resume
 * - Softened tactile Web Audio SFX (phách gỗ, khánh đồng, lẫy đồng, đồng xu, ấn triện) scaled by sfxEnabled & sfxVolume
 */

import type { FiveElementVi } from '../types/viewModels';
import {
  ELEMENT_AUDIO_RECOMMENDATIONS,
  normalizeSacredAudioPrefs,
  readStoredSacredAudioPrefs,
  resolveEffectiveSoundscape,
  SOUNDSCAPE_BY_ID,
  writeStoredSacredAudioPrefs,
  type AudioSceneId,
  type SacredAudioPrefs,
  type SoundscapeId,
  type SoundscapePreset,
} from './sacredAudioPrefs';

const AUDIO_PREF_KEY = 'vanmenh.sacredAudioEnabled.v1';

// Vietnamese Ngũ Cung frequencies (Hz) for subtle ritual chimes & hover glints
const PENTATONIC_HZ = [293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99] as const;

type AudioStateListener = (enabled: boolean, playing: boolean) => void;
type DeckId = 'A' | 'B';

const GESTURE_UNLOCK_EVENTS = ['click', 'touchend', 'pointerup', 'keydown'] as const;
const CROSSFADE_STEPS = 20;
const CROSSFADE_STEP_MS = 50; // 20 * 50ms = 1.0s smooth crossfade
const VOLUME_RAMP_STEPS = 8;
const VOLUME_RAMP_STEP_MS = 35; // ~280ms smooth volume/ducking ramp
const BGM_HEADROOM = 0.85;
const DUCK_MULTIPLIER = 0.25;
const LOOP_FADE_SEC = 1.2;
const SILENCE_TRIM_THRESHOLD = 0.0015;

export function computeGaplessLoopBounds(buffer: AudioBuffer): {
  loopStart: number;
  loopEnd: number;
} {
  const duration = Number.isFinite(buffer.duration) ? buffer.duration : 0;
  if (duration <= 0 || buffer.length <= 0 || buffer.sampleRate <= 0) {
    return { loopStart: 0, loopEnd: Math.max(0, duration) };
  }
  const channels = Math.max(1, buffer.numberOfChannels || 1);
  let startSample = 0;
  let endSample = buffer.length - 1;

  try {
    const channelArrays: Float32Array[] = [];
    for (let c = 0; c < channels; c += 1) {
      channelArrays.push(buffer.getChannelData(c));
    }

    while (startSample < endSample) {
      let peak = 0;
      for (let c = 0; c < channelArrays.length; c += 1) {
        const val = Math.abs(channelArrays[c]![startSample] ?? 0);
        if (val > peak) peak = val;
      }
      if (peak >= SILENCE_TRIM_THRESHOLD) break;
      startSample += 1;
    }

    while (endSample > startSample) {
      let peak = 0;
      for (let c = 0; c < channelArrays.length; c += 1) {
        const val = Math.abs(channelArrays[c]![endSample] ?? 0);
        if (val > peak) peak = val;
      }
      if (peak >= SILENCE_TRIM_THRESHOLD) break;
      endSample -= 1;
    }
  } catch {
    return { loopStart: 0, loopEnd: duration };
  }

  const loopStart = startSample / buffer.sampleRate;
  const loopEnd = (endSample + 1) / buffer.sampleRate;
  if (!Number.isFinite(loopStart) || !Number.isFinite(loopEnd) || loopEnd - loopStart < 0.5) {
    return { loopStart: 0, loopEnd: duration };
  }
  return {
    loopStart: Math.max(0, loopStart),
    loopEnd: Math.min(duration, loopEnd),
  };
}

function clampVolume(v: number): number {
  if (!Number.isFinite(v)) return 0;
  return Math.max(0, Math.min(1, v));
}

class SacredAudioEngine {
  private ctx: AudioContext | null = null;
  private enabled = false;
  private prefs: SacredAudioPrefs = readStoredSacredAudioPrefs();
  private scene: AudioSceneId = 'sanctuary';
  private duckSources = new Set<string>();

  // Dual-Deck HTMLAudio player state (lazy-initialized on enable)
  private deckA: HTMLAudioElement | null = null;
  private deckB: HTMLAudioElement | null = null;
  private activeDeck: DeckId | null = null;
  private activeSrc: string | null = null;
  private deckPlaying = false;
  private loopCrossfadeInFlight = false;
  private fadeTimer: ReturnType<typeof setInterval> | null = null;
  private playbackGen = 0;

  // WebAudio AudioBufferSourceNode gapless loop state
  private audioBufferCache = new Map<string, AudioBuffer>();
  private webAudioSource: AudioBufferSourceNode | null = null;
  private webAudioGain: GainNode | null = null;
  private webAudioBgmSrc: string | null = null;
  private webAudioBgmPlaying = false;
  private webAudioLoadGen = 0;

  // Ritual SFX & lifecycle state
  private pendingGesture = false;
  private chargeStopFn: (() => void) | null = null;
  private lastHoverGlintMs = 0;
  private lastScrollTickMs = 0;
  private lastCompanionWhisperMs = 0;
  private gestureListenersBound = false;
  private boundGestureHandler: ((ev?: Event) => void) | null = null;
  private unlockedThisGestureTurn = false;
  private unlockedResetTimer: ReturnType<typeof setTimeout> | null = null;
  private visibilityListenersBound = false;
  private pausedByVisibility = false;
  private listeners = new Set<AudioStateListener>();

  constructor() {
    if (typeof window !== 'undefined') {
      try {
        // Default OFF on fresh visits so shared links never auto-play before explicit user opt-in
        const stored = window.localStorage.getItem(AUDIO_PREF_KEY);
        this.enabled = stored === '1';
      } catch {
        this.enabled = false;
      }
      this.bindLifecycleListeners();
      if (this.enabled) {
        this.pendingGesture = true;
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

  private isContextSuspendedOrInterrupted(ctx: AudioContext): boolean {
    const state = ctx.state as AudioContextState | 'interrupted';
    return state === 'suspended' || state === 'interrupted';
  }

  private createDeckElement(id: DeckId): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    try {
      const el = new Audio() as HTMLAudioElement & { playsInline?: boolean };
      el.loop = false;
      el.preload = 'none';
      el.playsInline = true;
      el.setAttribute('playsinline', '');
      el.setAttribute('webkit-playsinline', '');
      el.volume = 0;

      const handleTimeOrEnd = (isEndEvent: boolean) => {
        if (
          this.activeDeck !== id ||
          !this.deckPlaying ||
          !this.enabled ||
          !this.prefs.bgmEnabled ||
          this.webAudioBgmPlaying ||
          !this.activeSrc
        ) {
          return;
        }
        if (isEndEvent) {
          this.triggerLoopCrossfade(id, el);
          return;
        }
        if (
          !this.loopCrossfadeInFlight &&
          Number.isFinite(el.duration) &&
          el.duration > LOOP_FADE_SEC * 2 &&
          el.currentTime >= el.duration - LOOP_FADE_SEC - 0.15
        ) {
          this.triggerLoopCrossfade(id, el);
        }
      };

      el.addEventListener?.('timeupdate', () => handleTimeOrEnd(false));
      el.addEventListener?.('ended', () => handleTimeOrEnd(true));
      return el;
    } catch {
      return null;
    }
  }

  private ensureDeck(id: DeckId): HTMLAudioElement | null {
    if (id === 'A') {
      if (!this.deckA) this.deckA = this.createDeckElement('A');
      return this.deckA;
    }
    if (!this.deckB) this.deckB = this.createDeckElement('B');
    return this.deckB;
  }

  private triggerLoopCrossfade(outgoingId: DeckId, outgoingDeck: HTMLAudioElement): void {
    const src = this.activeSrc;
    if (!src || !this.enabled || !this.prefs.bgmEnabled) return;
    this.loopCrossfadeInFlight = true;
    const incomingId: DeckId = outgoingId === 'A' ? 'B' : 'A';
    const incomingDeck = this.ensureDeck(incomingId);
    if (!incomingDeck) {
      this.loopCrossfadeInFlight = false;
      return;
    }
    if (incomingDeck.getAttribute?.('src') !== src) {
      incomingDeck.src = src;
    }
    try {
      incomingDeck.currentTime = 0;
    } catch {
      // Ignore currentTime errors on unready elements
    }
    incomingDeck.volume = 0;
    this.activeDeck = incomingId;
    this.startDeckPlayback(incomingDeck, this.computeTargetBgmVolume(), outgoingDeck);
  }

  private getDeck(id: DeckId | null): HTMLAudioElement | null {
    if (id === 'A') return this.deckA;
    if (id === 'B') return this.deckB;
    return null;
  }

  private cancelFade(): void {
    if (this.fadeTimer !== null) {
      clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
  }

  private computeTargetBgmVolume(): number {
    if (!this.enabled || !this.prefs.bgmEnabled) return 0;
    const base = clampVolume(this.prefs.bgmVolume);
    if (base <= 0.005) return 0;
    const duckFactor = this.duckSources.size > 0 ? DUCK_MULTIPLIER : 1;
    return clampVolume(base * BGM_HEADROOM * duckFactor);
  }

  private isHtmlDeckPlaying(): boolean {
    if (!this.deckPlaying) return false;
    const deck = this.getDeck(this.activeDeck);
    return Boolean(deck && this.activeSrc);
  }

  private isWebAudioBgmPlaying(): boolean {
    return Boolean(
      this.webAudioBgmPlaying &&
        this.webAudioSource &&
        this.ctx &&
        this.ctx.state === 'running',
    );
  }

  private stopWebAudioBgm(immediate = false): void {
    this.webAudioLoadGen += 1;
    const source = this.webAudioSource;
    const gain = this.webAudioGain;
    this.webAudioSource = null;
    this.webAudioGain = null;
    this.webAudioBgmPlaying = false;
    this.webAudioBgmSrc = null;

    if (!source) return;
    try {
      if (!immediate && gain && this.ctx && this.ctx.state === 'running') {
        const t = this.ctx.currentTime;
        gain.gain.cancelScheduledValues?.(t);
        gain.gain.setTargetAtTime(0.0001, t, 0.06);
        source.stop(t + 0.25);
      } else {
        source.stop();
      }
    } catch {
      // Ignore already stopped source
    }
  }

  private updateWebAudioBgmGain(pauseWhenZero = false): void {
    if (!this.webAudioBgmPlaying || !this.webAudioGain || !this.ctx) return;
    const target = this.computeTargetBgmVolume();
    const now = this.ctx.currentTime;
    try {
      this.webAudioGain.gain.cancelScheduledValues?.(now);
      this.webAudioGain.gain.setTargetAtTime(Math.max(0.0001, target), now, 0.08);
    } catch {
      // Ignore WebAudio scheduling errors
    }
    if (pauseWhenZero && target <= 0.001) {
      this.stopWebAudioBgm(false);
      this.emitChange();
    }
  }

  private canUseWebAudioBufferLoop(): boolean {
    return Boolean(
      this.ctx &&
        this.ctx.state === 'running' &&
        typeof this.ctx.createBufferSource === 'function' &&
        typeof this.ctx.decodeAudioData === 'function' &&
        typeof fetch === 'function',
    );
  }

  private startWebAudioBufferLoop(src: string, buffer: AudioBuffer): boolean {
    if (!this.enabled || !this.prefs.bgmEnabled || !this.ctx || this.ctx.state !== 'running') {
      return false;
    }
    if (typeof this.ctx.createBufferSource !== 'function' || typeof this.ctx.createGain !== 'function') {
      return false;
    }

    // Stop any previous WebAudio loop node cleanly
    const prevSource = this.webAudioSource;
    const prevGain = this.webAudioGain;
    if (prevSource) {
      try {
        if (prevGain) {
          const t = this.ctx.currentTime;
          prevGain.gain.cancelScheduledValues?.(t);
          prevGain.gain.setTargetAtTime(0.0001, t, 0.12);
          prevSource.stop(t + 0.5);
        } else {
          prevSource.stop();
        }
      } catch {
        // Ignore
      }
    }

    try {
      const ctx = this.ctx;
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      const { loopStart, loopEnd } = computeGaplessLoopBounds(buffer);
      source.loop = true;
      source.loopStart = loopStart;
      source.loopEnd = loopEnd;

      const gain = ctx.createGain();
      const now = ctx.currentTime;
      const target = Math.max(0.0001, this.computeTargetBgmVolume());
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(target, now + 0.55);

      source.connect(gain);
      gain.connect(ctx.destination);
      source.start(now, loopStart);

      this.webAudioSource = source;
      this.webAudioGain = gain;
      this.webAudioBgmSrc = src;
      this.webAudioBgmPlaying = true;
      this.activeSrc = src;
      this.pendingGesture = false;
      this.removeGestureUnlock();

      // Fade out and stop any HTML deck that was bridging initial load
      if (this.deckPlaying) {
        this.pauseDecks(false);
      }

      this.emitChange();
      return true;
    } catch {
      return false;
    }
  }

  private scheduleWebAudioBufferUpgrade(src: string): void {
    if (!this.canUseWebAudioBufferLoop()) return;
    const cached = this.audioBufferCache.get(src);
    if (cached) {
      this.startWebAudioBufferLoop(src, cached);
      return;
    }

    const loadGen = ++this.webAudioLoadGen;
    const ctx = this.ctx!;
    void fetch(src)
      .then((res) => {
        if (!res.ok) throw new Error('Audio fetch failed');
        return res.arrayBuffer();
      })
      .then((arrayBuffer) => ctx.decodeAudioData(arrayBuffer))
      .then((decoded) => {
        this.audioBufferCache.set(src, decoded);
        if (
          loadGen !== this.webAudioLoadGen ||
          !this.enabled ||
          !this.prefs.bgmEnabled ||
          this.activeSrc !== src ||
          !this.ctx ||
          this.ctx.state !== 'running'
        ) {
          return;
        }
        this.startWebAudioBufferLoop(src, decoded);
      })
      .catch(() => {
        // Keep Dual-Deck HTMLAudio overlapping crossfade active seamlessly
      });
  }

  private stopDeck(deck: HTMLAudioElement | null): void {
    if (!deck) return;
    if (deck.paused && !deck.getAttribute?.('src')) {
      deck.volume = 0;
      return;
    }
    try {
      deck.volume = 0;
      deck.pause();
    } catch {
      // Ignore pause errors in headless environments
    }
  }

  private pauseDecks(resetActiveSrc = false): void {
    this.playbackGen += 1;
    this.loopCrossfadeInFlight = false;
    this.cancelFade();
    this.stopDeck(this.deckA);
    this.stopDeck(this.deckB);
    this.deckPlaying = false;
    if (resetActiveSrc) {
      this.activeSrc = null;
      this.activeDeck = null;
    }
  }

  private rampActiveDeckVolume(pauseWhenZero = false): void {
    if (this.webAudioBgmPlaying) {
      this.updateWebAudioBgmGain(pauseWhenZero);
      return;
    }
    const gen = ++this.playbackGen;
    this.cancelFade();
    if (this.activeDeck) {
      const otherDeck = this.getDeck(this.activeDeck === 'A' ? 'B' : 'A');
      this.stopDeck(otherDeck);
    }
    const deck = this.getDeck(this.activeDeck);
    if (!deck) return;

    const target = this.computeTargetBgmVolume();
    const startVol = clampVolume(deck.volume);

    if (Math.abs(target - startVol) < 0.004) {
      deck.volume = target;
      if (pauseWhenZero && target <= 0.001) {
        try {
          deck.pause();
        } catch {
          // Ignore
        }
        this.deckPlaying = false;
        this.emitChange();
      }
      return;
    }

    let step = 0;
    this.fadeTimer = setInterval(() => {
      if (gen !== this.playbackGen) {
        this.cancelFade();
        return;
      }
      step += 1;
      const ratio = Math.min(1, step / VOLUME_RAMP_STEPS);
      const currentTarget = this.computeTargetBgmVolume();
      deck.volume = clampVolume(startVol + (currentTarget - startVol) * ratio);
      if (step >= VOLUME_RAMP_STEPS) {
        this.cancelFade();
        deck.volume = currentTarget;
        if (pauseWhenZero && currentTarget <= 0.001) {
          try {
            deck.pause();
          } catch {
            // Ignore
          }
          this.deckPlaying = false;
          this.emitChange();
        }
      }
    }, VOLUME_RAMP_STEP_MS);
  }

  private startOrCrossfadeBgm(): void {
    if (!this.enabled || !this.prefs.bgmEnabled) {
      this.rampActiveDeckVolume(true);
      return;
    }

    const preset = this.getActivePreset();
    const nextSrc = preset.audioSrc;
    const targetVol = this.computeTargetBgmVolume();

    // If WebAudio gapless buffer loop is already cached & context running, use it directly
    if (this.canUseWebAudioBufferLoop()) {
      if (this.webAudioBgmPlaying && this.webAudioBgmSrc === nextSrc) {
        this.updateWebAudioBgmGain(false);
        return;
      }
      const cached = this.audioBufferCache.get(nextSrc);
      if (cached) {
        if (this.startWebAudioBufferLoop(nextSrc, cached)) {
          return;
        }
      }
    }

    if (this.webAudioBgmPlaying && this.webAudioBgmSrc !== nextSrc) {
      this.stopWebAudioBgm(false);
    }

    // Same track already active on HTML deck: resume if paused, or smoothly adjust volume
    if (this.activeSrc === nextSrc && this.activeDeck) {
      const currentDeck = this.getDeck(this.activeDeck);
      if (currentDeck) {
        if (!this.deckPlaying) {
          this.startDeckPlayback(currentDeck, targetVol, null);
        } else {
          this.rampActiveDeckVolume(false);
        }
        this.scheduleWebAudioBufferUpgrade(nextSrc);
        return;
      }
    }

    // Crossfade to incoming deck
    const outgoingId = this.activeDeck;
    const outgoingDeck = this.getDeck(outgoingId);
    const incomingId: DeckId = outgoingId === 'A' ? 'B' : 'A';
    const incomingDeck = this.ensureDeck(incomingId);
    if (!incomingDeck) return;

    // Assign src lazily only when actually starting playback
    if (incomingDeck.getAttribute?.('src') !== nextSrc) {
      incomingDeck.src = nextSrc;
    }
    incomingDeck.volume = 0;

    this.activeDeck = incomingId;
    this.activeSrc = nextSrc;
    this.startDeckPlayback(incomingDeck, targetVol, outgoingDeck);
    this.scheduleWebAudioBufferUpgrade(nextSrc);
  }

  private startDeckPlayback(
    incomingDeck: HTMLAudioElement,
    initialTargetVol: number,
    outgoingDeck: HTMLAudioElement | null,
  ): void {
    const gen = ++this.playbackGen;
    this.cancelFade();
    if (!outgoingDeck) {
      const otherDeck = incomingDeck === this.deckA ? this.deckB : this.deckA;
      if (otherDeck && otherDeck !== incomingDeck) {
        this.stopDeck(otherDeck);
      }
    }
    const outgoingStartVol = outgoingDeck ? clampVolume(outgoingDeck.volume) : 0;

    const stopStaleIncoming = () => {
      if (incomingDeck !== this.getDeck(this.activeDeck) || !this.enabled || !this.prefs.bgmEnabled) {
        try {
          incomingDeck.pause();
          incomingDeck.volume = 0;
        } catch {
          // Ignore
        }
      }
    };

    const beginFade = () => {
      if (gen !== this.playbackGen || !this.enabled || !this.prefs.bgmEnabled) {
        this.loopCrossfadeInFlight = false;
        stopStaleIncoming();
        return;
      }
      this.deckPlaying = true;
      this.pendingGesture = false;
      this.removeGestureUnlock();
      this.emitChange();

      let step = 0;
      const startInVol = clampVolume(incomingDeck.volume);
      this.fadeTimer = setInterval(() => {
        if (gen !== this.playbackGen || !this.enabled || !this.prefs.bgmEnabled) {
          this.loopCrossfadeInFlight = false;
          this.cancelFade();
          if (gen === this.playbackGen && outgoingDeck && outgoingDeck !== incomingDeck) {
            this.stopDeck(outgoingDeck);
          }
          return;
        }
        step += 1;
        const progress = Math.min(1, step / CROSSFADE_STEPS);
        const liveTarget = this.computeTargetBgmVolume();
        incomingDeck.volume = clampVolume(startInVol + (liveTarget - startInVol) * progress);
        if (outgoingDeck && outgoingDeck !== incomingDeck) {
          outgoingDeck.volume = clampVolume(outgoingStartVol * (1 - progress));
        }
        if (step >= CROSSFADE_STEPS) {
          this.loopCrossfadeInFlight = false;
          this.cancelFade();
          incomingDeck.volume = liveTarget;
          if (outgoingDeck && outgoingDeck !== incomingDeck) {
            this.stopDeck(outgoingDeck);
          }
        }
      }, CROSSFADE_STEP_MS);
    };

    try {
      const playPromise = incomingDeck.play();
      if (playPromise && typeof playPromise.then === 'function') {
        // Optimistically set initial volume for immediate responsiveness while ramping
        incomingDeck.volume = clampVolume(Math.min(0.02, initialTargetVol));
        void playPromise
          .then(() => {
            if (gen !== this.playbackGen || !this.enabled || !this.prefs.bgmEnabled) {
              this.loopCrossfadeInFlight = false;
              stopStaleIncoming();
              return;
            }
            beginFade();
          })
          .catch(() => {
            if (gen !== this.playbackGen) return;
            this.loopCrossfadeInFlight = false;
            if (outgoingDeck && outgoingDeck !== incomingDeck) {
              this.stopDeck(outgoingDeck);
            }
            // Autoplay blocked until next user gesture
            this.deckPlaying = false;
            if (this.enabled) {
              this.pendingGesture = true;
              this.bindGestureUnlock();
            }
            this.emitChange();
          });
      } else {
        beginFade();
      }
    } catch {
      if (gen !== this.playbackGen) return;
      this.loopCrossfadeInFlight = false;
      if (outgoingDeck && outgoingDeck !== incomingDeck) {
        this.stopDeck(outgoingDeck);
      }
      this.deckPlaying = false;
      this.emitChange();
    }
  }

  private unlockAndStartAmbience(): void {
    if (!this.enabled) return;
    this.configureAudioSession();
    const ctx = this.ensureContext(false);
    if (this.prefs.bgmEnabled) {
      this.startOrCrossfadeBgm();
    }
    if (ctx) {
      if (ctx.state === 'running') {
        if (!this.prefs.bgmEnabled || clampVolume(this.prefs.bgmVolume) <= 0.005) {
          this.pendingGesture = false;
        }
        this.removeGestureUnlock();
        this.emitChange();
        return;
      }
      if (this.isContextSuspendedOrInterrupted(ctx)) {
        this.pendingGesture = true;
        const resumeGen = this.playbackGen;
        void ctx
          .resume()
          .then(() => {
            if (!this.enabled || resumeGen !== this.playbackGen) {
              if ((!this.enabled || this.pausedByVisibility) && this.ctx?.state === 'running') {
                void this.ctx.suspend().catch(() => undefined);
              }
              return;
            }
            if (this.ctx?.state === 'running') {
              if (this.prefs.bgmEnabled && !this.deckPlaying && !this.webAudioBgmPlaying) {
                this.startOrCrossfadeBgm();
              } else {
                this.pendingGesture = false;
              }
              this.removeGestureUnlock();
            }
            this.emitChange();
          })
          .catch(() => undefined);
      }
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
      if (!wasPlaying && (this.ctx || this.activeDeck) && !fromOtherElement) {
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
    if (
      this.visibilityListenersBound ||
      typeof window === 'undefined' ||
      typeof document === 'undefined'
    ) {
      return;
    }
    this.visibilityListenersBound = true;

    const handleHide = () => {
      if (
        !this.enabled &&
        !this.deckPlaying &&
        !this.webAudioBgmPlaying &&
        !this.ctx &&
        !this.chargeStopFn
      ) {
        return;
      }
      this.pausedByVisibility = true;
      this.stopCharge();
      this.pauseDecks(false);
      this.stopWebAudioBgm(true);
      if (this.ctx && this.ctx.state === 'running') {
        void this.ctx.suspend().catch(() => undefined);
      }
      this.emitChange();
    };

    const handleVisible = () => {
      if (!this.enabled) return;
      if (!this.pausedByVisibility && !this.ctx && !this.activeDeck) return;
      if (
        this.pausedByVisibility ||
        (this.ctx && (this.isContextSuspendedOrInterrupted(this.ctx) || this.ctx.state === 'closed')) ||
        (this.prefs.bgmEnabled && !this.deckPlaying && !this.webAudioBgmPlaying)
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

  public isPendingGesture(): boolean {
    if (!this.enabled || this.isPlaying()) return false;
    const needsBgmUnlock = this.prefs.bgmEnabled && clampVolume(this.prefs.bgmVolume) > 0.005;
    const needsCtxUnlock =
      this.prefs.sfxEnabled &&
      clampVolume(this.prefs.sfxVolume) > 0.005 &&
      Boolean(this.ctx && this.isContextSuspendedOrInterrupted(this.ctx));
    return this.pendingGesture && (needsBgmUnlock || needsCtxUnlock || this.gestureListenersBound);
  }

  public isEffectivelyMuted(): boolean {
    if (!this.enabled) return true;
    const bgmActive = this.prefs.bgmEnabled && clampVolume(this.prefs.bgmVolume) > 0.005;
    const sfxActive = this.prefs.sfxEnabled && clampVolume(this.prefs.sfxVolume) > 0.005;
    return !bgmActive && !sfxActive;
  }

  public isPlaying(): boolean {
    if (!this.enabled) return false;
    const hasActiveTrack = this.isHtmlDeckPlaying() || this.isWebAudioBgmPlaying();
    const hasActiveOscillator = Boolean(
      this.chargeStopFn && this.ctx && this.ctx.state === 'running',
    );
    return hasActiveTrack || hasActiveOscillator;
  }

  public resetContextForTests(): void {
    this.stopWebAudioBgm(true);
    this.stopCharge();
    this.audioBufferCache.clear();
    this.ctx = null;
  }

  public getVoiceVolume(): number {
    if (!this.prefs.voiceEnabled) return 0;
    return clampVolume(this.prefs.voiceVolume);
  }

  public getPrefs(): SacredAudioPrefs {
    return { ...this.prefs };
  }

  public getScene(): AudioSceneId {
    return this.scene;
  }

  public getEffectiveSoundscape(): SoundscapeId {
    return resolveEffectiveSoundscape(this.prefs, this.scene);
  }

  public isDucked(): boolean {
    return this.duckSources.size > 0;
  }

  private getActivePreset(): SoundscapePreset {
    return SOUNDSCAPE_BY_ID[this.getEffectiveSoundscape()] ?? SOUNDSCAPE_BY_ID['co-cam'];
  }

  private getSfxScale(): number {
    if (!this.enabled || !this.prefs.sfxEnabled) return 0;
    return clampVolume(this.prefs.sfxVolume);
  }

  private canPlaySfx(): { ctx: AudioContext; sfx: number } | null {
    const sfx = this.getSfxScale();
    if (sfx <= 0.005) return null;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return null;
    return { ctx, sfx };
  }

  public updatePrefs(patch: Partial<SacredAudioPrefs>): SacredAudioPrefs {
    const prevEffective = this.getEffectiveSoundscape();
    const prevBgmEnabled = this.prefs.bgmEnabled;
    const merged: SacredAudioPrefs = normalizeSacredAudioPrefs({
      ...this.prefs,
      ...patch,
    });
    this.prefs = merged;
    writeStoredSacredAudioPrefs(merged);

    if (this.enabled) {
      const nextEffective = this.getEffectiveSoundscape();
      if (!merged.bgmEnabled || clampVolume(merged.bgmVolume) <= 0.005) {
        this.rampActiveDeckVolume(true);
      } else if (
        !prevBgmEnabled ||
        nextEffective !== prevEffective ||
        (!this.deckPlaying && !this.webAudioBgmPlaying)
      ) {
        this.startOrCrossfadeBgm();
      } else {
        this.rampActiveDeckVolume(false);
      }
    }
    this.emitChange();
    return this.getPrefs();
  }

  public setScene(nextScene: AudioSceneId): void {
    if (this.scene === nextScene) return;
    const prevEffective = this.getEffectiveSoundscape();
    this.scene = nextScene;
    const nextEffective = this.getEffectiveSoundscape();
    if (this.enabled && this.prefs.bgmEnabled && prevEffective !== nextEffective) {
      this.startOrCrossfadeBgm();
    }
    this.emitChange();
  }

  public setDucked(nextDucked: boolean, sourceId = 'default'): void {
    const token = sourceId || 'default';
    const wasDucked = this.duckSources.size > 0;
    if (nextDucked) {
      this.duckSources.add(token);
    } else {
      this.duckSources.delete(token);
    }
    const nowDucked = this.duckSources.size > 0;
    if (wasDucked === nowDucked) return;
    if (this.enabled && (this.deckPlaying || this.webAudioBgmPlaying)) {
      this.rampActiveDeckVolume(false);
    }
    this.emitChange();
  }

  public applyElementPreset(element: FiveElementVi): SacredAudioPrefs {
    const rec = ELEMENT_AUDIO_RECOMMENDATIONS[element];
    return this.updatePrefs({
      autoScene: false,
      soundscape: rec.soundscape,
      bgmEnabled: true,
    });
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
    if (this.enabled && this.prefs.bgmEnabled && !this.isPlaying()) {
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
      this.bindGestureUnlock();
      this.unlockAndStartAmbience();
    } else {
      this.pendingGesture = false;
      this.removeGestureUnlock();
      this.stopCharge();
      this.pauseDecks(false);
      this.stopWebAudioBgm(true);
      if (this.ctx && this.ctx.state === 'running') {
        void this.ctx.suspend().catch(() => undefined);
      }
    }
    this.emitChange();
  }

  private isReducedMotion(): boolean {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  private ensureContext(autoResume = true): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (this.ctx?.state === 'closed') {
      this.ctx = null;
      this.stopCharge();
    }
    if (!this.ctx) {
      try {
        const created = new AudioCtx();
        created.onstatechange = () => {
          if (this.ctx === created && created.state === 'closed') {
            this.ctx = null;
            this.stopCharge();
          } else if (this.enabled && this.ctx?.state === 'running') {
            this.removeGestureUnlock();
          } else if (this.enabled && this.ctx && this.isContextSuspendedOrInterrupted(this.ctx)) {
            this.pauseDecks(false);
            this.stopWebAudioBgm(true);
            this.pendingGesture = true;
            this.bindGestureUnlock();
          }
          this.emitChange();
        };
        this.ctx = created;
      } catch {
        return null;
      }
    }
    if (autoResume && this.isContextSuspendedOrInterrupted(this.ctx)) {
      const ctx = this.ctx;
      void ctx
        .resume()
        .then(() => {
          if (!this.enabled || this.pausedByVisibility) {
            void ctx.suspend().catch(() => {});
            return null;
          }
          return ctx;
        })
        .catch(() => undefined);
    }
    return this.ctx;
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

    const sfx = this.getSfxScale();
    if (sfx <= 0.005 || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.exponentialRampToValueAtTime(280, now + 0.026);
    gain.gain.setValueAtTime(0.02 * sfx, now);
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

    const sfx = this.getSfxScale();
    if (sfx <= 0.005) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const freq = (PENTATONIC_HZ[((branchHint % 6) + 6) % 6] ?? 440) * 1.5;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.026 * sfx, now);
    gain.gain.exponentialRampToValueAtTime(0.0004, now + 0.13);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  /** Tactile swipe / scroll-flip cadence when rotating sequential Kim Sách cards */
  public playSwipeWhoosh(direction: -1 | 1 = 1): void {
    this.triggerHaptic(8);
    const sfx = this.getSfxScale();
    if (sfx <= 0.005) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    const startHz = direction > 0 ? 270 : 410;
    const endHz = direction > 0 ? 440 : 250;
    osc.frequency.setValueAtTime(startHz, now);
    osc.frequency.exponentialRampToValueAtTime(endHz, now + 0.11);
    gain.gain.setValueAtTime(0.062 * sfx, now);
    gain.gain.exponentialRampToValueAtTime(0.0006, now + 0.125);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  /** Crisp 30-degree bronze gear detent click when rotating astrolabe rings */
  public playBronzeDetent(): void {
    this.triggerHaptic(6);
    const sfx = this.getSfxScale();
    if (sfx <= 0.005) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(920, now);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.034);

    gain.gain.setValueAtTime(0.085 * sfx, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.04);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.045);
  }

  /** Warm carved ironwood tap (phách gỗ lim) for UI navigation & card selection */
  public playWoodblockTap(): void {
    this.playPalaceTap();
  }

  /** Warm carved ironwood & optional Ngũ Cung resonance for palace selection / UI taps */
  public playPalaceTap(branchIndex?: number): void {
    this.triggerHaptic(8);
    const ready = this.canPlaySfx();
    if (!ready) return;
    const { ctx, sfx } = ready;
    const now = ctx.currentTime;

    const filter =
      typeof ctx.createBiquadFilter === 'function' ? ctx.createBiquadFilter() : null;
    if (filter) {
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1180, now);
      filter.Q.setValueAtTime(0.8, now);
      filter.connect(ctx.destination);
    }
    const outputNode: AudioNode = filter ?? ctx.destination;

    const bodyOsc = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    bodyOsc.type = 'sine';
    bodyOsc.frequency.setValueAtTime(380, now);
    bodyOsc.frequency.exponentialRampToValueAtTime(175, now + 0.075);

    bodyGain.gain.setValueAtTime(0.0001, now);
    bodyGain.gain.linearRampToValueAtTime(0.092 * sfx, now + 0.006);
    bodyGain.gain.exponentialRampToValueAtTime(0.0006, now + 0.088);

    bodyOsc.connect(bodyGain);
    bodyGain.connect(outputNode);
    bodyOsc.start(now);
    bodyOsc.stop(now + 0.095);

    if (typeof branchIndex === 'number' && Number.isFinite(branchIndex)) {
      const safeIdx = ((Math.floor(branchIndex) % 12) + 12) % 12;
      const toneHz = PENTATONIC_HZ[safeIdx % PENTATONIC_HZ.length] ?? 392.0;
      const toneOsc = ctx.createOscillator();
      const toneGain = ctx.createGain();
      toneOsc.type = 'triangle';
      toneOsc.frequency.setValueAtTime(toneHz, now + 0.008);
      toneGain.gain.setValueAtTime(0.0001, now);
      toneGain.gain.linearRampToValueAtTime(0.028 * sfx, now + 0.014);
      toneGain.gain.exponentialRampToValueAtTime(0.0004, now + 0.24);
      toneOsc.connect(toneGain);
      toneGain.connect(outputNode);
      toneOsc.start(now);
      toneOsc.stop(now + 0.26);
    }
  }

  /** Ceremonial singing bronze khánh chime when opening or locking a birth chart */
  public playChartOpeningChime(): void {
    this.triggerHaptic([10, 22, 12]);
    const ready = this.canPlaySfx();
    if (!ready) return;
    const { ctx, sfx } = ready;
    const now = ctx.currentTime;

    const filter =
      typeof ctx.createBiquadFilter === 'function' ? ctx.createBiquadFilter() : null;
    if (filter) {
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2600, now);
      filter.Q.setValueAtTime(0.7, now);
      filter.connect(ctx.destination);
    }
    const outputNode: AudioNode = filter ?? ctx.destination;

    const chordNotes = [293.66, 440.0, 587.33];
    const partials = [1, 1.502, 2.005, 2.98];

    chordNotes.forEach((baseHz, noteIdx) => {
      const onset = now + noteIdx * 0.085;
      partials.forEach((ratio, pIdx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = pIdx === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(baseHz * ratio, onset);
        const amp = (0.068 * sfx) / ((noteIdx * 0.25 + 1) * (pIdx * 1.9 + 1));
        const decay = 1.45 / (pIdx * 0.55 + 1);
        gain.gain.setValueAtTime(0.0001, onset);
        gain.gain.linearRampToValueAtTime(amp, onset + 0.016);
        gain.gain.exponentialRampToValueAtTime(0.0004, onset + decay);
        osc.connect(gain);
        gain.connect(outputNode);
        osc.start(onset);
        osc.stop(onset + decay + 0.05);
      });
    });
  }

  /** Three antique bronze coins tossed onto a lacquer tray with shimmering resonance */
  public playCoinToss(): void {
    this.triggerHaptic([8, 45, 8, 45, 10]);
    const ready = this.canPlaySfx();
    if (!ready) return;
    const { ctx, sfx } = ready;
    const now = ctx.currentTime;

    const hitTimes = [0, 0.095, 0.195, 0.265, 0.34];
    const hitIntensities = [0.85, 0.92, 0.78, 0.44, 0.28];
    const basePartials = [1740, 2610, 3890];

    hitTimes.forEach((offset, hitIdx) => {
      const start = now + offset;
      const intensity = hitIntensities[hitIdx] ?? 0.5;
      const jitter = 0.97 + ((hitIdx * 19) % 7) * 0.01;
      basePartials.forEach((freq, pIdx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = pIdx === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq * jitter, start);
        const amp = (0.065 * intensity * sfx) / (pIdx * 1.4 + 1);
        const decay = (pIdx === 0 ? 0.32 : 0.2) * (0.75 + intensity * 0.4);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(amp, start + 0.004);
        gain.gain.exponentialRampToValueAtTime(0.0004, start + decay);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + decay + 0.03);
      });
    });
  }

  /** Tactile Sắc Phong scroll unfurl / paper flip combining filtered dó-paper brush & wooden rod */
  public playScrollFlip(): void {
    this.triggerHaptic(6);
    const ready = this.canPlaySfx();
    if (!ready) return;
    const { ctx, sfx } = ready;
    const now = ctx.currentTime;

    // Subtle wooden scroll-rod thud
    const rodOsc = ctx.createOscillator();
    const rodGain = ctx.createGain();
    rodOsc.type = 'sine';
    rodOsc.frequency.setValueAtTime(185, now);
    rodOsc.frequency.exponentialRampToValueAtTime(92, now + 0.085);
    rodGain.gain.setValueAtTime(0.0001, now);
    rodGain.gain.linearRampToValueAtTime(0.048 * sfx, now + 0.012);
    rodGain.gain.exponentialRampToValueAtTime(0.0004, now + 0.095);
    rodOsc.connect(rodGain);
    rodGain.connect(ctx.destination);
    rodOsc.start(now);
    rodOsc.stop(now + 0.11);

    if (
      typeof ctx.createBuffer === 'function' &&
      typeof ctx.createBufferSource === 'function' &&
      typeof ctx.createBiquadFilter === 'function'
    ) {
      const duration = 0.22;
      const sampleRate = ctx.sampleRate || 44100;
      const frameCount = Math.max(1, Math.floor(sampleRate * duration));
      const buffer = ctx.createBuffer(1, frameCount, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < frameCount; i += 1) {
        const env = Math.sin((i / frameCount) * Math.PI);
        data[i] = (Math.random() * 2 - 1) * env * 0.42;
      }

      const source = ctx.createBufferSource();
      source.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(920, now);
      filter.frequency.exponentialRampToValueAtTime(1820, now + duration * 0.45);
      filter.frequency.exponentialRampToValueAtTime(640, now + duration);
      filter.Q.setValueAtTime(1.0, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.09 * sfx, now + 0.035);
      gain.gain.exponentialRampToValueAtTime(0.0004, now + duration);

      source.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      source.start(now);
      source.stop(now + duration + 0.02);
      return;
    }

    const fallbackOsc = ctx.createOscillator();
    const fallbackGain = ctx.createGain();
    fallbackOsc.type = 'triangle';
    fallbackOsc.frequency.setValueAtTime(480, now);
    fallbackOsc.frequency.exponentialRampToValueAtTime(220, now + 0.11);
    fallbackGain.gain.setValueAtTime(0.03 * sfx, now);
    fallbackGain.gain.exponentialRampToValueAtTime(0.0004, now + 0.12);
    fallbackOsc.connect(fallbackGain);
    fallbackGain.connect(ctx.destination);
    fallbackOsc.start(now);
    fallbackOsc.stop(now + 0.13);
  }

  /** Singing bronze bell chime (khánh đồng) mapped to 12 Earthly Branches */
  public playBellHarmonic(branchIndex = 0, volume = 0.12): void {
    this.triggerHaptic(10);
    const sfx = this.getSfxScale();
    if (sfx <= 0.005) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const baseFreq = PENTATONIC_HZ[((branchIndex % 6) + 6) % 6] ?? 392.0;

    [1, 2.01, 2.98].forEach((ratio, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(baseFreq * ratio, now);

      const amp = (volume * 0.8 * sfx) / (idx * 1.8 + 1);
      const decay = 0.9 / (idx * 0.55 + 1);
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
    const sfx = this.getSfxScale();
    if (sfx <= 0.005) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(146.83, now);
    osc.frequency.exponentialRampToValueAtTime(293.66, now + 1.2);

    gain.gain.setValueAtTime(0.015 * sfx, now);
    gain.gain.linearRampToValueAtTime(0.11 * sfx, now + 1.15);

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
    this.emitChange();
  }

  public stopCharge(): void {
    if (this.chargeStopFn) {
      this.chargeStopFn();
      this.chargeStopFn = null;
      this.emitChange();
    }
  }

  /** Deep ceremonial drum & bronze gong impact when locking the birth chart */
  public playSealImpact(): void {
    this.stopCharge();
    this.triggerHaptic([16, 35, 24]);
    const sfx = this.getSfxScale();
    if (sfx <= 0.005) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;

    const drumOsc = ctx.createOscillator();
    const drumGain = ctx.createGain();
    drumOsc.type = 'sine';
    drumOsc.frequency.setValueAtTime(165, now);
    drumOsc.frequency.exponentialRampToValueAtTime(52, now + 0.44);
    drumGain.gain.setValueAtTime(0.2 * sfx, now);
    drumGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.56);
    drumOsc.connect(drumGain);
    drumGain.connect(ctx.destination);
    drumOsc.start(now);
    drumOsc.stop(now + 0.6);

    this.playBellHarmonic(4, 0.14);
  }

  /** Antique bronze coin clink (Cảnh Hưng Thông Bảo) scaled by bounce impact */
  public playCoinBounce(intensity = 0.7): void {
    const clamped = Math.max(0.15, Math.min(1, intensity));
    if (clamped > 0.45) {
      this.triggerHaptic(7);
    }
    const ready = this.canPlaySfx();
    if (!ready) return;
    const { ctx, sfx } = ready;
    const now = ctx.currentTime;

    [1680, 2490].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * (0.96 + Math.random() * 0.08), now);
      gain.gain.setValueAtTime(0.085 * clamped * sfx * (idx === 0 ? 1 : 0.65), now);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.18);
    });
  }

  /** Soft filtered noise brush evoking turning handcrafted dó paper */
  public playPaperTurn(): void {
    this.triggerHaptic(5);
    const ready = this.canPlaySfx();
    if (!ready) return;
    const { ctx, sfx } = ready;
    const now = ctx.currentTime;

    if (
      typeof ctx.createBuffer === 'function' &&
      typeof ctx.createBufferSource === 'function' &&
      typeof ctx.createBiquadFilter === 'function'
    ) {
      const duration = 0.16;
      const sampleRate = ctx.sampleRate || 44100;
      const frameCount = Math.max(1, Math.floor(sampleRate * duration));
      const buffer = ctx.createBuffer(1, frameCount, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < frameCount; i += 1) {
        const env = Math.sin((i / frameCount) * Math.PI);
        data[i] = (Math.random() * 2 - 1) * env * 0.45;
      }

      const source = ctx.createBufferSource();
      source.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1450, now);
      filter.frequency.exponentialRampToValueAtTime(640, now + duration);
      filter.Q.setValueAtTime(1.1, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.095 * sfx, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0004, now + duration);

      source.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      source.start(now);
      source.stop(now + duration + 0.02);
      return;
    }

    // Minimal fallback for headless AudioContext mocks without BufferSource
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.09);
    gain.gain.setValueAtTime(0.035 * sfx, now);
    gain.gain.exponentialRampToValueAtTime(0.0004, now + 0.1);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  /** Warm deep low thump + delicate bronze resonance evoking stamping a vermilion seal */
  public playSealStamp(): void {
    this.triggerHaptic([14, 24, 18]);
    const ready = this.canPlaySfx();
    if (!ready) return;
    const { ctx, sfx } = ready;
    const now = ctx.currentTime;

    const thump = ctx.createOscillator();
    const thumpGain = ctx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(148, now);
    thump.frequency.exponentialRampToValueAtTime(48, now + 0.24);
    thumpGain.gain.setValueAtTime(0.18 * sfx, now);
    thumpGain.gain.exponentialRampToValueAtTime(0.0006, now + 0.28);
    thump.connect(thumpGain);
    thumpGain.connect(ctx.destination);
    thump.start(now);
    thump.stop(now + 0.3);

    [293.66, 587.33].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now + 0.012);
      const amp = (idx === 0 ? 0.068 : 0.028) * sfx;
      const decay = idx === 0 ? 0.55 : 0.36;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(amp, now + 0.028);
      gain.gain.exponentialRampToValueAtTime(0.0004, now + decay);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + decay + 0.04);
    });
  }

  /** Subtle pentatonic crystalline sonar sweep during chart image scanning */
  public playScanPulse(): void {
    const ready = this.canPlaySfx();
    if (!ready) return;
    const { ctx, sfx } = ready;
    const now = ctx.currentTime;
    const notes = [392.0, 523.25, 659.25];

    notes.forEach((freq, idx) => {
      const start = now + idx * 0.09;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.03, start + 0.24);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.036 * sfx, start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0004, start + 0.32);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.35);
    });
  }

  /** Gentle Ngũ Cung chime mapped deterministically to branchIndex % 12 */
  public playPalaceChime(branchIndex: number): void {
    this.triggerHaptic(6);
    const ready = this.canPlaySfx();
    if (!ready) return;
    const { ctx, sfx } = ready;
    const now = ctx.currentTime;
    const safeIdx = Number.isFinite(branchIndex) ? ((Math.floor(branchIndex) % 12) + 12) % 12 : 0;
    const scaleIdx = safeIdx % PENTATONIC_HZ.length;
    const octaveLift = safeIdx >= PENTATONIC_HZ.length ? 1.5 : 1;
    const baseFreq = (PENTATONIC_HZ[scaleIdx] ?? 392.0) * octaveLift;

    [1, 2.0].forEach((ratio, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(baseFreq * ratio, now);
      const amp = (idx === 0 ? 0.062 : 0.022) * sfx;
      const decay = idx === 0 ? 0.52 : 0.28;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(amp, now + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0004, now + decay);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + decay + 0.04);
    });
  }

  /** Delicate tiny bell chime when Tiên Sinh updates a contextual suggestion */
  public playCompanionWhisper(): void {
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (nowMs - this.lastCompanionWhisperMs < 480) return;
    this.lastCompanionWhisperMs = nowMs;

    const ready = this.canPlaySfx();
    if (!ready) return;
    const { ctx, sfx } = ready;
    const now = ctx.currentTime;

    [587.33, 880.0].forEach((freq, idx) => {
      const start = now + idx * 0.065;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime((idx === 0 ? 0.026 : 0.018) * sfx, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0003, start + 0.26);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.29);
    });
  }
}

export const sacredAudio = new SacredAudioEngine();
