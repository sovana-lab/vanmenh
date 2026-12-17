import { useState } from 'react';
import { ChevronDown, ChevronUp, Compass, Layers, Sparkles } from 'lucide-react';
import type {
  WebConvergenceViewModel,
  WebNumerologyViewModel,
} from '../types/viewModels';

export interface NumerologyConvergenceCardProps {
  numerology?: WebNumerologyViewModel;
  convergence?: WebConvergenceViewModel;
  defaultExpanded?: boolean;
  isInvariantOnly?: boolean;
}

export function NumerologyConvergenceCard({
  numerology,
  convergence,
  defaultExpanded = true,
  isInvariantOnly = false,
}: NumerologyConvergenceCardProps) {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);

  if (!numerology && !convergence) {
    return null;
  }

  const score = convergence?.alignmentScore ?? null;
  const activePinnacle = numerology?.pinnacles.find((p) => p.isActive) ?? numerology?.pinnacles[0];
  const personalYearDisplay = numerology
    ? numerology.personalYearMaster
      ? `${numerology.personalYearMaster}/${numerology.personalYear}`
      : String(numerology.personalYear)
    : '';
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
        </div>
      )}
    </section>
  );
}
