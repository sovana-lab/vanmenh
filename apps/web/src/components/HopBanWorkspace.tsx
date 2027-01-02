import { useEffect, useRef, useState } from 'react';
import { ArrowLeftRight, HeartHandshake, Info, RefreshCw, X } from 'lucide-react';
import { ApiClientError, convertCalendar, fetchHopBan, toBirthInputPayload } from '../lib/apiClient';
import { copyTextWithFallback } from '../lib/clipboard';
import type { ActiveSiloMode } from '../lib/urlState';
import type { WebHopBanMode } from '../types/viewModels';
import { TermHelpPopover } from './ui/term-help-popover';
import { HopBanPersonCard } from './hop-ban/HopBanPersonCard';
import { HopBanReportView } from './hop-ban/HopBanReportView';
import { renderModeIcon } from './hop-ban/HopBanSharedUi';
import {
  digitsOnly,
  emptyPartner,
  formToProfile,
  parseIntStrict,
  prefersReducedMotion,
  profileToForm,
  validatePersonForm,
} from './hop-ban/hopBanFormUtils';
import {
  ALL_MODES,
  MODE_PRESET_LABELS,
  MODE_TAB_META,
  THREE_PILLAR_BANNER_DEFAULT,
  buildHopBanSummaryText,
  type CompactPersonForm,
  type ExtendedHopBanMode,
  type ExtendedHopBanModeEvaluation,
  type ExtendedHopBanReport,
  type HopBanWorkspaceProps,
  type ResolvedSolarCoords,
} from './hop-ban/hopBanTypes';

export {
  buildHopBanSummaryText,
  type ExtendedHopBanMode,
  type ExtendedHopBanReport,
  type HopBanWorkspaceProps,
};

export function HopBanWorkspace({
  currentProfile,
  savedProfiles = [],
  initialPartnerProfile = null,
  inline = true,
  isActive = true,
  registerAbortPending,
  onClose,
}: HopBanWorkspaceProps) {
  const [personA, setPersonA] = useState<CompactPersonForm>(() =>
    profileToForm(currentProfile, 'Người thứ nhất (A)', currentProfile.gender),
  );
  const [personB, setPersonB] = useState<CompactPersonForm>(() =>
    initialPartnerProfile
      ? profileToForm(initialPartnerProfile, 'Người thứ hai (B)', initialPartnerProfile.gender)
      : emptyPartner(currentProfile.gender),
  );
  const [modeTab, setModeTab] = useState<ExtendedHopBanMode>('HON_NHAN');
  const [silo, setSilo] = useState<ActiveSiloMode>(currentProfile.activeSilo ?? 'nam-phai');
  const [targetYearDraft, setTargetYearDraft] = useState<string>(
    String(currentProfile.targetYear || new Date().getFullYear()),
  );
  const [report, setReport] = useState<ExtendedHopBanReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [errorRetryable, setErrorRetryable] = useState(false);
  const [alertScrollSeq, setAlertScrollSeq] = useState(0);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const seqRef = useRef(0);
  const alertRef = useRef<HTMLDivElement | null>(null);
  const reportRef = useRef<HTMLDivElement | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    if (!errorMsg || alertScrollSeq === 0) return;
    alertRef.current?.scrollIntoView?.({
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      block: 'nearest',
    });
  }, [errorMsg, alertScrollSeq]);

  useEffect(() => {
    if (!report) return;
    reportRef.current?.scrollIntoView?.({
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      block: 'start',
    });
  }, [report]);

  useEffect(() => {
    setCopiedSummary(false);
  }, [modeTab]);

  useEffect(() => {
    isMountedRef.current = true;
    registerAbortPending?.(() => {
      seqRef.current++;
      abortRef.current?.abort();
      abortRef.current = null;
      if (isMountedRef.current) {
        setLoading(false);
      }
    });
    return () => {
      registerAbortPending?.(null);
      isMountedRef.current = false;
      seqRef.current++;
      abortRef.current?.abort();
      abortRef.current = null;
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
        copyTimerRef.current = null;
      }
    };
  }, [registerAbortPending]);

  useEffect(() => {
    seqRef.current++;
    abortRef.current?.abort();
    abortRef.current = null;
    setLoading(false);
    if (!isActive) return;
    setReport(null);
    setErrorMsg(null);
    setErrorRetryable(false);
    setCopiedSummary(false);
    setSilo(currentProfile.activeSilo ?? 'nam-phai');
    setTargetYearDraft(String(currentProfile.targetYear || new Date().getFullYear()));
    setPersonA(profileToForm(currentProfile, 'Người thứ nhất (A)', currentProfile.gender));
    setPersonB(
      initialPartnerProfile
        ? profileToForm(initialPartnerProfile, 'Người thứ hai (B)', initialPartnerProfile.gender)
        : emptyPartner(currentProfile.gender),
    );
  }, [isActive, currentProfile, initialPartnerProfile]);

  function invalidatePendingReport() {
    seqRef.current++;
    abortRef.current?.abort();
    abortRef.current = null;
    setReport(null);
    setErrorMsg(null);
    setErrorRetryable(false);
    setCopiedSummary(false);
    setLoading(false);
  }

  async function handleCopySummary() {
    if (!report) return;
    const activeEval: ExtendedHopBanModeEvaluation =
      modeTab === 'HON_NHAN'
        ? report.honNhan
        : modeTab === 'CHA_ME_CON_CAI'
          ? report.chaMeConCai
          : modeTab === 'BAN_BE_DONG_NGHIEP' && report.banBeDongNghiep
            ? report.banBeDongNghiep
            : report.hopTac;
    const summaryText = buildHopBanSummaryText(report, activeEval, MODE_TAB_META[modeTab].label);
    const ok = await copyTextWithFallback(summaryText);
    if (!ok || !isMountedRef.current) return;
    setCopiedSummary(true);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      copyTimerRef.current = null;
      if (isMountedRef.current) {
        setCopiedSummary(false);
      }
    }, 2200);
  }

  function handlePrintSummary() {
    if (typeof window !== 'undefined' && typeof window.print === 'function') {
      window.print();
    }
  }

  function handleSwapAB() {
    invalidatePendingReport();
    const translateDefaultLabel = (name: string, fromDefault: string, toDefault: string) =>
      name.trim() === fromDefault ? toDefault : name;
    const nextA: CompactPersonForm = {
      ...personB,
      fullName: translateDefaultLabel(personB.fullName, 'Người thứ hai (B)', 'Người thứ nhất (A)'),
    };
    const nextB: CompactPersonForm = {
      ...personA,
      fullName: translateDefaultLabel(personA.fullName, 'Người thứ nhất (A)', 'Người thứ hai (B)'),
    };
    setPersonA(nextA);
    setPersonB(nextB);
  }

  async function resolvePersonSolar(
    form: CompactPersonForm,
    signal: AbortSignal,
  ): Promise<ResolvedSolarCoords | undefined> {
    if (form.calendarType !== 'lunar') return undefined;
    const res = await convertCalendar(
      {
        mode: 'lunar-to-solar',
        year: Number(form.year),
        month: Number(form.month),
        day: Number(form.day),
        isLeapMonth: form.isLeapMonth,
        calendarMode: form.source.calendarMode || 'VN_HISTORICAL',
        leapMonthPolicy: form.source.leapMonthPolicy || 'keep',
        location: form.birthLocation.trim() || 'Hà Nội',
      },
      signal,
    );
    return {
      year: res.solar.year,
      month: res.solar.month,
      day: res.solar.day,
    };
  }

  async function handleRunHopBan() {
    const showValidationError = (message: string) => {
      setErrorRetryable(false);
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
    setErrorRetryable(false);
    try {
      let solarA: ResolvedSolarCoords | undefined;
      let solarB: ResolvedSolarCoords | undefined;
      if (personA.calendarType === 'lunar' || personB.calendarType === 'lunar') {
        [solarA, solarB] = await Promise.all([
          resolvePersonSolar(personA, controller.signal),
          resolvePersonSolar(personB, controller.signal),
        ]);
        if (seq !== seqRef.current || controller.signal.aborted) return;
      }

      const pA = toBirthInputPayload(formToProfile(personA, silo, parsedTargetYear, solarA));
      const pB = toBirthInputPayload(formToProfile(personB, silo, parsedTargetYear, solarB));
      const res = (await fetchHopBan(
        {
          personA: pA,
          personB: pB,
          activeSilo: silo,
          targetYear: parsedTargetYear,
          mode: modeTab as WebHopBanMode,
        },
        controller.signal,
      )) as ExtendedHopBanReport;
      if (seq !== seqRef.current || controller.signal.aborted) return;
      if (modeTab === 'BAN_BE_DONG_NGHIEP' && !res.banBeDongNghiep) {
        setModeTab('HON_NHAN');
      }
      setReport(res);
    } catch (err: unknown) {
      if (
        (err instanceof DOMException && err.name === 'AbortError') ||
        (err instanceof Error && err.name === 'AbortError')
      ) {
        return;
      }
      if (seq !== seqRef.current) return;
      const isBadRequest = err instanceof ApiClientError && err.status === 400;
      setErrorRetryable(!isBadRequest);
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

  const isAnyUnknown =
    personA.hourMode === 'UNKNOWN_3_PILLAR' || personB.hourMode === 'UNKNOWN_3_PILLAR';
  const isThreePillarReport = report?.precision === 'INVARIANT_3_PILLAR';

  const content = (
    <>
      {/* Editorial Header */}
      {inline ? (
        <header className="min-w-0 flex flex-col gap-1.5 border-b border-[var(--border-fine)] pb-3.5">
          <div className="flex items-center gap-2">
            <HeartHandshake
              size={15}
              strokeWidth={1.6}
              aria-hidden="true"
              style={{ color: 'var(--vermilion-ink)', flexShrink: 0 }}
            />
            <p className="vm-kicker-label m-0">
              HỢP BÀN 2 LÁ SỐ · TỬ VI × BÁT TỰ × PHI TỨ HÓA
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            <h1 id="hopban-workspace-title" className="vm-expert-h2 m-0 min-w-0 break-words">
              Đối Chiếu Độ Hòa Hợp 2 Lá Số
            </h1>
            <TermHelpPopover term="Hợp Bàn 2 Lá Số">
              Đối chiếu song song 2 lá số Tử Vi &amp; Bát Tự để thấy điểm tương trợ và điểm dễ lệch nhịp giữa hai người, kèm gợi ý cách dung hòa.
            </TermHelpPopover>
          </div>
          <p className="m-0 text-sm leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
            Soi chiếu 5 trụ cột tất định: cốt cách Mệnh – Phúc, cung chuyên trách, Phi Tứ Hóa 4 tầng, Dụng Thần Bát Tự và nhịp Đại Hạn — chạy hoàn toàn riêng tư trên trình duyệt.
          </p>
        </header>
      ) : (
        <div className="vm-card-header flex-wrap gap-2" style={{ marginBottom: 0 }}>
          <div className="min-w-0">
            <span className="vm-section-index">SONG BÀN ĐỐI CHIẾU TẤT ĐỊNH · TỬ VI × PHI HÓA × BÁT TỰ</span>
            <div className="flex flex-wrap items-center gap-1.5 min-w-0" style={{ marginTop: '0.2rem' }}>
              <h2 id="hopban-modal-title" className="vm-section-title min-w-0 break-words" style={{ margin: 0 }}>
                Hợp Bàn Đôi Bên — 4 Chế Độ Đối Chiếu
              </h2>
              <TermHelpPopover term="Hợp Bàn Đôi Bên" contentClassName="z-[120]">
                Đối chiếu song song 2 lá số Tử Vi &amp; Bát Tự để thấy điểm tương trợ và điểm dễ lệch nhịp giữa hai người, kèm gợi ý cách dung hòa.
              </TermHelpPopover>
            </div>
            <p className="vm-subtitle break-words">
              Đối chiếu 5 trụ cột toán học cho Hôn nhân, Đối tác làm ăn, Cha mẹ – Con cái và Bạn bè – Đồng nghiệp: cốt cách Mệnh – Phúc, cung chuyên trách, Phi Hóa đa tầng, Dụng Thần Bát Tự và nhịp Đại Hạn.
            </p>
          </div>
          {onClose && (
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
          )}
        </div>
      )}

      {/* 4-Mode Relationship Lens Bar (Pre-Compute Selection) */}
      {!report && (
        <div
          data-testid="hopban-relationship-modes"
          role="group"
          aria-label="Chọn loại quan hệ đối chiếu"
          className="grid grid-cols-2 sm:grid-cols-4 gap-2 min-w-0"
        >
          {ALL_MODES.map((modeKey) => {
            const isSelected = modeTab === modeKey;
            return (
              <button
                key={modeKey}
                type="button"
                data-testid={`hopban-mode-preset-${modeKey}`}
                aria-pressed={isSelected}
                onClick={() => setModeTab(modeKey)}
                className={`vm-btn vm-btn-sm min-h-[44px] justify-start text-left whitespace-normal ${
                  isSelected ? 'vm-btn-primary' : ''
                }`}
                style={{ minHeight: '44px' }}
              >
                {renderModeIcon(modeKey)}
                <span>{MODE_PRESET_LABELS[modeKey]}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Dual Input Grid */}
      <div
        className={
          inline
            ? 'grid grid-cols-1 lg:grid-cols-2 gap-4 min-w-0'
            : 'min-w-0 grid gap-3.5'
        }
        style={
          inline
            ? undefined
            : { gridTemplateColumns: 'repeat(auto-fit, minmax(min(260px, 100%), 1fr))' }
        }
      >
        <HopBanPersonCard
          tag="A"
          title="Lá số Người thứ nhất (A)"
          form={personA}
          savedProfiles={savedProfiles}
          onChange={(next) => {
            invalidatePendingReport();
            setPersonA(next);
          }}
          onClearError={() => {
            setErrorMsg(null);
            setErrorRetryable(false);
          }}
        />
        <HopBanPersonCard
          tag="B"
          title="Lá số Người thứ hai (B)"
          form={personB}
          savedProfiles={savedProfiles}
          onChange={(next) => {
            invalidatePendingReport();
            setPersonB(next);
          }}
          onClearError={() => {
            setErrorMsg(null);
            setErrorRetryable(false);
          }}
        />
      </div>

      {isAnyUnknown && (
        <div
          data-testid="hopban-3pillar-banner"
          role="status"
          className="vm-callout min-w-0 flex items-start gap-2 text-sm"
          style={{ color: 'var(--ink-deep)' }}
        >
          <Info size={16} strokeWidth={1.5} className="shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            {isThreePillarReport && report?.precisionNoticeVi
              ? report.precisionNoticeVi
              : THREE_PILLAR_BANNER_DEFAULT}
          </span>
        </div>
      )}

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
              const val = e.target.value;
              const nextSilo: ActiveSiloMode =
                val === 'toan-thu' || val === 'bac-phai-phi-tinh' ? val : 'nam-phai';
              invalidatePendingReport();
              setSilo(nextSilo);
            }}
          >
            <option value="nam-phai">Tử Vi Nam Phái (VN)</option>
            <option value="toan-thu">Đẩu Số Toàn Thư</option>
            <option value="bac-phai-phi-tinh">Bắc Phái Phi Tinh</option>
          </select>

          <label htmlFor="hopban-year" className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-secondary)' }}>
            Năm xem hạn:
          </label>
          <input
            id="hopban-year"
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            placeholder={String(new Date().getFullYear())}
            className="vm-input mono"
            style={{ width: '96px', minHeight: '44px' }}
            value={targetYearDraft}
            onChange={(e) => {
              invalidatePendingReport();
              setTargetYearDraft(digitsOnly(e.target.value, 4));
            }}
          />

          <button
            type="button"
            data-testid="hopban-swap-ab-btn"
            className="vm-btn vm-btn-sm min-h-[44px]"
            style={{ minHeight: '44px' }}
            onClick={handleSwapAB}
          >
            <ArrowLeftRight size={15} strokeWidth={1.5} aria-hidden="true" />
            <span>Đổi chiều A ↔ B</span>
          </button>
        </div>

        <button
          type="button"
          data-testid="run-hopban-btn"
          className="vm-btn vm-btn-primary w-full sm:w-auto"
          style={{ minHeight: '44px' }}
          aria-busy={loading}
          onClick={() => void handleRunHopBan()}
        >
          <HeartHandshake size={16} strokeWidth={1.5} aria-hidden="true" />
          <span>{loading ? 'Đang lập 2 lá số & đối chiếu...' : 'Đối chiếu Hợp bàn 2 lá số'}</span>
        </button>
      </div>

      {errorMsg && (
        <div
          ref={alertRef}
          className="vm-callout min-w-0 flex flex-wrap items-center justify-between gap-2"
          role="alert"
          style={{ color: 'var(--vermilion-ink)' }}
        >
          <span className="min-w-0 flex-1">{errorMsg}</span>
          {errorRetryable && (
            <button
              type="button"
              data-testid="hopban-retry-btn"
              className="vm-btn vm-btn-sm min-h-[44px] shrink-0"
              style={{ minHeight: '44px' }}
              onClick={() => void handleRunHopBan()}
            >
              <RefreshCw size={14} strokeWidth={1.5} aria-hidden="true" />
              <span>Thử lại</span>
            </button>
          )}
        </div>
      )}

      {!report && !loading && (
        <div data-testid="hopban-precompute-cue" className="vm-callout min-w-0 flex flex-col gap-1.5">
          <strong style={{ color: 'var(--ink-deep)', fontSize: '0.9375rem' }}>
            Sẵn sàng đối chiếu song bàn ({MODE_PRESET_LABELS[modeTab]})
          </strong>
          <p style={{ margin: 0 }}>
            Nhấn &ldquo;Đối chiếu Hợp bàn 2 lá số&rdquo; để so sánh đồng thời 4 chế độ (Hôn nhân &amp; Gia đạo, Hợp tác kinh doanh, Cha mẹ – Con cái, Bạn bè – Đồng nghiệp) qua 5 trụ cột: Mệnh–Phúc, cung chuyên trách, Phi Hóa đa tầng, Dụng Thần Bát Tự và nhịp Đại Hạn.
          </p>
          <p style={{ margin: 0, fontSize: '0.8125rem', color: 'var(--ink-muted)' }}>
            Nếu một trong hai người chưa rõ giờ sinh, có thể tích &ldquo;Chưa rõ giờ sinh (Đối chiếu Bát Tự 3 trụ)&rdquo; để đối chiếu Bát Tự ngay.
          </p>
        </div>
      )}

      {loading && !report && (
        <div data-testid="hopban-loading-cue" className="vm-callout min-w-0" aria-live="polite">
          Đang an song bàn Tử Vi, đối chiếu Phi Hóa đa tầng và Dụng Thần Bát Tự cho hai người...
        </div>
      )}

      {report && (
        <HopBanReportView
          report={report}
          modeTab={modeTab}
          onModeTabChange={setModeTab}
          inline={inline}
          isAnyUnknown={isAnyUnknown}
          copiedSummary={copiedSummary}
          onCopySummary={() => void handleCopySummary()}
          onPrintSummary={handlePrintSummary}
          reportRef={reportRef}
        />
      )}
    </>
  );

  if (inline) {
    return (
      <section
        data-testid="hopban-inline-workspace"
        aria-labelledby="hopban-workspace-title"
        className="vm-expert-card w-full max-w-[1040px] mx-auto min-w-0 flex flex-col gap-4"
      >
        {content}
      </section>
    );
  }

  return <div className="min-w-0 flex flex-col gap-4">{content}</div>;
}
