import { useCallback, useEffect, useId, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { BookOpen, Coins, Compass, Layers, RotateCcw, X } from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import { sacredAudio } from '../lib/sacredAudio';
import { useDialogA11y } from '../lib/useDialogA11y';
import type { LiuyaoLineValue } from '../types/viewModels';
import '../styles/coin-chest.css';

export interface LiuyaoCoinRitual3DProps {
  onCompleteLines: (lines: readonly LiuyaoLineValue[]) => void;
  onCastMaiHoa: () => void;
  castMode?: 'mai-hoa' | 'coin-cast';
  activeLines?: readonly { lineNumber: number; rawVal: LiuyaoLineValue }[];
  onProgressChange?: (stepsDone: number) => void;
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

// Square-hole disc path (outer circle r=56 minus centered 32x32 square cutout) via evenodd fill rule
const COIN_BODY_EVENODD_PATH =
  'M 60 4 A 56 56 0 1 0 60 116 A 56 56 0 1 0 60 4 Z M 44 44 L 44 76 L 76 76 L 76 44 Z';

function EngravedBronzeCoinSvg({
  face,
  idPrefix,
  className = 'w-full h-full',
}: {
  face: CoinFace;
  idPrefix: string;
  className?: string;
}) {
  const isYang = face === 3;
  const bodyGradId = `${idPrefix}-body`;
  const sheenGradId = `${idPrefix}-sheen`;
  const rimGradId = `${idPrefix}-rim`;

  if (isYang) {
    return (
      <svg
        viewBox="0 0 120 120"
        className={className}
        aria-hidden="true"
        data-coin-face="yang"
        data-coin-inscription="canh-hung-thong-bao"
      >
        <defs>
          <radialGradient id={bodyGradId} cx="32%" cy="28%" r="74%">
            <stop offset="0%" stopColor="#FFF2C2" />
            <stop offset="28%" stopColor="#E6BA56" />
            <stop offset="68%" stopColor="#B47F27" />
            <stop offset="92%" stopColor="#7C5316" />
            <stop offset="100%" stopColor="#5C3B0D" />
          </radialGradient>
          <linearGradient id={sheenGradId} x1="12%" y1="8%" x2="88%" y2="92%">
            <stop offset="0%" stopColor="#FFF9DF" stopOpacity="0.34" />
            <stop offset="44%" stopColor="#F5D37A" stopOpacity="0.04" />
            <stop offset="76%" stopColor="#3D2406" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#FFF2BE" stopOpacity="0.18" />
          </linearGradient>
          <linearGradient id={rimGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FDEAA9" />
            <stop offset="48%" stopColor="#9E6E20" />
            <stop offset="100%" stopColor="#4A2E09" />
          </linearGradient>
        </defs>

        {/* Cast bronze body with true transparent inner square hole cutout */}
        <path
          d={COIN_BODY_EVENODD_PATH}
          fill={`url(#${bodyGradId})`}
          fillRule="evenodd"
        />
        <path
          d={COIN_BODY_EVENODD_PATH}
          fill={`url(#${sheenGradId})`}
          fillRule="evenodd"
        />

        {/* Raised outer rim relief (ngoại quách) */}
        <circle
          cx="60"
          cy="60"
          r="54.2"
          fill="none"
          stroke={`url(#${rimGradId})`}
          strokeWidth="3.6"
        />
        <circle
          cx="60"
          cy="60"
          r="48.5"
          fill="none"
          stroke="#5E3A0C"
          strokeWidth="1.6"
          opacity="0.78"
        />
        <circle
          cx="60"
          cy="60"
          r="46.2"
          fill="none"
          stroke="#FFF2C6"
          strokeWidth="0.9"
          opacity="0.48"
        />

        {/* Raised inner square rim relief around transparent cutout (nội quách) */}
        <rect
          x="42.5"
          y="42.5"
          width="35"
          height="35"
          rx="1.4"
          fill="none"
          stroke="#5C3A0C"
          strokeWidth="2.8"
        />
        <path
          d="M 41 79 L 41 41 L 79 41"
          fill="none"
          stroke="#FCE8A6"
          strokeWidth="1.15"
          opacity="0.68"
        />
        <path
          d="M 79 41 L 79 79 L 41 79"
          fill="none"
          stroke="#3E2507"
          strokeWidth="1.2"
          opacity="0.78"
        />

        {/* Embossed Cảnh Hưng Thông Bảo (景興通寶) inscription — highlight pass + cast bronze ink */}
        <g
          fill="#FFF0BC"
          opacity="0.42"
          fontFamily="'Chiron Sung HK', 'Noto Serif SC', Georgia, serif"
          fontSize="16.5"
          fontWeight="700"
          textAnchor="middle"
        >
          <text x="60.7" y="31.7">景</text>
          <text x="60.7" y="100.7">興</text>
          <text x="93.7" y="65.7">通</text>
          <text x="27.7" y="65.7">寶</text>
        </g>
        <g
          fill="#351E05"
          fontFamily="'Chiron Sung HK', 'Noto Serif SC', Georgia, serif"
          fontSize="16.5"
          fontWeight="700"
          textAnchor="middle"
        >
          <text x="60" y="31">景</text>
          <text x="60" y="100">興</text>
          <text x="93" y="65">通</text>
          <text x="27" y="65">寶</text>
        </g>
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 120 120"
      className={className}
      aria-hidden="true"
      data-coin-face="yin"
      data-coin-inscription="canh-hung-van-van"
    >
      <defs>
        <radialGradient id={bodyGradId} cx="34%" cy="30%" r="74%">
          <stop offset="0%" stopColor="#C3A574" />
          <stop offset="38%" stopColor="#836136" />
          <stop offset="76%" stopColor="#4F381B" />
          <stop offset="100%" stopColor="#2F200E" />
        </radialGradient>
        <linearGradient id={sheenGradId} x1="15%" y1="10%" x2="85%" y2="90%">
          <stop offset="0%" stopColor="#E6D2A8" stopOpacity="0.22" />
          <stop offset="48%" stopColor="#5D745A" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#1D1206" stopOpacity="0.24" />
        </linearGradient>
        <linearGradient id={rimGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#C9AB78" />
          <stop offset="50%" stopColor="#6B4D25" />
          <stop offset="100%" stopColor="#2D1D0A" />
        </linearGradient>
      </defs>

      {/* Oxidized dark bronze body with true transparent inner square cutout */}
      <path
        d={COIN_BODY_EVENODD_PATH}
        fill={`url(#${bodyGradId})`}
        fillRule="evenodd"
      />
      <path
        d={COIN_BODY_EVENODD_PATH}
        fill={`url(#${sheenGradId})`}
        fillRule="evenodd"
      />

      {/* Raised outer rim relief */}
      <circle
        cx="60"
        cy="60"
        r="54.2"
        fill="none"
        stroke={`url(#${rimGradId})`}
        strokeWidth="3.6"
      />
      <circle
        cx="60"
        cy="60"
        r="47.5"
        fill="none"
        stroke="#2C1B09"
        strokeWidth="1.6"
        strokeDasharray="3.8 2.8"
        opacity="0.82"
      />

      {/* Raised inner square rim relief around transparent cutout */}
      <rect
        x="42.5"
        y="42.5"
        width="35"
        height="35"
        rx="1.4"
        fill="none"
        stroke="#2E1C09"
        strokeWidth="2.8"
      />
      <path
        d="M 41 79 L 41 41 L 79 41"
        fill="none"
        stroke="#D4B888"
        strokeWidth="1.05"
        opacity="0.46"
      />
      <path
        d="M 79 41 L 79 79 L 41 79"
        fill="none"
        stroke="#221406"
        strokeWidth="1.2"
        opacity="0.82"
      />

      {/* Four classical bronze cloud-scroll motifs (tứ tượng vân văn) */}
      <g fill="none" stroke="#241506" strokeWidth="2.1" strokeLinecap="round" opacity="0.84">
        <path d="M 46 27 C 51 19, 69 19, 74 27 C 68 31, 52 31, 46 27 Z" />
        <path d="M 46 93 C 51 101, 69 101, 74 93 C 68 89, 52 89, 46 93 Z" />
        <path d="M 27 46 C 19 51, 19 69, 27 74 C 31 68, 31 52, 27 46 Z" />
        <path d="M 93 46 C 101 51, 101 69, 93 74 C 89 68, 89 52, 93 46 Z" />
      </g>
      <g fill="#D4B580" opacity="0.58">
        <circle cx="60" cy="25.5" r="2.2" />
        <circle cx="60" cy="94.5" r="2.2" />
        <circle cx="25.5" cy="60" r="2.2" />
        <circle cx="94.5" cy="60" r="2.2" />
      </g>
    </svg>
  );
}

function CinemaBronzeCoin({
  face,
  index,
  tossNonce,
  reduceMotion,
  idScope,
}: {
  face: CoinFace;
  index: number;
  tossNonce: number;
  reduceMotion: boolean;
  idScope: string;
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

  const coinTrajectoryVars = (
    index === 0
      ? { '--coin-arc-y': '-82px', '--coin-tilt-z': '-7deg', '--coin-dur': '880ms' }
      : index === 1
        ? { '--coin-arc-y': '-96px', '--coin-tilt-z': '3deg', '--coin-dur': '920ms' }
        : { '--coin-arc-y': '-84px', '--coin-tilt-z': '7deg', '--coin-dur': '900ms' }
  ) as CSSProperties;
  const staggerMs = index * 70;

  return (
    <div className="vm-chest-coin-slot" data-testid={`coin-3d-${index}`}>
      <div className="vm-chest-coin-scene">
        <div
          key={`cinema-coin-${index}-${tossNonce}`}
          className={`vm-chest-coin-disc ${animClass}`}
          style={
            isAnimating
              ? { ...coinTrajectoryVars, animationDelay: `${staggerMs}ms` }
              : undefined
          }
          aria-hidden="true"
        >
          <div
            className="vm-chest-coin-rim"
            style={{ background: 'transparent', border: '4px solid #9A6C22' }}
          />

          {/* Front Face: Dương (Ngửa · 3) — Engraved Cảnh Hưng Thông Bảo */}
          <div className="vm-chest-coin-face vm-chest-coin-face-front">
            <EngravedBronzeCoinSvg
              face={3}
              idPrefix={`${idScope}-cinema-yang-${index}`}
            />
            {isAnimating && (
              <div
                key={`glint-f-${index}-${tossNonce}`}
                className="vm-chest-coin-glint"
                style={{ animationDelay: `${600 + staggerMs}ms` }}
              />
            )}
          </div>

          {/* Back Face: Âm (Sấp · 2) — Patinated bronze cloud-scroll motif */}
          <div className="vm-chest-coin-face vm-chest-coin-face-back">
            <EngravedBronzeCoinSvg
              face={2}
              idPrefix={`${idScope}-cinema-yin-${index}`}
            />
            {isAnimating && (
              <div
                key={`glint-b-${index}-${tossNonce}`}
                className="vm-chest-coin-glint"
                style={{ animationDelay: `${600 + staggerMs}ms` }}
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
          style={isAnimating ? { animationDelay: `${staggerMs}ms` } : undefined}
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
  castMode = 'mai-hoa',
  activeLines,
  onProgressChange,
}: LiuyaoCoinRitual3DProps) {
  const rawUid = useId();
  const idScope = rawUid.replace(/[^a-zA-Z0-9_-]/g, '');
  const shouldReduceMotion = useReducedMotion() ?? false;
  const [thrownLines, setThrownLines] = useState<LiuyaoLineValue[]>([]);
  const [currentCoins, setCurrentCoins] = useState<[CoinFace, CoinFace, CoinFace]>([3, 2, 3]);
  const [tossNonce, setTossNonce] = useState(0);
  const [cinemaOpen, setCinemaOpen] = useState(false);
  const [wasQuickBurst, setWasQuickBurst] = useState(false);
  const audioTimersRef = useRef<number[]>([]);
  const readyLinesRef = useRef<readonly LiuyaoLineValue[] | null>(null);
  const cinemaDialogRef = useRef<HTMLDivElement | null>(null);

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

  // Ref-counted body scroll lock, focus trap, and Escape handling while cinema overlay is open
  useDialogA11y(cinemaOpen, handleCloseCinema, cinemaDialogRef);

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
    onProgressChange?.(nextLines.length);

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
    onProgressChange?.(6);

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
    onProgressChange?.(0);
  };

  const handleCastMaiHoaClick = () => {
    readyLinesRef.current = null;
    clearAudioTimers();
    setThrownLines([]);
    setWasQuickBurst(false);
    setTossNonce(0);
    onProgressChange?.(0);
    onCastMaiHoa();
  };

  const stepsDone = thrownLines.length;
  const isComplete = stepsDone === 6;
  const isInProgress = stepsDone > 0 && stepsDone < 6;
  const lastValue = stepsDone > 0 ? thrownLines[stepsDone - 1]! : null;
  const lastMeta = lastValue ? LINE_META[lastValue] : null;
  const activeHeaderStep = Math.max(1, Math.min(stepsDone, 6));
  const hasActiveHexagramLines = Boolean(activeLines && activeLines.length === 6);
  const showingActiveHexagramPreview = stepsDone === 0 && hasActiveHexagramLines;

  const cinemaPortal =
    cinemaOpen && typeof document !== 'undefined'
      ? createPortal(
          <div
            ref={cinemaDialogRef}
            tabIndex={-1}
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
                      idScope={idScope}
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
                      <span aria-hidden="true">·</span>
                      <span>QUẺ ĐÃ THÀNH</span>
                      <span aria-hidden="true">·</span>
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
                    {currentCoins.map((c) => (c === 3 ? 'Ngửa (3đ)' : 'Sấp (2đ)')).join(' + ')} ={' '}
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
                      <Layers size={16} strokeWidth={1.6} aria-hidden="true" />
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
                      <BookOpen size={17} strokeWidth={1.75} aria-hidden="true" />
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
        className="flex flex-col gap-3 rounded-md border border-[var(--border-fine)] bg-[var(--bg-recessed)]/50 p-3 sm:p-4 min-w-0"
      >
        {/* Explicit Optional 3-Coin Session Header (reconciles Mai Hoa vs 3-coin cast) */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-fine)] pb-2.5">
          <h4
            data-testid="coin-ritual-heading"
            className="m-0 text-[14px] font-semibold leading-snug text-[var(--ink-deep)]"
          >
            {isInProgress
              ? 'Đang gieo phiên tung xu mới'
              : isComplete
                ? 'Hoàn tất phiên gieo 3 đồng xu'
                : castMode === 'mai-hoa'
                  ? 'Hoặc tự gieo quẻ bằng 3 đồng xu (6 lần tung)'
                  : 'Gieo phiên 3 đồng xu mới (6 lần tung)'}
          </h4>
          <span
            data-testid="coin-ritual-status-pill"
            className="mono rounded-xs border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-0.5 text-[12px] font-semibold text-[var(--ink-deep)]"
          >
            {isInProgress
              ? `Đang gieo phiên tung xu mới · ${stepsDone}/6 hào`
              : isComplete
                ? 'Hoàn tất · 6/6 hào'
                : 'Phiên tung xu mới · 0/6 hào'}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] min-w-0">
          {/* Left: Engraved Square-Hole Bronze Coins & Session Status */}
          <div className="vm-chest-inline-card min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-[var(--ink-secondary)]">
              <span className="font-semibold uppercase tracking-wider">
                3 đồng xu Cảnh Hưng
              </span>
              <span
                data-testid="coin-ritual-point-legend"
                className="mono text-[12px] text-[var(--ink-muted)]"
              >
                Ngửa = 3đ · Sấp = 2đ
              </span>
            </div>

            <div
              data-testid="coin-ritual-inline-coins"
              className="flex items-center justify-center gap-3 py-1.5 sm:gap-4"
            >
              {currentCoins.map((face, idx) => {
                const isYang = face === 3;
                return (
                  <div
                    key={idx}
                    data-testid={`coin-inline-${idx}`}
                    data-coin-face={isYang ? 'yang' : 'yin'}
                    className="flex flex-col items-center gap-1.5"
                  >
                    <div
                      className={`h-14 w-14 sm:h-[60px] sm:w-[60px] rounded-full ${
                        shouldReduceMotion
                          ? ''
                          : 'transition-transform duration-300 ease-out drop-shadow-[0_4px_10px_rgba(148,102,28,0.28)]'
                      }`}
                    >
                      <EngravedBronzeCoinSvg
                        face={face}
                        idPrefix={`${idScope}-inline-${idx}`}
                      />
                    </div>
                    <span className="mono rounded-xs border border-[var(--border-fine)] bg-[var(--bg-surface)] px-2 py-0.5 text-[12px] font-medium text-[var(--ink-deep)]">
                      {isYang ? 'Ngửa · 3' : 'Sấp · 2'}
                    </span>
                  </div>
                );
              })}
            </div>

            <div
              data-testid="coin-ritual-status-copy"
              className="min-h-[24px] text-center text-[13px] leading-relaxed text-[var(--ink-secondary)]"
            >
              {lastMeta ? (
                <span>
                  {isComplete
                    ? 'Hoàn tất 6/6 hào · Hào 6: '
                    : `Đang gieo phiên tung xu mới · ${stepsDone}/6 hào (Hào ${stepsDone}: `}
                  <strong
                    className={
                      lastMeta.isMoving ? 'text-[var(--vermilion-ink)]' : 'text-[var(--ink-deep)]'
                    }
                  >
                    {lastMeta.label}
                  </strong>
                  {isComplete
                    ? ` (${currentCoins.map((c) => (c === 3 ? 'Ngửa' : 'Sấp')).join(' · ')})`
                    : ') — quẻ phía dưới giữ nguyên đến khi đủ 6/6 hào.'}
                </span>
              ) : castMode === 'mai-hoa' ? (
                <span>
                  Phiên tung xu mới (0/6 hào) — hoàn tất 6 hào sẽ thay thế quẻ Mai Hoa phía dưới.
                </span>
              ) : (
                <span>
                  Phiên tung xu mới (0/6 hào) — bấm &ldquo;Gieo Hào 1 / 6&rdquo; để bắt đầu lập quẻ 3 đồng xu mới.
                </span>
              )}
            </div>
          </div>

          {/* Right: 6-Line Tower (reconciles active hexagram vs live 3-coin progress) */}
          <div
            data-testid="coin-ritual-tower"
            className="flex flex-col justify-between gap-1 rounded-sm border border-[var(--border-fine)] bg-[var(--bg-surface)] px-3 py-2.5 min-w-0"
            aria-label={
              showingActiveHexagramPreview
                ? 'Sáu hào của quẻ đang hiển thị từ Hào 1 lên Hào 6'
                : 'Tiến trình lập 6 hào phiên tung xu mới từ Hào 1 lên Hào 6'
            }
          >
            <div
              data-testid="coin-ritual-tower-header"
              className="mb-1 flex items-center justify-between gap-2 border-b border-[var(--border-fine)] pb-1.5 text-[13px] font-semibold text-[var(--ink-secondary)]"
            >
              <span className="truncate">
                {showingActiveHexagramPreview
                  ? castMode === 'mai-hoa'
                    ? '6 hào quẻ Mai Hoa hiện tại'
                    : '6 hào quẻ 3 đồng xu hiện tại'
                  : isInProgress
                    ? 'Tiến trình phiên tung xu mới'
                    : isComplete
                      ? 'Quẻ 3 đồng xu vừa gieo'
                      : 'Khay 6 hào phiên tung xu mới'}
              </span>
              <span className="mono shrink-0 text-[12px] text-[var(--ink-deep)]">
                {showingActiveHexagramPreview ? '6/6' : `${stepsDone}/6`}
              </span>
            </div>

            {[6, 5, 4, 3, 2, 1].map((lineNum) => {
              const activeVal = showingActiveHexagramPreview
                ? activeLines?.find((ln) => ln.lineNumber === lineNum)?.rawVal ??
                  activeLines?.[lineNum - 1]?.rawVal
                : undefined;
              const val = showingActiveHexagramPreview ? activeVal : thrownLines[lineNum - 1];
              const meta = val ? LINE_META[val] : null;
              const isNext = isInProgress && !val && lineNum === stepsDone + 1;

              return (
                <div
                  key={lineNum}
                  className={`flex items-center justify-between gap-1.5 rounded-xs px-2 py-1 text-[13px] min-w-0 sm:gap-2 ${
                    isNext
                      ? 'bg-[var(--vermilion-soft)] text-[var(--vermilion-ink)] font-semibold'
                      : meta?.isMoving
                        ? 'bg-[var(--astral-gold-soft)] text-[var(--ink-deep)]'
                        : 'text-[var(--ink-secondary)]'
                  }`}
                >
                  <span className="mono text-[12px] shrink-0">Hào {lineNum}</span>
                  <span className="mono text-[12px] font-bold tracking-wider text-center shrink-0">
                    {meta ? meta.symbol : isNext ? '· · · sắp gieo' : '────────'}
                  </span>
                  <span className="text-[13px] truncate text-right min-w-0">
                    {meta ? meta.label : isNext ? 'Tiếp theo' : 'Chưa tung'}
                  </span>
                </div>
              );
            })}
          </div>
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
          <Layers size={15} strokeWidth={1.5} aria-hidden="true" />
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
          onClick={handleCastMaiHoaClick}
        >
          <Compass size={15} strokeWidth={1.5} aria-hidden="true" />
          <span>Lập quẻ theo giờ hiện tại</span>
        </button>
      </div>

      {cinemaPortal}
    </div>
  );
}
