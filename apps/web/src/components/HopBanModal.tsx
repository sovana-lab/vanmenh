import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Briefcase,
  CheckCircle2,
  Heart,
  ShieldAlert,
  Sparkles,
  Star,
  Users,
  X,
} from 'lucide-react';
import { AnimatePresence, m, useReducedMotion } from 'motion/react';
import { fetchHopBan, toBirthInputPayload } from '../lib/apiClient';
import { BRANCHES_VI, getCivilMonthDays } from '../lib/constants';
import { createBlankBirthProfile, hasExactClock, type ActiveSiloMode, type BirthProfileState } from '../lib/urlState';
import { handleRovingTabKeyDown, useDialogA11y } from '../lib/useDialogA11y';
import type { WebHopBanMode, WebHopBanModeEvaluation, WebHopBanReport } from '../types/viewModels';
import { TermHelpPopover } from './ui/term-help-popover';

const HOPBAN_MODE_ORDER: readonly WebHopBanMode[] = ['HON_NHAN', 'HOP_TAC', 'CHA_ME_CON_CAI'];

export interface HopBanModalProps {
  isOpen: boolean;
  currentProfile: BirthProfileState;
  savedProfiles?: BirthProfileState[];
  initialPartnerProfile?: BirthProfileState | null;
  onClose: () => void;
}

interface CompactPersonForm {
  source: BirthProfileState;
  confirmed: boolean;
  fullName: string;
  gender: 'male' | 'female';
  year: string;
  month: string;
  day: string;
  hour: string;
  minute: string;
  birthLocation: string;
}

function digitsOnly(raw: string, maxLen: number): string {
  return raw.replace(/\D/g, '').slice(0, maxLen);
}

function parseIntStrict(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed || !/^\d+$/.test(trimmed)) return null;
  const parsed = Number(trimmed);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

function profileToForm(p: BirthProfileState, fallbackName: string, defaultGender: 'male' | 'female'): CompactPersonForm {
  const hasRealDate = p.hasBirthDate !== false && p.year >= 1900 && p.year <= 2100;
  const clock = hasRealDate && hasExactClock(p) && p.lockedShichenBranch === null && p.hourOrigin === 'entered';
  return {
    source: p,
    confirmed: clock,
    fullName: p.fullName.trim() || fallbackName,
    gender: hasRealDate ? p.gender : defaultGender,
    year: hasRealDate ? String(p.year) : '',
    month: hasRealDate ? String(p.month) : '',
    day: hasRealDate ? String(p.day) : '',
    hour: clock ? String(p.hour) : '',
    minute: clock ? String(p.minute) : '',
    birthLocation: p.birthLocation.trim(),
  };
}

function matchesSavedProfile(f: CompactPersonForm, sp: BirthProfileState, fallback: string): boolean {
  return (
    f.fullName.trim() === (sp.fullName.trim() || fallback) &&
    f.year === String(sp.year) &&
    f.month === String(sp.month) &&
    f.day === String(sp.day)
  );
}

function emptyPartner(gender: BirthProfileState['gender']) {
  return profileToForm(createBlankBirthProfile(), '', gender === 'male' ? 'female' : 'male');
}

function editPerson(form: CompactPersonForm, clockEdited = false): CompactPersonForm {
  return {
    ...form, confirmed: clockEdited || form.confirmed,
    source: {
      ...form.source, lockedShichenBranch: null, hospitalVerifiedHour: false,
      hourOrigin: clockEdited ? 'entered' : form.source.hourOrigin, hourCertaintyMode: 'EXACT_TIME',
    },
  };
}

function validatePersonForm(label: string, form: CompactPersonForm): string | null {
  const year = parseIntStrict(form.year);
  const month = parseIntStrict(form.month);
  const day = parseIntStrict(form.day);
  const hour = parseIntStrict(form.hour);
  const minute = parseIntStrict(form.minute);

  if (year === null || year < 1900 || year > 2100) {
    return `${label}: Năm sinh Dương lịch hợp lệ phải từ 1900 đến 2100.`;
  }
  if (month === null || month < 1 || month > 12) {
    return `${label}: Tháng sinh hợp lệ phải từ 1 đến 12.`;
  }
  const maxDays = getCivilMonthDays(year, month);
  if (day === null || day < 1 || day > maxDays) {
    return `${label}: Ngày ${day ?? '?'}/${month}/${year} không hợp lệ (tháng ${month}/${year} có ${maxDays} ngày).`;
  }
  if (!form.confirmed) return `${label}: Hãy xác nhận giờ sinh đã lưu trước khi so sánh.`;
  if (form.source.lockedShichenBranch !== null) return `${label}: Hãy nhập giờ và phút; khung ước tính chưa được xác nhận.`;
  if (hour === null || minute === null) return `${label}: Hãy nhập giờ và phút. Nếu chưa rõ, hãy kiểm tra nguồn giờ sinh.`;
  if (hour < 0 || hour > 23) {
    return `${label}: Giờ sinh hợp lệ phải từ 0 đến 23.`;
  }
  if (minute < 0 || minute > 59) {
    return `${label}: Phút sinh hợp lệ phải từ 0 đến 59.`;
  }
  return null;
}

function formToProfile(form: CompactPersonForm, activeSilo: ActiveSiloMode, targetYear: number): BirthProfileState {
  const locked = form.source.lockedShichenBranch !== null;
  return {
    ...form.source, fullName: form.fullName.trim(), gender: form.gender,
    year: Number(form.year), month: Number(form.month), day: Number(form.day),
    hour: locked ? form.source.hour : Number(form.hour),
    minute: locked ? form.source.minute : Number(form.minute),
    birthLocation: form.birthLocation.trim(),
    activeSilo, targetYear, hasBirthDate: true,
    hasBirthTime: locked ? form.source.hasBirthTime !== false : true,
    hourCertaintyMode: locked ? form.source.hourCertaintyMode : 'EXACT_TIME',
    hospitalVerifiedHour: false,
  };
}

export function HopBanModal({
  isOpen,
  currentProfile,
  savedProfiles = [],
  initialPartnerProfile = null,
  onClose,
}: HopBanModalProps) {
  const shouldReduceMotion = useReducedMotion();

  const [personA, setPersonA] = useState<CompactPersonForm>(() =>
    profileToForm(currentProfile, 'Người thứ nhất (A)', currentProfile.gender),
  );
  const [personB, setPersonB] = useState<CompactPersonForm>(() =>
    initialPartnerProfile
      ? profileToForm(initialPartnerProfile, 'Người thứ hai (B)', initialPartnerProfile.gender)
      : emptyPartner(currentProfile.gender),
  );
  const [modeTab, setModeTab] = useState<WebHopBanMode>('HON_NHAN');
  const [silo, setSilo] = useState<ActiveSiloMode>(currentProfile.activeSilo ?? 'nam-phai');
  const [targetYearDraft, setTargetYearDraft] = useState<string>(
    String(currentProfile.targetYear || new Date().getFullYear()),
  );
  const [report, setReport] = useState<WebHopBanReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [alertScrollSeq, setAlertScrollSeq] = useState(0);
  const abortRef = useRef<AbortController | null>(null);
  const seqRef = useRef(0);
  const alertRef = useRef<HTMLDivElement | null>(null);
  const reportRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!errorMsg || alertScrollSeq === 0) return;
    alertRef.current?.scrollIntoView?.({
      behavior: shouldReduceMotion ? 'auto' : 'smooth',
      block: 'nearest',
    });
  }, [errorMsg, alertScrollSeq, shouldReduceMotion]);

  useEffect(() => {
    if (!report) return;
    reportRef.current?.scrollIntoView?.({
      behavior: shouldReduceMotion ? 'auto' : 'smooth',
      block: 'start',
    });
  }, [report, shouldReduceMotion]);

  useEffect(() => {
    return () => {
      seqRef.current++;
      abortRef.current?.abort();
      abortRef.current = null;
    };
  }, []);

  useEffect(() => {
    seqRef.current++;
    abortRef.current?.abort();
    abortRef.current = null;
    setLoading(false);
    if (!isOpen) return;
    setReport(null);
    setErrorMsg(null);
    setPersonA(profileToForm(currentProfile, 'Người thứ nhất (A)', currentProfile.gender));
    setPersonB(initialPartnerProfile
      ? profileToForm(initialPartnerProfile, 'Người thứ hai (B)', initialPartnerProfile.gender)
      : emptyPartner(currentProfile.gender));
  }, [isOpen, currentProfile, initialPartnerProfile]);

  function invalidatePendingReport() {
    seqRef.current++;
    abortRef.current?.abort();
    abortRef.current = null;
    setReport(null);
    setErrorMsg(null);
    setLoading(false);
  }

  const dialogRef = useRef<HTMLDivElement | null>(null);
  useDialogA11y(isOpen, onClose, dialogRef);

  async function handleRunHopBan() {
    const showValidationError = (message: string) => {
      setErrorMsg(message);
      setAlertScrollSeq((n) => n + 1);
    };
    const errA = validatePersonForm('Người thứ nhất (A)', personA);
    if (errA) {
      showValidationError(errA);
      return;
    }
    const errB = validatePersonForm('Người thứ hai (B)', personB);
    if (errB) {
      showValidationError(errB);
      return;
    }
    const parsedTargetYear = parseIntStrict(targetYearDraft);
    if (parsedTargetYear === null || parsedTargetYear < 1950 || parsedTargetYear > 2080) {
      showValidationError('Năm xem hạn hợp lệ phải nằm trong khoảng 1950–2080.');
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const seq = ++seqRef.current;

    setLoading(true);
    setErrorMsg(null);
    try {
      const pA = toBirthInputPayload(formToProfile(personA, silo, parsedTargetYear));
      const pB = toBirthInputPayload(formToProfile(personB, silo, parsedTargetYear));
      const res = await fetchHopBan(
        {
          personA: pA,
          personB: pB,
          activeSilo: silo,
          targetYear: parsedTargetYear,
        },
        controller.signal,
      );
      if (seq !== seqRef.current || controller.signal.aborted) return;
      setReport(res);
    } catch (err: unknown) {
      if (
        (err instanceof DOMException && err.name === 'AbortError') ||
        (err instanceof Error && err.name === 'AbortError')
      ) {
        return;
      }
      if (seq !== seqRef.current) return;
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Không thể tính toán Hợp bàn, vui lòng kiểm tra lại ngày tháng sinh.',
      );
      setAlertScrollSeq((n) => n + 1);
    } finally {
      if (seq === seqRef.current) {
        setLoading(false);
      }
    }
  }

  function renderPersonInputs(
    tag: 'A' | 'B',
    title: string,
    form: CompactPersonForm,
    update: (next: CompactPersonForm) => void,
  ) {
    function onChange(next: CompactPersonForm) {
      invalidatePendingReport();
      update(next);
    }
    const idPrefix = `hopban-${tag.toLowerCase()}`;
    const fallbackName = tag === 'A' ? 'Người thứ nhất (A)' : 'Người thứ hai (B)';
    const matchedProfile =
      savedProfiles.find((sp) => sp.id === form.source.id && matchesSavedProfile(form, sp, fallbackName)) ??
      savedProfiles.find((sp) => matchesSavedProfile(form, sp, fallbackName));
    const selectedProfileId = matchedProfile?.id ?? '';
    return (
      <div
        className="min-w-0"
        style={{
          padding: '0.9rem',
          background: 'var(--bg-recessed)',
          border: '1px solid var(--border-fine)',
          borderRadius: 'var(--radius-sm)',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.65rem',
        }}
      >
        <div className="min-w-0" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
          <strong style={{ fontSize: '0.9375rem', color: 'var(--ink-deep)' }}>{title}</strong>
          {savedProfiles.length > 0 && (
            <select
              aria-label={`Chọn nhanh hồ sơ đã lưu cho ${title}`}
              className="vm-select h-[44px] w-full sm:w-auto max-w-full min-w-0"
              style={{ minHeight: '44px', height: '44px', padding: '0.25rem 0.5rem' }}
              value={selectedProfileId}
              onChange={(e) => {
                const chosen = savedProfiles.find((sp) => sp.id === e.target.value);
                if (chosen) {
                  setErrorMsg(null);
                  onChange(profileToForm(chosen, fallbackName, chosen.gender));
                }
              }}
            >
              <option value="">Chọn từ hồ sơ đã lưu...</option>
              {savedProfiles.map((sp) => (
                <option key={sp.id} value={sp.id}>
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
            <div className="min-w-0" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
              {savedProfiles.map((sp) => {
                const isSelected = selectedProfileId === sp.id;
                return (
                  <button
                    key={sp.id}
                    type="button"
                    data-testid={`hopban-quick-chip-${sp.id}`}
                    aria-pressed={isSelected}
                    className={`vm-btn vm-btn-sm max-w-full whitespace-normal text-left ${isSelected ? 'vm-btn-primary' : ''}`}
                    style={{ minHeight: '44px', fontSize: '0.75rem', padding: '0.25rem 0.6rem' }}
                    onClick={() => {
                      setErrorMsg(null);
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
            <label htmlFor={`${idPrefix}-name`} style={{ display: 'block', fontSize: '0.75rem', color: 'var(--ink-muted)', marginBottom: '0.2rem' }}>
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
            <label htmlFor={`${idPrefix}-gender`} style={{ display: 'block', fontSize: '0.75rem', color: 'var(--ink-muted)', marginBottom: '0.2rem' }}>
              Giới tính
            </label>
            <select
              id={`${idPrefix}-gender`}
              className="vm-select h-[44px] w-full min-w-0"
              style={{ minHeight: '44px', height: '44px' }}
              value={form.gender}
              onChange={(e) => onChange({ ...editPerson(form), gender: e.target.value === 'female' ? 'female' : 'male' })}
            >
              <option value="male">Nam</option>
              <option value="female">Nữ</option>
            </select>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '0.45rem' }}>
          <div className="min-w-0">
            <label htmlFor={`${idPrefix}-day`} style={{ display: 'block', fontSize: '0.75rem', color: 'var(--ink-muted)', marginBottom: '0.2rem' }}>
              Ngày DL
            </label>
            <input
              id={`${idPrefix}-day`}
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              placeholder="1–31"
              className="vm-input mono min-w-0 w-full"
              style={{ minHeight: '44px' }}
              value={form.day}
              onChange={(e) => onChange({ ...editPerson(form), day: digitsOnly(e.target.value, 2) })}
            />
          </div>
          <div className="min-w-0">
            <label htmlFor={`${idPrefix}-month`} style={{ display: 'block', fontSize: '0.75rem', color: 'var(--ink-muted)', marginBottom: '0.2rem' }}>
              Tháng DL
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
              onChange={(e) => onChange({ ...editPerson(form), month: digitsOnly(e.target.value, 2) })}
            />
          </div>
          <div className="min-w-0">
            <label htmlFor={`${idPrefix}-year`} style={{ display: 'block', fontSize: '0.75rem', color: 'var(--ink-muted)', marginBottom: '0.2rem' }}>
              Năm DL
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
              onChange={(e) => onChange({ ...editPerson(form), year: digitsOnly(e.target.value, 4) })}
            />
          </div>
        </div>

        {form.source.lockedShichenBranch !== null && (
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span>Khung giờ {BRANCHES_VI[form.source.lockedShichenBranch]} chưa được xác nhận.</span>
            <button type="button" className="vm-btn min-h-[44px]" onClick={() => onChange(editPerson(form))}>Nhập giờ khác</button>
          </div>
        )}
        {!form.confirmed && form.source.hasBirthDate !== false &&
          (hasExactClock(form.source) || form.source.lockedShichenBranch !== null) && (
          <p className="text-sm">Giờ cũ hoặc ước tính chưa được xác nhận. Hãy nhập lại giờ và phút.</p>
        )}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.6fr)]">
          <div className="min-w-0">
            <label htmlFor={`${idPrefix}-hour`} style={{ display: 'block', fontSize: '0.75rem', color: 'var(--ink-muted)', marginBottom: '0.2rem' }}>
              Giờ (0-23)
            </label>
            <input
              id={`${idPrefix}-hour`}
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              placeholder="0–23"
              className="vm-input mono min-w-0 w-full"
              style={{ minHeight: '44px' }}
              disabled={form.source.lockedShichenBranch !== null}
              value={form.hour}
              onChange={(e) => onChange({ ...editPerson(form, true), hour: digitsOnly(e.target.value, 2) })}
            />
          </div>
          <div className="min-w-0">
            <label htmlFor={`${idPrefix}-minute`} style={{ display: 'block', fontSize: '0.75rem', color: 'var(--ink-muted)', marginBottom: '0.2rem' }}>
              Phút
            </label>
            <input
              id={`${idPrefix}-minute`}
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              placeholder="0–59"
              className="vm-input mono min-w-0 w-full"
              style={{ minHeight: '44px' }}
              disabled={form.source.lockedShichenBranch !== null}
              value={form.minute}
              onChange={(e) => onChange({ ...editPerson(form, true), minute: digitsOnly(e.target.value, 2) })}
            />
          </div>
          <div className="col-span-2 min-w-0 sm:col-span-1">
            <label htmlFor={`${idPrefix}-loc`} style={{ display: 'block', fontSize: '0.75rem', color: 'var(--ink-muted)', marginBottom: '0.2rem' }}>
              Nơi sinh
            </label>
            <input
              id={`${idPrefix}-loc`}
              type="text"
              className="vm-input min-w-0 w-full"
              style={{ minHeight: '44px' }}
              value={form.birthLocation}
              onChange={(e) => onChange({ ...editPerson(form), birthLocation: e.target.value })}
            />
          </div>
        </div>
      </div>
    );
  }

  const activeEval: WebHopBanModeEvaluation | null = report
    ? modeTab === 'HON_NHAN'
      ? report.honNhan
      : modeTab === 'CHA_ME_CON_CAI'
        ? report.chaMeConCai
        : report.hopTac
    : null;

  return (
    <AnimatePresence>
      {isOpen && (
        <m.div
          ref={dialogRef}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-labelledby="hopban-modal-title"
          initial={shouldReduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={shouldReduceMotion ? undefined : { opacity: 0 }}
          transition={{ duration: shouldReduceMotion ? 0 : 0.18 }}
          className="fixed inset-0 z-[105] flex items-center justify-center overflow-hidden p-2 sm:p-4 lg:backdrop-blur-[4px]"
          style={{ background: 'var(--backdrop-scrim)' }}
          onClick={onClose}
        >
          <m.div
            className="vm-modal-sheet w-full max-w-full sm:max-w-[940px] min-w-0 max-h-[calc(100dvh-1rem)] sm:max-h-[90dvh] overflow-y-auto overflow-x-hidden flex flex-col gap-4"
            initial={shouldReduceMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? undefined : { opacity: 0, y: 8 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
            style={{ width: '100%', maxWidth: 'min(940px, 100%)', margin: 0 }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="vm-card-header flex-wrap gap-2" style={{ marginBottom: 0 }}>
              <div className="min-w-0">
                <span className="vm-section-index">SONG BÀN ĐỐI CHIẾU TẤT ĐỊNH · TỬ VI × PHI HÓA × BÁT TỰ</span>
                <div className="flex flex-wrap items-center gap-1.5 min-w-0" style={{ marginTop: '0.2rem' }}>
                  <h2 id="hopban-modal-title" className="vm-section-title min-w-0 break-words" style={{ margin: 0 }}>
                    Hợp Bàn Đôi Bên — 3 Chế Độ Đối Chiếu
                  </h2>
                  <TermHelpPopover term="Hợp Bàn Đôi Bên" contentClassName="z-[120]">
                    Đối chiếu song song 2 lá số Tử Vi &amp; Bát Tự để thấy điểm tương trợ và điểm dễ lệch nhịp giữa hai người, kèm gợi ý cách dung hòa.
                  </TermHelpPopover>
                </div>
                <p className="vm-subtitle break-words">
                  Đối chiếu 5 trụ cột toán học cho Hôn nhân, Đối tác làm ăn và Cha mẹ – Con cái: cốt cách Mệnh – Phúc, cung chuyên trách (Phu Thê / Quan Tài / Phụ Mẫu – Tử Tức), 8 mạch Phi Hóa chéo, Dụng Thần Bát Tự và nhịp Đại Hạn.
                </p>
              </div>
              <button
                type="button"
                className="vm-btn vm-btn-sm shrink-0"
                style={{ minWidth: '44px', minHeight: '44px' }}
                aria-label="Đóng cửa sổ Hợp bàn 2 lá số"
                onClick={onClose}
              >
                <X size={16} strokeWidth={1.5} aria-hidden="true" />
                <span>Đóng</span>
              </button>
            </div>

            {/* Dual Input Grid */}
            <div className="min-w-0" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(260px, 100%), 1fr))', gap: '0.85rem' }}>
              {renderPersonInputs('A', 'Lá số Người thứ nhất (A)', personA, setPersonA)}
              {renderPersonInputs('B', 'Lá số Người thứ hai (B)', personB, setPersonB)}
            </div>

            {/* Action & Options Bar */}
            <div
              className="min-w-0"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.75rem',
                flexWrap: 'wrap',
                paddingTop: '0.5rem',
                borderTop: '1px solid var(--border-fine)',
              }}
            >
              <div className="min-w-0 max-w-full" style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap' }}>
                <label htmlFor="hopban-silo" className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-secondary)' }}>
                  Trường phái:
                </label>
                <select
                  id="hopban-silo"
                  className="vm-select h-[44px] max-w-full min-w-0"
                  style={{ width: 'auto', minHeight: '44px', height: '44px' }}
                  value={silo}
                  onChange={(e) => {
                    invalidatePendingReport();
                    setSilo(e.target.value === 'toan-thu' ? 'toan-thu' : 'nam-phai');
                  }}
                >
                  <option value="nam-phai">Tử Vi Nam Phái (VN)</option>
                  <option value="toan-thu">Đẩu Số Toàn Thư</option>
                </select>

                <label htmlFor="hopban-year" className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-secondary)' }}>
                  Năm xem hạn:
                </label>
                <input
                  id="hopban-year"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  placeholder="2026"
                  className="vm-input mono"
                  style={{ width: '96px', minHeight: '44px' }}
                  value={targetYearDraft}
                  onChange={(e) => {
                    invalidatePendingReport();
                    setTargetYearDraft(digitsOnly(e.target.value, 4));
                  }}
                />
              </div>

              <button
                type="button"
                data-testid="run-hopban-btn"
                className="vm-btn vm-btn-primary w-full sm:w-auto"
                style={{ minHeight: '44px' }}
                aria-busy={loading}
                onClick={() => void handleRunHopBan()}
              >
                <Users size={16} strokeWidth={1.5} aria-hidden="true" />
                <span>{loading ? 'Đang lập 2 lá số & đối chiếu...' : 'Đối chiếu Hợp bàn 2 lá số'}</span>
              </button>
            </div>

            {errorMsg && (
              <div ref={alertRef} className="vm-callout min-w-0" role="alert" style={{ color: 'var(--vermilion-ink)' }}>
                {errorMsg}
              </div>
            )}

            {!report && !loading && (
              <div data-testid="hopban-precompute-cue" className="vm-callout min-w-0 flex flex-col gap-1.5">
                <strong style={{ color: 'var(--ink-deep)', fontSize: '0.9375rem' }}>
                  Sẵn sàng đối chiếu song bàn
                </strong>
                <p style={{ margin: 0 }}>
                  Nhấn &ldquo;Đối chiếu Hợp bàn 2 lá số&rdquo; để so sánh đồng thời 3 chế độ (Hôn nhân &amp; Gia đạo, Hợp tác kinh doanh, Cha mẹ – Con cái) qua 5 trụ cột: Mệnh–Phúc, cung chuyên trách, 8 mạch Phi Hóa chéo, Dụng Thần Bát Tự và nhịp Đại Hạn.
                </p>
                <p style={{ margin: 0, fontSize: '0.8125rem', color: 'var(--ink-muted)' }}>
                  Để đối chiếu đầy đủ hai lá số, hệ thống cần đủ ngày và giờ sinh (giờ, phút) của cả hai người.
                </p>
              </div>
            )}

            {loading && !report && (
              <div data-testid="hopban-loading-cue" className="vm-callout min-w-0" aria-live="polite">
                Đang an song bàn Tử Vi, đối chiếu 8 mạch Phi Hóa chéo và Dụng Thần Bát Tự cho hai người...
              </div>
            )}

            {/* Results View */}
            {report && activeEval && (
              <div
                ref={reportRef}
                data-testid="hopban-report-view"
                className="min-w-0"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '1.1rem',
                  paddingTop: '1rem',
                  borderTop: '1px solid var(--border-strong)',
                }}
              >
                {/* Mode Tabs: Hôn Nhân vs Hợp Tác vs Cha mẹ – Con cái */}
                <div className="min-w-0" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <div
                    role="tablist"
                    aria-label="Chọn góc nhìn Hợp bàn"
                    className="min-w-0 max-w-full"
                    style={{ display: 'inline-flex', gap: '0.45rem', flexWrap: 'wrap', maxWidth: '100%' }}
                  >
                    <button
                      id="hopban-tab-HON_NHAN"
                      type="button"
                      role="tab"
                      aria-selected={modeTab === 'HON_NHAN'}
                      aria-controls="hopban-mode-tabpanel"
                      tabIndex={modeTab === 'HON_NHAN' ? 0 : -1}
                      className={`vm-btn vm-btn-sm max-w-full whitespace-normal text-left ${modeTab === 'HON_NHAN' ? 'vm-btn-primary' : ''}`}
                      style={{ minHeight: '44px' }}
                      onClick={() => setModeTab('HON_NHAN')}
                      onKeyDown={(e) =>
                        handleRovingTabKeyDown(e, 0, HOPBAN_MODE_ORDER.length, (nextIdx) =>
                          setModeTab(HOPBAN_MODE_ORDER[nextIdx]!),
                        )
                      }
                    >
                      <Heart size={15} strokeWidth={1.5} aria-hidden="true" />
                      <span>Hợp Hôn &amp; Gia Đạo ({report.honNhan.totalScore}/100)</span>
                    </button>
                    <button
                      id="hopban-tab-HOP_TAC"
                      type="button"
                      role="tab"
                      aria-selected={modeTab === 'HOP_TAC'}
                      aria-controls="hopban-mode-tabpanel"
                      tabIndex={modeTab === 'HOP_TAC' ? 0 : -1}
                      className={`vm-btn vm-btn-sm max-w-full whitespace-normal text-left ${modeTab === 'HOP_TAC' ? 'vm-btn-primary' : ''}`}
                      style={{ minHeight: '44px' }}
                      onClick={() => setModeTab('HOP_TAC')}
                      onKeyDown={(e) =>
                        handleRovingTabKeyDown(e, 1, HOPBAN_MODE_ORDER.length, (nextIdx) =>
                          setModeTab(HOPBAN_MODE_ORDER[nextIdx]!),
                        )
                      }
                    >
                      <Briefcase size={15} strokeWidth={1.5} aria-hidden="true" />
                      <span>Hợp Tác Kinh Doanh ({report.hopTac.totalScore}/100)</span>
                    </button>
                    <button
                      id="hopban-tab-CHA_ME_CON_CAI"
                      type="button"
                      role="tab"
                      aria-selected={modeTab === 'CHA_ME_CON_CAI'}
                      aria-controls="hopban-mode-tabpanel"
                      tabIndex={modeTab === 'CHA_ME_CON_CAI' ? 0 : -1}
                      className={`vm-btn vm-btn-sm max-w-full whitespace-normal text-left ${modeTab === 'CHA_ME_CON_CAI' ? 'vm-btn-primary' : ''}`}
                      style={{ minHeight: '44px' }}
                      onClick={() => setModeTab('CHA_ME_CON_CAI')}
                      onKeyDown={(e) =>
                        handleRovingTabKeyDown(e, 2, HOPBAN_MODE_ORDER.length, (nextIdx) =>
                          setModeTab(HOPBAN_MODE_ORDER[nextIdx]!),
                        )
                      }
                    >
                      <Users size={15} strokeWidth={1.5} aria-hidden="true" />
                      <span>Cha mẹ – Con cái ({report.chaMeConCai.totalScore}/100)</span>
                    </button>
                  </div>

                  <span className="vm-badge vm-badge-gold max-w-full whitespace-normal text-left">{activeEval.bondTypeLabelVi}</span>
                </div>

                <div
                  id="hopban-mode-tabpanel"
                  role="tabpanel"
                  aria-labelledby={`hopban-tab-${modeTab}`}
                  tabIndex={0}
                  className="flex flex-col gap-4 min-w-0"
                >
                  {/* Score Banner */}
                  <div
                    className="vm-callout vm-callout-gold min-w-0"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '1rem',
                      flexWrap: 'wrap',
                    }}
                  >
                    <div className="min-w-0" style={{ flex: 1, minWidth: 'min(240px, 100%)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', marginBottom: '0.35rem', flexWrap: 'wrap' }}>
                        {Array.from({ length: 5 }, (_, idx) => (
                          <Star
                            key={idx}
                            size={16}
                            strokeWidth={1.5}
                            fill={idx < activeEval.starRating ? 'currentColor' : 'none'}
                            color={idx < activeEval.starRating ? 'var(--astral-gold-ink)' : 'var(--ink-muted)'}
                            aria-hidden="true"
                          />
                        ))}
                        <strong style={{ marginLeft: '0.35rem', color: 'var(--ink-deep)', fontSize: '0.9375rem' }}>
                          {activeEval.ratingLabelVi}
                        </strong>
                      </div>
                      <p style={{ margin: 0, fontSize: '1rem', lineHeight: 1.65, color: 'var(--ink-deep)' }}>
                        {activeEval.headlineVi}
                      </p>
                    </div>

                    <div className="min-w-0" style={{ textAlign: 'right' }}>
                      <div className="mono" style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--vermilion-ink)', lineHeight: 1 }}>
                        {activeEval.totalScore}
                        <span style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--ink-muted)' }}>/100</span>
                      </div>
                      <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', marginTop: '0.25rem' }}>
                        Điểm tương hợp tổng thể
                      </div>
                    </div>
                  </div>

                  {/* Side-by-Side Core Chart Summaries */}
                  <div className="min-w-0" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(240px, 100%), 1fr))', gap: '0.75rem' }}>
                    {[report.personA, report.personB].map((ps, idx) => (
                      <div
                        key={`${ps.label}-${idx}`}
                        className="min-w-0"
                        style={{
                          padding: '0.8rem 0.95rem',
                          background: 'var(--bg-recessed)',
                          border: '1px solid var(--border-fine)',
                          borderRadius: 'var(--radius-sm)',
                          fontSize: '0.8125rem',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '0.3rem',
                          minWidth: 0,
                        }}
                      >
                        <strong style={{ fontSize: '0.9375rem', color: 'var(--ink-deep)' }}>
                          {ps.label} · {ps.lunarYearCanChiVi} ({ps.cucNameVi})
                        </strong>
                        <div style={{ color: 'var(--ink-secondary)' }}>
                          <strong>Hệ cốt cách:</strong> {ps.archetypeLabelVi}
                        </div>
                        <div style={{ color: 'var(--ink-secondary)' }}>
                          <strong>Mệnh ({ps.menhBranchVi}):</strong> {ps.menhMajorStars.join(', ') || 'Vô Chính Diệu'} ·{' '}
                          {modeTab === 'CHA_ME_CON_CAI' ? (
                            <>
                              <strong>Phụ Mẫu:</strong>{' '}
                              {(ps.phuMauMajorStars ?? []).join(', ') || 'Vô Chính Diệu'} ·{' '}
                              <strong>Tử Tức:</strong>{' '}
                              {(ps.tuTucMajorStars ?? []).join(', ') || 'Vô Chính Diệu'}
                            </>
                          ) : (
                            <>
                              <strong>{modeTab === 'HON_NHAN' ? 'Phu Thê' : 'Quan Lộc'}:</strong>{' '}
                              {(modeTab === 'HON_NHAN' ? ps.phuTheMajorStars : ps.quanLocMajorStars).join(', ') || 'Vô Chính Diệu'}
                            </>
                          )}
                        </div>
                        <div style={{ color: 'var(--ink-secondary)' }}>
                          <strong>Nhật Chủ Bát Tự:</strong> {ps.dayMasterVi} ({ps.dayMasterElementVi}) ·{' '}
                          <strong>Dụng/Hỷ Thần:</strong> {ps.dungThanElementVi}, {ps.hyThanElementVi}
                        </div>
                        <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                          Vận hiện tại: {ps.activeDaiHanRange} (Cung {ps.activeDaiHanPalaceName})
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* 5 Pillars Breakdown */}
                  <div className="min-w-0">
                    <h3 style={{ margin: '0 0 0.65rem', fontSize: '1rem', fontWeight: 700, color: 'var(--ink-deep)' }}>
                      Phân Tích 5 Trụ Cột Tương Tác
                    </h3>
                    <div className="min-w-0" style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                      {activeEval.pillars.map((pil) => {
                        const pct = Math.round((pil.score / pil.maxScore) * 100);
                        return (
                          <div
                            key={pil.id}
                            className="min-w-0"
                            style={{
                              padding: '0.75rem 0.9rem',
                              border: '1px solid var(--border-fine)',
                              borderRadius: 'var(--radius-sm)',
                              background: 'var(--bg-surface)',
                            }}
                          >
                            <div className="min-w-0" style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.35rem' }}>
                              <strong style={{ fontSize: '0.875rem', color: 'var(--ink-deep)' }}>{pil.titleVi}</strong>
                              <span className="mono" style={{ fontSize: '0.8125rem', fontWeight: 700, color: 'var(--astral-gold-ink)' }}>
                                {pil.score}/{pil.maxScore}đ · {pil.verdictVi}
                              </span>
                            </div>
                            <div
                              aria-hidden="true"
                              style={{
                                height: '6px',
                                borderRadius: 'var(--radius-xs)',
                                background: 'var(--bg-recessed)',
                                overflow: 'hidden',
                                marginBottom: '0.45rem',
                              }}
                            >
                              <div
                                style={{
                                  width: `${pct}%`,
                                  height: '100%',
                                  background: pct >= 70 ? 'var(--elem-moc)' : pct >= 50 ? 'var(--astral-gold)' : 'var(--vermilion-anchor)',
                                }}
                              />
                            </div>
                            {pil.highlightsVi.map((h) => (
                              <div key={h} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.35rem', fontSize: '0.8125rem', color: 'var(--ink-secondary)', marginTop: '0.2rem' }}>
                                <CheckCircle2 size={14} strokeWidth={1.5} color="var(--elem-moc)" style={{ flexShrink: 0, marginTop: '0.15rem' }} aria-hidden="true" />
                                <span>{h}</span>
                              </div>
                            ))}
                            {pil.cautionsVi.map((c) => (
                              <div key={c} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.35rem', fontSize: '0.8125rem', color: 'var(--vermilion-ink)', marginTop: '0.2rem' }}>
                                <ShieldAlert size={14} strokeWidth={1.5} style={{ flexShrink: 0, marginTop: '0.15rem' }} aria-hidden="true" />
                                <span>{c}</span>
                              </div>
                            ))}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Cross-Chart 8 Phi Hóa Flights */}
                  <div className="min-w-0">
                    <div className="min-w-0" style={{ margin: '0 0 0.55rem', display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                      <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: 'var(--ink-deep)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <ArrowLeftRight size={16} strokeWidth={1.5} aria-hidden="true" />
                        <span>8 Mạch Phi Hóa Bay Chéo Giữa Hai Lá Số</span>
                      </h3>
                      <TermHelpPopover term="8 Mạch Phi Hóa Bay Chéo" contentClassName="z-[120]">
                        Cách lá số người này kích hoạt cảm xúc, tài lộc hoặc áp lực lên cung của người kia. Phi Lộc/Khoa là nâng đỡ; Phi Kỵ là điểm dễ vướng mắc cần trao đổi rõ.
                      </TermHelpPopover>
                    </div>
                    <div className="min-w-0" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(240px, 100%), 1fr))', gap: '0.5rem' }}>
                      {report.crossPhiHoaFlights.map((fl, i) => (
                        <div
                          key={`${fl.direction}-${fl.transform}-${i}`}
                          className="min-w-0"
                          style={{
                            padding: '0.55rem 0.75rem',
                            background: 'var(--bg-recessed)',
                            border: '1px solid var(--border-fine)',
                            borderRadius: 'var(--radius-xs)',
                            fontSize: '0.8125rem',
                          }}
                        >
                          <div className="min-w-0" style={{ display: 'flex', justifyContent: 'space-between', gap: '0.4rem', flexWrap: 'wrap' }}>
                            <span style={{ fontWeight: 700, color: 'var(--ink-deep)' }}>
                              {fl.fromPersonLabel} → {fl.toPersonLabel}
                            </span>
                            <span
                              className={`vm-badge max-w-full text-left whitespace-normal min-w-0 ${
                                fl.impact === 'CAT'
                                  ? 'vm-badge-consensus'
                                  : fl.impact === 'CANH_BAO'
                                    ? 'vm-badge-vermilion'
                                    : ''
                              }`}
                            >
                              {fl.transform} ({fl.starName}) → {fl.targetPalaceName}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Actionable Advice & Timing */}
                  <div className="vm-callout min-w-0">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 700, color: 'var(--ink-deep)', marginBottom: '0.4rem' }}>
                      <Sparkles size={16} strokeWidth={1.5} color="var(--vermilion-ink)" aria-hidden="true" />
                      <span>Nguyên tắc đồng hành &amp; Thời điểm thuận lợi</span>
                    </div>
                    <ul style={{ margin: '0 0 0.5rem', paddingLeft: '1.2rem', fontSize: '0.875rem', lineHeight: 1.65, color: 'var(--ink-deep)' }}>
                      {activeEval.actionableAdviceVi.map((adv) => (
                        <li key={adv}>{adv}</li>
                      ))}
                    </ul>
                    <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--ink-secondary)' }}>
                      <strong>Điểm rơi thời gian:</strong> {activeEval.bestTimingHintVi}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </m.div>
        </m.div>
      )}
    </AnimatePresence>
  );
}
