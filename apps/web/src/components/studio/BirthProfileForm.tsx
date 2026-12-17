import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  ChevronDown,
  Clock,
  Compass,
  Info,
  Stamp,
  X,
} from 'lucide-react';
import {
  CERTAINTY_MODES,
  formatLunarShortVi,
  pad2,
  SHICHEN_QUICK_OPTIONS,
  TIME_WINDOW_CHIPS,
  useBirthProfileForm,
} from '../../hooks/useBirthProfileForm';
import { cn } from '../../lib/cn';
import { sacredAudio } from '../../lib/sacredAudio';
import type { BirthProfileState } from '../../lib/urlState';
import type { BirthTimeMode, CalendarMode, LateZiPolicy, LeapMonthPolicy, WebTemporalViewModel } from '../../types/viewModels';
import { LocationAutocomplete } from '../LocationAutocomplete';
import { TermHelpPopover } from '../ui/term-help-popover';

export interface BirthProfileFormProps {
  profile: BirthProfileState;
  temporal: WebTemporalViewModel | null;
  isLunarDivergentVnCn: boolean;
  variant?: 'onboarding' | 'dialog';
  title?: string;
  subtitle?: string;
  showScholarlyXRay?: boolean;
  showChartPreview?: boolean;
  inlineNotice?: string | null;
  onToggleChartPreview?: () => void;
  onCloseTray?: () => void;
  onSealChargeChange?: (progress: number) => void;
  onUpdateProfile: (patch: Partial<BirthProfileState>) => void;
  onSelectPreset?: (presetProfile: BirthProfileState) => void;
  onResetBlank?: () => void;
  onProceedStep2: () => void;
  onSkipToStep3: () => void;
}

const MAJOR_CITIES = ['Hà Nội', 'TP. Hồ Chí Minh', 'Đà Nẵng', 'Hải Phòng', 'Cần Thơ'] as const;

export function BirthProfileForm({
  profile,
  temporal,
  isLunarDivergentVnCn,
  variant = 'onboarding',
  title = 'Thông Tin Ngày & Giờ Sinh',
  subtitle,
  showScholarlyXRay = false,
  showChartPreview = false,
  inlineNotice = null,
  onToggleChartPreview,
  onCloseTray,
  onSealChargeChange,
  onUpdateProfile,
  onSelectPreset: _onSelectPreset,
  onResetBlank: _onResetBlank,
  onProceedStep2,
  onSkipToStep3,
}: BirthProfileFormProps) {
  const unknownHour = profile.hourCertaintyMode === 'UNKNOWN';
  const uncertainSubmitStep = 3;
  const form = useBirthProfileForm({
    profile,
    temporal,
    isLunarDivergentVnCn,
    onUpdateProfile,
    onProceedStep2,
    onSkipToStep3,
    onSealChargeChange,
  });

  const isDialog = variant === 'dialog';

  return (
    <section
      data-testid={isDialog ? 'birth-profile-form-dialog' : 'birth-profile-onboarding-card'}
      aria-label="Bàn nhập thông tin ngày giờ sinh"
      className={cn(
        'w-full text-[var(--ink-deep)]',
        !isDialog &&
          'vm-imperial-card mx-auto max-w-[540px] rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-4 sm:p-6 shadow-[var(--shadow-card)]',
      )}
    >
      {inlineNotice && (
        <div
          role="status"
          className="mb-3 rounded-lg bg-[var(--bg-recessed)] px-3 py-2 text-xs font-semibold text-[var(--ink-deep)]"
        >
          {inlineNotice}
        </div>
      )}

      {/* Clean Header (for onboarding / standalone) */}
      {!isDialog && (
        <div className="vm-profile-heading mb-4 border-b border-[var(--border-fine)] pb-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h1 id="step1-form-heading" className="font-display text-xl sm:text-2xl font-bold text-[var(--ink-deep)] mt-0">
                {title}
              </h1>
              {subtitle && (
                <p className="mt-1 text-xs text-[var(--ink-secondary)] leading-relaxed">{subtitle}</p>
              )}
            </div>
            {onCloseTray && (
              <button
                type="button"
                onClick={() => {
                  sacredAudio.playWoodblockTap();
                  onCloseTray();
                }}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)] px-3 text-xs font-medium text-[var(--ink-deep)] hover:border-[var(--border-strong)] cursor-pointer shrink-0"
              >
                <ArrowLeft size={14} aria-hidden="true" />
                <span>Quay lại lá số</span>
              </button>
            )}
          </div>

          {onToggleChartPreview && (
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                aria-pressed={showChartPreview}
                onClick={onToggleChartPreview}
                className="inline-flex min-h-[44px] items-center gap-1 rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)] px-2.5 text-xs font-medium text-[var(--ink-deep)] cursor-pointer"
              >
                <Compass size={14} aria-hidden="true" />
                <span>{showChartPreview ? 'Thu gọn biểu đồ 12 cung' : 'Xem trước biểu đồ 12 cung'}</span>
              </button>
            </div>
          )}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          form.handleSubmitStep(profile.hourCertaintyMode === 'EXACT_TIME' ? 3 : uncertainSubmitStep);
        }}
        className="vm-profile-form flex flex-col gap-3.5"
      >
        {/* ROW 1: Name & Gender */}
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_132px] gap-2.5">
          <div className="flex flex-col gap-1">
            <label htmlFor="vm-fullname" className="text-xs font-semibold text-[var(--ink-secondary)]">
              Họ và tên (hoặc tên gọi)
            </label>
            <input
              id="vm-fullname"
              type="text"
              placeholder="Họ và tên (tùy chọn)"
              value={profile.fullName}
              onChange={(e) =>
                onUpdateProfile(
                  form.hasBirthDate ? { fullName: e.target.value, id: 'custom' } : { fullName: e.target.value },
                )
              }
              className="min-h-[44px] w-full rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)]/75 px-3 text-sm text-[var(--ink-deep)] placeholder:text-[var(--ink-muted)] transition-colors focus:border-[var(--vermilion-anchor)] focus:bg-[var(--bg-elevated)] focus:ring-2 focus:ring-[var(--focus-ring-glow)] focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="vm-gender" className="text-xs font-semibold text-[var(--ink-secondary)]">
              Giới tính
            </label>
            <select
              id="vm-gender"
              value={profile.gender}
              onChange={(e) => {
                const gender = e.target.value === 'female' ? 'female' : 'male';
                onUpdateProfile(form.hasBirthDate ? { gender, id: 'custom' } : { gender });
              }}
              className="h-[44px] min-h-[44px] w-full rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)]/75 px-3 text-sm text-[var(--ink-deep)] transition-colors focus:border-[var(--vermilion-anchor)] focus:bg-[var(--bg-elevated)] focus:ring-2 focus:ring-[var(--focus-ring-glow)] focus:outline-none cursor-pointer"
            >
              <option value="male">Nam</option>
              <option value="female">Nữ</option>
            </select>
          </div>
        </div>

        {/* ROW 2: Solar / Lunar Date + Live Conversion & VN Calendar Notes */}
        <div className="vm-profile-group flex flex-col gap-2 pt-3 border-t border-[var(--border-fine)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-secondary)]">
              <Calendar size={14} aria-hidden="true" />
              <span>Ngày sinh</span>
            </span>

            <div className="flex flex-wrap items-center gap-1.5">
              <div
                role="group"
                aria-label="Chọn loại lịch nhập ngày sinh"
                className="inline-flex rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)] p-0.5"
              >
                <button
                  type="button"
                  aria-pressed={!form.isLunar}
                  onClick={() => form.handleCalendarSwitch('solar')}
                  className={cn(
                    'min-h-[44px] rounded-xs px-3 text-xs font-semibold transition-[border-color] cursor-pointer',
                    !form.isLunar
                      ? 'bg-[var(--bg-elevated)] text-[var(--ink-deep)] border border-[var(--border-strong)] shadow-xs'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-deep)] border border-transparent',
                  )}
                >
                  Dương lịch
                </button>
                <button
                  type="button"
                  aria-pressed={form.isLunar}
                  onClick={() => form.handleCalendarSwitch('lunar')}
                  className={cn(
                    'min-h-[44px] rounded-xs px-3 text-xs font-semibold transition-[border-color] cursor-pointer',
                    form.isLunar
                      ? 'bg-[var(--bg-elevated)] text-[var(--ink-deep)] border border-[var(--border-strong)] shadow-xs'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-deep)] border border-transparent',
                  )}
                >
                  Âm lịch
                </button>
              </div>

              {!form.isLunar && (
                <>
                  <input
                    ref={form.nativeDatePickerRef}
                    type="date"
                    min="1900-01-01"
                    max="2100-12-31"
                    tabIndex={-1}
                    aria-label="Chọn ngày tháng năm Dương lịch"
                    style={{ display: 'none' }}
                    value={
                      form.hasBirthDate
                        ? `${String(profile.year).padStart(4, '0')}-${pad2(profile.month)}-${pad2(profile.day)}`
                        : ''
                    }
                    onBlur={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                    onChange={(e) => {
                      e.currentTarget.style.display = 'none';
                      if (e.target.value) form.handleDatePaste(e.target.value);
                    }}
                  />
                  <button
                    type="button"
                    title="Mở bảng chọn ngày tháng năm Dương lịch"
                    onClick={() => {
                      sacredAudio.playWoodblockTap();
                      const el = form.nativeDatePickerRef.current as
                        | (HTMLInputElement & { showPicker?: () => void })
                        | null;
                      if (el?.showPicker) {
                        try {
                          el.style.display = 'block';
                          el.style.position = 'fixed';
                          el.style.width = '44px';
                          el.style.height = '44px';
                          el.style.opacity = '0';
                          el.style.pointerEvents = 'none';
                          el.showPicker();
                          return;
                        } catch {
                          el.style.display = 'none';
                        }
                      }
                      document.getElementById('vm-day')?.focus();
                    }}
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-sm border border-transparent bg-transparent px-2.5 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-fine)] hover:bg-[var(--bg-recessed)] hover:text-[var(--ink-deep)] cursor-pointer"
                  >
                    <Calendar size={13} aria-hidden="true" />
                    <span>Chọn nhanh trên lịch</span>
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="vm-date-grid grid grid-cols-3 gap-2">
            <div className="flex flex-col gap-1">
              <label htmlFor="vm-day" className="text-[11px] font-medium text-[var(--ink-muted)]">
                {form.isLunar ? 'Ngày ÂL' : 'Ngày DL'}
              </label>
              <input
                id="vm-day"
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                placeholder="Ngày"
                aria-invalid={Boolean(form.dateError)}
                aria-describedby={form.dateError ? 'vm-date-error' : undefined}
                value={form.dayDraft}
                onPaste={(e) => {
                  if (form.handleDatePaste(e.clipboardData.getData('text'))) e.preventDefault();
                }}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    form.handleDateArrowStep('day', 1);
                  } else if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    form.handleDateArrowStep('day', -1);
                  } else if (e.key === '/' || e.key === '-') {
                    e.preventDefault();
                    document.getElementById('vm-month')?.focus();
                  }
                }}
                onFocus={form.handleDateFocus}
                onChange={(e) => form.handleDayChange(e.target.value)}
                onBlur={() => form.handleDateBlur('day')}
                className="mono min-h-[44px] w-full rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)]/75 px-3 text-sm text-[var(--ink-deep)] placeholder:text-[var(--ink-muted)] transition-colors focus:border-[var(--vermilion-anchor)] focus:bg-[var(--bg-elevated)] focus:ring-2 focus:ring-[var(--focus-ring-glow)] focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="vm-month" className="text-[11px] font-medium text-[var(--ink-muted)]">
                {form.isLunar ? 'Tháng ÂL' : 'Tháng DL'}
              </label>
              <input
                id="vm-month"
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                placeholder="Tháng"
                aria-invalid={Boolean(form.dateError)}
                aria-describedby={form.dateError ? 'vm-date-error' : undefined}
                value={form.monthDraft}
                onPaste={(e) => {
                  if (form.handleDatePaste(e.clipboardData.getData('text'))) e.preventDefault();
                }}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    form.handleDateArrowStep('month', 1);
                  } else if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    form.handleDateArrowStep('month', -1);
                  } else if (e.key === '/' || e.key === '-') {
                    e.preventDefault();
                    document.getElementById('vm-year')?.focus();
                  }
                }}
                onFocus={form.handleDateFocus}
                onChange={(e) => form.handleMonthChange(e.target.value)}
                onBlur={() => form.handleDateBlur('month')}
                className="mono min-h-[44px] w-full rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)]/75 px-3 text-sm text-[var(--ink-deep)] placeholder:text-[var(--ink-muted)] transition-colors focus:border-[var(--vermilion-anchor)] focus:bg-[var(--bg-elevated)] focus:ring-2 focus:ring-[var(--focus-ring-glow)] focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="vm-year" className="text-[11px] font-medium text-[var(--ink-muted)]">
                {form.isLunar ? 'Năm ÂL' : 'Năm DL'}
              </label>
              <input
                id="vm-year"
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                placeholder="Năm"
                aria-invalid={Boolean(form.dateError)}
                aria-describedby={form.dateError ? 'vm-date-error' : undefined}
                value={form.yearDraft}
                onPaste={(e) => {
                  if (form.handleDatePaste(e.clipboardData.getData('text'))) e.preventDefault();
                }}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    form.handleDateArrowStep('year', 1);
                  } else if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    form.handleDateArrowStep('year', -1);
                  }
                }}
                onFocus={form.handleDateFocus}
                onChange={(e) => form.handleYearChange(e.target.value)}
                onBlur={() => form.handleDateBlur('year')}
                className="mono min-h-[44px] w-full rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)]/75 px-3 text-sm text-[var(--ink-deep)] placeholder:text-[var(--ink-muted)] transition-colors focus:border-[var(--vermilion-anchor)] focus:bg-[var(--bg-elevated)] focus:ring-2 focus:ring-[var(--focus-ring-glow)] focus:outline-none"
              />
            </div>
          </div>

          {form.isLunar && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-dashed border-[var(--border-fine)]">
              <div className="inline-flex items-center gap-1.5">
                <label
                  htmlFor="vm-lunar-leap"
                  className={cn(
                    'inline-flex min-h-[44px] items-center gap-2 text-xs font-semibold',
                    form.isLeapCheckboxEnabled ? 'text-[var(--ink-deep)] cursor-pointer' : 'text-[var(--ink-muted)] cursor-not-allowed',
                  )}
                >
                  <input
                    id="vm-lunar-leap"
                    type="checkbox"
                    style={{ width: '18px', height: '18px', accentColor: 'var(--ink-deep)' }}
                    checked={form.isLeapCheckboxEnabled && form.leapDraft}
                    disabled={!form.isLeapCheckboxEnabled}
                    onChange={(e) => form.handleLeapToggle(e.target.checked)}
                  />
                  <span>
                    Tháng Nhuận
                    {form.matchedLeapInfo
                      ? form.isLeapCheckboxEnabled
                        ? ` (Năm ${form.matchedLeapInfo.lunarYear} có nhuận tháng ${form.matchedLeapInfo.leapMonth})`
                        : form.matchedLeapInfo.leapMonth
                          ? ` (Năm ${form.matchedLeapInfo.lunarYear} chỉ nhuận tháng ${form.matchedLeapInfo.leapMonth})`
                          : ` (Năm ${form.matchedLeapInfo.lunarYear} không nhuận)`
                      : ''}
                  </span>
                </label>
                <TermHelpPopover term="Tháng nhuận Âm lịch">
                  Khoảng 2–3 năm Âm lịch có thêm một tháng lặp lại gọi là tháng nhuận. Chỉ tích ô này nếu bạn biết chắc mình sinh vào tháng nhuận thứ hai của năm đó.
                </TermHelpPopover>
              </div>

              {(form.isConvertingCalendar ||
                (form.hasBirthDate && form.isDateDraftComplete && !form.dateError)) && (
                <span className="inline-flex items-center rounded-xs border border-[var(--border-strong)] bg-[var(--bg-recessed)] px-2 py-1 text-xs font-medium text-[var(--ink-deep)]">
                  {form.isConvertingCalendar
                    ? 'Đang quy đổi Dương lịch...'
                    : `Quy đổi Dương lịch: ${pad2(profile.day)}/${pad2(profile.month)}/${profile.year}`}
                </span>
              )}
            </div>
          )}

          {/* Compact Live Lunar / Solar Term / Divergence Summary Strip */}
          {form.hasBirthDate &&
            form.isDateDraftComplete &&
            !form.dateError &&
            !form.isConvertingCalendar &&
            temporal && (
            <div className="rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)]/70 px-3 py-2 text-xs text-[var(--ink-secondary)] flex flex-col gap-1.5">
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <span>
                  ÂL: <strong className="text-[var(--ink-deep)]">{temporal.lunarActive.lunarDay}/{temporal.lunarActive.lunarMonth}{temporal.lunarActive.isLeapMonth ? ' nhuận' : ''}/{temporal.lunarActive.lunarYear}</strong> · Tiết{' '}
                  <strong className="text-[var(--ink-deep)]">{temporal.solarTerm.termNameVi}</strong>
                  {profile.hourCertaintyMode === 'EXACT_TIME' && (
                    <>
                      {' · '}
                      {(profile.timeMode ?? 'civil') === 'true-solar' ? (
                        <>
                          Mặt trời thật{' '}
                          <strong className="mono text-[var(--ink-deep)]">{temporal.trueSolarTime.formattedTime}</strong>
                          {' '}(giờ {temporal.trueSolarTime.shichenBranchVi})
                        </>
                      ) : (
                        <>
                          Giờ đồng hồ{' '}
                          <strong className="mono text-[var(--ink-deep)]">
                            {pad2(profile.hour)}:{pad2(profile.minute)}
                          </strong>
                          {temporal.civilTime ? ` (giờ ${temporal.civilTime.shichenBranchVi})` : ''}
                        </>
                      )}
                    </>
                  )}
                </span>
                <span className="rounded-xs border border-[var(--border-fine)] bg-[var(--bg-surface)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--ink-secondary)]">
                  {temporal.timezone.utcOffsetLabel}
                </span>
              </div>

              {(form.divergenceNote || form.hasVnCnDivergence || form.solarTermNote || form.festivalNote) && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {form.divergenceNote ? (
                    <button
                      ref={form.divergenceBtnRef}
                      type="button"
                      data-testid="vn-cn-divergence-tooltip-btn"
                      aria-expanded={form.openCalendarNote === 'divergence'}
                      aria-controls="vm-vn-cn-divergence-panel"
                      onClick={() => form.setOpenCalendarNote((cur) => (cur === 'divergence' ? null : 'divergence'))}
                      className="inline-flex min-h-[44px] items-center gap-1 rounded-xs border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 text-xs font-semibold text-[var(--ink-deep)] hover:bg-[var(--bg-recessed)] cursor-pointer"
                    >
                      <Info size={14} aria-hidden="true" />
                      <span>Khác giữa lịch VN &amp; TQ</span>
                    </button>
                  ) : form.hasVnCnDivergence ? (
                    <span className="inline-flex items-center rounded-xs border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2 py-0.5 text-[11px] font-semibold text-[var(--ink-deep)]">
                      Khác giữa lịch VN &amp; TQ
                    </span>
                  ) : null}

                  {form.solarTermNote && (
                    <button
                      ref={form.solarTermBtnRef}
                      type="button"
                      data-testid="solar-term-tooltip-btn"
                      aria-expanded={form.openCalendarNote === 'solarTerm'}
                      aria-controls="vm-solar-term-panel"
                      onClick={() => form.setOpenCalendarNote((cur) => (cur === 'solarTerm' ? null : 'solarTerm'))}
                      className="inline-flex min-h-[44px] items-center gap-1 rounded-xs border border-[var(--border-fine)] bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-[var(--ink-deep)] hover:border-[var(--border-strong)] cursor-pointer"
                    >
                      <Info size={14} aria-hidden="true" />
                      <span>Tiết {temporal.solarTerm.termNameVi} · Chi tiết</span>
                    </button>
                  )}

                  {form.festivalNote && (
                    <button
                      ref={form.festivalBtnRef}
                      type="button"
                      data-testid="lunar-festival-tooltip-btn"
                      aria-expanded={form.openCalendarNote === 'festival'}
                      aria-controls="vm-lunar-festival-panel"
                      onClick={() => form.setOpenCalendarNote((cur) => (cur === 'festival' ? null : 'festival'))}
                      className="inline-flex min-h-[44px] items-center gap-1 rounded-xs border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 text-xs font-semibold text-[var(--ink-deep)] hover:bg-[var(--bg-recessed)] cursor-pointer"
                    >
                      <Info size={14} aria-hidden="true" />
                      <span>Ngày lễ/tiết: {form.festivalNote.titleVi}</span>
                    </button>
                  )}
                </div>
              )}

              {(form.hasVnCnDivergence || showScholarlyXRay) && (
                <div className="mono text-[11px] text-[var(--ink-muted)]">
                  Lịch VN (UTC+7): {formatLunarShortVi(temporal.lunarVn)} · Lịch Bắc Kinh (UTC+8):{' '}
                  {formatLunarShortVi(temporal.lunarCn)}
                </div>
              )}

              {form.openCalendarNote === 'festival' && form.festivalNote && (
                <div
                  ref={form.calendarPanelRef}
                  id="vm-lunar-festival-panel"
                  role="region"
                  aria-label={`Chú giải ngày lễ hoặc tiết ${form.festivalNote.titleVi}`}
                  data-testid="lunar-festival-tooltip-panel"
                  className="rounded-sm border border-[var(--border-strong)] bg-[var(--bg-surface)] p-3 text-[var(--ink-deep)]"
                >
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <div>
                      <div className="text-sm font-bold text-[var(--ink-deep)]">{form.festivalNote.titleVi}</div>
                      <div className="text-xs font-semibold text-[var(--ink-deep)]">{form.festivalNote.subtitleVi}</div>
                    </div>
                    <button
                      type="button"
                      aria-label="Đóng chú giải ngày lễ Âm lịch"
                      onClick={() => {
                        form.setOpenCalendarNote(null);
                        form.festivalBtnRef.current?.focus();
                      }}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xs border border-[var(--border-strong)] bg-[var(--bg-recessed)] text-[var(--ink-deep)] cursor-pointer"
                    >
                      <X size={15} aria-hidden="true" />
                    </button>
                  </div>
                  <p className="m-0 text-xs text-[var(--ink-secondary)] leading-relaxed">{form.festivalNote.educationalNoteVi}</p>
                </div>
              )}

              {form.openCalendarNote === 'solarTerm' && form.solarTermNote && (
                <div
                  ref={form.calendarPanelRef}
                  id="vm-solar-term-panel"
                  role="region"
                  aria-label={`Chú giải Tiết ${form.solarTermNote.termNameVi}`}
                  data-testid="solar-term-tooltip-panel"
                  className="rounded-sm border border-[var(--border-strong)] bg-[var(--bg-surface)] p-3 text-[var(--ink-deep)]"
                >
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <div>
                      <div className="text-sm font-bold text-[var(--ink-deep)]">Tiết {form.solarTermNote.termNameVi}</div>
                      <div className="mono text-xs font-semibold text-[var(--ink-deep)]">
                        Kinh độ hoàng đạo {form.solarTermNote.longitudeDeg}° · {form.solarTermNote.seasonVi}
                      </div>
                    </div>
                    <button
                      type="button"
                      aria-label="Đóng chú giải tiết khí"
                      onClick={() => {
                        form.setOpenCalendarNote(null);
                        form.solarTermBtnRef.current?.focus();
                      }}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xs border border-[var(--border-strong)] bg-[var(--bg-recessed)] text-[var(--ink-deep)] cursor-pointer"
                    >
                      <X size={15} aria-hidden="true" />
                    </button>
                  </div>
                  <p className="m-0 text-xs text-[var(--ink-secondary)] leading-relaxed">{form.solarTermNote.educationalNoteVi}</p>
                </div>
              )}

              {form.openCalendarNote === 'divergence' && form.divergenceNote && (
                <div
                  ref={form.calendarPanelRef}
                  id="vm-vn-cn-divergence-panel"
                  role="region"
                  aria-label="Giải thích chênh lệch lịch Việt Nam và Bắc Kinh"
                  data-testid="vn-cn-divergence-tooltip-panel"
                  className="rounded-sm border border-[var(--border-strong)] bg-[var(--bg-surface)] p-3 text-[var(--ink-deep)]"
                >
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <div>
                      <div className="text-sm font-bold text-[var(--ink-deep)]">
                        Chênh lệch Âm lịch Việt Nam (UTC+7) &amp; Bắc Kinh (UTC+8)
                      </div>
                      <div className="mono text-xs font-semibold text-[var(--ink-deep)]">
                        Việt Nam (UTC+7): {formatLunarShortVi(temporal.lunarVn)} · Bắc Kinh (UTC+8):{' '}
                        {formatLunarShortVi(temporal.lunarCn)}
                      </div>
                    </div>
                    <button
                      type="button"
                      aria-label="Đóng chú giải chênh lệch lịch"
                      onClick={() => {
                        form.setOpenCalendarNote(null);
                        form.divergenceBtnRef.current?.focus();
                      }}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xs border border-[var(--border-strong)] bg-[var(--bg-recessed)] text-[var(--ink-deep)] cursor-pointer"
                    >
                      <X size={15} aria-hidden="true" />
                    </button>
                  </div>
                  <p className="m-0 text-xs text-[var(--ink-secondary)] leading-relaxed">{form.divergenceNote}</p>
                </div>
              )}
            </div>
          )}

          {form.dateError && (
            <div
              id="vm-date-error"
              role="alert"
              className="flex items-start gap-2 rounded-lg bg-[var(--bg-recessed)] px-3 py-2 text-xs font-semibold text-[var(--vermilion-ink)]"
            >
              <AlertTriangle size={15} aria-hidden="true" className="shrink-0 mt-0.5" />
              <span>{form.dateError}</span>
            </div>
          )}
        </div>

        {/* ROW 3: Birth Time & Certainty */}
        <div className="vm-profile-group flex flex-col gap-2 pt-3 border-t border-[var(--border-fine)]">
          <div className="vm-profile-certainty flex flex-col gap-2">
            <div className="vm-profile-field-label inline-flex items-center gap-1.5 self-start">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-secondary)]">
                <Clock size={14} aria-hidden="true" />
                <span>Bạn có nhớ giờ sinh không?</span>
              </span>
              <TermHelpPopover term="Khi chưa rõ giờ sinh">
                Lá số Tử Vi thay đổi theo từng khung 2 tiếng. Nếu không nhớ giờ, hãy chọn &ldquo;Khoảng buổi&rdquo; hoặc &ldquo;Chưa rõ giờ&rdquo; — hệ thống sẽ hỏi vài mốc cuộc đời để giúp bạn tìm lại khung giờ khớp nhất.
              </TermHelpPopover>
            </div>

            <div
              role="group"
              aria-label="Chọn mức độ nhớ giờ sinh"
              className="vm-certainty-tabs grid grid-cols-3 gap-1 rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)] p-1"
            >
              {CERTAINTY_MODES.map((mode) => {
                const active = profile.hourCertaintyMode === mode.id;
                const shortLabel =
                  mode.id === 'EXACT_TIME'
                    ? 'Chính xác'
                    : mode.id === 'TIME_WINDOW'
                      ? 'Khoảng buổi'
                      : 'Chưa rõ giờ';
                return (
                  <button
                    key={mode.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => form.handleCertaintyModeChange(mode.id)}
                    className={cn(
                      'min-h-[44px] rounded-xs px-1.5 sm:px-2.5 text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer text-center leading-tight',
                      active
                        ? 'bg-[var(--bg-elevated)] text-[var(--ink-deep)] border border-[var(--border-strong)] shadow-xs'
                        : 'text-[var(--ink-secondary)] hover:text-[var(--ink-deep)] border border-transparent',
                    )}
                  >
                    <span className="sr-only">{mode.label}</span>
                    <span aria-hidden="true" className="sm:hidden">{shortLabel}</span>
                    <span aria-hidden="true" className="hidden sm:inline">{mode.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {form.timeError && <p role="alert" id="vm-time-error" className="text-sm text-[var(--vermilion-ink)]">{form.timeError}</p>}
          {profile.hourCertaintyMode === 'EXACT_TIME' && (
            <div className="flex flex-col gap-2">
              <div className="grid grid-cols-2 sm:grid-cols-[84px_84px_1fr] gap-2">
              <div className="flex flex-col gap-1">
                <label htmlFor="vm-hour" className="text-[11px] font-medium text-[var(--ink-muted)]">
                  Giờ (0–23)
                </label>
                <input
                  id="vm-hour"
                  aria-invalid={Boolean(form.timeError)}
                  aria-describedby={form.timeError ? "vm-time-error" : undefined}
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  placeholder="0–23"
                  value={form.hourDraft}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                      e.preventDefault();
                      const step = e.key === 'ArrowUp' ? 1 : -1;
                      const cur = Number(form.hourDraft) || 0;
                      const next = (((cur + step) % 24) + 24) % 24;
                      sacredAudio.playBronzeDetent();
                      form.handleHourChange(String(next));
                    } else if (e.key === ':') {
                      e.preventDefault();
                      document.getElementById('vm-minute')?.focus();
                    }
                  }}
                  onChange={(e) => form.handleHourChange(e.target.value)}
                  onBlur={form.handleHourBlur}
                  className="mono min-h-[44px] w-full rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)]/75 px-3 text-sm text-[var(--ink-deep)] placeholder:text-[var(--ink-muted)] transition-colors focus:border-[var(--vermilion-anchor)] focus:bg-[var(--bg-elevated)] focus:ring-2 focus:ring-[var(--focus-ring-glow)] focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="vm-minute" className="text-[11px] font-medium text-[var(--ink-muted)]">
                  Phút (0–59)
                </label>
                <input
                  id="vm-minute"
                  aria-invalid={Boolean(form.timeError)}
                  aria-describedby={form.timeError ? "vm-time-error" : undefined}
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  placeholder="0–59"
                  value={form.minuteDraft}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                      e.preventDefault();
                      const step = e.key === 'ArrowUp' ? 5 : -5;
                      const cur = Number(form.minuteDraft) || 0;
                      const next = (((cur + step) % 60) + 60) % 60;
                      sacredAudio.playBronzeDetent();
                      form.handleMinuteChange(String(next));
                    }
                  }}
                  onChange={(e) => form.handleMinuteChange(e.target.value)}
                  onBlur={form.handleMinuteBlur}
                  className="mono min-h-[44px] w-full rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)]/75 px-3 text-sm text-[var(--ink-deep)] placeholder:text-[var(--ink-muted)] transition-colors focus:border-[var(--vermilion-anchor)] focus:bg-[var(--bg-elevated)] focus:ring-2 focus:ring-[var(--focus-ring-glow)] focus:outline-none"
                />
              </div>

              <div className="vm-profile-field-with-help col-span-2 sm:col-span-1 flex flex-col gap-1">
                <div className="vm-profile-field-label flex items-center gap-1.5">
                  <label htmlFor="vm-shichen-quick" className="text-[11px] font-medium text-[var(--ink-muted)]">
                    Chọn nhanh canh giờ
                  </label>
                  <TermHelpPopover term="12 canh giờ là gì?">
                    Tử Vi chia 24 tiếng thành 12 canh giờ, mỗi canh dài 2 tiếng (như giờ Tý 23h–1h, Sửu 1h–3h...). Nếu chỉ nhớ đại khái canh giờ mà không nhớ phút, bạn chọn nhanh ở đây.
                  </TermHelpPopover>
                </div>
                <select
                  id="vm-shichen-quick"
                  value={(() => {
                    if (form.hourDraft === '') return '';
                    const h = Number(form.hourDraft);
                    if (!Number.isInteger(h) || h < 0 || h > 23) return '';
                    return SHICHEN_QUICK_OPTIONS.find((opt) => opt.matchHours.includes(h))?.id ?? '';
                  })()}
                  onChange={(e) => {
                    const chosen = SHICHEN_QUICK_OPTIONS.find((o) => o.id === e.target.value);
                    if (!chosen) return;
                    sacredAudio.playBronzeDetent();
                    form.setHourDraft(String(chosen.repHour));
                    form.setMinuteDraft(String(chosen.repMinute));
                    onUpdateProfile({
                      hour: chosen.repHour,
                      minute: chosen.repMinute,
                      hasBirthTime: true,
                      hospitalVerifiedHour: false,
                      hourOrigin: 'entered',
                      lockedShichenBranch: null,
                      ...(form.hasBirthDate ? { id: 'custom' } : {}),
                    });
                  }}
                  className="h-[44px] min-h-[44px] w-full rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)]/75 px-2.5 text-xs text-[var(--ink-deep)] transition-colors focus:border-[var(--vermilion-anchor)] focus:bg-[var(--bg-elevated)] focus:ring-2 focus:ring-[var(--focus-ring-glow)] focus:outline-none cursor-pointer"
                >
                  <option value="">Chọn theo 12 canh giờ...</option>
                  {SHICHEN_QUICK_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)]/50 px-2.5 py-1.5 text-xs">
                <div className="inline-flex items-center gap-1.5">
                  <span className="text-[11px] font-medium text-[var(--ink-secondary)]">Chuẩn giờ lập lá số:</span>
                  <TermHelpPopover
                    term="Giờ đồng hồ và Giờ Mặt Trời thật"
                    testId="help-time-mode"
                    defaultTip="Đa số chỉ cần giữ Giờ đồng hồ (mặc định). Chỉ nên thử Giờ Mặt Trời thật nếu bạn sinh sát ranh giới đổi canh giờ (ví dụ 12:50–13:10) để đối chiếu."
                  >
                    Giờ đồng hồ là giờ ghi trên giấy khai sinh hoặc đồng hồ treo tường. Giờ Mặt Trời thật tính theo vị trí Mặt Trời mọc/lặn thực tế tại nơi bạn sinh (thường chênh 10–30 phút tùy kinh độ).
                  </TermHelpPopover>
                </div>
                <div role="group" aria-label="Chọn chuẩn giờ lập lá số" className="inline-flex min-w-0 max-w-full flex-wrap rounded-xs border border-[var(--border-fine)] bg-[var(--bg-surface)] p-0.5">
                  {([
                    { id: 'civil', label: 'Giờ đồng hồ (mặc định)' },
                    { id: 'true-solar', label: 'Giờ Mặt Trời thật' },
                  ] as const).map((opt) => {
                    const isActive = (profile.timeMode ?? 'civil') === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        data-testid={`time-mode-${opt.id}`}
                        aria-pressed={isActive}
                        onClick={() => {
                          sacredAudio.playWoodblockTap();
                          onUpdateProfile({ timeMode: opt.id as BirthTimeMode, lockedShichenBranch: null });
                        }}
                        className={cn(
                          'min-h-[44px] min-w-[44px] rounded-xs px-2.5 text-[11px] font-semibold transition-colors cursor-pointer',
                          isActive
                            ? 'bg-[var(--vermilion-anchor)] text-[var(--vermilion-cta-text)]'
                            : 'text-[var(--ink-secondary)] hover:text-[var(--ink-deep)]',
                        )}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {temporal?.civilTime?.isDivergentFromSolar && (
                <div
                  role="status"
                  data-testid="civil-solar-divergence-banner"
                  className="flex flex-wrap items-center justify-between gap-2 rounded-sm border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-2 text-xs text-[var(--ink-deep)]"
                >
                  <span className="leading-relaxed">
                    Giờ đồng hồ là <strong>giờ {temporal.civilTime.shichenBranchVi}</strong> ({pad2(profile.hour)}:{pad2(profile.minute)}), còn Giờ Mặt Trời thật tại nơi sinh là{' '}
                    <strong>giờ {temporal.trueSolarTime.shichenBranchVi}</strong> ({temporal.trueSolarTime.formattedTime}). Đang lập theo{' '}
                    <strong>{(profile.timeMode ?? 'civil') === 'true-solar' ? 'Giờ Mặt Trời thật' : 'Giờ Đồng Hồ'}</strong>.
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      sacredAudio.playWoodblockTap();
                      const nextMode: BirthTimeMode = (profile.timeMode ?? 'civil') === 'true-solar' ? 'civil' : 'true-solar';
                      onUpdateProfile({ timeMode: nextMode, lockedShichenBranch: null });
                    }}
                    className="inline-flex min-h-[36px] shrink-0 items-center rounded-xs border border-[var(--vermilion-anchor)] bg-[var(--bg-surface)] px-2.5 text-[11px] font-semibold text-[var(--vermilion-ink)] hover:bg-[var(--bg-recessed)] cursor-pointer"
                  >
                    {(profile.timeMode ?? 'civil') === 'true-solar'
                      ? `Đổi sang giờ ${temporal.civilTime.shichenBranchVi} (Đồng hồ)`
                      : `Thử giờ ${temporal.trueSolarTime.shichenBranchVi} (Mặt Trời thật)`}
                  </button>
                </div>
              )}
            </div>
          )}

          {profile.hourCertaintyMode === 'TIME_WINDOW' && (
            <div className="flex flex-col gap-2">
              <div role="group" aria-label="Chọn khoảng buổi sinh" className="flex flex-wrap gap-1.5">
                {TIME_WINDOW_CHIPS.map((chip) => {
                  const active = profile.birthTimeWindow === chip.id;
                  return (
                    <button
                      key={chip.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => form.handleSelectWindowChip(chip)}
                      className={cn(
                        'min-h-[44px] rounded-full border px-3 text-xs font-medium transition-colors cursor-pointer',
                        active
                          ? 'border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] text-[var(--vermilion-ink)] font-semibold'
                          : 'border-[var(--border-fine)] bg-[var(--bg-recessed)]/75 text-[var(--ink-secondary)] hover:border-[var(--border-strong)]',
                      )}
                    >
                      {chip.label} ({chip.range})
                    </button>
                  );
                })}
              </div>
              <p className="m-0 text-xs text-[var(--ink-muted)]">
                Khoảng giờ chưa xác định một lá số; bạn vẫn có thể đọc theo ngày sinh.
              </p>
            </div>
          )}

          {unknownHour && (
            <p className="m-0 text-xs text-[var(--ink-secondary)] leading-relaxed">
              Bạn vẫn có thể xem kết quả theo ngày sinh. Không cần đoán giờ.
            </p>
          )}
        </div>

        {/* ROW 4: Birthplace Autocomplete & Collapsible Advanced */}
        <div className="vm-profile-group flex flex-col gap-2 pt-3 border-t border-[var(--border-fine)]">
          <LocationAutocomplete
            label="Nơi sinh"
            labelHelp={
              <TermHelpPopover term="Nơi sinh">
                Dùng để xác định đúng múi giờ lịch sử Việt Nam và kinh độ tính Giờ Mặt Trời thật. Chọn tỉnh/thành phố nơi bạn chào đời.
              </TermHelpPopover>
            }
            helperTag={showScholarlyXRay ? 'WGS-84' : 'Tỉnh / Quận'}
            placeholder="Nhập tỉnh / thành phố"
            value={profile.birthLocation}
            onChange={(loc) => {
              const patch = form.hasBirthDate ? { birthLocation: loc, id: 'custom' } : { birthLocation: loc };
              onUpdateProfile(patch);
              if (form.isLunar && !form.dateError && form.isDateDraftComplete) {
                form.validateAndCommitLunar(
                  form.dayDraft,
                  form.monthDraft,
                  form.yearDraft,
                  form.leapDraft,
                  profile.calendarMode,
                  loc,
                );
              }
            }}
          />

          <div aria-label="Chọn nhanh thành phố lớn" className="vm-quick-city-row flex flex-wrap gap-1.5">
            {MAJOR_CITIES.map((city) => {
              const isActiveCity = profile.birthLocation.trim().toLowerCase() === city.toLowerCase();
              return (
                <button
                  key={city}
                  type="button"
                  onClick={() => {
                    const patch = form.hasBirthDate ? { birthLocation: city, id: 'custom' } : { birthLocation: city };
                    onUpdateProfile(patch);
                    if (form.isLunar && !form.dateError && form.isDateDraftComplete) {
                      form.validateAndCommitLunar(
                        form.dayDraft,
                        form.monthDraft,
                        form.yearDraft,
                        form.leapDraft,
                        profile.calendarMode,
                        city,
                      );
                    }
                  }}
                  className={cn(
                    'min-h-[44px] rounded-full border px-3.5 text-xs font-medium transition-colors cursor-pointer',
                    isActiveCity
                      ? 'border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] text-[var(--vermilion-ink)] font-semibold'
                      : 'border-[var(--border-fine)] bg-[var(--bg-recessed)]/75 text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-deep)]',
                  )}
                >
                  {city === 'TP. Hồ Chí Minh' ? 'TP.HCM' : city}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            aria-expanded={form.showAdvanced}
            aria-controls="step1-advanced-fields"
            onClick={() => form.setShowAdvanced((open) => !open)}
            className="inline-flex min-h-[44px] w-full items-center justify-between gap-2 rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)]/60 px-3 py-2 text-left text-xs font-medium text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-deep)] cursor-pointer"
          >
            <span>Tùy chọn nâng cao (nơi ở hiện nay, âm lịch, nghề nghiệp)</span>
            <ChevronDown
              size={15}
              aria-hidden="true"
              className={cn('shrink-0 transition-transform', form.showAdvanced && 'rotate-180')}
            />
          </button>

          {form.showAdvanced && (
            <div id="step1-advanced-fields" className="flex flex-col gap-3 rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)]/40 p-3">
              <LocationAutocomplete
                label="Nơi ở / làm việc hiện nay (tùy chọn)"
                labelHelp={
                  <TermHelpPopover term="Nơi ở hiện nay">
                    Tùy chọn giúp phần luận giải tham khảo thêm bối cảnh nơi bạn đang sống. Nếu trùng nơi sinh thì cứ bỏ trống.
                  </TermHelpPopover>
                }
                helperTag="nếu khác nơi sinh"
                placeholder="Bỏ trống nếu trùng nơi sinh"
                value={profile.currentLocation}
                allowEmpty={true}
                onChange={(dest) =>
                  onUpdateProfile(
                    form.hasBirthDate ? { currentLocation: dest, id: 'custom' } : { currentLocation: dest },
                  )
                }
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="flex min-w-0 flex-col justify-end gap-1">
                  <div className="flex items-center gap-1.5">
                    <label htmlFor="vm-cal-mode" className="text-[11px] font-medium text-[var(--ink-muted)]">
                      Lịch Âm áp dụng
                    </label>
                    <TermHelpPopover term="Lịch Âm áp dụng">
                      Việt Nam (UTC+7) và Trung Quốc (UTC+8) chênh 1 múi giờ nên đôi khi lệch 1 ngày Âm lịch. Đa số chỉ cần giữ Lịch Việt Nam (mặc định).
                    </TermHelpPopover>
                  </div>
                  <select
                    id="vm-cal-mode"
                    value={profile.calendarMode}
                    onChange={(e) => {
                      const nextMode = e.target.value as CalendarMode;
                      onUpdateProfile({ calendarMode: nextMode });
                      if (form.isLunar && !form.dateError && form.isDateDraftComplete) {
                        form.validateAndCommitLunar(
                          form.dayDraft,
                          form.monthDraft,
                          form.yearDraft,
                          form.leapDraft,
                          nextMode,
                          profile.birthLocation,
                        );
                      }
                    }}
                    className="h-[44px] min-h-[44px] w-full min-w-0 rounded-sm border border-[var(--border-fine)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--ink-deep)]"
                  >
                    <option value="VN_HISTORICAL">
                      {showScholarlyXRay ? 'Lịch sử VN (QĐ 121-CP)' : 'Lịch Việt Nam (mặc định)'}
                    </option>
                    <option value="VN_UTC7">Việt Nam (UTC+7)</option>
                    <option value="CN_UTC8">Bắc Kinh (UTC+8)</option>
                  </select>
                </div>

                <div className="flex min-w-0 flex-col justify-end gap-1">
                  <div className="flex items-center gap-1.5">
                    <label htmlFor="vm-leap-policy" className="text-[11px] font-medium text-[var(--ink-muted)]">
                      Cách tính tháng nhuận
                    </label>
                    <TermHelpPopover term="Cách tính tháng nhuận">
                      Các phái có 3 cách xử lý người sinh tháng nhuận: giữ nguyên, tách trước/sau rằm hoặc tính sang tháng sau. Không ảnh hưởng nếu bạn không sinh tháng nhuận.
                    </TermHelpPopover>
                  </div>
                  <select
                    id="vm-leap-policy"
                    value={profile.leapMonthPolicy}
                    onChange={(e) => onUpdateProfile({ leapMonthPolicy: e.target.value as LeapMonthPolicy })}
                    className="h-[44px] min-h-[44px] w-full min-w-0 rounded-sm border border-[var(--border-fine)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--ink-deep)]"
                  >
                    <option value="keep">Giữ nguyên tháng nhuận</option>
                    <option value="split-15">Tách nửa tháng (trước/sau rằm)</option>
                    <option value="next-month">Tính sang tháng kế tiếp</option>
                  </select>
                </div>

                <div className="flex min-w-0 flex-col justify-end gap-1">
                  <div className="flex items-center gap-1.5">
                    <label htmlFor="vm-late-zi-policy" className="text-[11px] font-medium text-[var(--ink-secondary)]">
                      Giờ Tý muộn (23:00–23:59)
                    </label>
                    <TermHelpPopover term="Giờ Tý muộn (23:00–23:59)">
                      Canh giờ Tý kéo dài từ 23:00 đến 00:59. Phần lớn các phái Tử Vi tính khoảng 23:00–23:59 (Tý muộn) sang ngày hôm sau; một số phái cổ giữ nguyên trong ngày hiện tại. Không ảnh hưởng nếu bạn không sinh vào khung giờ này.
                    </TermHelpPopover>
                  </div>
                  <select
                    id="vm-late-zi-policy"
                    value={profile.lateZiPolicy ?? 'next-day'}
                    onChange={(e) => {
                      const lateZiPolicy: LateZiPolicy =
                        e.target.value === 'current-day' ? 'current-day' : 'next-day';
                      onUpdateProfile({ lateZiPolicy });
                    }}
                    className="h-[44px] min-h-[44px] w-full min-w-0 rounded-sm border border-[var(--border-fine)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--ink-deep)] transition-colors focus:border-[var(--vermilion-anchor)] focus:bg-[var(--bg-elevated)] focus:ring-2 focus:ring-[var(--focus-ring-glow)] focus:outline-none cursor-pointer"
                  >
                    <option value="next-day">Sang ngày hôm sau — mặc định</option>
                    <option value="current-day">Giữ trong ngày hiện tại</option>
                  </select>
                </div>

                <div className="flex min-w-0 flex-col justify-end gap-1">
                  <label htmlFor="vm-career-cat" className="text-[11px] font-medium text-[var(--ink-muted)]">
                    Lĩnh vực công việc
                  </label>
                  <select
                    id="vm-career-cat"
                    value={profile.careerCategory}
                    onChange={(e) => onUpdateProfile({ careerCategory: e.target.value })}
                    className="h-[44px] min-h-[44px] w-full min-w-0 rounded-sm border border-[var(--border-fine)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--ink-deep)]"
                  >
                    <option value="">Chưa chọn</option>
                    <option value="engineering_tech">Kỹ thuật · Công nghệ</option>
                    <option value="finance_business">Tài chính · Kinh doanh</option>
                    <option value="medicine_research">Y dược · Nghiên cứu</option>
                    <option value="law_governance">Quản trị · Pháp chế</option>
                    <option value="arts_education">Giáo dục · Sáng tạo</option>
                  </select>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Action Footer */}
        <div className="flex flex-col gap-2 pt-2 border-t border-[var(--border-fine)]">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            {profile.hourCertaintyMode === 'EXACT_TIME' ? (
              <>
                <button
                  type="button"
                  disabled={Boolean(form.dateError)}
                  onPointerDown={() => form.startSealHold(3)}
                  onPointerUp={form.cancelSealHold}
                  onPointerLeave={form.cancelSealHold}
                  onPointerCancel={form.cancelSealHold}
                  onClick={() => form.handleSealButtonClick(3)}
                  className="relative overflow-hidden inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-lg border border-[var(--vermilion-anchor)] bg-[var(--vermilion-anchor)] px-4 text-sm font-semibold text-[var(--vermilion-cta-text)] whitespace-nowrap transition-colors hover:bg-[var(--vermilion-hover)] disabled:opacity-50 cursor-pointer"
                >
                  <span
                    className="vm-seal-hold-fill"
                    style={{ transform: `scaleX(${form.sealHoldPct})` }}
                    aria-hidden="true"
                  />
                  <Stamp size={16} aria-hidden="true" className="relative z-10 shrink-0" />
                  <span className="relative z-10 whitespace-nowrap">Lập lá số</span>
                  <ArrowRight size={16} aria-hidden="true" className="relative z-10 shrink-0" />
                </button>
              </>
            ) : (
              <>
              <button
                type="button"
                disabled={Boolean(form.dateError)}
                onPointerDown={() => form.startSealHold(uncertainSubmitStep)}
                onPointerUp={form.cancelSealHold}
                onPointerLeave={form.cancelSealHold}
                onPointerCancel={form.cancelSealHold}
                onClick={() => form.handleSealButtonClick(uncertainSubmitStep)}
                className="relative overflow-hidden inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg border border-[var(--vermilion-anchor)] bg-[var(--vermilion-anchor)] px-4 text-sm font-semibold text-[var(--vermilion-cta-text)] whitespace-nowrap transition-colors hover:bg-[var(--vermilion-hover)] disabled:opacity-50 cursor-pointer"
              >
                <span
                  className="vm-seal-hold-fill"
                  style={{ transform: `scaleX(${form.sealHoldPct})` }}
                  aria-hidden="true"
                />
                <Stamp size={16} aria-hidden="true" className="relative z-10 shrink-0" />
                <span className="relative z-10 whitespace-nowrap">Xem kết quả theo ngày sinh</span>
                <ArrowRight size={16} aria-hidden="true" className="relative z-10 shrink-0" />
              </button>
              </>
            )}
          </div>
        </div>
      </form>
    </section>
  );
}
