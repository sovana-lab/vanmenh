import { useCallback, useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { Coins, Compass, RotateCcw, Sparkles, X } from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import { sacredAudio } from '../lib/sacredAudio';
import type { LiuyaoLineValue } from '../types/viewModels';
import '../styles/coin-chest.css';

export interface LiuyaoCoinRitual3DProps {
  onCompleteLines: (lines: readonly LiuyaoLineValue[]) => void;
  onCastMaiHoa: () => void;
}

type CoinFace = 2 | 3; // 3 = Dương (Ngửa), 2 = Âm (Sấp)

interface LineVisualMeta {
  symbol: string;
  compactSymbol: string;
  label: string;
  isYang: boolean;
  isMoving: boolean;
}

const LINE_META: Record<LiuyaoLineValue, LineVisualMeta> = {
  6: {
    symbol: '━━  ━━ ×',
    compactSymbol: '━ ━ ×',
    label: 'Lão Âm (Động)',
    isYang: false,
    isMoving: true,
  },
  7: {
    symbol: '━━━━━━',
    compactSymbol: '━━━━',
    label: 'Thiếu Dương',
    isYang: true,
    isMoving: false,
  },
  8: {
    symbol: '━━  ━━',
    compactSymbol: '━ ━',
    label: 'Thiếu Âm',
    isYang: false,
    isMoving: false,
  },
  9: {
    symbol: '━━━━━━ ○',
    compactSymbol: '━━━━ ○',
    label: 'Lão Dương (Động)',
    isYang: true,
    isMoving: true,
  },
};

// Deterministic loot-chest ember burst layout (pure CSS transform + opacity)
const CHEST_EMBERS: readonly { x: number; y: number; size: number; dur: number; delay: number }[] = [
  { x: -132, y: -118, size: 4, dur: 980, delay: 40 },
  { x: -96, y: -158, size: 5, dur: 1120, delay: 90 },
  { x: -58, y: -134, size: 3, dur: 920, delay: 140 },
  { x: -24, y: -176, size: 5, dur: 1180, delay: 60 },
  { x: 18, y: -164, size: 4, dur: 1050, delay: 110 },
  { x: 64, y: -146, size: 5, dur: 1140, delay: 50 },
  { x: 104, y: -130, size: 4, dur: 960, delay: 130 },
  { x: 138, y: -102, size: 3, dur: 900, delay: 80 },
  { x: -116, y: -56, size: 4, dur: 880, delay: 160 },
  { x: -72, y: -88, size: 3, dur: 940, delay: 20 },
  { x: 78, y: -84, size: 4, dur: 990, delay: 70 },
  { x: 122, y: -52, size: 3, dur: 870, delay: 150 },
  { x: -40, y: -195, size: 4, dur: 1240, delay: 120 },
  { x: 42, y: -190, size: 4, dur: 1220, delay: 30 },
];

function rollThreeCoins(): {
  coins: [CoinFace, CoinFace, CoinFace];
  lineValue: LiuyaoLineValue;
} {
  const c0: CoinFace = Math.random() < 0.5 ? 3 : 2;
  const c1: CoinFace = Math.random() < 0.5 ? 3 : 2;
  const c2: CoinFace = Math.random() < 0.5 ? 3 : 2;
  return {
    coins: [c0, c1, c2],
    lineValue: (c0 + c1 + c2) as LiuyaoLineValue,
  };
}

function CinemaBronzeCoin({
  face,
  index,
  tossNonce,
  reduceMotion,
}: {
  face: CoinFace;
  index: number;
  tossNonce: number;
  reduceMotion: boolean;
}) {
  const isYang = face === 3;
  const isAnimating = tossNonce > 0 && !reduceMotion;
  const animClass = isAnimating
    ? isYang
      ? 'vm-chest-coin-tossing-yang'
      : 'vm-chest-coin-tossing-yin'
    : isYang
      ? 'vm-chest-coin-rest-yang'
      : 'vm-chest-coin-rest-yin';

  return (
    <div className="vm-chest-coin-slot" data-testid={`coin-3d-${index}`}>
      <div className="vm-chest-coin-scene">
        <div
          key={`cinema-coin-${index}-${tossNonce}`}
          className={`vm-chest-coin-disc ${animClass}`}
          style={isAnimating ? { animationDelay: `${index * 85}ms` } : undefined}
          aria-hidden="true"
        >
          <div className="vm-chest-coin-rim" />

          {/* Front Face: Dương (Ngửa · 3) — Bright antique gold 乾隆通寶 */}
          <div className="vm-chest-coin-face vm-chest-coin-face-front">
            <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
              <defs>
                <radialGradient id={`coinChestGold-${index}`} cx="32%" cy="28%" r="72%">
                  <stop offset="0%" stopColor="#FFF0B8" />
                  <stop offset="32%" stopColor="#F0C764" />
                  <stop offset="72%" stopColor="#B88028" />
                  <stop offset="100%" stopColor="#6E4711" />
                </radialGradient>
                <linearGradient id={`coinChestRim-${index}`} x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#FCE7A2" />
                  <stop offset="50%" stopColor="#9E6E20" />
                  <stop offset="100%" stopColor="#4F320B" />
                </linearGradient>
              </defs>
              <circle
                cx="60"
                cy="60"
                r="56"
                fill={`url(#coinChestGold-${index})`}
                stroke={`url(#coinChestRim-${index})`}
                strokeWidth="3.5"
              />
              <circle cx="60" cy="60" r="46" fill="none" stroke="#6B4411" strokeWidth="1.6" opacity="0.72" />
              <circle cx="60" cy="60" r="42.5" fill="none" stroke="#FFF1C2" strokeWidth="0.9" opacity="0.45" />
              <rect
                x="45"
                y="45"
                width="30"
                height="30"
                rx="2.2"
                fill="#090705"
                stroke="#5D3B0E"
                strokeWidth="3"
              />
              <rect
                x="43"
                y="43"
                width="34"
                height="34"
                rx="2.6"
                fill="none"
                stroke="#FBE5A2"
                strokeWidth="0.9"
                opacity="0.5"
              />
              <g
                fill="#3E2407"
                fontFamily="serif"
                fontSize="16"
                fontWeight="700"
                textAnchor="middle"
              >
                <text x="60" y="32">乾</text>
                <text x="60" y="99">隆</text>
                <text x="92" y="65">通</text>
                <text x="28" y="65">寶</text>
              </g>
            </svg>
            {isAnimating && (
              <div
                key={`glint-f-${index}-${tossNonce}`}
                className="vm-chest-coin-glint"
                style={{ animationDelay: `${640 + index * 85}ms` }}
              />
            )}
          </div>

          {/* Back Face: Âm (Sấp · 2) — Dark patinated bronze cloud motif */}
          <div className="vm-chest-coin-face vm-chest-coin-face-back">
            <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
              <defs>
                <radialGradient id={`coinChestDark-${index}`} cx="34%" cy="30%" r="72%">
                  <stop offset="0%" stopColor="#C8A56E" />
                  <stop offset="48%" stopColor="#85602E" />
                  <stop offset="86%" stopColor="#4F3515" />
                  <stop offset="100%" stopColor="#32200B" />
                </radialGradient>
              </defs>
              <circle
                cx="60"
                cy="60"
                r="56"
                fill={`url(#coinChestDark-${index})`}
                stroke="#3A250C"
                strokeWidth="3.5"
              />
              <circle
                cx="60"
                cy="60"
                r="45.5"
                fill="none"
                stroke="#2E1C08"
                strokeWidth="1.6"
                strokeDasharray="4.5 3"
                opacity="0.82"
              />
              <rect
                x="45"
                y="45"
                width="30"
                height="30"
                rx="2.2"
                fill="#090705"
                stroke="#35210A"
                strokeWidth="3"
              />
              {/* Four auspicious bronze cloud scrolls */}
              <g fill="none" stroke="#2D1B08" strokeWidth="2.2" strokeLinecap="round" opacity="0.82">
                <path d="M 48 28 C 52 21, 68 21, 72 28 C 67 31, 53 31, 48 28 Z" />
                <path d="M 48 92 C 52 99, 68 99, 72 92 C 67 89, 53 89, 48 92 Z" />
                <path d="M 28 48 C 21 52, 21 68, 28 72 C 31 67, 31 53, 28 48 Z" />
                <path d="M 92 48 C 99 52, 99 68, 92 72 C 89 67, 89 53, 92 48 Z" />
              </g>
              <g fill="#C9A874" opacity="0.52">
                <circle cx="60" cy="26" r="2.2" />
                <circle cx="60" cy="94" r="2.2" />
                <circle cx="26" cy="60" r="2.2" />
                <circle cx="94" cy="60" r="2.2" />
              </g>
            </svg>
            {isAnimating && (
              <div
                key={`glint-b-${index}-${tossNonce}`}
                className="vm-chest-coin-glint"
                style={{ animationDelay: `${640 + index * 85}ms` }}
              />
            )}
          </div>
        </div>

        <div
          key={`cinema-shadow-${index}-${tossNonce}`}
          className={
            isAnimating
              ? 'vm-chest-coin-shadow vm-chest-coin-shadow-bouncing'
              : 'vm-chest-coin-shadow'
          }
          style={isAnimating ? { animationDelay: `${index * 85}ms` } : undefined}
          aria-hidden="true"
        />
      </div>

      <span
        className={`mono vm-chest-coin-pill ${
          isYang ? 'vm-chest-coin-pill-yang' : 'vm-chest-coin-pill-yin'
        }`}
      >
        {isYang ? 'Ngửa · 3' : 'Sấp · 2'}
      </span>
    </div>
  );
}

export function LiuyaoCoinRitual3D({
  onCompleteLines,
  onCastMaiHoa,
}: LiuyaoCoinRitual3DProps) {
  const shouldReduceMotion = useReducedMotion() ?? false;
  const [thrownLines, setThrownLines] = useState<LiuyaoLineValue[]>([]);
  const [currentCoins, setCurrentCoins] = useState<[CoinFace, CoinFace, CoinFace]>([3, 2, 3]);
  const [tossNonce, setTossNonce] = useState(0);
  const [cinemaOpen, setCinemaOpen] = useState(false);
  const [wasQuickBurst, setWasQuickBurst] = useState(false);
  const audioTimersRef = useRef<number[]>([]);
  const readyLinesRef = useRef<readonly LiuyaoLineValue[] | null>(null);

  const handleCloseCinema = useCallback(() => {
    sacredAudio.playWoodblockTap();
    setCinemaOpen(false);
    // Requesting the reading invalidates the current bundle and unmounts this
    // ritual. Keep the completed six coins visible until the user dismisses it.
    const readyLines = readyLinesRef.current;
    readyLinesRef.current = null;
    if (readyLines) onCompleteLines(readyLines);
  }, [onCompleteLines]);

  const clearAudioTimers = () => {
    for (const id of audioTimersRef.current) {
      window.clearTimeout(id);
    }
    audioTimersRef.current = [];
  };

  useEffect(() => {
    return () => {
      clearAudioTimers();
    };
  }, []);

  // Lock body scroll and wire Escape key cleanly while cinema overlay is open
  useEffect(() => {
    if (!cinemaOpen || typeof document === 'undefined') return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        handleCloseCinema();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [cinemaOpen, handleCloseCinema]);

  const scheduleCoinClinkEcho = (baseIntensity: number) => {
    clearAudioTimers();
    if (typeof window === 'undefined') return;
    const t1 = window.setTimeout(() => {
      sacredAudio.playCoinBounce(Math.max(0.35, baseIntensity * 0.72));
    }, 175);
    audioTimersRef.current.push(t1);
  };

  const fireTossLine = (forceRestart = false) => {
    const { coins, lineValue } = rollThreeCoins();
    const isRestart = forceRestart || thrownLines.length >= 6;
    const nextLines = isRestart ? [lineValue] : [...thrownLines, lineValue];

    setCurrentCoins(coins);
    setThrownLines(nextLines);
    setWasQuickBurst(false);
    setTossNonce((n) => n + 1);
    setCinemaOpen(true);

    const intensity = Math.min(1, 0.68 + nextLines.length * 0.05);
    sacredAudio.playCoinBounce(intensity);
    scheduleCoinClinkEcho(intensity);

    readyLinesRef.current = nextLines.length === 6 ? nextLines : null;
    if (readyLinesRef.current) sacredAudio.playBellHarmonic();
  };

  const handleQuickCastAll = () => {
    const rolls = Array.from({ length: 6 }, () => rollThreeCoins());
    const sixLines = rolls.map((r) => r.lineValue);

    setCurrentCoins(rolls[5]!.coins);
    setThrownLines(sixLines);
    setWasQuickBurst(true);
    setTossNonce((n) => n + 1);
    setCinemaOpen(true);

    sacredAudio.playCoinBounce(0.95);
    scheduleCoinClinkEcho(0.85);
    sacredAudio.playBellHarmonic();
    readyLinesRef.current = sixLines;
  };

  const handleReset = () => {
    readyLinesRef.current = null;
    clearAudioTimers();
    sacredAudio.playWoodblockTap();
    setThrownLines([]);
    setCurrentCoins([3, 2, 3]);
    setWasQuickBurst(false);
    setTossNonce(0);
  };

  const stepsDone = thrownLines.length;
  const isComplete = stepsDone === 6;
  const lastValue = stepsDone > 0 ? thrownLines[stepsDone - 1]! : null;
  const lastMeta = lastValue ? LINE_META[lastValue] : null;
  const activeHeaderStep = Math.max(1, Math.min(stepsDone, 6));

  const cinemaPortal =
    cinemaOpen && typeof document !== 'undefined'
      ? createPortal(
          <div
            data-testid="coin-cinema-overlay"
            role="dialog"
            aria-modal="true"
            aria-label="Nghi lễ gieo 3 đồng xu 3D"
            className="vm-chest-overlay"
            onClick={(event) => {
              if (event.target === event.currentTarget) {
                handleCloseCinema();
              }
            }}
          >
            {/* Atmospheric Loot-Chest FX Layers (clipped to viewport, 0px overflow) */}
            <div className="vm-chest-fx-layer" aria-hidden="true">
              <div
                key={`spot-${tossNonce}`}
                className={`vm-chest-spotlight ${
                  tossNonce > 0 && !shouldReduceMotion ? 'vm-chest-spotlight-burst' : ''
                }`}
              />
              <div
                className={`vm-chest-rays ${isComplete ? 'vm-chest-rays-complete' : ''}`}
              />
              {tossNonce > 0 && !shouldReduceMotion && (
                <>
                  <div key={`wave-a-${tossNonce}`} className="vm-chest-shockwave" />
                  <div key={`wave-b-${tossNonce}`} className="vm-chest-shockwave-inner" />
                  <div key={`flash-${tossNonce}`} className="vm-chest-flash" />
                  <div key={`embers-${tossNonce}`} className="vm-chest-embers">
                    {CHEST_EMBERS.map((ember, idx) => {
                      const emberStyle = {
                        '--ex': `${ember.x}px`,
                        '--ey': `${ember.y}px`,
                        '--es': `${ember.size}px`,
                        '--ed': `${ember.dur}ms`,
                        '--edelay': `${ember.delay}ms`,
                      } as CSSProperties;
                      return <span key={idx} className="vm-chest-ember" style={emberStyle} />;
                    })}
                  </div>
                </>
              )}
            </div>

            {/* Foreground Spotlight Stage */}
            <div className="vm-chest-stage">
              {/* Top Cinema Header */}
              <div className="vm-chest-header">
                <div className="vm-chest-header-title">
                  <span className="vm-chest-eyebrow">
                    NGHI LỄ GIEO QUẺ LỤC HÀO · HÀO {activeHeaderStep} / 6
                  </span>
                  <span className="vm-chest-subtitle">
                    {isComplete
                      ? wasQuickBurst
                        ? 'Đã khai mở trọn 6 hào đồng cổ — quẻ ứng hiện.'
                        : 'Đủ 6 hào thiên cơ — đã hoàn tất lập quẻ.'
                      : 'Tĩnh tâm quán chiếu câu hỏi rồi tung tiếp hào kế.'}
                  </span>
                </div>

                <button
                  type="button"
                  data-testid="coin-cinema-close-btn"
                  aria-label="Đóng màn hình gieo xu"
                  className="vm-chest-close-btn"
                  onClick={handleCloseCinema}
                >
                  <X size={20} strokeWidth={1.8} aria-hidden="true" />
                </button>
              </div>

              {/* Centerpiece: 3 LARGE 3D Ancient Bronze Coins */}
              <div className="vm-chest-pedestal">
                <div className="vm-chest-coins-row">
                  {currentCoins.map((face, idx) => (
                    <CinemaBronzeCoin
                      key={idx}
                      face={face}
                      index={idx}
                      tossNonce={tossNonce}
                      reduceMotion={shouldReduceMotion}
                    />
                  ))}
                </div>
              </div>

              {/* Center Glowing Reveal Banner */}
              {lastMeta && lastValue && (
                <div
                  key={`reveal-${tossNonce}`}
                  className={`vm-chest-reveal ${
                    isComplete
                      ? 'vm-chest-reveal-complete'
                      : lastMeta.isMoving
                        ? 'vm-chest-reveal-moving'
                        : ''
                  }`}
                  aria-live="polite"
                >
                  {isComplete && (
                    <div className="vm-chest-complete-badge">
                      <Sparkles size={13} strokeWidth={2} aria-hidden="true" />
                      <span>QUẺ ĐÃ THÀNH</span>
                      <Sparkles size={13} strokeWidth={2} aria-hidden="true" />
                    </div>
                  )}

                  <div
                    className={`vm-chest-reveal-line ${
                      lastMeta.isMoving ? 'vm-chest-reveal-line-moving' : ''
                    }`}
                  >
                    Hào {stepsDone} · {lastMeta.label}{' '}
                    <span className="vm-chest-reveal-symbol">{lastMeta.symbol}</span>
                  </div>

                  <div className="vm-chest-reveal-meta">
                    {currentCoins.map((c) => (c === 3 ? 'Ngửa (3)' : 'Sấp (2)')).join(' + ')} ={' '}
                    <strong>{lastValue}</strong>
                    {wasQuickBurst ? ' · Gieo nhanh trọn 6 hào' : ''}
                  </div>
                </div>
              )}

              {/* Compact 6-Hào Glowing Progress Strip (Hào 1 -> Hào 6) */}
              <div
                className="vm-chest-strip"
                aria-label="Tiến trình 6 hào từ Hào 1 đến Hào 6"
              >
                {[1, 2, 3, 4, 5, 6].map((lineNum) => {
                  const val = thrownLines[lineNum - 1];
                  const meta = val ? LINE_META[val] : null;
                  const isLatest = lineNum === stepsDone;
                  const isNext = !val && lineNum === stepsDone + 1;

                  const cellClass = meta
                    ? `vm-chest-strip-cell ${
                        meta.isMoving
                          ? 'vm-chest-strip-cell-moving'
                          : 'vm-chest-strip-cell-done'
                      } ${isLatest ? 'vm-chest-strip-cell-latest' : ''}`
                    : `vm-chest-strip-cell ${isNext ? 'vm-chest-strip-cell-next' : ''}`;

                  return (
                    <div key={lineNum} className={cellClass}>
                      <span className="vm-chest-strip-label">Hào {lineNum}</span>
                      <span className="vm-chest-strip-symbol">
                        {meta ? meta.compactSymbol : isNext ? '···' : '──'}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Bottom Cinema Action Bar */}
              <div className="vm-chest-actions">
                {!isComplete ? (
                  <>
                    <button
                      type="button"
                      data-testid="coin-cinema-next-btn"
                      className="vm-chest-btn vm-chest-btn-primary"
                      onClick={() => fireTossLine(false)}
                    >
                      <Coins size={17} strokeWidth={1.75} aria-hidden="true" />
                      <span>Tung tiếp Hào {stepsDone + 1} / 6</span>
                    </button>

                    <button
                      type="button"
                      data-testid="coin-cinema-quick-btn"
                      className="vm-chest-btn vm-chest-btn-secondary"
                      onClick={handleQuickCastAll}
                    >
                      <Sparkles size={16} strokeWidth={1.6} aria-hidden="true" />
                      <span>Gieo nhanh đủ 6 hào</span>
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      data-testid="coin-cinema-finish-btn"
                      className="vm-chest-btn vm-chest-btn-primary"
                      onClick={handleCloseCinema}
                    >
                      <Sparkles size={17} strokeWidth={1.75} aria-hidden="true" />
                      <span>Xem luận giải quẻ</span>
                    </button>

                    <button
                      type="button"
                      data-testid="coin-cinema-restart-btn"
                      className="vm-chest-btn vm-chest-btn-secondary"
                      onClick={() => fireTossLine(true)}
                    >
                      <RotateCcw size={16} strokeWidth={1.6} aria-hidden="true" />
                      <span>Gieo quẻ mới</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>,
          document.body,
        )
      : null;

  return (
    <div className="flex flex-col gap-3">
      {/* Pillar 3 Touchpoint 3: Lời tĩnh tâm 1 dòng trước khi gieo xu */}
      <p
        data-testid="liuyao-mindfulness-prompt"
        className="m-0 rounded-sm border-l-2 border-[var(--astral-gold-border)] bg-[var(--bg-recessed)]/70 px-3 py-2 text-[13px] leading-relaxed text-[var(--ink-secondary)] font-classical"
      >
        Hít thở chậm, nghĩ rõ một việc duy nhất — quẻ là tấm gương soi tâm, không thay thế quyết định của bạn.
      </p>

      {/* Compact Inline Summary & 6-Line Tower Preview */}
      <div
        data-testid="coin-ritual-stage"
        className="grid grid-cols-1 gap-3 rounded-md border border-[var(--border-fine)] bg-[var(--bg-recessed)]/50 p-3 sm:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] sm:p-4"
      >
        {/* Left: Compact Progress & Coin Emblem Summary */}
        <div className="vm-chest-inline-card">
          <div className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]">
            <span className="font-semibold uppercase tracking-wider text-[11px]">
              Khay đồng cổ 3D
            </span>
            <span className="mono font-semibold text-[var(--ink-deep)]">
              {stepsDone}/6 hào
            </span>
          </div>

          <div className="vm-chest-mini-coins" aria-hidden="true">
            {currentCoins.map((face, idx) => {
              const isYang = face === 3;
              return (
                <div
                  key={idx}
                  className={`vm-chest-mini-coin ${
                    isYang ? 'vm-chest-mini-coin-yang' : 'vm-chest-mini-coin-yin'
                  }`}
                >
                  <span className="w-3.5 h-3.5 rounded-[2px] border border-[#4a2e0a] bg-[var(--bg-recessed)]/90 block" />
                </div>
              );
            })}
          </div>

          <div className="min-h-[22px] text-center text-xs text-[var(--ink-secondary)]">
            {lastMeta ? (
              <span>
                {isComplete ? 'Hoàn tất 6 hào · Hào 6: ' : `Vừa gieo Hào ${stepsDone}: `}
                <strong
                  className={
                    lastMeta.isMoving ? 'text-[var(--vermilion-ink)]' : 'text-[var(--ink-deep)]'
                  }
                >
                  {lastMeta.label}
                </strong>{' '}
                ({currentCoins.map((c) => (c === 3 ? 'Ngửa' : 'Sấp')).join(' · ')})
              </span>
            ) : (
              <span>
                Bấm &ldquo;Gieo Hào 1 / 6&rdquo; để mở màn hình tối tập trung tung 3 đồng xu 3D.
              </span>
            )}
          </div>
        </div>

        {/* Right: Tháp 6 Hào từ dưới lên (Hào 6 ở đỉnh -> Hào 1 ở đáy) */}
        <div
          data-testid="coin-ritual-tower"
          className="flex flex-col justify-between gap-1 rounded-sm border border-[var(--border-fine)] bg-[var(--bg-surface)] px-3 py-2.5"
          aria-label="Tiến trình lập 6 hào từ Hào 1 lên Hào 6"
        >
          {[6, 5, 4, 3, 2, 1].map((lineNum) => {
            const val = thrownLines[lineNum - 1];
            const meta = val ? LINE_META[val] : null;
            const isNext = !val && lineNum === stepsDone + 1;
            return (
              <div
                key={lineNum}
                className={`flex items-center justify-between gap-2 rounded-xs px-2 py-1 text-xs ${
                  isNext
                    ? 'bg-[var(--vermilion-soft)] text-[var(--vermilion-ink)] font-semibold'
                    : meta?.isMoving
                      ? 'bg-[var(--astral-gold-soft)] text-[var(--ink-deep)]'
                      : 'text-[var(--ink-secondary)]'
                }`}
              >
                <span className="mono text-[11px] shrink-0">Hào {lineNum}</span>
                <span className="mono font-bold tracking-wider text-center">
                  {meta ? meta.symbol : isNext ? '· · · sắp gieo' : '────────'}
                </span>
                <span className="text-[11px] truncate text-right min-w-[78px]">
                  {meta ? meta.label : isNext ? 'Chờ tung xu' : '—'}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Primary Coin Cast & Quick Cast Actions (all >= 44px touch targets) */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          data-testid="coin-ritual-toss-btn"
          className="vm-btn vm-btn-primary min-h-[44px]"
          onClick={() => fireTossLine(false)}
        >
          <Coins size={16} strokeWidth={1.6} aria-hidden="true" />
          <span>
            {stepsDone >= 6
              ? 'Gieo quẻ mới (Hào 1 / 6)'
              : `Gieo Hào ${stepsDone + 1} / 6`}
          </span>
        </button>

        <button
          type="button"
          data-testid="coin-ritual-quick-btn"
          className="vm-btn vm-btn-sm min-h-[44px]"
          onClick={handleQuickCastAll}
        >
          <Sparkles size={15} strokeWidth={1.5} aria-hidden="true" />
          <span>Gieo nhanh cả 6 hào</span>
        </button>

        {stepsDone > 0 && stepsDone < 6 && (
          <button
            type="button"
            data-testid="coin-ritual-reset-btn"
            className="vm-btn vm-btn-sm min-h-[44px]"
            onClick={handleReset}
          >
            <RotateCcw size={14} strokeWidth={1.5} aria-hidden="true" />
            <span>Gieo lại</span>
          </button>
        )}

        <button
          type="button"
          className="vm-btn vm-btn-sm min-h-[44px]"
          onClick={onCastMaiHoa}
        >
          <Compass size={15} strokeWidth={1.5} aria-hidden="true" />
          <span>Lập quẻ theo giờ hiện tại</span>
        </button>
      </div>

      {cinemaPortal}
    </div>
  );
}
