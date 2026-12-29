import { useCallback, useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX, X } from 'lucide-react';
import { sacredAudio } from '../../lib/sacredAudio';
import { TienSinhCompanion } from '../companion/TienSinhCompanion';

export const INTRO_SEEN_SESSION_KEY = 'vanmenh.introSeen.v1';
const INTRO_DURATION_MS = 1900;
const INTRO_AUDIO_EXTEND_MS = 2300;
const INTRO_EXIT_MS = 380;

const TWELVE_BRANCHES = [
  'Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ',
  'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi',
] as const;

type SacredAudioWithExtras = typeof sacredAudio & {
  playSealStamp?: () => void;
  playPaperTurn?: () => void;
};

export interface CeremonialIntroProps {
  forceOpen?: boolean;
  onComplete: () => void;
  onToggleAudio?: () => void;
  audioPlaying?: boolean;
}

function shouldAutoSkip(forceOpen?: boolean): boolean {
  if (forceOpen) return false;
  if (typeof window === 'undefined') return true;
  try {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return true;
    }
    if (window.sessionStorage?.getItem(INTRO_SEEN_SESSION_KEY) === '1') {
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

export function CeremonialIntro({
  forceOpen = false,
  onComplete,
  onToggleAudio,
  audioPlaying = false,
}: CeremonialIntroProps) {
  const [visible, setVisible] = useState<boolean>(() => !shouldAutoSkip(forceOpen));
  const [isLeaving, setIsLeaving] = useState(false);

  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const finishedRef = useRef(false);
  const autoTimerRef = useRef<number | null>(null);
  const exitTimerRef = useRef<number | null>(null);
  const skipBtnRef = useRef<HTMLButtonElement>(null);

  const clearTimers = useCallback(() => {
    if (autoTimerRef.current !== null) {
      window.clearTimeout(autoTimerRef.current);
      autoTimerRef.current = null;
    }
    if (exitTimerRef.current !== null) {
      window.clearTimeout(exitTimerRef.current);
      exitTimerRef.current = null;
    }
  }, []);

  const markSeen = useCallback(() => {
    try {
      window.sessionStorage?.setItem(INTRO_SEEN_SESSION_KEY, '1');
    } catch {
      // Ignore storage access errors in private browsing
    }
  }, []);

  const finishIntro = useCallback(
    (immediate = false) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      clearTimers();
      markSeen();

      const reduced =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

      if (immediate || reduced) {
        setVisible(false);
        setIsLeaving(false);
        onCompleteRef.current();
        return;
      }

      setIsLeaving(true);
      exitTimerRef.current = window.setTimeout(() => {
        setVisible(false);
        setIsLeaving(false);
        onCompleteRef.current();
      }, INTRO_EXIT_MS);
    },
    [clearTimers, markSeen],
  );

  // Sync forceOpen replays
  useEffect(() => {
    if (forceOpen) {
      clearTimers();
      finishedRef.current = false;
      setIsLeaving(false);
      setVisible(true);
    }
  }, [forceOpen, clearTimers]);

  // If auto-skipped on mount, immediately notify parent once
  useEffect(() => {
    if (!visible && !finishedRef.current && !forceOpen) {
      finishedRef.current = true;
      onCompleteRef.current();
    }
  }, [visible, forceOpen]);

  // Manage ritual timer and Escape dismissal while open
  useEffect(() => {
    if (!visible || isLeaving) return;

    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (!forceOpen && reduced) {
      finishIntro(true);
      return;
    }

    autoTimerRef.current = window.setTimeout(() => {
      finishIntro(false);
    }, forceOpen ? INTRO_AUDIO_EXTEND_MS + 700 : INTRO_DURATION_MS);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        finishIntro(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (autoTimerRef.current !== null) {
        window.clearTimeout(autoTimerRef.current);
        autoTimerRef.current = null;
      }
    };
  }, [visible, isLeaving, forceOpen, finishIntro]);

  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  if (!visible) return null;

  const handleAudioClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    const audio = sacredAudio as SacredAudioWithExtras;
    if (onToggleAudio) {
      onToggleAudio();
    } else {
      sacredAudio.toggle();
    }
    audio.playSealStamp?.();
    if (autoTimerRef.current !== null) {
      window.clearTimeout(autoTimerRef.current);
      autoTimerRef.current = window.setTimeout(() => {
        finishIntro(false);
      }, INTRO_AUDIO_EXTEND_MS);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Khai mở Tĩnh Thất Vận Mệnh"
      data-testid="ceremonial-intro-overlay"
      data-leaving={isLeaving ? 'true' : 'false'}
      className="vm-intro-overlay"
      onClick={() => finishIntro(true)}
    >
      {/* Parting ink-mist lacquer curtains */}
      <div aria-hidden="true" className="vm-intro-curtain vm-intro-curtain--left" />
      <div aria-hidden="true" className="vm-intro-curtain vm-intro-curtain--right" />
      <div aria-hidden="true" className="vm-intro-glow" />

      {/* Top controls: 1-tap sound opt-in + Skip */}
      <div className="vm-intro-topbar" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          data-testid="ceremonial-intro-audio-btn"
          className="vm-intro-ctrl-btn"
          aria-pressed={audioPlaying}
          onClick={handleAudioClick}
        >
          {audioPlaying ? (
            <Volume2 size={16} aria-hidden="true" />
          ) : (
            <VolumeX size={16} aria-hidden="true" />
          )}
          <span>{audioPlaying ? 'Đang phát' : 'Âm tĩnh tâm'}</span>
        </button>

        <button
          ref={skipBtnRef}
          type="button"
          data-testid="ceremonial-intro-skip-btn"
          className="vm-intro-ctrl-btn vm-intro-ctrl-btn--skip"
          onClick={() => {
            sacredAudio.playWoodblockTap();
            finishIntro(true);
          }}
        >
          <span>Bỏ qua</span>
          <X size={16} aria-hidden="true" />
        </button>
      </div>

      {/* Centerpiece: Rotating 12-branch ring + vermilion 命 seal + motto */}
      <div
        className="vm-intro-center"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="vm-intro-ring-wrap" aria-hidden="true">
          <svg
            viewBox="0 0 260 260"
            className="vm-intro-ring-svg"
            focusable="false"
          >
            <circle
              cx="130"
              cy="130"
              r="116"
              fill="none"
              stroke="rgba(230, 199, 126, 0.34)"
              strokeWidth="1"
            />
            <circle
              cx="130"
              cy="130"
              r="84"
              fill="none"
              stroke="rgba(230, 199, 126, 0.22)"
              strokeWidth="1"
              strokeDasharray="3 5"
            />
            {TWELVE_BRANCHES.map((label, idx) => {
              const angleRad = ((idx * 30 - 90) * Math.PI) / 180;
              const x = 130 + Math.cos(angleRad) * 100;
              const y = 130 + Math.sin(angleRad) * 100;
              return (
                <text
                  key={label}
                  x={x}
                  y={y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill="rgba(242, 232, 213, 0.86)"
                  fontSize="12"
                  fontFamily="var(--font-sans)"
                  fontWeight="600"
                >
                  {label}
                </text>
              );
            })}
          </svg>

          <div className="vm-intro-seal-disc">
            <span lang="zh-Hant" className="vm-intro-seal-glyph">
              命
            </span>
          </div>
        </div>

        <p className="vm-intro-kicker">Khâm Thiên Giám · Vận Mệnh</p>
        <h2 className="vm-intro-title font-classical">
          Khai mở Tĩnh Thất — Biết mệnh để tu tâm
        </h2>

        <div className="vm-intro-companion">
          <TienSinhCompanion
            mode="inline"
            mood="greeting"
            size="sm"
            message="Xin chào hữu duyên. Ta cùng mở lá số sáng rõ."
          />
        </div>
      </div>
    </div>
  );
}
