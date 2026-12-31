import { useEffect, useState } from 'react';
import {
  Bell,
  CloudRain,
  Compass,
  Lock,
  Music2,
  RotateCcw,
  Volume2,
  VolumeX,
  Waves,
  WifiOff,
} from 'lucide-react';
import { cn } from '../../lib/cn';
import { sacredAudio } from '../../lib/sacredAudio';
import {
  DEFAULT_SACRED_AUDIO_PREFS,
  ELEMENT_AUDIO_RECOMMENDATIONS,
  SCENE_LABELS_VI,
  SOUNDSCAPE_BY_ID,
  SOUNDSCAPE_CATALOG,
  type AudioSceneId,
  type SacredAudioPrefs,
  type SoundscapeId,
} from '../../lib/sacredAudioPrefs';
import type { FiveElementVi } from '../../types/viewModels';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';

export interface SacredAudioPopoverProps {
  audioPlaying: boolean;
  onToggleAudio: () => void;
  userElement?: FiveElementVi | null;
  triggerVariant?: 'header' | 'rail' | 'mobile';
  side?: 'top' | 'bottom' | 'right';
  align?: 'start' | 'center' | 'end';
  className?: string;
}

const SOUNDSCAPE_ICONS: Readonly<Record<SoundscapeId, typeof Music2>> = {
  'co-cam': Music2,
  'mua-dem': CloudRain,
  'thien-chuong': Bell,
  'suoi-rung': Waves,
};

const FOCUS_RING_CLS =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring-ink)]';

function detectAudioCapabilities(): { hasHtmlAudio: boolean; hasWebAudio: boolean } {
  if (typeof window === 'undefined') {
    return { hasHtmlAudio: false, hasWebAudio: false };
  }
  let hasHtmlAudio = false;
  let hasWebAudio = false;
  try {
    hasHtmlAudio = typeof Audio === 'function';
  } catch {
    hasHtmlAudio = false;
  }
  try {
    hasWebAudio = Boolean(
      window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext,
    );
  } catch {
    hasWebAudio = false;
  }
  return { hasHtmlAudio, hasWebAudio };
}

function readNavigatorOffline(): boolean {
  try {
    return typeof navigator !== 'undefined' && navigator.onLine === false;
  } catch {
    return false;
  }
}

function safeAudioCall(fn: () => void): void {
  try {
    fn();
  } catch {
    // Graceful no-op when audio primitives are unavailable or blocked
  }
}

export function SacredAudioPopover({
  audioPlaying,
  onToggleAudio,
  userElement = null,
  triggerVariant = 'rail',
  side = 'bottom',
  align = 'end',
  className,
}: SacredAudioPopoverProps) {
  const [open, setOpen] = useState(false);
  const [audioEnabled, setAudioEnabled] = useState<boolean>(() => {
    try {
      return sacredAudio.isEnabled();
    } catch {
      return false;
    }
  });
  const [enginePlaying, setEnginePlaying] = useState<boolean>(() => {
    try {
      return sacredAudio.isPlaying();
    } catch {
      return false;
    }
  });
  const [pendingGesture, setPendingGesture] = useState<boolean>(() => {
    try {
      return typeof sacredAudio.isPendingGesture === 'function'
        ? sacredAudio.isPendingGesture()
        : false;
    } catch {
      return false;
    }
  });
  const [prefs, setPrefs] = useState<SacredAudioPrefs>(() => {
    try {
      return sacredAudio.getPrefs();
    } catch {
      return { ...DEFAULT_SACRED_AUDIO_PREFS };
    }
  });
  const [scene, setScene] = useState<AudioSceneId>(() => {
    try {
      return sacredAudio.getScene();
    } catch {
      return 'sanctuary';
    }
  });
  const [effectiveId, setEffectiveId] = useState<SoundscapeId>(() => {
    try {
      return sacredAudio.getEffectiveSoundscape();
    } catch {
      return DEFAULT_SACRED_AUDIO_PREFS.soundscape;
    }
  });
  const [ducked, setDucked] = useState<boolean>(() => {
    try {
      return sacredAudio.isDucked();
    } catch {
      return false;
    }
  });
  const [isOffline, setIsOffline] = useState<boolean>(readNavigatorOffline);
  const { hasHtmlAudio, hasWebAudio } = detectAudioCapabilities();
  const audioCompletelyUnsupported = !hasHtmlAudio && !hasWebAudio;

  useEffect(() => {
    const sync = () => {
      safeAudioCall(() => {
        setAudioEnabled(sacredAudio.isEnabled());
        setEnginePlaying(sacredAudio.isPlaying());
        setPendingGesture(
          typeof sacredAudio.isPendingGesture === 'function'
            ? sacredAudio.isPendingGesture()
            : false,
        );
        setPrefs(sacredAudio.getPrefs());
        setScene(sacredAudio.getScene());
        setEffectiveId(sacredAudio.getEffectiveSoundscape());
        setDucked(sacredAudio.isDucked());
      });
    };
    sync();
    try {
      return sacredAudio.subscribe(() => sync());
    } catch {
      return undefined;
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    try {
      window.addEventListener('online', handleOnline);
      window.addEventListener('offline', handleOffline);
      return () => {
        window.removeEventListener('online', handleOnline);
        window.removeEventListener('offline', handleOffline);
      };
    } catch {
      return undefined;
    }
  }, []);

  const elementRec = userElement ? ELEMENT_AUDIO_RECOMMENDATIONS[userElement] : null;
  const activePreset = SOUNDSCAPE_BY_ID[effectiveId] ?? SOUNDSCAPE_CATALOG[0]!;
  const bgmPercent = prefs.bgmEnabled ? Math.round(prefs.bgmVolume * 100) : 0;
  const sfxPercent = prefs.sfxEnabled ? Math.round(prefs.sfxVolume * 100) : 0;
  const voicePercent = prefs.voiceEnabled ? Math.round(prefs.voiceVolume * 100) : 0;
  const hasAnyAudioChannelOn = bgmPercent > 0 || sfxPercent > 0;
  const isMasterEnabled = !audioCompletelyUnsupported && (audioPlaying || audioEnabled);
  const isActive =
    !audioCompletelyUnsupported && (audioPlaying || (audioEnabled && hasAnyAudioChannelOn));
  const isAwaitingGesture =
    !audioCompletelyUnsupported &&
    audioEnabled &&
    !audioPlaying &&
    !enginePlaying &&
    pendingGesture &&
    hasAnyAudioChannelOn;
  const isBgmPlaying =
    !audioCompletelyUnsupported &&
    (audioPlaying ||
      (audioEnabled && prefs.bgmEnabled && bgmPercent > 0 && !isAwaitingGesture && enginePlaying));

  const playbackFeedbackVi = audioCompletelyUnsupported
    ? 'Thiết bị không hỗ trợ âm thanh nền'
    : !isActive
      ? isMasterEnabled
        ? `Đã tắt tiếng · ${activePreset.labelVi}`
        : `Đang tắt · ${activePreset.labelVi}`
      : isAwaitingGesture
        ? `Chạm để phát · ${activePreset.labelVi}`
        : ducked
          ? `Đang hạ nhỏ theo giọng đọc · ${activePreset.labelVi}`
          : !prefs.bgmEnabled || bgmPercent === 0
            ? `Chỉ bật hiệu ứng SFX (${sfxPercent}%)`
            : `Đang phát · ${activePreset.labelVi} (${bgmPercent}%)`;

  const triggerTitleVi = audioCompletelyUnsupported
    ? 'Thiết bị không hỗ trợ âm thanh nền'
    : isAwaitingGesture
      ? 'Âm thanh đang chờ thao tác chạm — Bấm để phát ngay'
      : isBgmPlaying
        ? 'Âm thanh tĩnh thất đang phát — Bấm để tùy chỉnh hoặc tắt'
        : isActive
          ? 'Chỉ bật hiệu ứng SFX — Bấm để tùy chỉnh'
          : 'Bật & tùy chỉnh Nhạc nền tĩnh thất';

  const ensureAudioEnabled = () => {
    if (audioCompletelyUnsupported) return;
    safeAudioCall(() => {
      const awaiting =
        typeof sacredAudio.isPendingGesture === 'function' && sacredAudio.isPendingGesture();
      if (!sacredAudio.isEnabled() || awaiting) {
        onToggleAudio();
      }
    });
  };

  const handleTriggerClick = () => {
    if (audioCompletelyUnsupported) return;
    // 1-click instant sound on first click when OFF or awaiting reload gesture
    safeAudioCall(() => {
      const awaiting =
        typeof sacredAudio.isPendingGesture === 'function' && sacredAudio.isPendingGesture();
      if (!sacredAudio.isEnabled() || awaiting) {
        onToggleAudio();
      }
    });
  };

  const handleSelectSoundscape = (id: SoundscapeId) => {
    if (audioCompletelyUnsupported) return;
    ensureAudioEnabled();
    safeAudioCall(() => {
      sacredAudio.updatePrefs({
        soundscape: id,
        autoScene: false,
        bgmEnabled: true,
      });
      if (hasWebAudio) sacredAudio.playWoodblockTap();
    });
  };

  const handleToggleAutoScene = (nextAuto: boolean) => {
    if (audioCompletelyUnsupported) return;
    safeAudioCall(() => {
      sacredAudio.updatePrefs({ autoScene: nextAuto });
      if (hasWebAudio) sacredAudio.playWoodblockTap();
    });
  };

  const handleApplyElementPreset = () => {
    if (!userElement || audioCompletelyUnsupported) return;
    ensureAudioEnabled();
    safeAudioCall(() => {
      sacredAudio.applyElementPreset(userElement);
      if (hasWebAudio) sacredAudio.playBellHarmonic(2, 0.12);
    });
  };

  const handleReset = () => {
    if (audioCompletelyUnsupported) return;
    safeAudioCall(() => {
      sacredAudio.updatePrefs({ ...DEFAULT_SACRED_AUDIO_PREFS });
      if (hasWebAudio) sacredAudio.playWoodblockTap();
    });
  };

  const isCustom =
    !prefs.autoScene ||
    !prefs.bgmEnabled ||
    !prefs.sfxEnabled ||
    !prefs.voiceEnabled ||
    Math.abs(prefs.bgmVolume - DEFAULT_SACRED_AUDIO_PREFS.bgmVolume) > 0.04 ||
    Math.abs(prefs.sfxVolume - DEFAULT_SACRED_AUDIO_PREFS.sfxVolume) > 0.04 ||
    Math.abs(prefs.voiceVolume - DEFAULT_SACRED_AUDIO_PREFS.voiceVolume) > 0.04;

  const triggerButton =
    triggerVariant === 'header' ? (
      <button
        type="button"
        data-sacred-audio-toggle="true"
        data-testid="global-audio-toggle"
        className={cn(
          'vm-btn vm-btn-sm vm-header-action-btn vm-audio-toggle-btn relative min-h-[44px] min-w-[44px] rounded-md border border-transparent hover:border-[var(--border-fine)]',
          FOCUS_RING_CLS,
          isActive && 'vm-btn-ink',
          className,
        )}
        style={{ minWidth: '44px', minHeight: '44px', whiteSpace: 'nowrap', flexShrink: 0 }}
        aria-label="Nhạc nền & Âm thanh tĩnh thất"
        title={triggerTitleVi}
        aria-pressed={isActive}
        onClick={handleTriggerClick}
      >
        {isActive ? (
          <Volume2 size={16} strokeWidth={1.6} aria-hidden="true" />
        ) : (
          <VolumeX size={16} strokeWidth={1.6} aria-hidden="true" />
        )}
        <span className="vm-header-desktop-only">Âm thanh</span>
        {isBgmPlaying && (
          <span className="vm-eq-bars" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
        )}
      </button>
    ) : triggerVariant === 'mobile' ? (
      <button
        type="button"
        data-sacred-audio-toggle="true"
        data-testid="global-audio-toggle"
        aria-label="Nhạc nền & Âm thanh tĩnh thất"
        title={triggerTitleVi}
        aria-pressed={isActive}
        onClick={handleTriggerClick}
        className={cn(
          'relative inline-flex max-[420px]:hidden min-h-[44px] min-w-[44px] items-center justify-center rounded-md border transition-colors cursor-pointer',
          FOCUS_RING_CLS,
          isActive
            ? 'border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] text-[var(--vermilion-ink)]'
            : 'border-transparent bg-transparent text-[var(--ink-secondary)] hover:border-[var(--border-fine)] hover:bg-[var(--bg-recessed)] hover:text-[var(--ink-deep)]',
          className,
        )}
      >
        {isActive ? (
          <Volume2 size={16} aria-hidden="true" />
        ) : (
          <VolumeX size={16} aria-hidden="true" />
        )}
      </button>
    ) : (
      <button
        type="button"
        data-sacred-audio-toggle="true"
        data-testid="global-audio-toggle"
        aria-label="Nhạc nền & Âm thanh tĩnh thất"
        title={triggerTitleVi}
        aria-pressed={isActive}
        onClick={handleTriggerClick}
        className={cn(
          'relative min-h-[44px] min-w-[44px] shrink-0 inline-flex items-center justify-center rounded-sm border transition-colors cursor-pointer',
          FOCUS_RING_CLS,
          isActive
            ? 'border-[var(--ink-deep)] bg-[var(--bg-recessed)] text-[var(--ink-deep)]'
            : 'border-[var(--border-fine)] bg-[var(--bg-recessed)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]',
          className,
        )}
      >
        {isActive ? (
          <Volume2 size={15} aria-hidden="true" />
        ) : (
          <VolumeX size={15} aria-hidden="true" />
        )}
        {isCustom && isActive && (
          <span
            aria-hidden="true"
            className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-[var(--vermilion-ink)]"
          />
        )}
      </button>
    );

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{triggerButton}</PopoverTrigger>

      <PopoverContent
        side={side}
        align={align}
        sideOffset={8}
        collisionPadding={8}
        data-testid="sacred-audio-popover"
        aria-label="Tùy chỉnh nhạc nền và âm thanh tĩnh thất"
        className="w-[332px] max-w-[calc(100vw-1.5rem)] max-h-[82dvh] overflow-y-auto p-3.5 text-[var(--ink-deep)]"
      >
        {/* Header + Master Toggle */}
        <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[var(--border-fine)]">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <Music2 size={14} className="text-[var(--vermilion-ink)] shrink-0" aria-hidden="true" />
              <span className="text-xs font-bold uppercase tracking-wider text-[var(--ink-deep)]">
                Âm Thanh Tĩnh Thất
              </span>
            </div>
            <p className="m-0 mt-0.5 text-[11px] text-[var(--ink-muted)] truncate">
              Bối cảnh: <strong className="text-[var(--ink-secondary)]">{SCENE_LABELS_VI[scene]}</strong>
            </p>
            <p
              data-testid="sacred-audio-status"
              aria-live="polite"
              className="m-0 mt-0.5 text-[11px] font-medium text-[var(--ink-secondary)] truncate"
            >
              {playbackFeedbackVi}
            </p>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {isCustom && !audioCompletelyUnsupported && (
              <button
                type="button"
                onClick={handleReset}
                title="Đặt lại âm thanh mặc định"
                aria-label="Đặt lại âm thanh mặc định"
                className={cn(
                  'inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-sm border border-transparent text-[var(--ink-muted)] hover:bg-[var(--bg-recessed)] hover:text-[var(--ink-deep)] cursor-pointer',
                  FOCUS_RING_CLS,
                )}
              >
                <RotateCcw size={13} aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              data-testid="audio-master-toggle"
              aria-pressed={isActive}
              aria-label={isActive ? 'Tắt âm thanh tĩnh thất' : 'Bật âm thanh tĩnh thất'}
              disabled={audioCompletelyUnsupported}
              onClick={() => {
                if (audioCompletelyUnsupported) return;
                safeAudioCall(() => {
                  if (isMasterEnabled && !hasAnyAudioChannelOn) {
                    sacredAudio.updatePrefs({ bgmEnabled: true, sfxEnabled: true });
                    if (!sacredAudio.isEnabled()) onToggleAudio();
                    return;
                  }
                  onToggleAudio();
                });
              }}
              className={cn(
                'inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-sm border px-2.5 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed',
                FOCUS_RING_CLS,
                isActive
                  ? 'border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] text-[var(--vermilion-ink)]'
                  : 'border-[var(--border-strong)] bg-[var(--bg-recessed)] text-[var(--ink-deep)] hover:border-[var(--vermilion-border)]',
              )}
            >
              {isActive ? <Volume2 size={13} aria-hidden="true" /> : <VolumeX size={13} aria-hidden="true" />}
              <span>{isAwaitingGesture ? 'Chờ chạm' : isActive ? 'Đang bật' : 'Đã tắt'}</span>
            </button>
          </div>
        </div>

        {/* Unsupported Audio / Offline Graceful Fallback Notices */}
        {audioCompletelyUnsupported && (
          <p
            role="status"
            data-testid="sacred-audio-fallback-notice"
            className="m-0 mt-2.5 rounded-md border border-[var(--border-fine)] bg-[var(--bg-recessed)] px-2.5 py-2 text-[11.5px] leading-snug text-[var(--ink-secondary)]"
          >
            Trình duyệt hiện tại chưa hỗ trợ Web Audio hoặc phát nhạc nền. Các chức năng an sao và luận giải vẫn hoạt động bình thường.
          </p>
        )}

        {!audioCompletelyUnsupported && isOffline && (
          <div
            role="status"
            data-testid="sacred-audio-offline-notice"
            className="mt-2.5 flex items-start gap-1.5 rounded-md border border-[var(--astral-gold-border)] bg-[var(--astral-gold-soft)]/70 px-2.5 py-2 text-[11.5px] leading-snug text-[var(--ink-deep)]"
          >
            <WifiOff size={13} aria-hidden="true" className="mt-0.5 shrink-0 text-[var(--astral-gold-ink)]" />
            <span>
              Đang ngoại tuyến — bản thu nhạc nền có thể tạm gián đoạn nếu thiết bị chưa lưu đệm sẵn.
            </span>
          </div>
        )}

        {/* Ngũ Hành Personalization Suggestion */}
        {elementRec && (
          <div className="mt-2.5 flex items-center justify-between gap-2 rounded-md border border-[var(--astral-gold-border)] bg-[var(--astral-gold-soft)]/60 px-2.5 py-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1 text-[11px] font-semibold text-[var(--astral-gold-ink)]">
                <Compass size={12} aria-hidden="true" className="shrink-0" />
                <span>Gợi ý hợp Mệnh {elementRec.element}</span>
              </div>
              <p className="m-0 mt-0.5 text-[11px] leading-snug text-[var(--ink-secondary)]">
                {elementRec.reasonVi}
              </p>
            </div>
            <button
              type="button"
              data-testid="audio-element-preset-btn"
              disabled={audioCompletelyUnsupported}
              aria-label={`Áp dụng nhạc nền gợi ý hợp Mệnh ${elementRec.element}`}
              onClick={handleApplyElementPreset}
              className={cn(
                'inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-sm border border-[var(--astral-gold-border)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--astral-gold-ink)] hover:brightness-95 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed',
                FOCUS_RING_CLS,
              )}
            >
              Áp dụng
            </button>
          </div>
        )}

        {/* Scene Auto-Crossfade vs Lock Mode */}
        <div className="mt-3">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Chuyển nhạc theo bối cảnh
            </span>
          </div>
          <div
            role="group"
            aria-label="Chế độ chuyển nhạc nền theo bối cảnh"
            className="grid grid-cols-2 gap-1 rounded-md border border-[var(--border-fine)] bg-[var(--bg-recessed)] p-1"
          >
            <button
              type="button"
              data-testid="audio-mode-auto"
              aria-pressed={prefs.autoScene}
              disabled={audioCompletelyUnsupported}
              onClick={() => handleToggleAutoScene(true)}
              className={cn(
                'inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-xs px-2 text-[11.5px] font-semibold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed',
                FOCUS_RING_CLS,
                prefs.autoScene
                  ? 'bg-[var(--bg-surface)] text-[var(--vermilion-ink)] shadow-xs border border-[var(--vermilion-border)]'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-deep)]',
              )}
            >
              <span>Tự chuyển</span>
            </button>
            <button
              type="button"
              data-testid="audio-mode-lock"
              aria-pressed={!prefs.autoScene}
              disabled={audioCompletelyUnsupported}
              onClick={() => handleToggleAutoScene(false)}
              className={cn(
                'inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-xs px-2 text-[11.5px] font-semibold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed',
                FOCUS_RING_CLS,
                !prefs.autoScene
                  ? 'bg-[var(--bg-surface)] text-[var(--vermilion-ink)] shadow-xs border border-[var(--vermilion-border)]'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-deep)]',
              )}
            >
              <Lock size={11} aria-hidden="true" />
              <span>Khóa 1 bản</span>
            </button>
          </div>
          <p className="m-0 mt-1 text-[10.5px] leading-snug text-[var(--ink-muted)]">
            {prefs.autoScene
              ? 'Tự chuyển êm ái giữa Cổ Cầm (Sảnh), Mưa Đêm (Luận Giải) và Chuông Xoay (Gieo Quẻ).'
              : 'Giữ cố định bản thu bạn chọn bên dưới khi chuyển qua lại các mục.'}
          </p>
        </div>

        {/* 2x2 Grid of 4 Real Recordings */}
        <div className="mt-3">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)] mb-1.5">
            Không gian nhạc nền (4)
          </div>
          <div
            role="group"
            aria-label="Chọn bản nhạc nền tĩnh thất"
            className="grid grid-cols-2 gap-1.5"
          >
            {SOUNDSCAPE_CATALOG.map((preset) => {
              const Icon = SOUNDSCAPE_ICONS[preset.id];
              const isSelected = effectiveId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  data-testid={`soundscape-btn-${preset.id}`}
                  aria-pressed={isSelected}
                  disabled={audioCompletelyUnsupported}
                  onClick={() => handleSelectSoundscape(preset.id)}
                  className={cn(
                    'flex min-h-[44px] min-w-[44px] flex-col items-start justify-center rounded-md border px-2.5 py-2 text-left transition-colors cursor-pointer min-w-0 disabled:opacity-50 disabled:cursor-not-allowed',
                    FOCUS_RING_CLS,
                    isSelected
                      ? 'border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] text-[var(--vermilion-ink)]'
                      : 'border-[var(--border-fine)] bg-[var(--bg-surface)] text-[var(--ink-deep)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-recessed)]',
                  )}
                >
                  <div className="flex items-center gap-1.5 w-full min-w-0">
                    <Icon
                      size={13}
                      aria-hidden="true"
                      className={cn(
                        'shrink-0',
                        isSelected ? 'text-[var(--vermilion-ink)]' : 'text-[var(--ink-muted)]',
                      )}
                    />
                    <span className="text-[12px] font-semibold leading-tight truncate">
                      {preset.labelVi}
                    </span>
                  </div>
                  <span
                    className={cn(
                      'mt-1 text-[10.5px] leading-snug line-clamp-1 w-full',
                      isSelected ? 'text-[var(--ink-secondary)] font-medium' : 'text-[var(--ink-muted)]',
                    )}
                  >
                    {isSelected && isActive && prefs.bgmEnabled ? 'Đang phát · ' : ''}
                    {preset.shortHintVi}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Independent BGM & SFX Volume Channels */}
        <div className="mt-3 pt-2.5 border-t border-[var(--border-fine)] flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Tách kênh âm lượng
            </span>
            {ducked && isActive && (
              <span className="text-[10.5px] font-medium text-[var(--astral-gold-ink)]">
                Đang hạ nhỏ theo giọng đọc
              </span>
            )}
          </div>

          {/* BGM Channel */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="audio-bgm-toggle"
              aria-pressed={prefs.bgmEnabled}
              aria-label={prefs.bgmEnabled ? 'Tắt kênh Nhạc nền' : 'Bật kênh Nhạc nền'}
              disabled={audioCompletelyUnsupported}
              onClick={() => {
                if (audioCompletelyUnsupported) return;
                safeAudioCall(() => {
                  sacredAudio.updatePrefs({ bgmEnabled: !prefs.bgmEnabled });
                });
              }}
              className={cn(
                'inline-flex w-[92px] shrink-0 min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-sm border px-2 text-[11.5px] font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed',
                FOCUS_RING_CLS,
                prefs.bgmEnabled
                  ? 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--ink-deep)]'
                  : 'border-[var(--border-fine)] bg-[var(--bg-recessed)] text-[var(--ink-muted)] line-through',
              )}
            >
              <span>Nhạc nền</span>
            </button>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={bgmPercent}
              disabled={audioCompletelyUnsupported}
              aria-label="Âm lượng Nhạc nền"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={bgmPercent}
              aria-valuetext={prefs.bgmEnabled ? `${bgmPercent}%` : 'Đã tắt tiếng'}
              onChange={(e) => {
                if (audioCompletelyUnsupported) return;
                const v = Number(e.target.value) / 100;
                if (v > 0) ensureAudioEnabled();
                safeAudioCall(() => {
                  sacredAudio.updatePrefs({ bgmEnabled: v > 0, bgmVolume: v });
                });
              }}
              className={cn(
                'flex-1 min-h-[44px] py-2 accent-[var(--vermilion-ink)] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed',
                FOCUS_RING_CLS,
              )}
            />
            <span className="mono w-8 text-right text-[10.5px] text-[var(--ink-secondary)]">
              {bgmPercent}%
            </span>
          </div>

          {/* SFX / Ritual Channel */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="audio-sfx-toggle"
              aria-pressed={prefs.sfxEnabled}
              aria-label={prefs.sfxEnabled ? 'Tắt kênh Hiệu ứng và Gieo xu' : 'Bật kênh Hiệu ứng và Gieo xu'}
              disabled={audioCompletelyUnsupported}
              onClick={() => {
                if (audioCompletelyUnsupported) return;
                const next = !prefs.sfxEnabled;
                safeAudioCall(() => {
                  sacredAudio.updatePrefs({ sfxEnabled: next });
                  if (next && hasWebAudio) sacredAudio.playWoodblockTap();
                });
              }}
              className={cn(
                'inline-flex w-[92px] shrink-0 min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-sm border px-2 text-[11.5px] font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed',
                FOCUS_RING_CLS,
                prefs.sfxEnabled
                  ? 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--ink-deep)]'
                  : 'border-[var(--border-fine)] bg-[var(--bg-recessed)] text-[var(--ink-muted)] line-through',
              )}
            >
              <span>Gieo xu / SFX</span>
            </button>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={sfxPercent}
              disabled={audioCompletelyUnsupported}
              aria-label="Âm lượng Hiệu ứng và Gieo xu"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={sfxPercent}
              aria-valuetext={prefs.sfxEnabled ? `${sfxPercent}%` : 'Đã tắt tiếng'}
              onChange={(e) => {
                if (audioCompletelyUnsupported) return;
                const v = Number(e.target.value) / 100;
                safeAudioCall(() => {
                  sacredAudio.updatePrefs({ sfxEnabled: v > 0, sfxVolume: v });
                });
              }}
              className={cn(
                'flex-1 min-h-[44px] py-2 accent-[var(--vermilion-ink)] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed',
                FOCUS_RING_CLS,
              )}
            />
            <span className="mono w-8 text-right text-[10.5px] text-[var(--ink-secondary)]">
              {sfxPercent}%
            </span>
          </div>

          {/* Giọng đọc (Voice / TTS) Channel */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="audio-voice-toggle"
              aria-pressed={prefs.voiceEnabled}
              aria-label={prefs.voiceEnabled ? 'Tắt kênh Giọng đọc' : 'Bật kênh Giọng đọc'}
              onClick={() => {
                safeAudioCall(() => {
                  sacredAudio.updatePrefs({ voiceEnabled: !prefs.voiceEnabled });
                });
              }}
              className={cn(
                'inline-flex w-[92px] shrink-0 min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-sm border px-2 text-[11.5px] font-medium transition-colors cursor-pointer',
                FOCUS_RING_CLS,
                prefs.voiceEnabled
                  ? 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--ink-deep)]'
                  : 'border-[var(--border-fine)] bg-[var(--bg-recessed)] text-[var(--ink-muted)] line-through',
              )}
            >
              <span>Giọng đọc</span>
            </button>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={voicePercent}
              data-testid="audio-voice-slider"
              aria-label="Âm lượng Giọng đọc"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={voicePercent}
              aria-valuetext={prefs.voiceEnabled ? `${voicePercent}%` : 'Đã tắt tiếng'}
              onChange={(e) => {
                const v = Number(e.target.value) / 100;
                safeAudioCall(() => {
                  sacredAudio.updatePrefs({ voiceEnabled: v > 0, voiceVolume: v });
                });
              }}
              className={cn(
                'flex-1 min-h-[44px] py-2 accent-[var(--vermilion-ink)] cursor-pointer',
                FOCUS_RING_CLS,
              )}
            />
            <span className="mono w-8 text-right text-[10.5px] text-[var(--ink-secondary)]">
              {voicePercent}%
            </span>
          </div>

          {hasHtmlAudio && !hasWebAudio && (
            <p
              role="status"
              data-testid="sacred-audio-webaudio-notice"
              className="m-0 text-[10.5px] leading-snug text-[var(--ink-muted)]"
            >
              Hiệu ứng SFX tạm ẩn vì trình duyệt không hỗ trợ Web Audio; nhạc nền vẫn phát bình thường.
            </p>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
