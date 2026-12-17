import { useMemo } from 'react';
import { Eye, EyeOff, RotateCcw, Sparkles } from 'lucide-react';
import { handleRovingTabKeyDown } from '../lib/useDialogA11y';
import type {
  WebDaiHanCycleViewModel,
  WebPalaceViewModel,
  WebSihuaPlacementViewModel,
} from '../types/viewModels';

export interface DaiVanTimelineScrubberProps {
  cycles: readonly WebDaiHanCycleViewModel[];
  palacesByBranch?: readonly WebPalaceViewModel[];
  selectedBranch: number | null;
  currentBranch: number | null;
  targetYear?: number;
  showDvMenhOverlay: boolean;
  showDvSihuaOverlay: boolean;
  activeTransforms: readonly WebSihuaPlacementViewModel[];
  onSelectBranch: (branchIndex: number) => void;
  onResetToCurrent: () => void;
  onToggleDvMenh: () => void;
  onToggleDvSihua: () => void;
}

const SIHUA_SHORT: Readonly<Record<WebSihuaPlacementViewModel['transform'], string>> = {
  'Hóa Lộc': 'ĐV.Lộc',
  'Hóa Quyền': 'ĐV.Quyền',
  'Hóa Khoa': 'ĐV.Khoa',
  'Hóa Kỵ': 'ĐV.Kỵ',
};

const SIHUA_CLASS: Readonly<Record<WebSihuaPlacementViewModel['transform'], string>> = {
  'Hóa Lộc': 'is-loc',
  'Hóa Quyền': 'is-quyen',
  'Hóa Khoa': 'is-khoa',
  'Hóa Kỵ': 'is-ky',
};

function computeCycleImpulse(
  cycle: WebDaiHanCycleViewModel,
  palace?: WebPalaceViewModel,
): { delta: number; tone: 'tailwind' | 'headwind' | 'steady'; tagVi: string } {
  let score = 0;
  if (palace) {
    for (const s of palace.majorStars) {
      if (s.brightness === 'Miếu') score += 2.2;
      else if (s.brightness === 'Vượng') score += 1.6;
      else if (s.brightness === 'Đắc') score += 0.8;
      else if (s.brightness === 'Hãm') score -= 1.6;
      if (s.sihuaTransform === 'Hóa Lộc') score += 2.0;
      else if (s.sihuaTransform === 'Hóa Khoa') score += 1.5;
      else if (s.sihuaTransform === 'Hóa Quyền') score += 1.2;
      else if (s.sihuaTransform === 'Hóa Kỵ') score -= 2.2;
    }
    if (palace.voChinhDieu) score -= 0.4;
    if (palace.tuanTrung || palace.trietLo) score -= 0.7;
    if (palace.tuLinhPresent.length >= 2) score += 1.0;
  }
  for (const tf of cycle.transforms) {
    if (tf.branchIndex === cycle.branchIndex) {
      if (tf.transform === 'Hóa Lộc') score += 1.8;
      else if (tf.transform === 'Hóa Khoa') score += 1.2;
      else if (tf.transform === 'Hóa Quyền') score += 0.9;
      else if (tf.transform === 'Hóa Kỵ') score -= 2.0;
    }
  }
  const clamped = Math.max(-5.5, Math.min(5.5, score));
  if (clamped >= 1.1) {
    return { delta: clamped, tone: 'tailwind', tagVi: 'Thuận thế' };
  }
  if (clamped <= -1.0) {
    return { delta: clamped, tone: 'headwind', tagVi: 'Thử thách' };
  }
  return { delta: clamped, tone: 'steady', tagVi: 'Chuyển nhịp' };
}

export function DaiVanTimelineScrubber({
  cycles,
  palacesByBranch,
  selectedBranch,
  currentBranch,
  targetYear,
  showDvMenhOverlay,
  showDvSihuaOverlay,
  activeTransforms,
  onSelectBranch,
  onResetToCurrent,
  onToggleDvMenh,
  onToggleDvSihua,
}: DaiVanTimelineScrubberProps) {
  // Deterministic 10-decade life-rhythm curve (Jade Almanac candlestick visual)
  const curvePoints = useMemo(
    () =>
      cycles.map((cycle, idx) => {
        const palace = palacesByBranch?.[cycle.branchIndex];
        const imp = computeCycleImpulse(cycle, palace);
        return { cycle, idx, ...imp };
      }),
    [cycles, palacesByBranch],
  );

  const candles = useMemo(() => {
    let runningLevel = 0;
    return curvePoints.map((pt) => {
      const open = runningLevel;
      // Amplified deterministic step so each decade's tailwind/headwind bar has crisp visual height
      const step = pt.delta === 0 ? (pt.idx % 2 === 0 ? 0.65 : -0.65) : pt.delta * 1.45;
      const close = Math.max(-9, Math.min(9, open * 0.32 + step));
      runningLevel = close;
      return { ...pt, open, close };
    });
  }, [curvePoints]);

  const maxAbsVal = useMemo(
    () => Math.max(2.5, ...candles.flatMap((c) => [Math.abs(c.open), Math.abs(c.close)])),
    [candles],
  );

  const peakCandle = useMemo(
    () =>
      candles.length > 0
        ? candles.reduce((best, c) => (c.delta > best.delta ? c : best), candles[0]!)
        : null,
    [candles],
  );

  const testCandle = useMemo(
    () =>
      candles.length > 0
        ? candles.reduce((hard, c) => (c.delta < hard.delta ? c : hard), candles[0]!)
        : null,
    [candles],
  );

  const currentCandle = useMemo(
    () => (candles.length > 0 ? (candles.find((c) => c.cycle.isCurrent) ?? candles[0]!) : null),
    [candles],
  );

  if (cycles.length === 0 || !peakCandle || !testCandle || !currentCandle) return null;

  const activeIdx = cycles.findIndex((c) => c.branchIndex === selectedBranch);
  const activeCycle = activeIdx >= 0 ? cycles[activeIdx]! : null;
  const prevCycle = activeIdx > 0 ? cycles[activeIdx - 1] ?? null : null;
  const isCustomSelected =
    currentBranch !== null && selectedBranch !== null && selectedBranch !== currentBranch;

  const svgW = 640;
  const svgH = 160;
  const padX = 28;
  const baselineY = 82;
  const stepX = (svgW - padX * 2) / Math.max(1, candles.length);
  const mapY = (v: number) => baselineY - (v / maxAbsVal) * 44;

  return (
    <section className="vm-daivan-scrubber" aria-label="Thanh chọn giai đoạn 100 năm">
      <div className="vm-daivan-head">
        <div className="vm-daivan-title-wrap">
          <span className="vm-daivan-kicker">HÀNH TRÌNH {cycles.length} ĐẠI VẬN</span>
          <p aria-live="polite" className="my-2 text-base leading-relaxed">
              {isCustomSelected && activeCycle && <>Xem trước {activeCycle.startYear}–{activeCycle.endYear}. </>}
              {targetYear && <>Năm đang luận là {targetYear}. </>}
              Mỗi đại vận kéo dài 10 năm. Mốc tuổi không dự báo tuổi thọ.
          </p>
          <h3 className="vm-daivan-title">
            {activeCycle ? (
              <>
                Đang chiếu: ĐV {activeCycle.index} ({activeCycle.startAge}–{activeCycle.endAge}t ·{' '}
                {activeCycle.startYear}–{activeCycle.endYear}) · Cung {activeCycle.palaceName} (
                {activeCycle.stemVi} {activeCycle.branchVi})
              </>
            ) : (
              'Ngoài khung 10 Đại Vận (đang chiếu Đại Hạn hiện tại)'
            )}
          </h3>
        </div>

        {/* Auxiliary controls strictly outside any [aria-label*="Đại Vận"] container */}
        <div className="vm-daivan-controls" role="group" aria-label="Tùy chọn lớp phủ 100 năm">
          <button
            type="button"
            className={`vm-btn vm-btn-sm vm-daivan-toggle ${showDvMenhOverlay ? 'vm-btn-ink' : ''}`}
            aria-pressed={showDvMenhOverlay}
            onClick={onToggleDvMenh}
          >
            {showDvMenhOverlay ? (
              <Eye size={14} strokeWidth={1.5} aria-hidden="true" />
            ) : (
              <EyeOff size={14} strokeWidth={1.5} aria-hidden="true" />
            )}
            <span>{showDvMenhOverlay ? 'Ẩn ĐV.Mệnh' : 'Hiện ĐV.Mệnh'}</span>
          </button>

          <button
            type="button"
            className={`vm-btn vm-btn-sm vm-daivan-toggle ${showDvSihuaOverlay ? 'vm-btn-ink' : ''}`}
            aria-pressed={showDvSihuaOverlay}
            onClick={onToggleDvSihua}
          >
            <Sparkles size={14} strokeWidth={1.5} aria-hidden="true" />
            <span>{showDvSihuaOverlay ? 'Ẩn ĐV.Tứ Hóa' : 'Hiện ĐV.Tứ Hóa'}</span>
          </button>

          {isCustomSelected && (
            <button
              type="button"
              className="vm-btn vm-btn-sm vm-daivan-toggle"
              onClick={onResetToCurrent}
            >
              <RotateCcw size={14} strokeWidth={1.5} aria-hidden="true" />
              <span>Về hiện tại</span>
            </button>
          )}
        </div>
      </div>

      {/* 100-Year Life Rhythm Candlestick Curve (strictly outside role="tablist") */}
      <div
        data-testid="daivan-life-curve"
        style={{
          margin: '0.65rem 0 0.75rem',
          padding: '0.7rem 0.85rem 0.6rem',
          borderRadius: 'var(--radius-sm)',
          border: '1px solid var(--border-fine)',
          background: 'var(--bg-canvas)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.35rem',
            marginBottom: '0.35rem',
          }}
        >
          <span
            className="mono"
            style={{
              fontSize: '0.6875rem',
              fontWeight: 700,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              color: 'var(--ink-muted)',
            }}
          >
            Đường Cong Nhịp Vận 100 Năm · Chạm cột để chiếu Đại Vận
          </span>
          <span style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}>
            <span style={{ color: 'var(--jade-ink)', fontWeight: 700 }}>■ Thuận thế</span> ·{' '}
            <span style={{ color: 'var(--vermilion-ink)', fontWeight: 700 }}>■ Rèn luyện</span>
          </span>
        </div>

        <svg
          viewBox={`0 0 ${svgW} ${svgH}`}
          width="100%"
          style={{ maxHeight: '164px', display: 'block' }}
          role="group"
          aria-label="Biểu đồ đường cong 10 Đại Vận 100 năm"
        >
          {/* Horizon baseline */}
          <line
            x1={padX}
            y1={baselineY}
            x2={svgW - padX}
            y2={baselineY}
            stroke="var(--border-strong)"
            strokeDasharray="3 4"
            strokeWidth="1"
          />
          <text x={padX} y="24" fontSize="8.5" fontWeight="700" fill="var(--jade-ink)" opacity="0.9">
            THUẬN THẾ
          </text>
          <text x={padX} y={svgH - 22} fontSize="8.5" fontWeight="700" fill="var(--vermilion-ink)" opacity="0.9">
            THỬ THÁCH
          </text>

          {/* Connecting rhythm spline */}
          <polyline
            fill="none"
            stroke="var(--astral-gold)"
            strokeWidth="1.4"
            opacity="0.55"
            points={candles
              .map((c, i) => `${(padX + (i + 0.5) * stepX).toFixed(1)},${mapY(c.close).toFixed(1)}`)
              .join(' ')}
          />

          {candles.map((c, i) => {
            const cx = padX + (i + 0.5) * stepX;
            const y1 = mapY(c.open);
            const y2 = mapY(c.close);
            const top = Math.min(y1, y2);
            const barH = Math.max(8, Math.abs(y2 - y1));
            const isSel = activeCycle !== null && c.cycle.branchIndex === activeCycle.branchIndex;
            const barColor =
              c.tone === 'tailwind'
                ? 'var(--jade-ink)'
                : c.tone === 'headwind'
                  ? 'var(--vermilion-ink)'
                  : 'var(--astral-gold-ink)';
            const isCur = c.cycle.isCurrent;

            return (
              <g
                key={c.cycle.index}
                role="button"
                tabIndex={0}
                aria-label={`${c.cycle.startAge}t · Đại Vận ${c.cycle.index} (${c.cycle.startAge}–${c.cycle.endAge} tuổi, cung ${c.cycle.palaceName}, ${c.tagVi})`}
                style={{ cursor: 'pointer' }}
                onClick={() => onSelectBranch(c.cycle.branchIndex)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectBranch(c.cycle.branchIndex);
                  }
                }}
              >
                {isCur && (
                  <>
                    <rect
                      x={cx - stepX * 0.44}
                      y={16}
                      width={stepX * 0.88}
                      height={svgH - 34}
                      rx="6"
                      fill="rgba(46, 111, 64, 0.08)"
                    />
                    <line
                      x1={cx}
                      y1={18}
                      x2={cx}
                      y2={svgH - 22}
                      stroke="var(--ink-deep)"
                      strokeWidth="1"
                      opacity="0.4"
                    />
                  </>
                )}

                {isSel && !isCur && (
                  <rect
                    x={cx - stepX * 0.42}
                    y={18}
                    width={stepX * 0.84}
                    height={svgH - 36}
                    rx="6"
                    fill="var(--astral-gold-soft)"
                    opacity="0.6"
                  />
                )}

                <rect
                  x={cx - 9}
                  y={top}
                  width="18"
                  height={barH}
                  rx="3.5"
                  fill={barColor}
                  opacity={isSel ? 1 : 0.82}
                  stroke={isSel ? 'var(--ink-deep)' : 'none'}
                  strokeWidth={isSel ? '1.5' : '0'}
                />

                <text
                  x={cx}
                  y={svgH - 6}
                  textAnchor="middle"
                  fontSize="8.5"
                  fontWeight={isSel || isCur ? '700' : '500'}
                  fill={isSel || isCur ? 'var(--ink-deep)' : 'var(--ink-muted)'}
                >
                  {c.cycle.startAge}t
                </text>
              </g>
            );
          })}

          {/* Decorative pin & peak/trough badges outside interactive role="button" nodes */}
          <g aria-hidden="true" style={{ pointerEvents: 'none' }}>
            {candles.map((c, i) => {
              const cx = padX + (i + 0.5) * stepX;
              const y1 = mapY(c.open);
              const y2 = mapY(c.close);
              const top = Math.min(y1, y2);
              const barH = Math.max(8, Math.abs(y2 - y1));
              const isCur = c.cycle.isCurrent;
              const isPeak = c.cycle.index === peakCandle.cycle.index;
              const isTest = c.cycle.index === testCandle.cycle.index && !isPeak;
              if (!isCur && !isPeak && !isTest) return null;
              return (
                <g key={`badge-${c.cycle.index}`}>
                  {isCur && (
                    <>
                      <rect
                        x={cx - 34}
                        y={3}
                        width="68"
                        height="14"
                        rx="3"
                        fill="var(--ink-deep)"
                      />
                      <text
                        x={cx}
                        y={12.5}
                        textAnchor="middle"
                        fontSize="7.5"
                        fontWeight="700"
                        fill="var(--bg-surface)"
                      >
                        HIỆN TẠI
                      </text>
                    </>
                  )}
                  {(isPeak || isTest) && (
                    <>
                      <circle
                        cx={cx}
                        cy={isPeak ? Math.max(24, top - 8) : Math.min(svgH - 28, top + barH + 8)}
                        r="7"
                        fill={isPeak ? 'var(--jade-ink)' : 'var(--vermilion-ink)'}
                      />
                      <text
                        x={cx}
                        y={(isPeak ? Math.max(24, top - 8) : Math.min(svgH - 28, top + barH + 8)) + 0.5}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontSize="8.5"
                        fontWeight="700"
                        fill="var(--bg-surface)"
                      >
                        {isPeak ? '1' : '2'}
                      </text>
                    </>
                  )}
                </g>
              );
            })}
          </g>
        </svg>

        {/* 3 Milestones to Verify ("3 Mốc Đối Chứng") */}
        <div
          style={{
            marginTop: '0.45rem',
            paddingTop: '0.45rem',
            borderTop: '1px dashed var(--border-fine)',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(180px, 100%), 1fr))',
            gap: '0.45rem',
            fontSize: '0.76rem',
            color: 'var(--ink-secondary)',
          }}
        >
          <div>
            <strong style={{ color: 'var(--jade-ink)' }}>① Mốc thuận nhất:</strong> ĐV {peakCandle.cycle.startAge}–
            {peakCandle.cycle.endAge}t ({peakCandle.cycle.startYear}–{peakCandle.cycle.endYear} ·{' '}
            {peakCandle.cycle.palaceName})
          </div>
          <div>
            <strong style={{ color: 'var(--vermilion-ink)' }}>② Mốc rèn bản lĩnh:</strong> ĐV {testCandle.cycle.startAge}–
            {testCandle.cycle.endAge}t ({testCandle.cycle.startYear}–{testCandle.cycle.endYear} ·{' '}
            {testCandle.cycle.palaceName})
          </div>
          <div>
            <strong style={{ color: 'var(--ink-deep)' }}>③ Đại Vận hiện tại:</strong>{' '}
            {currentCandle.cycle.startAge}–{currentCandle.cycle.endAge}t ({currentCandle.cycle.palaceName} ·{' '}
            {currentCandle.tagVi})
          </div>
        </div>
      </div>

      {/* Strictly ONLY the 10 Đại Vận role="tab" buttons live inside this tablist */}
      <div
        className="vm-daivan-strip"
        role="tablist"
        aria-label="Dòng thời gian 10 Đại Vận 100 năm"
      >
        {cycles.map((cycle, idx) => {
          const isSelected = activeCycle !== null && cycle.branchIndex === activeCycle.branchIndex;
          const tabIndex = isSelected || (activeCycle === null && idx === 0) ? 0 : -1;
          return (
            <button
              key={`${cycle.index}-${cycle.branchIndex}`}
              type="button"
              role="tab"
              aria-selected={isSelected}
              tabIndex={tabIndex}
              className={`vm-daivan-pill ${isSelected ? 'is-selected' : ''} ${cycle.isCurrent ? 'is-current' : ''}`}
              onClick={() => onSelectBranch(cycle.branchIndex)}
              onKeyDown={(e) =>
                handleRovingTabKeyDown(e, idx, cycles.length, (nextIdx) => {
                  const target = cycles[nextIdx];
                  if (target) onSelectBranch(target.branchIndex);
                })
              }
            >
              <span className="vm-daivan-pill-top">
                <span className="mono vm-daivan-age">
                  {cycle.startAge}–{cycle.endAge}t
                </span>
                {cycle.isCurrent ? (
                  <span className="vm-daivan-tag is-now">Vận của năm xem</span>
                ) : (
                  <span className="vm-daivan-tag">
                    {idx === 0 ? 'Khởi vận' : 'Giao vận'}
                  </span>
                )}
              </span>
              <span className="vm-daivan-palace">{cycle.palaceName}</span>
              <span className="mono vm-daivan-meta">
                {cycle.startYear}–{cycle.endYear} · {cycle.stemVi[0]}.{cycle.branchVi}
              </span>
            </button>
          );
        })}
      </div>

      {/* Transition Marker & Compact 4-Transform Summary Bar */}
      <div className="vm-daivan-summary">
        <div className="vm-daivan-transition">
          {activeCycle ? (
            prevCycle ? (
              <span>
                <strong>Giao vận:</strong> chuyển từ cung {prevCycle.palaceName} ({prevCycle.branchVi}) →{' '}
                <strong>{activeCycle.palaceName}</strong> ({activeCycle.branchVi}) từ tuổi{' '}
                {activeCycle.startAge} (năm {activeCycle.startYear})
              </span>
            ) : (
              <span>
                <strong>Khởi vận đầu đời:</strong> lập cung {activeCycle.palaceName} (
                {activeCycle.stemVi} {activeCycle.branchVi}) từ tuổi {activeCycle.startAge} (năm{' '}
                {activeCycle.startYear})
              </span>
            )
          ) : (
            <span>
              <strong>Hậu vận trên 100 tuổi:</strong> đang chiếu Đại Hạn hiện tại ngoài khung 10 Đại Vận — chọn bất kỳ giai đoạn nào phía trên để đối chiếu.
            </span>
          )}
        </div>

        {activeTransforms.length > 0 && (
          <div className="vm-daivan-sihua-bar" aria-label="Tứ Hóa của giai đoạn đang chọn">
            {activeTransforms.map((tr) => (
              <span
                key={`${tr.transform}-${tr.starName}`}
                className={`vm-daivan-sihua-chip ${SIHUA_CLASS[tr.transform]}`}
              >
                <strong className="mono">{SIHUA_SHORT[tr.transform]}</strong>
                <span>
                  {tr.starName} → {tr.palaceName} ({tr.branchVi})
                </span>
              </span>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
