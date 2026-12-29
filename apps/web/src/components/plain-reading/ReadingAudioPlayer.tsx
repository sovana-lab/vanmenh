import { ChevronDown, Pause, Play, Square, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useRef, useState, type ReactElement } from 'react';
import type {
  ChapterDocumentV2,
  ReadingDocumentV2,
} from '../../../../../shared/contracts/index.js';
import {
  ChunkedSpeechPlayer,
  pickVietnameseVoice,
  stripMarkdownForSpeech,
  type SpeechPlayerState,
  type SpeechProgress,
  type VoiceAvailabilityStatus,
  type VoicePreference,
} from '../../lib/voiceTts';

export type ChapterSubSectionKind = 'core' | 'interactions' | 'timing' | 'guidance';

export interface ChapterSubSectionV2 {
  readonly id: string;
  readonly kind: ChapterSubSectionKind;
  readonly headingVi: string;
  readonly bodyVi: string;
  readonly highlightsVi?: readonly string[] | undefined;
}

export interface DeepChapterDocumentV2 extends ChapterDocumentV2 {
  readonly sections?: readonly ChapterSubSectionV2[] | undefined;
  readonly guidanceBulletsVi?: readonly string[] | undefined;
  readonly readingMinutes?: number | undefined;
}

export interface ReadingAudioPlayerProps {
  id: string;
  label: string;
  text: string;
  variant: 'bar' | 'compact';
  activeAudioId: string | null;
  onActiveAudioChange: (id: string | null) => void;
  resetKey?: string;
  testId?: string;
}

interface ActiveAudioController {
  readonly id: string;
  yieldForTakeover: () => void;
}

const EMPTY_PROGRESS: SpeechProgress = { current: 0, total: 0, percent: 0 };

const VOICE_OPTIONS: readonly { value: VoicePreference; label: string }[] = [
  { value: 'nam-minh', label: 'Nam Minh' },
  { value: 'hoai-my', label: 'Hoài My' },
];

const SPEED_OPTIONS: readonly { value: number; label: string }[] = [
  { value: 0.9, label: '0.9x' },
  { value: 1, label: '1.0x' },
  { value: 1.15, label: '1.15x' },
  { value: 1.3, label: '1.3x' },
];

/**
 * Module-level single-active-voice registry.
 * Ensures switching from Player A to Player B stops Player A synchronously BEFORE
 * Player B speaks, preventing a post-start `speechSynthesis.cancel()` race condition.
 */
let activeInstance: ActiveAudioController | null = null;

const AUDIO_FOCUS_RING =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring-ink)]';

export function isSpeechSynthesisSupported(): boolean {
  try {
    return (
      typeof window !== 'undefined' &&
      typeof window.speechSynthesis !== 'undefined' &&
      window.speechSynthesis !== null &&
      typeof window.speechSynthesis.speak === 'function' &&
      typeof SpeechSynthesisUtterance !== 'undefined'
    );
  } catch {
    return false;
  }
}

function safeGetVoices(): SpeechSynthesisVoice[] {
  try {
    if (typeof window === 'undefined' || !window.speechSynthesis) return [];
    return typeof window.speechSynthesis.getVoices === 'function'
      ? window.speechSynthesis.getVoices()
      : [];
  } catch {
    return [];
  }
}

function readNavigatorOffline(): boolean {
  try {
    return typeof navigator !== 'undefined' && navigator.onLine === false;
  } catch {
    return false;
  }
}

function pushText(target: string[], value: string | null | undefined): void {
  const trimmed = value?.trim();
  if (trimmed) {
    target.push(trimmed);
  }
}

function pushList(target: string[], items: readonly string[] | null | undefined): void {
  if (!items || items.length === 0) return;
  const cleaned = items.map((item) => item?.trim()).filter((item): item is string => Boolean(item));
  if (cleaned.length > 0) {
    target.push(cleaned.join('\n'));
  }
}

export function buildChapterSpeechText(chapter: DeepChapterDocumentV2): string {
  const parts: string[] = [];

  pushText(parts, chapter.titleVi);
  pushText(parts, chapter.themeTitleVi);
  pushText(parts, chapter.storyLeadVi ?? chapter.leadParagraphVi);
  pushText(parts, chapter.abstentionVi);

  if (chapter.sections && chapter.sections.length > 0) {
    for (const section of chapter.sections) {
      pushText(parts, section.headingVi);
      pushText(parts, section.bodyVi);
      pushList(parts, section.highlightsVi);
    }
  }

  if (chapter.baziBlock) {
    const verdict = chapter.baziBlock.verdictLabelVi?.trim();
    if (verdict) {
      parts.push(`Đối chiếu Bát Tự: ${verdict}`);
    }
    pushText(parts, chapter.baziBlock.summaryVi);
    pushText(parts, chapter.baziBlock.comparisonSummaryVi);
    pushText(parts, chapter.baziBlock.practicalShiftVi);
    pushText(parts, chapter.baziBlock.dieuHauNoteVi);
  }

  pushText(parts, chapter.practicalImplicationVi);
  pushList(parts, chapter.guidanceBulletsVi);
  pushText(parts, chapter.culturalScopeNoteVi);

  return stripMarkdownForSpeech(parts.join('\n\n'));
}

export function buildFullReadingSpeechText(doc: ReadingDocumentV2): string {
  const parts: string[] = [];

  pushText(parts, doc.hero.verdictHeadlineVi ?? doc.hero.headlineVi);
  pushText(parts, doc.hero.subtitleVi);
  pushList(parts, doc.hero.keyTakeawaysVi);

  for (const chapter of doc.chapters) {
    const chapterText = buildChapterSpeechText(chapter as DeepChapterDocumentV2);
    if (chapterText) {
      parts.push(chapterText);
    }
  }

  return stripMarkdownForSpeech(parts.join('\n\n'));
}

export function buildDateReadingSpeechText(doc: ReadingDocumentV2): string {
  const dateReading = doc.dateReading;
  if (!dateReading) return '';

  const parts: string[] = [];
  pushText(parts, dateReading.headlineVi);
  pushText(parts, dateReading.explanationVi);
  pushList(parts, dateReading.dayOnlyBaziNotesVi);
  pushText(parts, dateReading.dieuHauNoteVi);
  pushText(parts, dateReading.hourRectificationHintVi);

  return stripMarkdownForSpeech(parts.join('\n\n'));
}

export function ReadingAudioPlayer({
  id,
  label,
  text,
  variant,
  activeAudioId,
  onActiveAudioChange,
  resetKey,
  testId,
}: ReadingAudioPlayerProps): ReactElement {
  const supported = isSpeechSynthesisSupported();
  const [playerState, setPlayerState] = useState<SpeechPlayerState>('idle');
  const [progress, setProgress] = useState<SpeechProgress>(EMPTY_PROGRESS);
  const [voice, setVoice] = useState<VoicePreference>('nam-minh');
  const [rate, setRate] = useState<number>(1);
  const [showSettings, setShowSettings] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [allowRemoteVoice, setAllowRemoteVoice] = useState<boolean>(false);
  const [isOffline, setIsOffline] = useState<boolean>(readNavigatorOffline);
  const [hasLocalVoice, setHasLocalVoice] = useState<boolean>(() => {
    if (!supported) return false;
    const voices = safeGetVoices();
    return pickVietnameseVoice(voices, 'nam-minh').hasLocalVietnameseVoice;
  });
  const [remoteOptInPromptVisible, setRemoteOptInPromptVisible] = useState<boolean>(() => {
    if (!supported) return false;
    const voices = safeGetVoices();
    return (
      variant === 'bar' &&
      voices.length > 0 &&
      !pickVietnameseVoice(voices, 'nam-minh').hasLocalVietnameseVoice
    );
  });

  const playerRef = useRef<ChunkedSpeechPlayer | null>(null);
  const controllerRef = useRef<ActiveAudioController | null>(null);
  const playerStateRef = useRef<SpeechPlayerState>('idle');
  const allowRemoteVoiceRef = useRef<boolean>(allowRemoteVoice);
  const idRef = useRef<string>(id);
  const activeAudioIdRef = useRef<string | null>(activeAudioId);
  const onActiveAudioChangeRef = useRef<(nextId: string | null) => void>(onActiveAudioChange);
  const prevActiveAudioIdRef = useRef<string | null>(activeAudioId);
  const prevResetKeyRef = useRef<string | undefined>(resetKey);

  idRef.current = id;
  activeAudioIdRef.current = activeAudioId;
  onActiveAudioChangeRef.current = onActiveAudioChange;
  allowRemoteVoiceRef.current = allowRemoteVoice;

  const getPlayer = (): ChunkedSpeechPlayer => {
    if (!playerRef.current) {
      playerRef.current = new ChunkedSpeechPlayer({
        duckSourceId: 'reading-player',
        onStateChange: (nextState) => {
          playerStateRef.current = nextState;
          setPlayerState(nextState);
        },
        onProgress: (nextProgress) => {
          setProgress(nextProgress);
        },
        onEnd: () => {
          if (controllerRef.current && activeInstance === controllerRef.current) {
            activeInstance = null;
          }
          if (activeAudioIdRef.current === idRef.current) {
            onActiveAudioChangeRef.current(null);
          }
        },
        onError: (message) => {
          if (controllerRef.current && activeInstance === controllerRef.current) {
            activeInstance = null;
          }
          setErrorMessage(message);
          if (activeAudioIdRef.current === idRef.current) {
            onActiveAudioChangeRef.current(null);
          }
        },
        onVoiceStatusChange: (status: VoiceAvailabilityStatus) => {
          if (status === 'local-available') {
            setHasLocalVoice(true);
            setRemoteOptInPromptVisible(false);
          } else if (status === 'remote-opt-in-required') {
            setHasLocalVoice(false);
            setRemoteOptInPromptVisible(true);
            if (controllerRef.current && activeInstance === controllerRef.current) {
              activeInstance = null;
            }
            if (activeAudioIdRef.current === idRef.current) {
              onActiveAudioChangeRef.current(null);
            }
          } else {
            setHasLocalVoice(false);
          }
        },
      });
    }
    return playerRef.current;
  };

  if (!controllerRef.current) {
    controllerRef.current = {
      id,
      yieldForTakeover: () => {
        // Stop BEFORE releasing ownership and BEFORE the new player speaks so
        // keepalive & sessionId clear cleanly without a late cancel() race.
        playerRef.current?.stop();
        if (activeInstance === controllerRef.current) {
          activeInstance = null;
        }
        playerStateRef.current = 'idle';
        setPlayerState('idle');
        setProgress(EMPTY_PROGRESS);
        setErrorMessage(null);
      },
    };
  }

  const startPlayback = (
    nextVoice: VoicePreference,
    nextRate: number,
    nextAllowRemote: boolean = allowRemoteVoiceRef.current,
  ): void => {
    if (!supported) return;
    const controller = controllerRef.current!;
    const speakable = text.trim();
    if (!speakable) {
      if (activeInstance === controller) {
        playerRef.current?.stop();
        activeInstance = null;
      }
      if (activeAudioIdRef.current === idRef.current) {
        onActiveAudioChangeRef.current(null);
      }
      return;
    }

    setErrorMessage(null);

    const voices = safeGetVoices();
    const availability = pickVietnameseVoice(voices, nextVoice, {
      localOnly: !nextAllowRemote,
      allowRemoteVoice: nextAllowRemote,
    });
    setHasLocalVoice(availability.hasLocalVietnameseVoice);
    if (availability.status === 'remote-opt-in-required') {
      setRemoteOptInPromptVisible(true);
      if (activeInstance === controller) {
        playerRef.current?.stop();
        activeInstance = null;
      } else if (playerStateRef.current !== 'idle') {
        playerStateRef.current = 'idle';
        setPlayerState('idle');
        setProgress(EMPTY_PROGRESS);
      }
      if (activeAudioIdRef.current === idRef.current) {
        onActiveAudioChangeRef.current(null);
      }
      return;
    }

    if (activeInstance && activeInstance !== controller) {
      activeInstance.yieldForTakeover();
    }

    activeInstance = controller;
    const player = getPlayer();
    const started = player.speak(speakable, {
      voice: nextVoice,
      rate: nextRate,
      allowRemoteVoice: nextAllowRemote,
    });

    if (started) {
      onActiveAudioChangeRef.current(idRef.current);
    } else {
      if (activeInstance === controller) {
        if (player.getState() !== 'idle') {
          player.stop();
        }
        activeInstance = null;
      }
      if (player.getVoiceStatus() === 'remote-opt-in-required') {
        setRemoteOptInPromptVisible(true);
      }
      onActiveAudioChangeRef.current(null);
    }
  };

  const handleTogglePlayPause = (): void => {
    if (!supported) return;
    if (playerStateRef.current === 'playing') {
      getPlayer().pause();
      return;
    }
    if (playerStateRef.current === 'paused') {
      const controller = controllerRef.current!;
      if (activeInstance && activeInstance !== controller) {
        startPlayback(voice, rate);
        return;
      }
      activeInstance = controller;
      getPlayer().resume();
      return;
    }
    startPlayback(voice, rate);
  };

  const handleStop = (): void => {
    setErrorMessage(null);
    const controller = controllerRef.current;
    if (controller && activeInstance === controller) {
      playerRef.current?.stop();
      activeInstance = null;
    } else {
      playerStateRef.current = 'idle';
      setPlayerState('idle');
      setProgress(EMPTY_PROGRESS);
    }
    if (activeAudioIdRef.current === idRef.current) {
      onActiveAudioChangeRef.current(null);
    }
  };

  const handleVoiceChange = (nextVoice: VoicePreference): void => {
    if (nextVoice === voice) return;
    setVoice(nextVoice);
    if (playerStateRef.current === 'playing' && activeInstance === controllerRef.current) {
      startPlayback(nextVoice, rate);
    } else if (playerStateRef.current === 'paused' && activeInstance === controllerRef.current) {
      handleStop();
    }
  };

  const handleRateChange = (nextRate: number): void => {
    setRate(nextRate);
    playerRef.current?.setRate(nextRate);
  };

  const handleToggleRemoteVoice = (): void => {
    const nextAllowed = !allowRemoteVoiceRef.current;
    allowRemoteVoiceRef.current = nextAllowed;
    setAllowRemoteVoice(nextAllowed);
    setErrorMessage(null);
    const wasActive = playerStateRef.current !== 'idle';
    playerRef.current?.setAllowRemoteVoice(nextAllowed);
    if (!nextAllowed && (!hasLocalVoice || (wasActive && playerStateRef.current === 'idle'))) {
      if (wasActive || activeInstance === controllerRef.current) {
        handleStop();
      }
    }
  };

  // Track browser online/offline state for calm voice fallback messaging.
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);
    try {
      window.addEventListener('online', onOnline);
      window.addEventListener('offline', onOffline);
      return () => {
        window.removeEventListener('online', onOnline);
        window.removeEventListener('offline', onOffline);
      };
    } catch {
      return undefined;
    }
  }, []);

  // Sync local Vietnamese voice availability when browser voices finish loading.
  useEffect(() => {
    if (!supported) return undefined;
    let synth: SpeechSynthesis | null = null;
    try {
      synth = window.speechSynthesis;
    } catch {
      return undefined;
    }
    if (!synth) return undefined;
    const syncVoices = () => {
      const voices = safeGetVoices();
      const availability = pickVietnameseVoice(voices, voice);
      setHasLocalVoice(availability.hasLocalVietnameseVoice);
      if (availability.hasLocalVietnameseVoice) {
        setRemoteOptInPromptVisible(false);
      } else if (variant === 'bar' && voices.length > 0) {
        setRemoteOptInPromptVisible(true);
      }
    };
    try {
      if (typeof synth.addEventListener === 'function') {
        synth.addEventListener('voiceschanged', syncVoices);
        return () => {
          try {
            synth?.removeEventListener?.('voiceschanged', syncVoices);
          } catch {
            // Ignore cleanup error in restricted WebViews
          }
        };
      }
    } catch {
      return undefined;
    }
    return undefined;
  }, [supported, variant, voice]);

  // React cleanly when parent switches `activeAudioId` away from this player.
  useEffect(() => {
    const prevActive = prevActiveAudioIdRef.current;
    prevActiveAudioIdRef.current = activeAudioId;

    const switchedAway =
      activeAudioId !== id && (activeAudioId !== null || prevActive === id);
    if (!switchedAway) return;

    if (playerStateRef.current === 'idle' && activeInstance !== controllerRef.current) {
      return;
    }

    if (controllerRef.current && activeInstance === controllerRef.current) {
      playerRef.current?.stop();
      activeInstance = null;
    } else {
      // Another instance already owns speechSynthesis: reset local UI only so we
      // never call `speechSynthesis.cancel()` on the newly active voice.
      playerStateRef.current = 'idle';
      setPlayerState('idle');
      setProgress(EMPTY_PROGRESS);
    }
  }, [activeAudioId, id]);

  // Stop cleanly whenever `resetKey` changes (e.g., user switches birth chart).
  useEffect(() => {
    if (prevResetKeyRef.current === resetKey) return;
    prevResetKeyRef.current = resetKey;
    setErrorMessage(null);

    if (controllerRef.current && activeInstance === controllerRef.current) {
      playerRef.current?.stop();
      activeInstance = null;
      if (activeAudioIdRef.current === idRef.current) {
        onActiveAudioChangeRef.current(null);
      }
    } else if (playerStateRef.current !== 'idle') {
      playerStateRef.current = 'idle';
      setPlayerState('idle');
      setProgress(EMPTY_PROGRESS);
    }
  }, [resetKey]);

  // Stop & release sacredAudio ducking cleanly on unmount.
  useEffect(() => {
    return () => {
      const controller = controllerRef.current;
      if (controller && activeInstance === controller) {
        playerRef.current?.dispose();
        activeInstance = null;
        if (activeAudioIdRef.current === idRef.current) {
          onActiveAudioChangeRef.current(null);
        }
      }
    };
  }, []);

  if (!supported) {
    const unsupportedClass =
      variant === 'bar'
        ? 'vm-audio-bar is-unsupported'
        : 'vm-audio-compact is-unsupported';
    return (
      <div
        className={unsupportedClass}
        aria-label={label}
        data-testid={testId}
        data-audio-state="unsupported"
        data-audio-variant={variant}
      >
        <p role="status" className="vm-audio-notice inline-flex items-center gap-1.5">
          <VolumeX className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Trình duyệt hiện tại không hỗ trợ đọc giọng nói.</span>
        </p>
      </div>
    );
  }

  const isActive = playerState !== 'idle';
  const hasSpeakableText = text.trim().length > 0;
  const clampedPercent = Math.min(100, Math.max(0, progress.percent));
  const showRemoteOptIn = allowRemoteVoice || (!hasLocalVoice && remoteOptInPromptVisible);
  const voiceStatus: VoiceAvailabilityStatus = hasLocalVoice
    ? 'local-available'
    : allowRemoteVoice
      ? 'remote-allowed'
      : 'remote-opt-in-required';

  const renderRemoteVoiceOptIn = (): ReactElement | null => {
    if (!showRemoteOptIn) return null;
    return (
      <div
        className="mt-1.5 flex w-full basis-full flex-wrap items-center gap-2 pt-1.5 max-w-full"
        style={{ borderTop: '1px solid var(--border-fine)' }}
        data-testid={testId ? `${testId}-remote-opt-in` : undefined}
      >
        <p role="status" className="vm-audio-notice w-full sm:w-auto sm:flex-1 sm:min-w-[220px]">
          {allowRemoteVoice
            ? hasLocalVoice
              ? 'Đang ưu tiên giọng tiếng Việt ngoại tuyến; bạn có thể tắt đồng ý giọng trình duyệt ngoài máy bất cứ lúc nào.'
              : 'Đã bật giọng đọc trình duyệt ngoài máy. Nhấn Nghe để phát bài luận.'
            : 'Thiết bị chưa có giọng tiếng Việt ngoại tuyến. Nội dung bài luận chỉ được đọc qua giọng trình duyệt ngoài máy khi bạn đồng ý.'}
        </p>
        <button
          type="button"
          role="switch"
          aria-checked={allowRemoteVoice}
          className={`vm-audio-btn min-h-[44px] min-w-[44px] ${AUDIO_FOCUS_RING}`}
          style={{
            border: '1px solid var(--astral-gold-border)',
            borderRadius: '6px',
            background: allowRemoteVoice ? 'var(--astral-gold-soft)' : 'transparent',
            padding: '0.45rem 0.75rem',
            textAlign: 'left',
            whiteSpace: 'normal',
          }}
          onClick={handleToggleRemoteVoice}
          data-testid={testId ? `${testId}-remote-opt-in-toggle` : undefined}
        >
          <span>
            {allowRemoteVoice
              ? 'Đã đồng ý: Giọng đọc trình duyệt ngoài máy'
              : 'Giọng đọc trình duyệt ngoài máy (cần đồng ý)'}
          </span>
        </button>
        {isOffline && !hasLocalVoice && (
          <p
            role="status"
            data-testid={testId ? `${testId}-offline-notice` : undefined}
            className="vm-audio-notice w-full basis-full"
          >
            Đang ngoại tuyến — giọng đọc ngoài máy tạm không khả dụng cho đến khi có mạng.
          </p>
        )}
      </div>
    );
  };

  const playbackStateLabel =
    playerState === 'playing' ? 'Đang đọc' : playerState === 'paused' ? 'Đã tạm dừng' : null;

  const primaryText =
    playerState === 'playing'
      ? 'Tạm dừng'
      : playerState === 'paused'
        ? 'Tiếp tục'
        : variant === 'compact'
          ? label
          : 'Nghe';

  const primaryAriaLabel =
    playerState === 'playing'
      ? `Tạm dừng — ${label}`
      : playerState === 'paused'
        ? `Tiếp tục — ${label}`
        : variant === 'compact'
          ? label
          : `Nghe — ${label}`;

  if (variant === 'compact') {
    return (
      <div
        className={`vm-audio-compact${isActive ? ' is-active' : ''}`}
        data-testid={testId}
        data-audio-state={playerState}
        data-audio-variant="compact"
        data-voice-status={voiceStatus}
      >
        <button
          type="button"
          className={`vm-audio-btn vm-audio-btn-primary min-h-[44px] min-w-[44px] ${AUDIO_FOCUS_RING}`}
          onClick={handleTogglePlayPause}
          disabled={!hasSpeakableText && !isActive}
          aria-label={primaryAriaLabel}
          data-testid={testId ? `${testId}-toggle` : undefined}
        >
          {playerState === 'playing' ? (
            <Pause className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <Play className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span>{primaryText}</span>
        </button>

        {isActive && (
          <button
            type="button"
            className={`vm-audio-btn vm-audio-btn-stop min-h-[44px] min-w-[44px] ${AUDIO_FOCUS_RING}`}
            onClick={handleStop}
            aria-label={`Dừng đọc — ${label}`}
            data-testid={testId ? `${testId}-stop` : undefined}
          >
            <Square className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Dừng</span>
          </button>
        )}

        {isActive && playbackStateLabel && (
          <span
            role="status"
            aria-live="polite"
            className="vm-audio-progress-text"
            data-testid={testId ? `${testId}-status` : undefined}
          >
            {playbackStateLabel}
          </span>
        )}

        {isActive && progress.total > 0 && (
          <span
            className="vm-audio-progress-text"
            aria-live="polite"
            data-testid={testId ? `${testId}-progress` : undefined}
          >
            {progress.current}/{progress.total} · {clampedPercent}%
          </span>
        )}

        {renderRemoteVoiceOptIn()}

        {errorMessage && (
          <span role="alert" className="vm-audio-notice">
            {errorMessage}
          </span>
        )}
      </div>
    );
  }

  return (
    <section
      className={`vm-audio-bar${isActive ? ' is-active' : ''}`}
      aria-label={label}
      data-testid={testId}
      data-audio-state={playerState}
      data-audio-variant="bar"
      data-voice-status={voiceStatus}
    >
      <div className="vm-audio-ribbon-row">
        <div className="vm-audio-playback-group">
          <div className="vm-audio-title-group">
            <Volume2 className="h-4 w-4 shrink-0 vm-audio-icon" aria-hidden="true" />
            <span className="vm-audio-label">{label}</span>
          </div>

          <button
            type="button"
            className={`vm-audio-btn vm-audio-btn-primary min-h-[44px] min-w-[44px] ${AUDIO_FOCUS_RING}`}
            onClick={handleTogglePlayPause}
            disabled={!hasSpeakableText && !isActive}
            aria-label={primaryAriaLabel}
            data-testid={testId ? `${testId}-toggle` : undefined}
          >
            {playerState === 'playing' ? (
              <Pause className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <Play className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            )}
            <span>{primaryText}</span>
          </button>

          {isActive && (
            <button
              type="button"
              className={`vm-audio-btn vm-audio-btn-stop min-h-[44px] min-w-[44px] ${AUDIO_FOCUS_RING}`}
              onClick={handleStop}
              aria-label={`Dừng đọc — ${label}`}
              data-testid={testId ? `${testId}-stop` : undefined}
            >
              <Square className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>Dừng</span>
            </button>
          )}

          {!isActive && (
            <button
              type="button"
              aria-expanded={showSettings}
              className={`vm-audio-pill min-h-[44px] min-w-[44px] inline-flex items-center gap-1 px-2.5! ${AUDIO_FOCUS_RING}`}
              onClick={() => setShowSettings((prev) => !prev)}
              aria-label="Tùy chỉnh giọng và tốc độ đọc"
            >
              <span>Giọng</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform ${showSettings ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
            </button>
          )}
        </div>

        {(isActive || showSettings) && (
        <div className="vm-audio-controls w-full sm:w-auto flex flex-col sm:flex-row flex-wrap items-start! sm:items-center! gap-y-1 sm:gap-y-0.5 sm:gap-x-2">
          <div
            className="vm-audio-group vm-audio-voice-group w-full sm:w-auto basis-full sm:basis-auto flex flex-wrap items-center gap-1"
            role="group"
            aria-label="Chọn giọng đọc"
          >
            {VOICE_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                className={`vm-audio-pill min-h-[44px] min-w-[44px] px-2.5! sm:px-2! ${AUDIO_FOCUS_RING}${voice === option.value ? ' is-selected' : ''}`}
                aria-pressed={voice === option.value}
                title={`Giọng đọc ${option.label}`}
                onClick={() => handleVoiceChange(option.value)}
                data-testid={testId ? `${testId}-voice-${option.value}` : undefined}
              >
                {option.label}
              </button>
            ))}
          </div>

          <span aria-hidden="true" className="vm-audio-divider hidden! sm:inline-block!" />

          <div
            className="vm-audio-group vm-audio-speed-group w-full sm:w-auto basis-full sm:basis-auto flex flex-wrap items-center gap-1"
            role="group"
            aria-label="Chọn tốc độ đọc"
          >
            {SPEED_OPTIONS.map((option) => (
              <button
                key={option.label}
                type="button"
                className={`vm-audio-pill min-h-[44px] min-w-[44px] px-2.5! sm:px-2! ${AUDIO_FOCUS_RING}${rate === option.value ? ' is-selected' : ''}`}
                aria-pressed={rate === option.value}
                aria-label={`Tốc độ đọc ${option.label}`}
                onClick={() => handleRateChange(option.value)}
                data-testid={testId ? `${testId}-speed-${option.label}` : undefined}
              >
                {option.label}
              </button>
            ))}
          </div>

          {isActive && playbackStateLabel && (
            <span
              role="status"
              aria-live="polite"
              className="vm-audio-progress-text"
              data-testid={testId ? `${testId}-status` : undefined}
            >
              {playbackStateLabel}
            </span>
          )}

          {isActive && progress.total > 0 && (
            <span
              className="vm-audio-progress-text"
              aria-live="polite"
              data-testid={testId ? `${testId}-progress` : undefined}
            >
              Đoạn {progress.current}/{progress.total} · {clampedPercent}%
            </span>
          )}
        </div>
        )}
      </div>

      {isActive && progress.total > 0 && (
        <div className="vm-audio-progress-wrap">
          <div
            className="vm-audio-progress-track"
            role="progressbar"
            aria-label={`Tiến độ đọc — ${label}`}
            aria-valuenow={clampedPercent}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="vm-audio-progress-fill"
              style={{ width: `${clampedPercent}%` }}
            />
          </div>
        </div>
      )}

      {renderRemoteVoiceOptIn()}

      {errorMessage && (
        <p role="alert" className="vm-audio-notice">
          {errorMessage}
        </p>
      )}
    </section>
  );
}
