import type { WebExpertReportViewModel } from '../types/viewModels';
import { sacredAudio } from './sacredAudio';

export type VoicePreference = 'nam-minh' | 'hoai-my';
export type SpeechPlayerState = 'idle' | 'playing' | 'paused';
export type VoiceAvailabilityStatus =
  | 'local-available'
  | 'remote-opt-in-required'
  | 'remote-allowed';

export interface SpeechProgress {
  /** 1-based index of the active chunk (0 when idle). */
  current: number;
  total: number;
  percent: number;
}

export interface SpeechStartOptions {
  voice?: VoicePreference;
  rate?: number;
  maxChunkLength?: number;
  /**
   * Explicit user opt-in to allow remote/browser-default speech synthesis when no
   * verified local (`localService === true`) Vietnamese voice is installed.
   * Defaults to `false` (CWE-359 local-only privacy guard).
   */
  allowRemoteVoice?: boolean;
}

export interface PickVietnameseVoiceOptions {
  /** Enforce `voice.localService === true` only. Defaults to `true`. */
  localOnly?: boolean;
  /** Explicit user opt-in overriding `localOnly` to allow remote/fallback voices. */
  allowRemoteVoice?: boolean;
}

export interface VietnameseVoicePickResult {
  voice?: SpeechSynthesisVoice;
  isTrueFemaleVoice: boolean;
  isLocalVoice: boolean;
  status: VoiceAvailabilityStatus;
  hasLocalVietnameseVoice: boolean;
  hasRemoteVietnameseVoice: boolean;
}

export interface ChunkedSpeechCallbacks {
  onStateChange?: (state: SpeechPlayerState) => void;
  onProgress?: (progress: SpeechProgress) => void;
  onEnd?: () => void;
  onError?: (error: string) => void;
  onVoiceStatusChange?: (status: VoiceAvailabilityStatus) => void;
  duckSourceId?: string;
}

export const DEFAULT_MAX_CHUNK_LENGTH = 180;
const CHROME_KEEPALIVE_INTERVAL_MS = 10_000;

/**
 * Tracks `speechSynthesis` instances that have entered a paused state and were
 * cancelled before resuming, so the next `speak()` (even from another player
 * instance) calls `synth.resume()` after `cancel()` and before `speak()`.
 * WeakSet keeps test mocks isolated and avoids retaining global references.
 */
const pausedSynthInstances = new WeakSet<SpeechSynthesis>();

/**
 * Strips markdown formatting while preserving paragraph breaks and punctuation
 * so spoken Vietnamese flows naturally without reading asterisks or hashes.
 */
export function stripMarkdownForSpeech(input: string): string {
  return input
    .replace(/\r\n/g, '\n')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^\s*[-•*]\s+/gm, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Splits a long text into sequential chunks of at most `maxChunkLength` characters
 * (default 180 chars, ~8-11s of Vietnamese speech) along Vietnamese sentence boundaries
 * (`.`, `!`, `?`, `;`, `\n`, `:`) so Web Speech API never stalls or truncates.
 * Preserves 100% of the text with zero truncation.
 */
export function splitSpeechIntoChunks(
  rawText: string,
  maxChunkLength: number = DEFAULT_MAX_CHUNK_LENGTH,
): string[] {
  const cleaned = stripMarkdownForSpeech(rawText);
  if (!cleaned) return [];

  const limit = Math.max(40, Math.floor(maxChunkLength));
  const chunks: string[] = [];

  const adjustSurrogateBoundary = (text: string, idx: number): number => {
    if (idx <= 0 || idx >= text.length) return idx;
    const prevCode = text.charCodeAt(idx - 1);
    const nextCode = text.charCodeAt(idx);
    if (prevCode >= 0xd800 && prevCode <= 0xdbff && nextCode >= 0xdc00 && nextCode <= 0xdfff) {
      return idx - 1;
    }
    return idx;
  };

  const pushOversizedSegment = (segment: string) => {
    let remaining = segment.trim();
    while (remaining.length > limit) {
      const windowSlice = remaining.slice(0, limit);
      // Prefer comma/clause boundary, then whitespace
      let splitAt = Math.max(
        windowSlice.lastIndexOf(', '),
        windowSlice.lastIndexOf('; '),
        windowSlice.lastIndexOf(': '),
        windowSlice.lastIndexOf(' — '),
        windowSlice.lastIndexOf(' - '),
      );
      if (splitAt >= Math.floor(limit * 0.35)) {
        splitAt += 1; // keep punctuation on left chunk
      } else {
        splitAt = windowSlice.lastIndexOf(' ');
      }
      if (splitAt <= 0) {
        splitAt = adjustSurrogateBoundary(remaining, limit);
      } else {
        splitAt = adjustSurrogateBoundary(remaining, splitAt);
      }
      if (splitAt <= 0) {
        splitAt = Math.min(remaining.length, limit);
      }
      const head = remaining.slice(0, splitAt).trim();
      if (head) chunks.push(head);
      remaining = remaining.slice(splitAt).trim();
    }
    if (remaining) chunks.push(remaining);
  };

  // Split into paragraphs first to preserve natural pauses
  const paragraphs = cleaned
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  for (const paragraph of paragraphs) {
    // Split paragraph into sentences keeping terminal punctuation attached
    const sentences = paragraph
      .split(/(?<=[.!?;])\s+/)
      .map((s) => s.trim())
      .filter(Boolean);

    let buffer = '';
    for (const sentence of sentences) {
      if (sentence.length > limit) {
        if (buffer) {
          chunks.push(buffer);
          buffer = '';
        }
        pushOversizedSegment(sentence);
        continue;
      }

      if (!buffer) {
        buffer = sentence;
      } else if (buffer.length + 1 + sentence.length <= limit) {
        buffer = `${buffer} ${sentence}`;
      } else {
        chunks.push(buffer);
        buffer = sentence;
      }
    }

    if (buffer) {
      chunks.push(buffer);
    }
  }

  return chunks;
}

/**
 * Builds the complete deterministic report speech script (headline + 6 aspects + all chapters)
 * with zero character cap or truncation.
 */
export function buildFullReportSpeechText(report: WebExpertReportViewModel): string {
  const sections: string[] = [];

  if (report.headline) {
    const headlineParts = [
      report.headline.archetypeTitleVi,
      report.headline.oneMinuteVerdictVi,
      report.headline.cucMenhPlainVi,
      report.headline.activeDaiHanSummaryVi,
    ]
      .map((s) => s?.trim())
      .filter(Boolean);
    if (headlineParts.length > 0) {
      sections.push(headlineParts.join('. '));
    }
  }

  if (Array.isArray(report.sixAspects) && report.sixAspects.length > 0) {
    for (const aspect of report.sixAspects) {
      const parts = [aspect.titleVi, aspect.plainProseVi, aspect.keyTakeawayVi]
        .map((s) => s?.trim())
        .filter(Boolean);
      if (parts.length > 0) {
        sections.push(parts.join('. '));
      }
    }
  }

  if (Array.isArray(report.chapters) && report.chapters.length > 0) {
    for (const chapter of report.chapters) {
      const parts: string[] = [];
      if (chapter.titleVi?.trim()) parts.push(chapter.titleVi.trim());
      const practical = chapter.layer1Practical;
      if (practical) {
        if (practical.bottomLineVi?.trim()) parts.push(practical.bottomLineVi.trim());
        for (const p of practical.paragraphsVi ?? []) {
          if (p?.trim()) parts.push(p.trim());
        }
        if (practical.doListVi?.length) {
          parts.push(`Nên làm: ${practical.doListVi.filter(Boolean).join('. ')}.`);
        }
        if (practical.dontListVi?.length) {
          parts.push(`Cần tránh: ${practical.dontListVi.filter(Boolean).join('. ')}.`);
        }
      }
      if (parts.length > 0) {
        sections.push(parts.join('\n'));
      }
    }
  }

  return stripMarkdownForSpeech(sections.join('\n\n'));
}

function selectPreferredVietnameseVoice(
  pool: SpeechSynthesisVoice[],
  preference: VoicePreference,
): { voice?: SpeechSynthesisVoice; isTrueFemaleVoice: boolean } {
  if (pool.length === 0) {
    return { voice: undefined, isTrueFemaleVoice: false };
  }

  if (preference === 'hoai-my') {
    const female = pool.find((v) =>
      /hoaimy|hoài\s*mỹ|linh|mai|my|lan|ngoc|thu|female|nữ/i.test(v.name),
    );
    if (female) {
      return { voice: female, isTrueFemaleVoice: true };
    }
    const fallback =
      pool.find((v) => !/namminh|nam\s*minh|\ban\b|male/i.test(v.name)) ?? pool[0];
    return { voice: fallback, isTrueFemaleVoice: false };
  }

  const male =
    pool.find((v) => /namminh|nam\s*minh|\ban\b|male|nam/i.test(v.name)) ?? pool[0];
  return { voice: male, isTrueFemaleVoice: false };
}

export function pickVietnameseVoice(
  voices: SpeechSynthesisVoice[],
  preference: VoicePreference,
  options: PickVietnameseVoiceOptions = {},
): VietnameseVoicePickResult {
  const allowRemote = options.allowRemoteVoice === true || options.localOnly === false;
  const viVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('vi'));
  const localViVoices = viVoices.filter((v) => v.localService === true);
  const remoteViVoices = viVoices.filter((v) => v.localService !== true);

  if (localViVoices.length > 0) {
    const picked = selectPreferredVietnameseVoice(localViVoices, preference);
    return {
      voice: picked.voice,
      isTrueFemaleVoice: picked.isTrueFemaleVoice,
      isLocalVoice: true,
      status: 'local-available',
      hasLocalVietnameseVoice: true,
      hasRemoteVietnameseVoice: remoteViVoices.length > 0,
    };
  }

  if (!allowRemote) {
    return {
      voice: undefined,
      isTrueFemaleVoice: false,
      isLocalVoice: false,
      status: 'remote-opt-in-required',
      hasLocalVietnameseVoice: false,
      hasRemoteVietnameseVoice: remoteViVoices.length > 0,
    };
  }

  const picked = selectPreferredVietnameseVoice(remoteViVoices, preference);
  return {
    voice: picked.voice,
    isTrueFemaleVoice: picked.isTrueFemaleVoice,
    isLocalVoice: false,
    status: 'remote-allowed',
    hasLocalVietnameseVoice: false,
    hasRemoteVietnameseVoice: remoteViVoices.length > 0,
  };
}

export function checkVietnameseVoiceAvailability(
  preference: VoicePreference = 'nam-minh',
  options: PickVietnameseVoiceOptions = {},
): VietnameseVoicePickResult {
  const voices =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.speechSynthesis?.getVoices === 'function'
      ? window.speechSynthesis.getVoices()
      : [];
  return pickVietnameseVoice(voices, preference, options);
}

/**
 * Sequential chunked Web Speech API controller with Chrome keepalive safeguard,
 * clean Play / Pause / Resume / Stop, live progress tracking, and session isolation.
 */
export class ChunkedSpeechPlayer {
  private callbacks: ChunkedSpeechCallbacks;
  private readonly duckSourceId: string;
  private isDucking = false;
  private chunks: string[] = [];
  private currentIndex = 0;
  private state: SpeechPlayerState = 'idle';
  private voicePref: VoicePreference = 'nam-minh';
  private allowRemoteVoice = false;
  private activeVoiceIsLocal = false;
  private lastVoiceStatus: VoiceAvailabilityStatus | null = null;
  private needsResumeBeforeSpeak = false;
  private rate = 1;
  private sessionId = 0;
  private keepaliveTimer: ReturnType<typeof setInterval> | null = null;
  private boundVoicesSynth: SpeechSynthesis | null = null;

  constructor(callbacks: ChunkedSpeechCallbacks = {}, duckSourceId?: string) {
    this.callbacks = callbacks;
    const rawId = (duckSourceId ?? callbacks.duckSourceId)?.trim();
    this.duckSourceId = rawId || 'default';
  }

  public getState(): SpeechPlayerState {
    return this.state;
  }

  public getVoiceStatus(): VoiceAvailabilityStatus | null {
    return this.lastVoiceStatus;
  }

  public getProgress(): SpeechProgress {
    const total = this.chunks.length;
    if (total === 0 || this.state === 'idle') {
      return { current: 0, total, percent: 0 };
    }
    const current = Math.min(this.currentIndex + 1, total);
    const percent = Math.round((current / total) * 100);
    return { current, total, percent };
  }

  public setRate(rate: number): void {
    this.rate = rate;
  }

  public setAllowRemoteVoice(allow: boolean): void {
    this.allowRemoteVoice = allow;
    if (allow || this.state === 'idle') {
      return;
    }

    const voices =
      typeof window !== 'undefined' &&
      'speechSynthesis' in window &&
      typeof window.speechSynthesis?.getVoices === 'function'
        ? window.speechSynthesis.getVoices()
        : [];
    const voicePick = pickVietnameseVoice(voices, this.voicePref, {
      localOnly: true,
      allowRemoteVoice: false,
    });

    if (
      !this.activeVoiceIsLocal ||
      this.lastVoiceStatus !== 'local-available' ||
      voicePick.status === 'remote-opt-in-required'
    ) {
      this.lastVoiceStatus = voicePick.status;
      this.stopInternal(true);
      if (voicePick.status === 'remote-opt-in-required') {
        this.callbacks.onVoiceStatusChange?.('remote-opt-in-required');
      }
    }
  }

  public speak(text: string, options: SpeechStartOptions = {}): boolean {
    if (
      typeof window === 'undefined' ||
      !('speechSynthesis' in window) ||
      typeof SpeechSynthesisUtterance === 'undefined'
    ) {
      return false;
    }

    const chunks = splitSpeechIntoChunks(text, options.maxChunkLength ?? DEFAULT_MAX_CHUNK_LENGTH);
    if (chunks.length === 0) {
      return false;
    }

    const requestedVoice = options.voice ?? 'nam-minh';
    const allowRemoteVoice = options.allowRemoteVoice === true;
    const synth = window.speechSynthesis;
    const voices = typeof synth.getVoices === 'function' ? synth.getVoices() : [];
    const voiceCheck = pickVietnameseVoice(voices, requestedVoice, {
      localOnly: !allowRemoteVoice,
      allowRemoteVoice,
    });
    this.allowRemoteVoice = allowRemoteVoice;
    this.lastVoiceStatus = voiceCheck.status;

    if (voiceCheck.status === 'remote-opt-in-required') {
      if (this.state !== 'idle') {
        this.stopInternal(true);
      }
      this.callbacks.onVoiceStatusChange?.(voiceCheck.status);
      return false;
    }

    this.callbacks.onVoiceStatusChange?.(voiceCheck.status);

    const wasPausedBeforeCancel =
      this.state === 'paused' ||
      Boolean(synth.paused) ||
      this.needsResumeBeforeSpeak ||
      pausedSynthInstances.has(synth);

    this.stopInternal(false);
    if (wasPausedBeforeCancel || Boolean(synth.paused)) {
      this.needsResumeBeforeSpeak = true;
      pausedSynthInstances.add(synth);
    }

    this.sessionId += 1;
    const activeSession = this.sessionId;

    this.chunks = chunks;
    this.currentIndex = 0;
    this.voicePref = requestedVoice;
    this.allowRemoteVoice = allowRemoteVoice;
    this.rate = options.rate ?? this.rate;

    this.setState('playing');
    this.startKeepalive();
    this.attachVoicesChangedListener(synth);
    return this.speakChunk(0, activeSession);
  }

  public pause(): void {
    if (this.state !== 'playing') return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    this.clearKeepalive();
    try {
      window.speechSynthesis.pause();
    } catch {
      // Ignore restricted environments
    }
    pausedSynthInstances.add(window.speechSynthesis);
    this.setState('paused');
  }

  public resume(): void {
    if (this.state !== 'paused') return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const synth = window.speechSynthesis;
    if (!this.allowRemoteVoice) {
      const voices = typeof synth.getVoices === 'function' ? synth.getVoices() : [];
      const voicePick = pickVietnameseVoice(voices, this.voicePref, {
        localOnly: true,
        allowRemoteVoice: false,
      });
      if (!this.activeVoiceIsLocal || voicePick.status === 'remote-opt-in-required') {
        this.lastVoiceStatus = voicePick.status;
        this.stopInternal(true);
        if (voicePick.status === 'remote-opt-in-required') {
          this.callbacks.onVoiceStatusChange?.('remote-opt-in-required');
        }
        return;
      }
    }
    this.needsResumeBeforeSpeak = false;
    pausedSynthInstances.delete(synth);
    this.setState('playing');
    this.startKeepalive();
    try {
      synth.resume();
    } catch {
      // Ignore restricted environments
    }
  }

  public stop(): void {
    this.stopInternal(true);
  }

  public dispose(): void {
    this.stopInternal(false);
  }

  private stopInternal(emitState: boolean): void {
    const wasPlayerPaused = this.state === 'paused';
    this.sessionId += 1;
    this.clearKeepalive();
    this.detachVoicesChangedListener();
    this.chunks = [];
    this.currentIndex = 0;
    this.activeVoiceIsLocal = false;

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const synth = window.speechSynthesis;
      if (wasPlayerPaused || Boolean(synth?.paused)) {
        this.needsResumeBeforeSpeak = true;
        if (synth) {
          pausedSynthInstances.add(synth);
        }
      }
      try {
        synth?.cancel();
      } catch {
        // Ignore speechSynthesis cancel errors in restricted environments
      }
      if (synth?.paused) {
        this.needsResumeBeforeSpeak = true;
        pausedSynthInstances.add(synth);
      }
    }

    if (emitState) {
      this.setState('idle');
      this.callbacks.onProgress?.({ current: 0, total: 0, percent: 0 });
    } else {
      this.state = 'idle';
      this.syncDucking(false);
    }
  }

  private syncDucking(shouldDuck: boolean): void {
    if (shouldDuck) {
      if (!this.isDucking) {
        this.isDucking = true;
        sacredAudio.setDucked(true, this.duckSourceId);
      }
      return;
    }
    if (this.isDucking) {
      this.isDucking = false;
      sacredAudio.setDucked(false, this.duckSourceId);
    }
  }

  private setState(next: SpeechPlayerState): void {
    this.state = next;
    this.syncDucking(next === 'playing');
    this.callbacks.onStateChange?.(next);
  }

  private emitProgress(): void {
    this.callbacks.onProgress?.(this.getProgress());
  }

  private startKeepalive(): void {
    this.clearKeepalive();
    // Chrome Web Speech API safeguard: periodically nudge active synthesis so it never hangs
    this.keepaliveTimer = setInterval(() => {
      if (this.state !== 'playing') return;
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      const synth = window.speechSynthesis;
      if (synth.speaking && !synth.paused) {
        try {
          synth.pause();
          synth.resume();
        } catch {
          // Ignore environments that do not support pause/resume
        }
      }
    }, CHROME_KEEPALIVE_INTERVAL_MS);
  }

  private clearKeepalive(): void {
    if (this.keepaliveTimer !== null) {
      clearInterval(this.keepaliveTimer);
      this.keepaliveTimer = null;
    }
  }

  private readonly handleVoicesChanged = (): void => {
    if (this.state === 'idle') return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const synth = window.speechSynthesis;
    const voices = typeof synth?.getVoices === 'function' ? synth.getVoices() : [];
    const voicePick = pickVietnameseVoice(voices, this.voicePref, {
      localOnly: !this.allowRemoteVoice,
      allowRemoteVoice: this.allowRemoteVoice,
    });
    this.lastVoiceStatus = voicePick.status;
    if (voicePick.status === 'remote-opt-in-required') {
      this.stopInternal(true);
      this.callbacks.onVoiceStatusChange?.('remote-opt-in-required');
      return;
    }
    this.callbacks.onVoiceStatusChange?.(voicePick.status);
  };

  private attachVoicesChangedListener(synth: SpeechSynthesis): void {
    this.detachVoicesChangedListener();
    if (typeof synth?.addEventListener === 'function') {
      synth.addEventListener('voiceschanged', this.handleVoicesChanged);
      this.boundVoicesSynth = synth;
    }
  }

  private detachVoicesChangedListener(): void {
    if (this.boundVoicesSynth) {
      try {
        this.boundVoicesSynth.removeEventListener?.('voiceschanged', this.handleVoicesChanged);
      } catch {
        // Ignore environments that restrict removeEventListener
      }
      this.boundVoicesSynth = null;
    }
  }

  private speakChunk(index: number, activeSession: number): boolean {
    if (activeSession !== this.sessionId) return false;
    if (index >= this.chunks.length) {
      this.clearKeepalive();
      this.detachVoicesChangedListener();
      this.activeVoiceIsLocal = false;
      this.setState('idle');
      this.callbacks.onProgress?.({ current: 0, total: 0, percent: 0 });
      this.callbacks.onEnd?.();
      return true;
    }

    const synth = window.speechSynthesis;
    const voices = typeof synth.getVoices === 'function' ? synth.getVoices() : [];
    const voicePick = pickVietnameseVoice(voices, this.voicePref, {
      localOnly: !this.allowRemoteVoice,
      allowRemoteVoice: this.allowRemoteVoice,
    });
    this.lastVoiceStatus = voicePick.status;

    if (voicePick.status === 'remote-opt-in-required') {
      this.stopInternal(true);
      this.callbacks.onVoiceStatusChange?.('remote-opt-in-required');
      return false;
    }

    this.activeVoiceIsLocal = voicePick.isLocalVoice;
    this.currentIndex = index;
    this.emitProgress();

    const utterance = new SpeechSynthesisUtterance(this.chunks[index]);
    utterance.lang = 'vi-VN';

    if (voicePick.voice) {
      utterance.voice = voicePick.voice;
    }

    utterance.rate = this.voicePref === 'hoai-my' ? Math.min(1.4, this.rate * 1.02) : this.rate;
    utterance.pitch =
      this.voicePref === 'hoai-my' ? (voicePick.isTrueFemaleVoice ? 1.04 : 1.32) : 0.86;
    utterance.volume =
      typeof sacredAudio.getVoiceVolume === 'function' ? sacredAudio.getVoiceVolume() : 1;

    utterance.onend = () => {
      if (activeSession !== this.sessionId) return;
      this.speakChunk(index + 1, activeSession);
    };

    utterance.onerror = (event) => {
      if (activeSession !== this.sessionId) return;
      const errCode = (event as { error?: string } | undefined)?.error;
      this.sessionId += 1;
      this.clearKeepalive();
      this.detachVoicesChangedListener();
      this.chunks = [];
      this.currentIndex = 0;
      this.activeVoiceIsLocal = false;
      this.setState('idle');
      this.callbacks.onProgress?.({ current: 0, total: 0, percent: 0 });
      if (errCode === 'canceled' || errCode === 'interrupted') {
        return;
      }
      this.callbacks.onError?.('Không phát được âm thanh trên trình duyệt này.');
    };

    if (synth.paused || this.needsResumeBeforeSpeak || pausedSynthInstances.has(synth)) {
      this.needsResumeBeforeSpeak = false;
      pausedSynthInstances.delete(synth);
      try {
        synth.resume?.();
      } catch {
        // Ignore environments that do not support resume
      }
    }

    try {
      synth.speak(utterance);
      return true;
    } catch {
      this.sessionId += 1;
      this.clearKeepalive();
      this.detachVoicesChangedListener();
      this.chunks = [];
      this.currentIndex = 0;
      this.activeVoiceIsLocal = false;
      this.setState('idle');
      this.callbacks.onProgress?.({ current: 0, total: 0, percent: 0 });
      this.callbacks.onError?.('Không phát được âm thanh trên trình duyệt này.');
      return false;
    }
  }
}
