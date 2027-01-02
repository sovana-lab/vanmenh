import { useLayoutEffect, useRef } from 'react';
import { BRANCHES_VI } from '../../lib/constants';
import { hasExactClock, type BirthProfileState } from '../../lib/urlState';
import { LocationAutocomplete } from '../LocationAutocomplete';
import {
  applyClockEdit,
  applyDateOrIdentityEdit,
  clearRectifiedBranch,
  digitsOnly,
  hasValidLockedBranch,
  matchesSavedProfile,
  profileToForm,
  toggleUnknownHour,
} from './hopBanFormUtils';
import type { CompactPersonForm } from './hopBanTypes';

function HopBanLocationField({
  inputId,
  value,
  onChange,
}: {
  inputId: string;
  value: string;
  onChange: (nextValue: string) => void;
}) {
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useLayoutEffect(() => {
    const root = wrapRef.current;
    if (!root) return;
    const input = root.querySelector<HTMLInputElement>('input[role="combobox"]');
    const label = root.querySelector<HTMLLabelElement>('label');
    if (input) input.id = inputId;
    if (label) label.setAttribute('for', inputId);
  }, [inputId]);

  return (
    <div ref={wrapRef} className="min-w-0">
      <LocationAutocomplete
        label="Nơi sinh"
        placeholder="Tỉnh/thành hoặc quận/huyện..."
        value={value}
        allowEmpty={true}
        onChange={(next) => {
          if (next !== value) {
            onChange(next);
          }
        }}
      />
    </div>
  );
}

export interface HopBanPersonCardProps {
  tag: 'A' | 'B';
  title: string;
  form: CompactPersonForm;
  savedProfiles: BirthProfileState[];
  onChange: (next: CompactPersonForm) => void;
  onClearError: () => void;
}

export function HopBanPersonCard({
  tag,
  title,
  form,
  savedProfiles,
  onChange,
  onClearError,
}: HopBanPersonCardProps) {
  const idPrefix = `hopban-${tag.toLowerCase()}`;
  const fallbackName = tag === 'A' ? 'Người thứ nhất (A)' : 'Người thứ hai (B)';
  const matchedProfile =
    savedProfiles.find(
      (sp) => sp.id === form.source.id && matchesSavedProfile(form, sp, fallbackName),
    ) ?? savedProfiles.find((sp) => matchesSavedProfile(form, sp, fallbackName));
  const selectedProfileId = matchedProfile?.id ?? '';
  const isLunar = form.calendarType === 'lunar';
  const showUnconfirmedNotice =
    !form.confirmed &&
    form.hourMode === 'EXACT_CLOCK' &&
    form.source.hasBirthDate !== false &&
    (hasExactClock(form.source) ||
      form.source.lockedShichenBranch !== null ||
      form.hadInvalidatedLock);

  return (
    <div
      data-testid={`hopban-person-card-${tag.toLowerCase()}`}
      className="min-w-0"
      style={{
        padding: '0.95rem',
        background: 'var(--bg-recessed)',
        border: '1px solid var(--border-fine)',
        borderRadius: 'var(--radius-sm)',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.65rem',
      }}
    >
      <div
        className="min-w-0"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.5rem',
          flexWrap: 'wrap',
        }}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span
            aria-hidden="true"
            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-sm text-xs font-bold"
            style={{
              background: tag === 'A' ? 'var(--vermilion-soft)' : 'var(--bg-surface)',
              color: tag === 'A' ? 'var(--vermilion-ink)' : 'var(--astral-gold-ink)',
              border: `1px solid ${tag === 'A' ? 'var(--vermilion-border)' : 'var(--astral-gold-border)'}`,
            }}
          >
            {tag}
          </span>
          <strong style={{ fontSize: '0.9375rem', color: 'var(--ink-deep)' }}>{title}</strong>
        </div>
        {savedProfiles.length > 0 && (
          <select
            aria-label={`Chọn nhanh hồ sơ đã lưu cho ${title}`}
            className="vm-select h-[44px] w-full sm:w-auto max-w-full min-w-0"
            style={{ minHeight: '44px', height: '44px', padding: '0.25rem 0.5rem' }}
            value={selectedProfileId}
            onChange={(e) => {
              const chosen = savedProfiles.find((sp) => sp.id === e.target.value);
              if (chosen) {
                onClearError();
                onChange(profileToForm(chosen, fallbackName, chosen.gender));
              }
            }}
          >
            <option value="">Chọn từ hồ sơ đã lưu...</option>
            {savedProfiles.map((sp, idx) => (
              <option key={`${sp.id}-${idx}`} value={sp.id}>
                {sp.fullName.trim() || 'Hồ sơ'} ({sp.day}/{sp.month}/{sp.year})
              </option>
            ))}
          </select>
        )}
      </div>

      {tag === 'B' && savedProfiles.length > 0 && (
        <div
          data-testid="hopban-quick-profiles"
          className="min-w-0"
          style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}
        >
          <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--ink-secondary)' }}>
            Chọn nhanh hồ sơ đã lưu
          </span>
          <div className="flex flex-nowrap sm:flex-wrap gap-1.5 overflow-x-auto pb-1 max-w-full min-w-0">
            {savedProfiles.map((sp, idx) => {
              const isSelected = selectedProfileId === sp.id;
              return (
                <button
                  key={`${sp.id}-${idx}`}
                  type="button"
                  data-testid={`hopban-quick-chip-${sp.id}`}
                  aria-pressed={isSelected}
                  className={`vm-btn vm-btn-sm shrink-0 whitespace-nowrap max-w-full ${isSelected ? 'vm-btn-primary' : ''}`}
                  style={{ minHeight: '44px', fontSize: '0.75rem', padding: '0.25rem 0.65rem' }}
                  onClick={() => {
                    onClearError();
                    onChange(profileToForm(sp, fallbackName, sp.gender));
                  }}
                >
                  <span>
                    {sp.fullName.trim() || 'Hồ sơ'} ({sp.day}/{sp.month}/{sp.year})
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_120px]">
        <div className="min-w-0">
          <label
            htmlFor={`${idPrefix}-name`}
            style={{ display: 'block', fontSize: '0.75rem', color: 'var(--ink-muted)', marginBottom: '0.2rem' }}
          >
            Họ tên / Danh xưng
          </label>
          <input
            id={`${idPrefix}-name`}
            type="text"
            className="vm-input min-w-0 w-full"
            style={{ minHeight: '44px' }}
            value={form.fullName}
            onChange={(e) => onChange({ ...form, fullName: e.target.value })}
          />
        </div>
        <div className="min-w-0">
          <label
            htmlFor={`${idPrefix}-gender`}
            style={{ display: 'block', fontSize: '0.75rem', color: 'var(--ink-muted)', marginBottom: '0.2rem' }}
          >
            Giới tính
          </label>
          <select
            id={`${idPrefix}-gender`}
            className="vm-select h-[44px] w-full min-w-0"
            style={{ minHeight: '44px', height: '44px' }}
            value={form.gender}
            onChange={(e) =>
              onChange(
                applyDateOrIdentityEdit(form, {
                  gender: e.target.value === 'female' ? 'female' : 'male',
                }),
              )
            }
          >
            <option value="male">Nam</option>
            <option value="female">Nữ</option>
          </select>
        </div>
      </div>

      {/* Calendar Type Toggle + Leap Month */}
      <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
        <div
          role="group"
          aria-label={`Loại lịch sinh cho ${title}`}
          className="inline-flex rounded-xs border border-[var(--border-fine)] bg-[var(--bg-surface)] p-0.5 max-w-full"
        >
          <button
            type="button"
            data-testid={`${idPrefix}-cal-solar`}
            aria-pressed={!isLunar}
            className={`vm-btn vm-btn-sm min-h-[44px] min-w-[44px] ${!isLunar ? 'vm-btn-primary' : ''}`}
            style={{ minHeight: '44px', border: 'none', padding: '0.25rem 0.65rem', fontSize: '0.75rem' }}
            onClick={() => {
              if (isLunar) {
                onChange(applyDateOrIdentityEdit(form, { calendarType: 'solar', isLeapMonth: false }));
              }
            }}
          >
            Dương lịch
          </button>
          <button
            type="button"
            data-testid={`${idPrefix}-cal-lunar`}
            aria-pressed={isLunar}
            className={`vm-btn vm-btn-sm min-h-[44px] min-w-[44px] ${isLunar ? 'vm-btn-primary' : ''}`}
            style={{ minHeight: '44px', border: 'none', padding: '0.25rem 0.65rem', fontSize: '0.75rem' }}
            onClick={() => {
              if (!isLunar) {
                onChange(applyDateOrIdentityEdit(form, { calendarType: 'lunar' }));
              }
            }}
          >
            Âm lịch
          </button>
        </div>

        {isLunar && (
          <label
            htmlFor={`${idPrefix}-leap`}
            className="inline-flex min-h-[44px] min-w-[44px] items-center gap-2 text-xs font-semibold cursor-pointer"
            style={{ color: 'var(--ink-deep)' }}
          >
            <input
              id={`${idPrefix}-leap`}
              data-testid={`${idPrefix}-leap`}
              type="checkbox"
              checked={form.isLeapMonth}
              style={{ width: '18px', height: '18px', accentColor: 'var(--vermilion-anchor)' }}
              onChange={(e) =>
                onChange(applyDateOrIdentityEdit(form, { isLeapMonth: e.target.checked }))
              }
            />
            <span>Tháng nhuận</span>
          </label>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '0.45rem' }}>
        <div className="min-w-0">
          <label
            htmlFor={`${idPrefix}-day`}
            style={{ display: 'block', fontSize: '0.75rem', color: 'var(--ink-muted)', marginBottom: '0.2rem' }}
          >
            {isLunar ? 'Ngày ÂL' : 'Ngày DL'}
          </label>
          <input
            id={`${idPrefix}-day`}
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            placeholder={isLunar ? '1–30' : '1–31'}
            className="vm-input mono min-w-0 w-full"
            style={{ minHeight: '44px' }}
            value={form.day}
            onChange={(e) =>
              onChange(applyDateOrIdentityEdit(form, { day: digitsOnly(e.target.value, 2) }))
            }
          />
        </div>
        <div className="min-w-0">
          <label
            htmlFor={`${idPrefix}-month`}
            style={{ display: 'block', fontSize: '0.75rem', color: 'var(--ink-muted)', marginBottom: '0.2rem' }}
          >
            {isLunar ? 'Tháng ÂL' : 'Tháng DL'}
          </label>
          <input
            id={`${idPrefix}-month`}
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            placeholder="1–12"
            className="vm-input mono min-w-0 w-full"
            style={{ minHeight: '44px' }}
            value={form.month}
            onChange={(e) =>
              onChange(applyDateOrIdentityEdit(form, { month: digitsOnly(e.target.value, 2) }))
            }
          />
        </div>
        <div className="min-w-0">
          <label
            htmlFor={`${idPrefix}-year`}
            style={{ display: 'block', fontSize: '0.75rem', color: 'var(--ink-muted)', marginBottom: '0.2rem' }}
          >
            {isLunar ? 'Năm ÂL' : 'Năm DL'}
          </label>
          <input
            id={`${idPrefix}-year`}
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            placeholder="1995"
            className="vm-input mono min-w-0 w-full"
            style={{ minHeight: '44px' }}
            value={form.year}
            onChange={(e) =>
              onChange(applyDateOrIdentityEdit(form, { year: digitsOnly(e.target.value, 4) }))
            }
          />
        </div>
      </div>

      {/* Hour Status: RECTIFIED_BRANCH badge | Unconfirmed notice | UNKNOWN_3_PILLAR toggle */}
      {form.hourMode === 'RECTIFIED_BRANCH' && hasValidLockedBranch(form.source.lockedShichenBranch) && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm min-w-0">
          <span
            data-testid={`${idPrefix}-rectified-badge`}
            className="vm-badge vm-badge-consensus"
          >
            Đã khảo giờ: Giờ {BRANCHES_VI[form.source.lockedShichenBranch]}
          </span>
          <button
            type="button"
            className="vm-btn vm-btn-sm min-h-[44px]"
            style={{ minHeight: '44px' }}
            onClick={() => onChange(clearRectifiedBranch(form))}
          >
            Nhập giờ khác
          </button>
        </div>
      )}

      {showUnconfirmedNotice && (
        <p className="text-sm m-0" style={{ color: 'var(--vermilion-ink)' }}>
          Giờ cũ hoặc ước tính chưa được xác nhận. Hãy nhập lại giờ và phút hoặc chọn Chưa rõ giờ sinh.
        </p>
      )}

      <label
        htmlFor={`${idPrefix}-unknown-hour`}
        className="inline-flex min-h-[44px] min-w-[44px] items-center gap-2 text-xs font-semibold cursor-pointer min-w-0"
        style={{ color: 'var(--ink-deep)' }}
      >
        <input
          id={`${idPrefix}-unknown-hour`}
          data-testid={`${idPrefix}-unknown-hour`}
          type="checkbox"
          checked={form.hourMode === 'UNKNOWN_3_PILLAR'}
          style={{ width: '18px', height: '18px', accentColor: 'var(--vermilion-anchor)', flexShrink: 0 }}
          onChange={(e) => onChange(toggleUnknownHour(form, e.target.checked))}
        />
        <span>Chưa rõ giờ sinh (Đối chiếu Bát Tự 3 trụ)</span>
      </label>

      <div className="grid grid-cols-2 gap-2">
        <div className="min-w-0">
          <label
            htmlFor={`${idPrefix}-hour`}
            style={{ display: 'block', fontSize: '0.75rem', color: 'var(--ink-muted)', marginBottom: '0.2rem' }}
          >
            Giờ (0-23)
          </label>
          <input
            id={`${idPrefix}-hour`}
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            placeholder={form.hourMode === 'UNKNOWN_3_PILLAR' ? '—' : '0–23'}
            className="vm-input mono min-w-0 w-full"
            style={{ minHeight: '44px' }}
            disabled={form.hourMode !== 'EXACT_CLOCK'}
            value={form.hourMode === 'EXACT_CLOCK' ? form.hour : ''}
            onChange={(e) => onChange(applyClockEdit(form, 'hour', e.target.value))}
          />
        </div>
        <div className="min-w-0">
          <label
            htmlFor={`${idPrefix}-minute`}
            style={{ display: 'block', fontSize: '0.75rem', color: 'var(--ink-muted)', marginBottom: '0.2rem' }}
          >
            Phút
          </label>
          <input
            id={`${idPrefix}-minute`}
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            placeholder={form.hourMode === 'UNKNOWN_3_PILLAR' ? '—' : '0–59'}
            className="vm-input mono min-w-0 w-full"
            style={{ minHeight: '44px' }}
            disabled={form.hourMode !== 'EXACT_CLOCK'}
            value={form.hourMode === 'EXACT_CLOCK' ? form.minute : ''}
            onChange={(e) => onChange(applyClockEdit(form, 'minute', e.target.value))}
          />
        </div>
      </div>

      <HopBanLocationField
        inputId={`${idPrefix}-loc`}
        value={form.birthLocation}
        onChange={(nextLoc) => onChange({ ...form, birthLocation: nextLoc })}
      />
    </div>
  );
}
