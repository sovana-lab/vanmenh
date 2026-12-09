import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, Calendar, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import { AnimatePresence, m, useReducedMotion } from 'motion/react';
import type { ReadingModeId } from '../lib/readingPrefs';
import { handleRovingTabKeyDown } from '../lib/useDialogA11y';
import type {
  WebExpertAnnualTransitSummary,
  WebExpertMonthlyWaveEntry,
  WebPalaceViewModel,
  WebZiweiSheetViewModel,
} from '../types/viewModels';

export interface MonthlyTransitTimelineProps {
  sheet: WebZiweiSheetViewModel;
  readingMode?: ReadingModeId;
  annualTransitSummary?: WebExpertAnnualTransitSummary;
  monthlyWave?: WebExpertMonthlyWaveEntry[];
  onSelectBranch?: (branchIndex: number) => void;
}

function buildMonthlyGuidance(
  palace: WebPalaceViewModel,
  sihuaTransforms: string[],
  isLuuNien: boolean,
  isTieuHan: boolean,
): string {
  const parts: string[] = [];

  switch (palace.palaceName) {
    case 'Mệnh':
      parts.push('Tháng nhấn mạnh bản lĩnh cá nhân và các quyết định tự chủ; nên ưu tiên việc cốt lõi của riêng bạn.');
      break;
    case 'Tài Bạch':
      parts.push('Trọng tâm xoay quanh dòng tiền, thu chi và đàm phán giá trị; thích hợp rà soát ngân sách hoặc chốt khoản thu.');
      break;
    case 'Quan Lộc':
      parts.push('Nhịp công việc tăng tốc, dễ phát sinh trách nhiệm hoặc đầu việc mới; giữ kỷ luật tiến độ để ghi dấu ấn.');
      break;
    case 'Thiên Di':
      parts.push('Thích hợp di chuyển, mở rộng quan hệ bên ngoài, gặp gỡ đối tác hoặc đổi mới góc nhìn môi trường.');
      break;
    case 'Phu Thê':
      parts.push('Dành thời gian lắng nghe bạn đời hoặc đối tác thân thiết, tránh để áp lực bên ngoài lấn át hòa khí.');
      break;
    case 'Điền Trạch':
      parts.push('Chú ý chuyện nhà cửa, nơi làm việc, tài sản cố định và sự ổn định trong không gian sống.');
      break;
    case 'Phúc Đức':
      parts.push('Nên giữ nhịp tĩnh tại, chăm sóc đời sống tinh thần, gia tộc và cân bằng lại năng lượng nội tâm.');
      break;
    case 'Tật Ách':
      parts.push('Ưu tiên nghỉ ngơi, điều tiết giấc ngủ và theo dõi các tín hiệu sức khỏe sớm trước khi quá tải.');
      break;
    case 'Phụ Mẫu':
      parts.push('Thuận lợi hỏi han, chăm lo cho cha mẹ hoặc tham vấn kinh nghiệm từ người đi trước, cấp trên.');
      break;
    case 'Huynh Đệ':
      parts.push('Tương tác nhiều với anh em, đồng nghiệp ngang hàng; phân định rạch ròi quyền lợi sẽ giúp hợp tác bền.');
      break;
    case 'Tử Tức':
      parts.push('Quan tâm tới con cái, thế hệ kế cận hoặc các dự án sáng tạo mới đang ươm mầm.');
      break;
    default:
      parts.push('Chú ý sàng lọc các mối quan hệ cộng tác, bạn bè và giữ cam kết rõ ràng trong nhóm làm việc.');
      break;
  }

  if (sihuaTransforms.includes('Hóa Lộc') || sihuaTransforms.includes('Hóa Khoa')) {
    parts.push('Có Lưu Niên cát hóa chiếu về giúp tháo gỡ bế tắc và gặp người hỗ trợ đúng lúc.');
  }
  if (sihuaTransforms.includes('Hóa Quyền')) {
    parts.push('Thế chủ động và quyền quyết định tăng lên, nhưng cần tránh nóng vội áp đặt.');
  }
  if (sihuaTransforms.includes('Hóa Kỵ')) {
    parts.push('Lưu Kỵ nhắc nhở kiểm tra kỹ giấy tờ, lời nói và kỳ vọng để phòng hiểu lầm nhỏ.');
  }
  if (palace.voChinhDieu) {
    parts.push('Cung Vô Chính Diệu nên linh hoạt mượn lực từ đối cung và không nên cứng nhắc theo một khuôn cũ.');
  }
  if (palace.tuanTrung || palace.trietLo) {
    parts.push('Có Tuần/Triệt đóng tại cung giúp giảm xóc biến động, thích hợp tiến từng bước chắc chắn.');
  }
  if (isLuuNien || isTieuHan) {
    parts.push('Đây cũng là cung trọng điểm của cả năm nên các chuyển biến trong tháng dễ để lại dấu ấn lâu dài.');
  }

  return parts.join(' ');
}

export function MonthlyTransitTimeline({
  sheet,
  readingMode = 'expert',
  annualTransitSummary,
  monthlyWave,
  onSelectBranch,
}: MonthlyTransitTimelineProps) {
  const isPlain = readingMode === 'plain';
  const shouldReduceMotion = useReducedMotion();

  const sortedMonths = useMemo(
    () => [...sheet.nguyetHan].sort((a, b) => a.lunarMonth - b.lunarMonth),
    [sheet.nguyetHan],
  );
  const waveByMonth = useMemo(() => {
    const map = new Map<number, WebExpertMonthlyWaveEntry>();
    for (const entry of monthlyWave ?? []) {
      map.set(entry.lunarMonth, entry);
    }
    return map;
  }, [monthlyWave]);

  const [selectedMonth, setSelectedMonth] = useState<number>(() => sortedMonths[0]?.lunarMonth ?? 1);
  const stripRef = useRef<HTMLDivElement | null>(null);
  const hasInteractedRef = useRef(false);

  // ponytail: keep active lunar month visible inside horizontal strip when stepping via < / > buttons
  useEffect(() => {
    if (!hasInteractedRef.current) return;
    const activeBtn = stripRef.current?.querySelector<HTMLButtonElement>('[aria-selected="true"]');
    if (typeof activeBtn?.scrollIntoView === 'function') {
      activeBtn.scrollIntoView({
        behavior: shouldReduceMotion ? 'auto' : 'smooth',
        inline: 'nearest',
        block: 'nearest',
      });
    }
  }, [selectedMonth, shouldReduceMotion]);

  if (sortedMonths.length === 0) {
    return null;
  }

  const activeEntry =
    sortedMonths.find((mEntry) => mEntry.lunarMonth === selectedMonth) ?? sortedMonths[0]!;
  const activeWave = waveByMonth.get(activeEntry.lunarMonth);
  const activeIdx = sortedMonths.findIndex((mEntry) => mEntry.lunarMonth === activeEntry.lunarMonth);
  const palace = sheet.palacesByBranch[activeEntry.branchIndex];
  const oppositePalace = sheet.palacesByBranch[(activeEntry.branchIndex + 6) % 12];

  const matchingSihua = sheet.luuNienSihua.filter((sh) => sh.branchIndex === activeEntry.branchIndex);
  const activeMonthSihua = sheet.luuNguyetSihua?.find(
    (item) => item.lunarMonth === activeEntry.lunarMonth,
  );
  const matchingDaiHanSihua =
    sheet.daiHanSihua?.transforms.filter((sh) => sh.branchIndex === activeEntry.branchIndex) ?? [];
  const isLuuNienPalace = sheet.luuNienSummary?.luuNienPalaceBranch === activeEntry.branchIndex;
  const isTieuHanPalace = sheet.luuNienSummary?.tieuHanPalaceBranch === activeEntry.branchIndex;
  const isDaiHanPalace = sheet.luuNienSummary?.activeDaiHanPalaceBranch === activeEntry.branchIndex;

  const focusYear =
    annualTransitSummary?.targetYear ?? sheet.luuNienSummary?.targetYear ?? new Date().getFullYear();

  const resolvedMonthNarrative = isPlain
    ? activeWave?.plainSummaryVi ||
      (palace
        ? buildMonthlyGuidance(
            palace,
            matchingSihua.map((s) => s.transform),
            isLuuNienPalace,
            isTieuHanPalace,
          )
        : '')
    : activeWave?.expertDetailVi ||
      (palace
        ? buildMonthlyGuidance(
            palace,
            matchingSihua.map((s) => s.transform),
            isLuuNienPalace,
            isTieuHanPalace,
          )
        : '');

  function handleStepMonth(delta: number) {
    const nextIdx = (activeIdx + delta + sortedMonths.length) % sortedMonths.length;
    const nextMonth = sortedMonths[nextIdx]?.lunarMonth;
    if (nextMonth !== undefined) {
      hasInteractedRef.current = true;
      setSelectedMonth(nextMonth);
    }
  }

  return (
    <section className="vm-card" aria-labelledby="monthly-transit-heading">
      <div className="vm-card-header" style={{ marginBottom: '1rem' }}>
        <div>
          <span className="vm-section-index">
            {isPlain
              ? `HẠN NĂM & 12 THÁNG ÂM LỊCH · NĂM ${focusYear}`
              : `LƯU NIÊN × 12 LƯU NGUYỆT · NĂM ${focusYear}`}
          </span>
          <h2 id="monthly-transit-heading" className="vm-section-title" style={{ marginTop: '0.25rem' }}>
            {isPlain ? `Nhịp Vận 12 Tháng Năm ${focusYear}` : `Ma Trận Lưu Niên × 12 Lưu Nguyệt (${focusYear})`}
          </h2>
          <p className="vm-subtitle">
            {isPlain
              ? 'Chạm từng tháng Âm lịch để biết tháng nào thuận lợi, tháng nào cần giữ nhịp và việc nên làm.'
              : 'Chạm từng tháng Âm lịch để xem Nguyệt Hạn đi qua cung nào, Tứ Hóa 4 tầng và sao lưu động (Lộc Tồn/Kình/Đà/Thái Tuế).'}
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <button
            type="button"
            className="vm-btn vm-btn-sm"
            style={{ minWidth: '44px', minHeight: '44px', padding: '0 0.65rem' }}
            aria-label="Tháng Âm lịch trước"
            onClick={() => handleStepMonth(-1)}
          >
            <ChevronLeft size={16} strokeWidth={1.5} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="vm-btn vm-btn-sm"
            style={{ minWidth: '44px', minHeight: '44px', padding: '0 0.65rem' }}
            aria-label="Tháng Âm lịch kế tiếp"
            onClick={() => handleStepMonth(1)}
          >
            <ChevronRight size={16} strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Annual Transit Summary Banner (from backend annualTransitSummary) */}
      {annualTransitSummary && (
        <div
          data-testid="annual-transit-summary-banner"
          style={{
            marginBottom: '0.85rem',
            padding: '0.85rem 1rem',
            borderRadius: 'var(--radius-sm)',
            border: '1px solid var(--border-fine)',
            background: 'var(--bg-recessed)',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '0.35rem' }}>
            <strong style={{ fontSize: '0.9375rem', color: 'var(--ink-deep)' }}>
              Năm {annualTransitSummary.targetYear} ({annualTransitSummary.yearCanChiVi} · {annualTransitSummary.nominalAge} tuổi Âm)
            </strong>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
              <span className="vm-badge vm-badge-vermilion">
                Lưu Niên: {annualTransitSummary.luuNienPalaceName} ({annualTransitSummary.luuNienBranchVi})
              </span>
              {!isPlain && (
                <span className="vm-badge vm-badge-gold">
                  Tiểu Hạn: {annualTransitSummary.tieuHanPalaceName} ({annualTransitSummary.tieuHanBranchVi})
                </span>
              )}
            </div>
          </div>
          <p style={{ margin: 0, fontSize: '0.9rem', lineHeight: 1.6, color: 'var(--ink-secondary)' }}>
            {isPlain ? annualTransitSummary.plainSummaryVi : annualTransitSummary.expertSummaryVi}
          </p>
          {!isPlain && annualTransitSummary.luuNienSihua.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginTop: '0.5rem' }}>
              {annualTransitSummary.luuNienSihua.map((sh) => (
                <span
                  key={`${sh.transform}-${sh.starName}`}
                  className={`vm-badge ${sh.transform === 'Hóa Kỵ' ? 'vm-badge-vermilion' : 'vm-badge-gold'}`}
                >
                  Lưu {sh.transform}: {sh.starName} ({sh.palaceName})
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 12-Month Rhythm Wave Visual Bar Strip */}
      <div
        data-testid="monthly-rhythm-wave"
        style={{
          marginBottom: '0.75rem',
          padding: '0.6rem 0.75rem 0.45rem',
          borderRadius: 'var(--radius-sm)',
          border: '1px solid var(--border-fine)',
          background: 'var(--bg-canvas)',
        }}
      >
        <svg
          viewBox="0 0 600 84"
          width="100%"
          style={{ maxHeight: '92px', display: 'block' }}
          role="group"
          aria-label={`Biểu đồ nhịp vận 12 tháng Âm lịch năm ${focusYear}`}
        >
          <line
            x1="12"
            y1="44"
            x2="588"
            y2="44"
            stroke="var(--border-strong)"
            strokeDasharray="3 3"
            strokeWidth="1"
          />
          {sortedMonths.map((entry, idx) => {
            const p = sheet.palacesByBranch[entry.branchIndex];
            const shList = sheet.luuNienSihua.filter((sh) => sh.branchIndex === entry.branchIndex);
            let impulse = 0;
            if (p) {
              for (const s of p.majorStars) {
                if (s.brightness === 'Miếu' || s.brightness === 'Vượng') impulse += 1;
                else if (s.brightness === 'Hãm') impulse -= 1;
              }
            }
            for (const sh of shList) {
              if (sh.transform === 'Hóa Lộc' || sh.transform === 'Hóa Khoa') impulse += 2.2;
              else if (sh.transform === 'Hóa Quyền') impulse += 1.4;
              else if (sh.transform === 'Hóa Kỵ') impulse -= 2.4;
            }
            const clamped = Math.max(-3.6, Math.min(3.6, impulse));
            const cx = 18 + (idx + 0.5) * (564 / 12);
            const h = Math.max(7, Math.abs(clamped) * 8.5);
            const y = clamped >= 0 ? 44 - h : 44;
            const isAct = entry.lunarMonth === activeEntry.lunarMonth;
            const fill =
              clamped > 0.6
                ? 'var(--jade-ink)'
                : clamped < -0.6
                  ? 'var(--vermilion-ink)'
                  : 'var(--astral-gold-ink)';
            return (
              <g
                key={entry.lunarMonth}
                role="button"
                tabIndex={0}
                aria-label={`T${entry.lunarMonth} · Tháng ${entry.lunarMonth} Âm lịch${p ? ` · cung ${p.palaceName}` : ''}`}
                style={{ cursor: 'pointer' }}
                onClick={() => {
                  hasInteractedRef.current = true;
                  setSelectedMonth(entry.lunarMonth);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    hasInteractedRef.current = true;
                    setSelectedMonth(entry.lunarMonth);
                  }
                }}
              >
                {isAct && (
                  <rect
                    x={cx - 16}
                    y="4"
                    width="32"
                    height="76"
                    rx="5"
                    fill="var(--astral-gold-soft)"
                    opacity="0.7"
                  />
                )}
                <rect
                  x={cx - 8}
                  y={y}
                  width="16"
                  height={h}
                  rx="3"
                  fill={fill}
                  opacity={isAct ? 1 : 0.78}
                  stroke={isAct ? 'var(--ink-deep)' : 'none'}
                  strokeWidth={isAct ? '1.3' : '0'}
                />
                <text
                  x={cx}
                  y="76"
                  textAnchor="middle"
                  fontSize="9"
                  fontWeight={isAct ? '700' : '500'}
                  fill={isAct ? 'var(--ink-deep)' : 'var(--ink-muted)'}
                >
                  T{entry.lunarMonth}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Horizontal 12-Month Strip */}
      <div
        ref={stripRef}
        className="vm-timeline-strip"
        role="tablist"
        aria-label="Chọn tháng Âm lịch từ tháng 1 đến tháng 12"
      >
        {sortedMonths.map((entry, idx) => {
          const isActive = entry.lunarMonth === activeEntry.lunarMonth;
          const hasYearSihua = sheet.luuNienSihua.some((sh) => sh.branchIndex === entry.branchIndex);
          return (
            <button
              key={entry.lunarMonth}
              type="button"
              role="tab"
              aria-selected={isActive}
              tabIndex={isActive ? 0 : -1}
              className={`vm-timeline-month-btn ${isActive ? 'active' : ''}`}
              onClick={() => {
                hasInteractedRef.current = true;
                setSelectedMonth(entry.lunarMonth);
              }}
              onKeyDown={(e) =>
                handleRovingTabKeyDown(e, idx, sortedMonths.length, (nextIdx) => {
                  const nextMonth = sortedMonths[nextIdx]?.lunarMonth;
                  if (nextMonth !== undefined) {
                    hasInteractedRef.current = true;
                    setSelectedMonth(nextMonth);
                  }
                })
              }
            >
              {isActive && (
                <m.span
                  layoutId="lunar-month-pill"
                  className="vm-timeline-pill"
                  transition={
                    shouldReduceMotion
                      ? { duration: 0 }
                      : { type: 'spring', stiffness: 320, damping: 30 }
                  }
                />
              )}
              <span style={{ position: 'relative', zIndex: 1 }}>Tháng {entry.lunarMonth}</span>
              <span
                className="mono"
                style={{
                  position: 'relative',
                  zIndex: 1,
                  fontSize: '0.75rem',
                  color: hasYearSihua ? 'var(--vermilion-ink)' : 'var(--ink-secondary)',
                  fontWeight: hasYearSihua ? 700 : 500,
                }}
              >
                {entry.branchVi}
              </span>
            </button>
          );
        })}
      </div>

      {/* Selected Month Detail Panel */}
      {palace && (
        <AnimatePresence mode="wait">
          <m.div
            key={activeEntry.lunarMonth}
            role="tabpanel"
            aria-label={`Chi tiết Tháng ${activeEntry.lunarMonth} Âm lịch`}
            initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? undefined : { opacity: 0, y: -6 }}
            transition={{
              duration: shouldReduceMotion ? 0 : 0.2,
              ease: [0.22, 1, 0.36, 1],
            }}
            style={{
              marginTop: '1rem',
              paddingTop: '1rem',
              borderTop: '1px solid var(--border-fine)',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.85rem',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                gap: '0.75rem',
                flexWrap: 'wrap',
              }}
            >
              <div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.45rem',
                    fontSize: '1.125rem',
                    fontWeight: 700,
                    color: 'var(--ink-deep)',
                    fontFamily: 'var(--font-display)',
                  }}
                >
                  <Calendar size={18} strokeWidth={1.5} color="var(--vermilion-ink)" aria-hidden="true" />
                  <span>
                    Tháng {activeEntry.lunarMonth} Âm lịch · Cung {palace.palaceName} ({palace.stemVi}{' '}
                    {palace.branchVi})
                  </span>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', marginTop: '0.45rem' }}>
                  {isLuuNienPalace && (
                    <span className="vm-badge vm-badge-vermilion">Trùng Lưu Niên Thái Tuế</span>
                  )}
                  {isTieuHanPalace && (
                    <span className="vm-badge vm-badge-gold">Trùng Tiểu Hạn Năm</span>
                  )}
                  {isDaiHanPalace && (
                    <span className="vm-badge vm-badge-consensus">
                      Đại Hạn {palace.daiHanStartAge}–{palace.daiHanEndAge} tuổi
                    </span>
                  )}
                  {palace.voChinhDieu && (
                    <span className="vm-badge">
                      Vô Chính Diệu · Mượn {oppositePalace?.palaceName} ({oppositePalace?.branchVi})
                    </span>
                  )}
                  {palace.tuanTrung && <span className="vm-badge">Tuần Trung</span>}
                  {palace.trietLo && <span className="vm-badge vm-badge-vermilion">Triệt Lộ</span>}
                </div>
              </div>

              {onSelectBranch && (
                <button
                  type="button"
                  className="vm-btn vm-btn-sm"
                  style={{ minHeight: '44px' }}
                  onClick={() => onSelectBranch(activeEntry.branchIndex)}
                >
                  <span>Soi cung {palace.palaceName} trên Địa Bàn</span>
                  <ArrowUpRight size={15} strokeWidth={1.5} aria-hidden="true" />
                </button>
              )}
            </div>

            {/* Stars & Annual Transits — Expert Mode */}
            {!isPlain && (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
                gap: '0.75rem 1.25rem',
                paddingTop: '0.75rem',
                borderTop: '1px solid var(--border-fine)',
              }}
            >
              <div>
                <div
                  className="mono"
                  style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--ink-muted)', marginBottom: '0.3rem' }}
                >
                  {palace.voChinhDieu ? 'CHÍNH TINH MƯỢN TỪ ĐỐI CUNG' : 'CHÍNH TINH BẢN CUNG'}
                </div>
                <div style={{ fontSize: '0.9375rem', fontWeight: 600, color: 'var(--ink-deep)' }}>
                  {(palace.voChinhDieu ? palace.borrowedMajorStars : palace.majorStars).length > 0
                    ? (palace.voChinhDieu ? palace.borrowedMajorStars : palace.majorStars)
                        .map(
                          (s) =>
                            `${s.name}${s.brightness ? ` (${s.brightness})` : ''}${
                              s.sihuaTransform ? ` · ${s.sihuaTransform}` : ''
                            }`,
                        )
                        .join(', ')
                    : 'Không có Chính tinh trực chiếu'}
                </div>
              </div>

              <div>
                <div
                  className="mono"
                  style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--ink-muted)', marginBottom: '0.3rem' }}
                >
                  LƯU NIÊN TỨ HÓA &amp; SAO LƯU ĐỘNG TẠI CUNG
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                  {matchingDaiHanSihua.map((sh) => (
                    <span
                      key={`dh-${sh.transform}-${sh.starName}`}
                      className="vm-badge vm-badge-consensus"
                    >
                      ĐH {sh.transform} ({sh.starName})
                    </span>
                  ))}
                  {matchingSihua.map((sh) => (
                    <span
                      key={`${sh.transform}-${sh.starName}`}
                      className={`vm-badge ${
                        sh.transform === 'Hóa Kỵ' ? 'vm-badge-vermilion' : 'vm-badge-gold'
                      }`}
                    >
                      Lưu {sh.transform} ({sh.starName})
                    </span>
                  ))}
                  {palace.luuDongTinh.map((st) => (
                    <span key={st} className="vm-badge">
                      {st}
                    </span>
                  ))}
                  {matchingDaiHanSihua.length === 0 &&
                    matchingSihua.length === 0 &&
                    palace.luuDongTinh.length === 0 && (
                      <span style={{ fontSize: '0.875rem', color: 'var(--ink-secondary)' }}>
                        Bình hòa, không có sao lưu động trọng yếu hội tụ trực tiếp.
                      </span>
                    )}
                </div>
                {activeMonthSihua && (
                  <div style={{ marginTop: '0.55rem' }}>
                    <div
                      className="mono"
                      style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--ink-muted)', marginBottom: '0.25rem' }}
                    >
                      LƯU NGUYỆT TỨ HÓA THÁNG {activeEntry.lunarMonth} (CAN {activeMonthSihua.stemVi.toUpperCase()})
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                      {activeMonthSihua.transforms.map((tr) => (
                        <span
                          key={`lnm-${tr.transform}-${tr.starName}`}
                          className={`vm-badge ${tr.transform === 'Hóa Kỵ' ? 'vm-badge-vermilion' : ''}`}
                        >
                          {tr.transform.replace('Hóa ', 'Nguyệt ')}: {tr.starName} ({tr.palaceName})
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
            )}

            {/* Practical Monthly Guidance */}
            <div className="vm-callout">
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  fontWeight: 700,
                  color: 'var(--ink-deep)',
                  marginBottom: '0.25rem',
                }}
              >
                <Sparkles size={16} strokeWidth={1.5} color="var(--vermilion-ink)" aria-hidden="true" />
                <span>
                  Gợi ý nhịp hành động Tháng {activeEntry.lunarMonth}
                  {isPlain ? '' : ' · Chi tiết Lưu Nguyệt'}
                </span>
              </div>
              <p style={{ margin: 0, fontSize: '0.9375rem', lineHeight: 1.65, color: 'var(--ink-secondary)' }}>
                {resolvedMonthNarrative}
              </p>
              {activeWave && (activeWave.nenLamVi.length > 0 || activeWave.canTranhVi.length > 0) && (
                <div
                  style={{
                    marginTop: '0.6rem',
                    paddingTop: '0.5rem',
                    borderTop: '1px solid var(--border-fine)',
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                    gap: '0.5rem 1rem',
                    fontSize: '0.85rem',
                    color: 'var(--ink-secondary)',
                  }}
                >
                  {activeWave.nenLamVi[0] && (
                    <div>
                      <strong style={{ color: 'var(--jade-ink)' }}>Nên làm: </strong>
                      {activeWave.nenLamVi[0]}
                    </div>
                  )}
                  {activeWave.canTranhVi[0] && (
                    <div>
                      <strong style={{ color: 'var(--vermilion-ink)' }}>Cần tránh: </strong>
                      {activeWave.canTranhVi[0]}
                    </div>
                  )}
                </div>
              )}
            </div>
          </m.div>
        </AnimatePresence>
      )}
    </section>
  );
}
