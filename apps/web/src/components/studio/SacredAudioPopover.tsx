import { useEffect, useState } from 'react';
import {
  Bell,
  CloudRain,
  Lock,
  Music2,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  Waves,
} from 'lucide-react';
import { cn } from '../../lib/cn';
import { sacredAudio } from '../../lib/sacredAudio';
import {
  DEFAULT_SACRED_AUDIO_PREFS,
  ELEMENT_AUDIO_RECOMMENDATIONS,
  SCENE_LABELS_VI,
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
  const [audioEnabled, setAudioEnabled] = useState<boolean>(() => sacredAudio.isEnabled());
  const [prefs, setPrefs] = useState<SacredAudioPrefs>(() => sacredAudio.getPrefs());
  const [scene, setScene] = useState<AudioSceneId>(() => sacredAudio.getScene());
  const [effectiveId, setEffectiveId] = useState<SoundscapeId>(() =>
    sacredAudio.getEffectiveSoundscape(),
  );
  const [ducked, setDucked] = useState<boolean>(() => sacredAudio.isDucked());

  useEffect(() => {
    const sync = () => {
      setAudioEnabled(sacredAudio.isEnabled());
      setPrefs(sacredAudio.getPrefs());
      setScene(sacredAudio.getScene());
      setEffectiveId(sacredAudio.getEffectiveSoundscape());
      setDucked(sacredAudio.isDucked());
    };
    sync();
    return sacredAudio.subscribe(() => sync());
  }, []);

  const isActive = audioPlaying || audioEnabled;
  const elementRec = userElement ? ELEMENT_AUDIO_RECOMMENDATIONS[userElement] : null;

  const ensureAudioEnabled = () => {
    if (!sacredAudio.isEnabled()) {
      onToggleAudio();
    }
  };

  const handleTriggerClick = () => {
    // 1-click instant sound on first click when OFF (also preserves legacy toggle behavior)
    if (!sacredAudio.isEnabled()) {
      onToggleAudio();
    }
  };

  const handleSelectSoundscape = (id: SoundscapeId) => {
    ensureAudioEnabled();
    sacredAudio.updatePrefs({
      soundscape: id,
      autoScene: false,
      bgmEnabled: true,
    });
    sacredAudio.playWoodblockTap();
  };

  const handleToggleAutoScene = (nextAuto: boolean) => {
    sacredAudio.updatePrefs({ autoScene: nextAuto });
    sacredAudio.playWoodblockTap();
  };

  const handleApplyElementPreset = () => {
    if (!userElement) return;
    ensureAudioEnabled();
    sacredAudio.applyElementPreset(userElement);
    sacredAudio.playBellHarmonic(2, 0.12);
  };

  const handleReset = () => {
    sacredAudio.updatePrefs({ ...DEFAULT_SACRED_AUDIO_PREFS });
    sacredAudio.playWoodblockTap();
  };

  const isCustom =
    !prefs.autoScene ||
    !prefs.bgmEnabled ||
    !prefs.sfxEnabled ||
    Math.abs(prefs.bgmVolume - DEFAULT_SACRED_AUDIO_PREFS.bgmVolume) > 0.04 ||
    Math.abs(prefs.sfxVolume - DEFAULT_SACRED_AUDIO_PREFS.sfxVolume) > 0.04;

  const triggerButton =
    triggerVariant === 'header' ? (
      <button
        type="button"
        data-sacred-audio-toggle="true"
        data-testid="global-audio-toggle"
        className={cn(
          'vm-btn vm-btn-sm vm-header-action-btn vm-audio-toggle-btn relative min-h-[44px] min-w-[44px] rounded-md border border-transparent hover:border-[var(--border-fine)]',
          audioPlaying && 'vm-btn-ink',
          className,
        )}
        style={{ minWidth: '44px', minHeight: '44px', whiteSpace: 'nowrap', flexShrink: 0 }}
        aria-label="Nhạc nền & Âm thanh tĩnh thất"
        title={
          audioPlaying
            ? 'Âm thanh tĩnh thất đang phát — Bấm để tùy chỉnh hoặc tắt'
            : 'Bật & tùy chỉnh Nhạc nền tĩnh thất'
        }
        aria-pressed={audioPlaying}
        onClick={handleTriggerClick}
      >
        {audioPlaying ? (
          <Volume2 size={16} strokeWidth={1.6} aria-hidden="true" />
        ) : (
          <VolumeX size={16} strokeWidth={1.6} aria-hidden="true" />
        )}
        <span className="vm-header-desktop-only">Âm thanh</span>
        {audioPlaying && (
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
        aria-pressed={audioPlaying}
        onClick={handleTriggerClick}
        className={cn(
          'relative inline-flex max-[420px]:hidden min-h-[44px] min-w-[44px] items-center justify-center rounded-md border transition-colors cursor-pointer',
          audioPlaying
            ? 'border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] text-[var(--vermilion-ink)]'
            : 'border-transparent bg-transparent text-[var(--ink-secondary)] hover:border-[var(--border-fine)] hover:bg-[var(--bg-recessed)] hover:text-[var(--ink-deep)]',
          className,
        )}
      >
        {audioPlaying ? (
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
        title="Âm thanh tĩnh thất"
        aria-pressed={audioPlaying}
        onClick={handleTriggerClick}
        className={cn(
          'relative min-h-[44px] min-w-[44px] shrink-0 inline-flex items-center justify-center rounded-sm border transition-colors cursor-pointer',
          audioPlaying
            ? 'border-[var(--ink-deep)] bg-[var(--bg-recessed)] text-[var(--ink-deep)]'
            : 'border-[var(--border-fine)] bg-[var(--bg-recessed)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]',
          className,
        )}
      >
        {audioPlaying ? (
          <Volume2 size={15} aria-hidden="true" />
        ) : (
          <VolumeX size={15} aria-hidden="true" />
        )}
        {isCustom && audioPlaying && (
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
        data-testid="sacred-audio-popover"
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
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {isCustom && (
              <button
                type="button"
                onClick={handleReset}
                title="Đặt lại âm thanh mặc định"
                aria-label="Đặt lại âm thanh mặc định"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-sm border border-transparent text-[var(--ink-muted)] hover:bg-[var(--bg-recessed)] hover:text-[var(--ink-deep)] cursor-pointer"
              >
                <RotateCcw size={13} aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              data-testid="audio-master-toggle"
              aria-pressed={isActive}
              onClick={onToggleAudio}
              className={cn(
                'inline-flex min-h-[44px] items-center gap-1.5 rounded-sm border px-2.5 text-xs font-semibold transition-colors cursor-pointer',
                isActive
                  ? 'border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] text-[var(--vermilion-ink)]'
                  : 'border-[var(--border-strong)] bg-[var(--bg-recessed)] text-[var(--ink-deep)] hover:border-[var(--vermilion-border)]',
              )}
            >
              {isActive ? <Volume2 size={13} aria-hidden="true" /> : <VolumeX size={13} aria-hidden="true" />}
              <span>{isActive ? 'Đang bật' : 'Đã tắt'}</span>
            </button>
          </div>
        </div>

        {/* Ngũ Hành Personalization Suggestion */}
        {elementRec && (
          <div className="mt-2.5 flex items-center justify-between gap-2 rounded-md border border-[var(--astral-gold-border)] bg-[var(--astral-gold-soft)]/60 px-2.5 py-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1 text-[11px] font-semibold text-[var(--astral-gold-ink)]">
                <Sparkles size={12} aria-hidden="true" className="shrink-0" />
                <span>Gợi ý hợp Mệnh {elementRec.element}</span>
              </div>
              <p className="m-0 mt-0.5 text-[11px] leading-snug text-[var(--ink-secondary)]">
                {elementRec.reasonVi}
              </p>
            </div>
            <button
              type="button"
              data-testid="audio-element-preset-btn"
              onClick={handleApplyElementPreset}
              className="inline-flex min-h-[44px] shrink-0 items-center rounded-sm border border-[var(--astral-gold-border)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--astral-gold-ink)] hover:brightness-95 cursor-pointer"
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
          <div className="grid grid-cols-2 gap-1 rounded-md border border-[var(--border-fine)] bg-[var(--bg-recessed)] p-1">
            <button
              type="button"
              data-testid="audio-mode-auto"
              aria-pressed={prefs.autoScene}
              onClick={() => handleToggleAutoScene(true)}
              className={cn(
                'inline-flex min-h-[44px] items-center justify-center gap-1 rounded-xs px-2 text-[11.5px] font-semibold transition-colors cursor-pointer',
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
              onClick={() => handleToggleAutoScene(false)}
              className={cn(
                'inline-flex min-h-[44px] items-center justify-center gap-1 rounded-xs px-2 text-[11.5px] font-semibold transition-colors cursor-pointer',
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
          <div className="grid grid-cols-2 gap-1.5">
            {SOUNDSCAPE_CATALOG.map((preset) => {
              const Icon = SOUNDSCAPE_ICONS[preset.id];
              const isSelected = effectiveId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  data-testid={`soundscape-btn-${preset.id}`}
                  aria-pressed={isSelected}
                  onClick={() => handleSelectSoundscape(preset.id)}
                  className={cn(
                    'flex min-h-[44px] flex-col items-start justify-center rounded-md border px-2.5 py-2 text-left transition-colors cursor-pointer min-w-0',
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
                  <span className="mt-1 text-[10px] leading-snug text-[var(--ink-muted)] line-clamp-1 w-full">
                    {preset.shortHintVi}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Independent BGM & SFX Volume Channels */}
        <div className="mt-3 pt-2.5 border-t border-[var(--border-fine)] flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Tách kênh âm lượng
            </span>
            {ducked && isActive && (
              <span className="text-[10px] font-medium text-[var(--astral-gold-ink)]">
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
              onClick={() => {
                sacredAudio.updatePrefs({ bgmEnabled: !prefs.bgmEnabled });
              }}
              className={cn(
                'inline-flex w-[92px] shrink-0 min-h-[44px] items-center gap-1.5 rounded-sm border px-2 text-[11.5px] font-medium transition-colors cursor-pointer',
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
              value={prefs.bgmEnabled ? Math.round(prefs.bgmVolume * 100) : 0}
              aria-label="Âm lượng Nhạc nền"
              onChange={(e) => {
                const v = Number(e.target.value) / 100;
                if (v > 0) ensureAudioEnabled();
                sacredAudio.updatePrefs({ bgmEnabled: v > 0, bgmVolume: v });
              }}
              className="flex-1 min-h-[44px] py-2 accent-[var(--vermilion-ink)] cursor-pointer"
            />
            <span className="mono w-8 text-right text-[10.5px] text-[var(--ink-muted)]">
              {prefs.bgmEnabled ? Math.round(prefs.bgmVolume * 100) : 0}%
            </span>
          </div>

          {/* SFX / Ritual Channel */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="audio-sfx-toggle"
              aria-pressed={prefs.sfxEnabled}
              onClick={() => {
                const next = !prefs.sfxEnabled;
                sacredAudio.updatePrefs({ sfxEnabled: next });
                if (next) sacredAudio.playWoodblockTap();
              }}
              className={cn(
                'inline-flex w-[92px] shrink-0 min-h-[44px] items-center gap-1.5 rounded-sm border px-2 text-[11.5px] font-medium transition-colors cursor-pointer',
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
              value={prefs.sfxEnabled ? Math.round(prefs.sfxVolume * 100) : 0}
              aria-label="Âm lượng Hiệu ứng và Gieo xu"
              onChange={(e) => {
                const v = Number(e.target.value) / 100;
                sacredAudio.updatePrefs({ sfxEnabled: v > 0, sfxVolume: v });
              }}
              className="flex-1 min-h-[44px] py-2 accent-[var(--vermilion-ink)] cursor-pointer"
            />
            <span className="mono w-8 text-right text-[10.5px] text-[var(--ink-muted)]">
              {prefs.sfxEnabled ? Math.round(prefs.sfxVolume * 100) : 0}%
            </span>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
