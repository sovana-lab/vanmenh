import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  ChevronDown,
  Clock,
  Compass,
  Info,
  Sparkles,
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
import { DEMO_PRESETS, type BirthProfileState } from '../../lib/urlState';
import type { CalendarMode, LeapMonthPolicy, WebTemporalViewModel } from '../../types/viewModels';
import { LocationAutocomplete } from '../LocationAutocomplete';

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
  onSelectPreset: (presetProfile: BirthProfileState) => void;
  onResetBlank?: () => void;
  onProceedStep2: () => void;
  onSkipToStep3: () => void;
  onTryDemo?: () => void;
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
  onSelectPreset,
  onResetBlank,
  onProceedStep2,
  onSkipToStep3,
  onTryDemo,
}: BirthProfileFormProps) {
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
          'mx-auto max-w-[540px] rounded-md border border-[var(--border-fine)] bg-[var(--bg-surface)] p-4 sm:p-6 shadow-[var(--shadow-card)]',
      )}
    >
      {inlineNotice && (
        <div
          role="status"
          className="mb-3 rounded-sm border border-[var(--astral-gold-border)] bg-[var(--astral-gold-soft)] px-3 py-2 text-xs font-semibold text-[var(--astral-gold-ink)]"
        >
          {inlineNotice}
        </div>
      )}

      {/* Header & Quick Presets (for onboarding / standalone) */}
      {!isDialog && (
        <div className="mb-4 border-b border-[var(--border-fine)] pb-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[11px] font-semibold tracking-wider uppercase text-[var(--astral-gold-ink)]">
                Lập Lá Số Cá Nhân · 100% Riêng Tư
              </div>
              <h1 id="step1-form-heading" className="font-display text-xl sm:text-2xl font-bold text-[var(--ink-deep)] mt-0.5">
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

          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-medium text-[var(--ink-muted)] mr-1">Dùng lá số mẫu:</span>
            {DEMO_PRESETS.map((preset) => {
              const isActive = profile.id === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  title={preset.description}
                  onClick={() => onSelectPreset(preset.profile)}
                  className={cn(
                    'inline-flex min-h-[44px] items-center rounded-sm border px-2.5 text-xs font-medium transition-colors cursor-pointer',
                    isActive
                      ? 'border-[var(--border-strong)] bg-[var(--ink-deep)] text-[var(--bg-surface)]'
                      : 'border-[var(--border-fine)] bg-[var(--bg-recessed)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-deep)]',
                  )}
                >
                  {preset.title}
                </button>
              );
            })}
            {form.isPresetActive && onResetBlank && (
              <button
                type="button"
                onClick={onResetBlank}
                className="inline-flex min-h-[44px] items-center rounded-sm border border-[var(--border-fine)] bg-transparent px-2.5 text-xs font-medium text-[var(--ink-secondary)] hover:border-[var(--border-strong)] cursor-pointer"
              >
                Xóa mẫu (nhập mới)
              </button>
            )}
            {onToggleChartPreview && (
              <button
                type="button"
                aria-pressed={showChartPreview}
                onClick={onToggleChartPreview}
                className="inline-flex min-h-[44px] items-center gap-1 rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)] px-2.5 text-xs font-medium text-[var(--ink-deep)] cursor-pointer"
              >
                <Compass size={14} aria-hidden="true" />
                <span>{showChartPreview ? 'Thu gọn biểu đồ 12 cung' : 'Xem trước biểu đồ 12 cung'}</span>
              </button>
            )}
          </div>
        </div>
      )}

      <form onSubmit={(e) => e.preventDefault()} className="flex flex-col gap-3.5">
        {/* ROW 1: Name & Gender */}
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_132px] gap-2.5">
          <div className="flex flex-col gap-1">
            <label htmlFor="vm-fullname" className="text-xs font-semibold text-[var(--ink-secondary)]">
              Họ và tên (hoặc tên gọi)
            </label>
            <input
              id="vm-fullname"
              type="text"
              placeholder="Nhập họ tên (tùy chọn)"
              value={profile.fullName}
              onChange={(e) =>
                onUpdateProfile(
                  form.hasBirthDate ? { fullName: e.target.value, id: 'custom' } : { fullName: e.target.value },
                )
              }
              className="min-h-[44px] w-full rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)] px-3 text-sm text-[var(--ink-deep)] placeholder:text-[var(--ink-muted)] focus:border-[var(--astral-gold)] focus:outline-none"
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
              className="min-h-[44px] w-full rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)] px-3 text-sm text-[var(--ink-deep)] focus:border-[var(--astral-gold)] focus:outline-none cursor-pointer"
            >
              <option value="male">Nam</option>
              <option value="female">Nữ</option>
            </select>
          </div>
        </div>

        {/* ROW 2: Solar / Lunar Date + Live Conversion & VN Calendar Notes */}
        <div className="flex flex-col gap-2 pt-3 border-t border-[var(--border-fine)]">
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
                    'min-h-[44px] rounded-xs px-3 text-xs font-semibold transition-colors cursor-pointer',
                    !form.isLunar
                      ? 'bg-[var(--bg-surface)] text-[var(--ink-deep)] border border-[var(--border-strong)]'
                      : 'text-[var(--ink-muted)] hover:text-[var(--ink-deep)] border border-transparent',
                  )}
                >
                  Dương lịch
                </button>
                <button
                  type="button"
                  aria-pressed={form.isLunar}
                  onClick={() => form.handleCalendarSwitch('lunar')}
                  className={cn(
                    'min-h-[44px] rounded-xs px-3 text-xs font-semibold transition-colors cursor-pointer',
                    form.isLunar
                      ? 'bg-[var(--bg-surface)] text-[var(--ink-deep)] border border-[var(--border-strong)]'
                      : 'text-[var(--ink-muted)] hover:text-[var(--ink-deep)] border border-transparent',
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
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)] px-2.5 text-xs font-medium text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-deep)] cursor-pointer"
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
                placeholder="VD: 31"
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
                onChange={(e) => form.handleDayChange(e.target.value)}
                onBlur={() => form.handleDateBlur('day')}
                className="mono min-h-[44px] w-full rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)] px-3 text-sm text-[var(--ink-deep)] placeholder:text-[var(--ink-muted)] focus:border-[var(--astral-gold)] focus:outline-none"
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
                placeholder="VD: 08"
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
                onChange={(e) => form.handleMonthChange(e.target.value)}
                onBlur={() => form.handleDateBlur('month')}
                className="mono min-h-[44px] w-full rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)] px-3 text-sm text-[var(--ink-deep)] placeholder:text-[var(--ink-muted)] focus:border-[var(--astral-gold)] focus:outline-none"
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
                placeholder="VD: 2006"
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
                onChange={(e) => form.handleYearChange(e.target.value)}
                onBlur={() => form.handleDateBlur('year')}
                className="mono min-h-[44px] w-full rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)] px-3 text-sm text-[var(--ink-deep)] placeholder:text-[var(--ink-muted)] focus:border-[var(--astral-gold)] focus:outline-none"
              />
            </div>
          </div>

          {form.isLunar && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-dashed border-[var(--border-fine)]">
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
                  style={{ width: '18px', height: '18px', accentColor: 'var(--vermilion-anchor)' }}
                  checked={form.isLeapCheckboxEnabled && form.leapDraft}
                  disabled={!form.isLeapCheckboxEnabled}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    form.setLeapDraft(checked);
                    form.validateAndCommitLunar(form.dayDraft, form.monthDraft, form.yearDraft, checked);
                  }}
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

              <span className="inline-flex items-center rounded-xs border border-[var(--border-strong)] bg-[var(--bg-recessed)] px-2 py-1 text-xs font-medium text-[var(--ink-deep)]">
                Quy đổi Dương lịch: {pad2(profile.day)}/{pad2(profile.month)}/{profile.year}
              </span>
            </div>
          )}

          {/* Compact Live Lunar / Solar Term / Divergence Summary Strip */}
          {form.hasBirthDate && temporal && (
            <div className="rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)]/70 px-3 py-2 text-xs text-[var(--ink-secondary)] flex flex-col gap-1.5">
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <span>
                  ÂL: <strong className="text-[var(--ink-deep)]">{temporal.lunarActive.lunarDay}/{temporal.lunarActive.lunarMonth}{temporal.lunarActive.isLeapMonth ? ' nhuận' : ''}/{temporal.lunarActive.lunarYear}</strong> · Tiết{' '}
                  <strong className="text-[var(--ink-deep)]">{temporal.solarTerm.termNameVi}</strong>
                  {profile.hourCertaintyMode === 'EXACT_TIME' && (
                    <>
                      {' · '}Mặt trời thật{' '}
                      <strong className="mono text-[var(--vermilion-ink)]">{temporal.trueSolarTime.formattedTime}</strong>
                    </>
                  )}
                </span>
                <span className="rounded-xs border border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--vermilion-ink)]">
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
                      className="inline-flex min-h-[44px] items-center gap-1 rounded-xs border border-[var(--astral-gold-border)] bg-[var(--astral-gold-soft)] px-2.5 text-xs font-semibold text-[var(--astral-gold-ink)] cursor-pointer"
                    >
                      <Info size={14} aria-hidden="true" />
                      <span>Khác giữa lịch VN &amp; TQ</span>
                    </button>
                  ) : form.hasVnCnDivergence ? (
                    <span className="inline-flex items-center rounded-xs border border-[var(--astral-gold-border)] bg-[var(--astral-gold-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--astral-gold-ink)]">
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
                      className="inline-flex min-h-[44px] items-center gap-1 rounded-xs border border-[var(--border-fine)] bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-[var(--ink-deep)] cursor-pointer"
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
                      className="inline-flex min-h-[44px] items-center gap-1 rounded-xs border border-[var(--astral-gold-border)] bg-[var(--astral-gold-soft)] px-2.5 text-xs font-semibold text-[var(--astral-gold-ink)] cursor-pointer"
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
                      <div className="text-sm font-bold text-[var(--astral-gold-ink)]">{form.festivalNote.titleVi}</div>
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
                      <div className="text-sm font-bold text-[var(--astral-gold-ink)]">Tiết {form.solarTermNote.termNameVi}</div>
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
                      <div className="text-sm font-bold text-[var(--astral-gold-ink)]">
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
              className="flex items-start gap-2 rounded-sm border border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] px-3 py-2 text-xs font-semibold text-[var(--vermilion-ink)]"
            >
              <AlertTriangle size={15} aria-hidden="true" className="shrink-0 mt-0.5" />
              <span>{form.dateError}</span>
            </div>
          )}
        </div>

        {/* ROW 3: Birth Time & Certainty */}
        <div className="flex flex-col gap-2 pt-3 border-t border-[var(--border-fine)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-secondary)]">
              <Clock size={14} aria-hidden="true" />
              <span>Bạn có nhớ giờ sinh không?</span>
            </span>
          </div>

          <div
            role="group"
            aria-label="Chọn mức độ nhớ giờ sinh"
            className="vm-certainty-tabs grid grid-cols-1 sm:grid-cols-3 gap-1 rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)] p-1"
          >
            {CERTAINTY_MODES.map((mode) => {
              const active = profile.hourCertaintyMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => form.handleCertaintyModeChange(mode.id)}
                  className={cn(
                    'min-h-[44px] rounded-xs px-2.5 text-xs font-semibold transition-colors cursor-pointer text-center',
                    active
                      ? 'bg-[var(--bg-surface)] text-[var(--ink-deep)] border border-[var(--border-strong)]'
                      : 'text-[var(--ink-muted)] hover:text-[var(--ink-deep)] border border-transparent',
                  )}
                >
                  {mode.label}
                </button>
              );
            })}
          </div>

          {profile.hourCertaintyMode === 'EXACT_TIME' && (
            <div className="grid grid-cols-2 sm:grid-cols-[84px_84px_1fr] gap-2">
              <div className="flex flex-col gap-1">
                <label htmlFor="vm-hour" className="text-[11px] font-medium text-[var(--ink-muted)]">
                  Giờ (0–23)
                </label>
                <input
                  id="vm-hour"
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
                  className="mono min-h-[44px] w-full rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)] px-3 text-sm text-[var(--ink-deep)] focus:border-[var(--astral-gold)] focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="vm-minute" className="text-[11px] font-medium text-[var(--ink-muted)]">
                  Phút (0–59)
                </label>
                <input
                  id="vm-minute"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  placeholder="00"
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
                  className="mono min-h-[44px] w-full rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)] px-3 text-sm text-[var(--ink-deep)] focus:border-[var(--astral-gold)] focus:outline-none"
                />
              </div>

              <div className="col-span-2 sm:col-span-1 flex flex-col gap-1">
                <label htmlFor="vm-shichen-quick" className="text-[11px] font-medium text-[var(--ink-muted)]">
                  Chọn nhanh canh giờ
                </label>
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
                      lockedShichenBranch: null,
                      ...(form.hasBirthDate ? { id: 'custom' } : {}),
                    });
                  }}
                  className="min-h-[44px] w-full rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)] px-2.5 text-xs text-[var(--ink-deep)] focus:border-[var(--astral-gold)] focus:outline-none cursor-pointer"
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
                        'min-h-[44px] rounded-sm border px-3 text-xs font-medium transition-colors cursor-pointer',
                        active
                          ? 'border-[var(--border-strong)] bg-[var(--ink-deep)] text-[var(--bg-surface)]'
                          : 'border-[var(--border-fine)] bg-[var(--bg-recessed)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]',
                      )}
                    >
                      {chip.label} ({chip.range})
                    </button>
                  );
                })}
              </div>
              <p className="m-0 text-xs text-[var(--ink-muted)]">
                Không cần đoán từng phút: Bước 2 sẽ hỏi vài câu đơn giản để chọn khung giờ sát nhất.
              </p>
            </div>
          )}

          {profile.hourCertaintyMode === 'UNKNOWN' && (
            <p className="m-0 text-xs text-[var(--ink-secondary)] leading-relaxed">
              Không cần đoán giờ: Bước 2 sẽ giúp bạn tìm lại khung giờ sinh phù hợp qua các mốc cuộc đời.
            </p>
          )}
        </div>

        {/* ROW 4: Birthplace Autocomplete & Collapsible Advanced */}
        <div className="flex flex-col gap-2 pt-3 border-t border-[var(--border-fine)]">
          <LocationAutocomplete
            label="Nơi sinh"
            helperTag={showScholarlyXRay ? 'WGS-84' : 'Tỉnh / Quận'}
            placeholder="Ví dụ: Hà Nội, Sài Gòn, Đà Nẵng..."
            value={profile.birthLocation}
            onChange={(loc) => {
              const patch = form.hasBirthDate ? { birthLocation: loc, id: 'custom' } : { birthLocation: loc };
              if (form.isLunar && !form.dateError) {
                onUpdateProfile(patch);
                form.validateAndCommitLunar(
                  form.dayDraft,
                  form.monthDraft,
                  form.yearDraft,
                  form.leapDraft,
                  profile.calendarMode,
                  loc,
                );
              } else {
                onUpdateProfile(patch);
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
                  }}
                  className={cn(
                    'min-h-[44px] rounded-sm border px-2.5 text-xs font-medium transition-colors cursor-pointer',
                    isActiveCity
                      ? 'border-[var(--astral-gold-border)] bg-[var(--astral-gold-soft)] text-[var(--astral-gold-ink)]'
                      : 'border-[var(--border-fine)] bg-[var(--bg-recessed)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]',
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
            className="inline-flex min-h-[44px] w-full items-center justify-between rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)]/60 px-3 text-xs font-medium text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-deep)] cursor-pointer"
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
                helperTag="nếu khác nơi sinh"
                placeholder="Bỏ trống nếu sống tại nơi sinh..."
                value={profile.currentLocation}
                allowEmpty={true}
                onChange={(dest) =>
                  onUpdateProfile(
                    form.hasBirthDate ? { currentLocation: dest, id: 'custom' } : { currentLocation: dest },
                  )
                }
              />

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div className="flex flex-col gap-1">
                  <label htmlFor="vm-cal-mode" className="text-[11px] font-medium text-[var(--ink-muted)]">
                    Lịch Âm áp dụng
                  </label>
                  <select
                    id="vm-cal-mode"
                    value={profile.calendarMode}
                    onChange={(e) => {
                      const nextMode = e.target.value as CalendarMode;
                      onUpdateProfile({ calendarMode: nextMode });
                      if (form.isLunar && !form.dateError) {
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
                    className="min-h-[44px] w-full rounded-sm border border-[var(--border-fine)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--ink-deep)]"
                  >
                    <option value="VN_HISTORICAL">
                      {showScholarlyXRay ? 'Lịch sử VN (QĐ 121-CP)' : 'Lịch Việt Nam (mặc định)'}
                    </option>
                    <option value="VN_UTC7">Việt Nam (UTC+7)</option>
                    <option value="CN_UTC8">Bắc Kinh (UTC+8)</option>
                  </select>
                </div>

                <div className="flex flex-col gap-1">
                  <label htmlFor="vm-leap-policy" className="text-[11px] font-medium text-[var(--ink-muted)]">
                    Cách tính tháng nhuận
                  </label>
                  <select
                    id="vm-leap-policy"
                    value={profile.leapMonthPolicy}
                    onChange={(e) => onUpdateProfile({ leapMonthPolicy: e.target.value as LeapMonthPolicy })}
                    className="min-h-[44px] w-full rounded-sm border border-[var(--border-fine)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--ink-deep)]"
                  >
                    <option value="keep">Giữ nguyên tháng nhuận</option>
                    <option value="split-15">Tách nửa tháng (trước/sau rằm)</option>
                    <option value="next-month">Tính sang tháng kế tiếp</option>
                  </select>
                </div>

                <div className="flex flex-col gap-1">
                  <label htmlFor="vm-career-cat" className="text-[11px] font-medium text-[var(--ink-muted)]">
                    Lĩnh vực công việc
                  </label>
                  <select
                    id="vm-career-cat"
                    value={profile.careerCategory}
                    onChange={(e) => onUpdateProfile({ careerCategory: e.target.value })}
                    className="min-h-[44px] w-full rounded-sm border border-[var(--border-fine)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--ink-deep)]"
                  >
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
          <div className="flex flex-wrap items-center gap-2">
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
                  className="relative overflow-hidden inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-sm border border-[var(--vermilion-anchor)] bg-[var(--vermilion-anchor)] px-4 text-sm font-semibold text-[var(--vermilion-cta-text)] hover:bg-[var(--vermilion-hover)] disabled:opacity-50 cursor-pointer"
                >
                  <span
                    className="vm-seal-hold-fill"
                    style={{ transform: `scaleX(${form.sealHoldPct})` }}
                    aria-hidden="true"
                  />
                  <Stamp size={16} aria-hidden="true" className="relative z-10" />
                  <span className="relative z-10">Xem lá số &amp; luận giải ngay</span>
                  <ArrowRight size={16} aria-hidden="true" className="relative z-10" />
                </button>
                <button
                  type="button"
                  disabled={Boolean(form.dateError)}
                  onClick={() => {
                    sacredAudio.playWoodblockTap();
                    form.handleSubmitStep(2);
                  }}
                  className="inline-flex min-h-[46px] items-center justify-center rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)] px-3 text-xs font-medium text-[var(--ink-deep)] hover:border-[var(--border-strong)] disabled:opacity-50 cursor-pointer"
                >
                  Chưa chắc giờ sinh? Kiểm tra lại
                </button>
              </>
            ) : (
              <button
                type="button"
                disabled={Boolean(form.dateError)}
                onPointerDown={() => form.startSealHold(2)}
                onPointerUp={form.cancelSealHold}
                onPointerLeave={form.cancelSealHold}
                onPointerCancel={form.cancelSealHold}
                onClick={() => form.handleSealButtonClick(2)}
                className="relative overflow-hidden inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-sm border border-[var(--vermilion-anchor)] bg-[var(--vermilion-anchor)] px-4 text-sm font-semibold text-[var(--vermilion-cta-text)] hover:bg-[var(--vermilion-hover)] disabled:opacity-50 cursor-pointer"
              >
                <span
                  className="vm-seal-hold-fill"
                  style={{ transform: `scaleX(${form.sealHoldPct})` }}
                  aria-hidden="true"
                />
                <Stamp size={16} aria-hidden="true" className="relative z-10" />
                <span className="relative z-10">Tìm giờ sinh phù hợp</span>
                <ArrowRight size={16} aria-hidden="true" className="relative z-10" />
              </button>
            )}
          </div>

          {!isDialog && onTryDemo && (
            <button
              type="button"
              data-testid="try-demo-chart-btn"
              onClick={() => {
                sacredAudio.playWoodblockTap();
                onTryDemo();
              }}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-sm border border-transparent text-xs font-semibold text-[var(--astral-gold-ink)] hover:bg-[var(--bg-recessed)] cursor-pointer"
            >
              <Sparkles size={14} aria-hidden="true" />
              <span>Xem thử lá số mẫu trước</span>
            </button>
          )}
        </div>
      </form>
    </section>
  );
}
