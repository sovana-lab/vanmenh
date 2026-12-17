import { useState } from 'react';
import { ChevronDown, ChevronUp, Compass, Layers, Minus, Plus, Sparkles } from 'lucide-react';
import type {
  WebConvergenceViewModel,
  WebNumerologyViewModel,
} from '../types/viewModels';

export interface NumerologyConvergenceCardProps {
  numerology?: WebNumerologyViewModel;
  convergence?: WebConvergenceViewModel;
  defaultExpanded?: boolean;
  isInvariantOnly?: boolean;
  targetYear?: number;
  birthMonth?: number;
  birthDay?: number;
}

const PERSONAL_YEAR_THEMES_VI: Readonly<Record<number, string>> = {
  1: 'Năm 1 · Khởi đầu chu kỳ 9 năm mới — chủ động gieo hạt, mở hướng và tự chủ quyết định.',
  2: 'Năm 2 · Kết nối, hợp tác và nuôi dưỡng kiên nhẫn sau bước khởi đầu.',
  3: 'Năm 3 · Sáng tạo, mở rộng giao tiếp và thể hiện bản sắc cá nhân.',
  4: 'Năm 4 · Siết kỷ luật, củng cố nền tảng thực tế và làm việc có hệ thống.',
  5: 'Năm 5 · Chuyển dịch, linh hoạt thích ứng và mở rộng trải nghiệm mới.',
  6: 'Năm 6 · Trách nhiệm gia đình, chăm sóc đội ngũ và hài hòa các cam kết.',
  7: 'Năm 7 · Lắng lại chiêm nghiệm, đào sâu chuyên môn và tái tạo nội lực.',
  8: 'Năm 8 · Thu hoạch thực lực, quản trị nguồn lực và khẳng định thành quả.',
  9: 'Năm 9 · Tổng kết chu kỳ 9 năm, buông bỏ việc cũ để chuẩn bị chương mới.',
  11: 'Năm Master 11/2 · Trực giác sắc bén, truyền cảm hứng và kết nối có chiều sâu.',
  22: 'Năm Master 22/4 · Kiến tạo công trình dài hạn từ tầm nhìn lớn và kỷ luật thực thi.',
};

export function reducePythagoreanClient(value: number, keepMasters = true): number {
  let n = Math.abs(Math.trunc(value));
  while (n > 9) {
    if (keepMasters && (n === 11 || n === 22 || n === 33)) {
      return n;
    }
    let sum = 0;
    while (n > 0) {
      sum += n % 10;
      n = Math.floor(n / 10);
    }
    n = sum;
  }
  return n;
}

function extractYearFromText(text?: string): number | null {
  if (!text) return null;
  const m = /\b(19\d{2}|20\d{2}|21\d{2})\b/.exec(text);
  return m ? Number(m[1]) : null;
}

/** Deterministic client-side Personal Year calculation (1..9 + Master 11/22). */
export function computeClientPersonalYear(params: {
  year: number;
  baseYear: number;
  basePersonalYear: number;
  basePersonalYearMaster?: number | null;
  baseThemeVi?: string;
  birthMonth?: number;
  birthDay?: number;
}): {
  year: number;
  personalYear: number;
  personalYearMaster: number | null;
  display: string;
  themeVi: string;
} {
  const {
    year,
    baseYear,
    basePersonalYear,
    basePersonalYearMaster = null,
    baseThemeVi,
    birthMonth,
    birthDay,
  } = params;

  let personalYear: number;
  let personalYearMaster: number | null;

  if (
    typeof birthMonth === 'number' &&
    typeof birthDay === 'number' &&
    birthMonth >= 1 &&
    birthMonth <= 12 &&
    birthDay >= 1 &&
    birthDay <= 31
  ) {
    const m = reducePythagoreanClient(birthMonth, true);
    const d = reducePythagoreanClient(birthDay, true);
    const y = reducePythagoreanClient(year, true);
    const rawMaster = reducePythagoreanClient(m + d + y, true);
    personalYearMaster = rawMaster === 11 || rawMaster === 22 ? rawMaster : null;
    personalYear = reducePythagoreanClient(rawMaster, false);
  } else if (year === baseYear) {
    personalYear = basePersonalYear;
    personalYearMaster = basePersonalYearMaster === 11 || basePersonalYearMaster === 22 ? basePersonalYearMaster : null;
  } else {
    const delta = year - baseYear;
    personalYear = ((((basePersonalYear - 1 + delta) % 9) + 9) % 9) + 1;
    const yBase = reducePythagoreanClient(baseYear, true);
    const yBaseSingle = reducePythagoreanClient(baseYear, false);
    const yTarget = reducePythagoreanClient(year, true);
    const inferredMd =
      basePersonalYearMaster === 22 && 22 - yBase > 0
        ? 22 - yBase
        : basePersonalYearMaster === 11 && 11 - yBase > 0
          ? 11 - yBase
          : ((((basePersonalYear - yBaseSingle) % 9) + 9) % 9) || 9;
    const rawMaster = reducePythagoreanClient(inferredMd + yTarget, true);
    personalYearMaster =
      (rawMaster === 11 && personalYear === 2) || (rawMaster === 22 && personalYear === 4)
        ? rawMaster
        : null;
  }

  const display = personalYearMaster ? `${personalYearMaster}/${personalYear}` : String(personalYear);
  const themeVi =
    year === baseYear && baseThemeVi?.trim()
      ? baseThemeVi.trim()
      : (PERSONAL_YEAR_THEMES_VI[personalYearMaster ?? personalYear] ??
        `Năm ${display} · Nhịp vận động theo chu kỳ số học cá nhân.`);

  return { year, personalYear, personalYearMaster, display, themeVi };
}

export function NumerologyConvergenceCard({
  numerology,
  convergence,
  defaultExpanded = true,
  isInvariantOnly = false,
  targetYear,
  birthMonth,
  birthDay,
}: NumerologyConvergenceCardProps) {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);
  const [yearOffset, setYearOffset] = useState(0);
  const [showMethodology, setShowMethodology] = useState(false);

  if (!numerology && !convergence) {
    return null;
  }

  const baseYear =
    typeof targetYear === 'number' && Number.isFinite(targetYear)
      ? Math.trunc(targetYear)
      : (extractYearFromText(convergence?.timingPulseVi) ?? new Date().getFullYear());
  const minOffset = -2;
  const maxOffset = 3;
  const activeYear = baseYear + yearOffset;

  const score = convergence?.alignmentScore ?? null;
  const activePinnacle = numerology?.pinnacles.find((p) => p.isActive) ?? numerology?.pinnacles[0];
  const steppedPersonalYear = numerology
    ? computeClientPersonalYear({
        year: activeYear,
        baseYear,
        basePersonalYear: numerology.personalYear,
        basePersonalYearMaster: numerology.personalYearMaster,
        baseThemeVi: numerology.personalYearThemeVi,
        birthMonth,
        birthDay,
      })
    : null;
  const personalYearDisplay = steppedPersonalYear ? steppedPersonalYear.display : '';
  const showProvisionalBanner = Boolean(
    convergence?.isProvisional || isInvariantOnly || convergence?.provisionalNoteVi,
  );
  const provisionalNote =
    convergence?.provisionalNoteVi?.trim() || 'Tạm tính từ ngày sinh — chưa khóa giờ';

  const numberChips: Array<{ label: string; value: string; highlight?: boolean; testId?: string }> = numerology
    ? [
        { label: 'Chủ đạo', value: String(numerology.lifePath), highlight: true },
        {
          label: 'Sứ mệnh',
          value: numerology.expression !== null ? String(numerology.expression) : 'Chưa nhập tên',
        },
        {
          label: 'Linh hồn',
          value: numerology.soulUrge !== null ? String(numerology.soulUrge) : '—',
        },
        {
          label: 'Nhân cách',
          value: numerology.personality !== null ? String(numerology.personality) : '—',
        },
        { label: 'Năm cá nhân', value: personalYearDisplay, highlight: true, testId: 'personal-year-value' },
        {
          label: 'Chaldean',
          value:
            numerology.chaldeanExpression !== null
              ? numerology.chaldeanCompound !== null
                ? `${numerology.chaldeanExpression} (${numerology.chaldeanCompound})`
                : String(numerology.chaldeanExpression)
              : '—',
        },
      ]
    : [];

  return (
    <section
      data-testid="numerology-convergence-card"
      aria-labelledby="numerology-convergence-heading"
      className="rounded-xl border border-[var(--border-fine)] bg-[var(--bg-surface)] p-4 sm:p-5 text-[var(--ink-deep)]"
    >
      {/* Compact Header + Collapse Toggle */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--ink-secondary)]">
              HỘI TỤ 3 HỆ · TỬ VI × BÁT TỰ × THẦN SỐ HỌC
            </span>
            {score !== null && (
              <span
                data-testid="convergence-score-badge"
                className="inline-flex items-center gap-1 rounded-md border border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] px-2 py-0.5 text-xs font-bold text-[var(--vermilion-ink)]"
              >
                <Sparkles size={12} aria-hidden="true" />
                <span>Hội tụ {score}/100</span>
              </span>
            )}
            {numerology && (
              <span className="rounded-md border border-[var(--border-fine)] bg-[var(--bg-canvas)] px-2 py-0.5 text-xs font-medium text-[var(--ink-secondary)]">
                {numerology.solarSignVi} · {numerology.solarElementVi}
              </span>
            )}
          </div>
          <h3
            id="numerology-convergence-heading"
            className="m-0 text-[16px] font-bold leading-snug text-[var(--ink-deep)]"
          >
            {convergence?.headlineVi ??
              `Số Chủ Đạo ${numerology?.lifePath} · Năm Cá Nhân ${personalYearDisplay}`}
          </h3>
        </div>

        <button
          type="button"
          data-testid="numerology-convergence-toggle"
          aria-expanded={isExpanded}
          onClick={() => setIsExpanded((v) => !v)}
          className="inline-flex min-h-[44px] lg:min-h-[36px] shrink-0 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-deep)] transition-colors hover:bg-[var(--bg-recessed)] cursor-pointer"
        >
          <span>{isExpanded ? 'Thu gọn' : 'Mở chi tiết'}</span>
          {isExpanded ? (
            <ChevronUp size={15} aria-hidden="true" />
          ) : (
            <ChevronDown size={15} aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Provisional banner when hour is unconfirmed */}
      {showProvisionalBanner && (
        <div
          data-testid="convergence-provisional-banner"
          role="status"
          className="mt-2.5 rounded-lg border border-[var(--astral-gold-border)] bg-[var(--astral-gold-soft)] px-3 py-1.5 text-xs font-medium text-[var(--astral-gold-ink)]"
        >
          {provisionalNote}
        </div>
      )}

      {/* Always-visible quick meter strip when collapsed */}
      {!isExpanded && numerology && (
        <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--ink-secondary)]">
          <span>
            <strong className="text-[var(--ink-deep)]">Chủ đạo:</strong> {numerology.lifePath}
          </span>
          {numerology.expression !== null && (
            <span>
              <strong className="text-[var(--ink-deep)]">Sứ mệnh:</strong> {numerology.expression}
            </span>
          )}
          <span>
            <strong className="text-[var(--ink-deep)]">Năm cá nhân:</strong>{' '}
            <span data-testid="personal-year-value">{personalYearDisplay}</span>
          </span>
          {activePinnacle && (
            <span>
              <strong className="text-[var(--vermilion-ink)]">Đỉnh {activePinnacle.index}:</strong> Số{' '}
              {activePinnacle.number} (
              {activePinnacle.endAge !== null
                ? `${activePinnacle.startAge}–${activePinnacle.endAge}t`
                : `${activePinnacle.startAge}t+`}
              )
            </span>
          )}
        </div>
      )}

      {/* Expanded Details */}
      {isExpanded && (
        <div className="mt-4 flex flex-col gap-4 border-t border-[var(--border-fine)] pt-4">
          {/* 3-Column Tradition Summary */}
          {convergence && (
            <div className="vm-expert-grid-3" data-testid="convergence-pillars-grid">
              <div className="rounded-lg border border-[var(--border-fine)] bg-[var(--bg-canvas)] p-3">
                <div className="mb-1 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--vermilion-ink)]">
                  <Compass size={13} aria-hidden="true" />
                  <span>Tử Vi Đẩu Số</span>
                </div>
                <p className="m-0 text-[13px] leading-relaxed text-[var(--ink-secondary)]">
                  {convergence.pillars.tuViVi}
                </p>
              </div>
              <div className="rounded-lg border border-[var(--border-fine)] bg-[var(--bg-canvas)] p-3">
                <div className="mb-1 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--vermilion-ink)]">
                  <Layers size={13} aria-hidden="true" />
                  <span>Tứ Trụ Bát Tự</span>
                </div>
                <p className="m-0 text-[13px] leading-relaxed text-[var(--ink-secondary)]">
                  {convergence.pillars.batTuVi}
                </p>
              </div>
              <div className="rounded-lg border border-[var(--border-fine)] bg-[var(--bg-canvas)] p-3">
                <div className="mb-1 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--vermilion-ink)]">
                  <Sparkles size={13} aria-hidden="true" />
                  <span>Thần Số Học</span>
                </div>
                <p className="m-0 text-[13px] leading-relaxed text-[var(--ink-secondary)]">
                  {convergence.pillars.thanSoHocVi}
                </p>
              </div>
            </div>
          )}

          {/* Core Numbers Strip (Pythagorean + Chaldean) */}
          {numerology && (
            <div>
              <div className="grid grid-cols-2 gap-2 @md:grid-cols-3 @2xl:grid-cols-6">
                {numberChips.map((chip) => (
                  <div
                    key={chip.label}
                    className={
                      chip.highlight
                        ? 'rounded-lg border border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] px-2.5 py-2'
                        : 'rounded-lg border border-[var(--border-fine)] bg-[var(--bg-canvas)] px-2.5 py-2'
                    }
                  >
                    <div className="text-[11px] font-medium text-[var(--ink-secondary)]">
                      {chip.label}
                    </div>
                    <div
                      data-testid={chip.testId}
                      className={
                        chip.highlight
                          ? 'mt-0.5 text-sm font-bold text-[var(--vermilion-ink)]'
                          : 'mt-0.5 text-sm font-bold text-[var(--ink-deep)]'
                      }
                    >
                      {chip.value}
                    </div>
                  </div>
                ))}
              </div>
              {numerology.karmicDebts.length > 0 && (
                <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-[var(--ink-secondary)]">
                  <strong className="text-[var(--vermilion-ink)]">Nợ nghiệp (Karmic Debt):</strong>
                  {numerology.karmicDebts.map((kd) => (
                    <span
                      key={kd}
                      className="rounded border border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] px-1.5 py-0.5 font-semibold text-[var(--vermilion-ink)]"
                    >
                      {kd}
                    </span>
                  ))}
                </div>
              )}

              {/* Interactive Personal Year Stepper (targetYear - 2 .. targetYear + 3) */}
              {steppedPersonalYear && (
                <div
                  data-testid="personal-year-stepper"
                  className="mt-3 rounded-lg border border-[var(--border-fine)] bg-[var(--bg-canvas)] p-3 flex flex-col gap-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-[var(--ink-secondary)]">
                        Trục Năm Cá Nhân ({baseYear + minOffset}–{baseYear + maxOffset})
                      </span>
                      <span
                        data-testid="personal-year-active-year"
                        className="rounded-md border border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] px-2 py-0.5 text-xs font-bold text-[var(--vermilion-ink)] tabular-nums"
                      >
                        Năm {steppedPersonalYear.year} · Số {steppedPersonalYear.display}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5" role="group" aria-label="Điều chỉnh năm xem Năm Cá Nhân">
                      <button
                        type="button"
                        data-testid="personal-year-prev"
                        aria-label="Giảm 1 năm cá nhân"
                        disabled={yearOffset <= minOffset}
                        onClick={() => setYearOffset((prev) => Math.max(minOffset, prev - 1))}
                        className="inline-flex min-h-[44px] lg:min-h-[34px] items-center gap-1 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-semibold text-[var(--ink-deep)] cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed hover:bg-[var(--bg-recessed)]"
                      >
                        <Minus size={13} aria-hidden="true" />
                        <span>-1</span>
                      </button>
                      {yearOffset !== 0 && (
                        <button
                          type="button"
                          data-testid="personal-year-reset"
                          onClick={() => setYearOffset(0)}
                          className="inline-flex min-h-[44px] lg:min-h-[34px] items-center rounded-md border border-[var(--border-fine)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] cursor-pointer hover:bg-[var(--bg-recessed)]"
                        >
                          Năm {baseYear}
                        </button>
                      )}
                      <button
                        type="button"
                        data-testid="personal-year-next"
                        aria-label="Tăng 1 năm cá nhân"
                        disabled={yearOffset >= maxOffset}
                        onClick={() => setYearOffset((prev) => Math.min(maxOffset, prev + 1))}
                        className="inline-flex min-h-[44px] lg:min-h-[34px] items-center gap-1 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-semibold text-[var(--ink-deep)] cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed hover:bg-[var(--bg-recessed)]"
                      >
                        <Plus size={13} aria-hidden="true" />
                        <span>+1</span>
                      </button>
                    </div>
                  </div>
                  <p
                    data-testid="personal-year-explanation"
                    className="m-0 text-[12.5px] leading-relaxed text-[var(--ink-secondary)]"
                  >
                    {steppedPersonalYear.themeVi}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* 4 Life Pinnacles Bar */}
          {numerology && numerology.pinnacles.length > 0 && (
            <div>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[var(--ink-secondary)]">
                  4 Đỉnh Cao Cuộc Đời
                </span>
                <span className="text-xs text-[var(--ink-secondary)]">
                  Thử thách: {numerology.challenges.map((c) => `${c.index}:${c.number}`).join(' · ')}
                </span>
              </div>
              <div
                data-testid="numerology-pinnacles-bar"
                className="grid grid-cols-2 gap-2 @lg:grid-cols-4"
              >
                {numerology.pinnacles.map((pin) => (
                  <div
                    key={pin.index}
                    data-active={pin.isActive ? 'true' : 'false'}
                    className={
                      pin.isActive
                        ? 'rounded-lg border-2 border-[var(--vermilion-anchor)] bg-[var(--vermilion-soft)] p-2.5'
                        : 'rounded-lg border border-[var(--border-fine)] bg-[var(--bg-canvas)] p-2.5'
                    }
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={
                          pin.isActive
                            ? 'text-[11px] font-bold text-[var(--vermilion-ink)]'
                            : 'text-[11px] font-semibold text-[var(--ink-secondary)]'
                        }
                      >
                        Đỉnh {pin.index}
                        {pin.isActive ? ' · Đang sống' : ''}
                      </span>
                      <span
                        className={
                          pin.isActive
                            ? 'text-sm font-bold text-[var(--vermilion-ink)]'
                            : 'text-sm font-bold text-[var(--ink-deep)]'
                        }
                      >
                        {pin.number}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] font-medium text-[var(--ink-secondary)]">
                      {pin.endAge !== null ? `${pin.startAge}–${pin.endAge} tuổi` : `Từ ${pin.startAge} tuổi+`}
                    </div>
                    <p className="mt-1 mb-0 text-[11.5px] leading-snug text-[var(--ink-secondary)]">
                      {pin.themeVi}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Convergence Themes + Timing Pulse */}
          {convergence && (
            <div className="rounded-lg border border-[var(--border-fine)] bg-[var(--bg-canvas)] p-3 flex flex-col gap-2">
              <div className="text-[13px] font-medium leading-relaxed text-[var(--ink-deep)]">
                {convergence.timingPulseVi}
              </div>
              {convergence.sharedThemesVi.length > 0 && (
                <ul className="m-0 pl-4 flex flex-col gap-1 text-[13px] leading-relaxed text-[var(--ink-secondary)]">
                  {convergence.sharedThemesVi.map((theme, idx) => (
                    <li key={idx}>{theme}</li>
                  ))}
                </ul>
              )}
              <div className="border-t border-[var(--border-fine)] pt-2 text-[12.5px] font-semibold text-[var(--ink-deep)]">
                ▸ Trọng tâm hành động: {convergence.actionableFocusVi}
              </div>
              <p className="m-0 text-[11px] leading-normal text-[var(--ink-secondary)]">
                {convergence.disclaimerVi}
              </p>
            </div>
          )}

          {/* Collapsible Methodology & Convergence Breakdown */}
          <div className="rounded-lg border border-[var(--border-fine)] bg-[var(--bg-canvas)] p-3">
            <button
              type="button"
              data-testid="numerology-methodology-toggle"
              aria-expanded={showMethodology}
              onClick={() => setShowMethodology((v) => !v)}
              className="flex w-full min-h-[44px] lg:min-h-[34px] items-center justify-between gap-2 text-left text-xs font-bold text-[var(--ink-deep)] cursor-pointer bg-transparent border-0 p-0"
            >
              <span>Cách tính &amp; Điểm hội tụ (Pythagoras · Chaldean · Đông–Tây)</span>
              {showMethodology ? (
                <ChevronUp size={15} aria-hidden="true" className="shrink-0 text-[var(--ink-secondary)]" />
              ) : (
                <ChevronDown size={15} aria-hidden="true" className="shrink-0 text-[var(--ink-secondary)]" />
              )}
            </button>

            {showMethodology && (
              <div
                data-testid="numerology-methodology-panel"
                className="mt-2.5 flex flex-col gap-2 border-t border-[var(--border-fine)] pt-2.5 text-[12.5px] leading-relaxed text-[var(--ink-secondary)]"
              >
                <p className="m-0">
                  <strong className="text-[var(--ink-deep)]">1. Hệ Pythagoras (Phương Tây):</strong> Quy đổi 26 chữ cái A–Z theo chu kỳ 1–9 (giữ nguyên số Master 11, 22, 33 và nhận diện cụm nguyên âm tiếng Việt như <em>yê</em> vào chỉ số Linh hồn). Năm Cá Nhân tính từ tổng rút gọn <em>Ngày sinh + Tháng sinh + Năm xem</em>.
                </p>
                <p className="m-0">
                  <strong className="text-[var(--ink-deep)]">2. Hệ Chaldean (Lưỡng Hà cổ):</strong> Dùng bảng rung động 1–8 (số 9 thiêng không gán chữ cái), giữ cả số kép (Compound
                  {numerology?.chaldeanCompound !== null && numerology?.chaldeanCompound !== undefined
                    ? `: ${numerology.chaldeanCompound}`
                    : ''}
                  ) lẫn số rút gọn làm góc soi bổ trợ bên cạnh Pythagoras.
                </p>
                <p className="m-0">
                  <strong className="text-[var(--ink-deep)]">
                    3. Điểm hội tụ Đông–Tây{score !== null ? ` (${score}/100)` : ''}:
                  </strong>{' '}
                  Đo độ đồng điệu giữa 3 trục độc lập — Ngũ Hành quy đổi của Số Chủ Đạo (Thần Số Học), Nhật Chủ &amp; Dụng Thần (Bát Tự), và bản mệnh / Đại Hạn (Tử Vi). Nếu Ngũ Hành Chủ Đạo tương khắc Dụng Thần Bát Tự, hệ thống chủ động hạ điểm thay vì gượng ép hòa hợp; khi chưa khóa giờ sinh, điểm giữ ở mức tạm tính (≤ 62/100).
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
