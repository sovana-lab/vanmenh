import type { RefObject } from 'react';
import {
  ArrowLeftRight,
  Check,
  CheckCircle2,
  Compass,
  Copy,
  Info,
  Layers,
  Printer,
  ShieldAlert,
  Star,
} from 'lucide-react';
import { handleRovingTabKeyDown } from '../../lib/useDialogA11y';
import { TermHelpPopover } from '../ui/term-help-popover';
import { ScoreRing, renderModeIcon } from './HopBanSharedUi';
import {
  ALL_MODES,
  BAZI_RESONANCE_DETAIL_RE,
  MODE_TAB_META,
  PHI_HOA_LAYER_LABELS,
  THREE_PILLAR_BANNER_DEFAULT,
  type ExtendedHopBanMode,
  type ExtendedHopBanModeEvaluation,
  type ExtendedHopBanReport,
} from './hopBanTypes';

export interface HopBanReportViewProps {
  report: ExtendedHopBanReport;
  modeTab: ExtendedHopBanMode;
  onModeTabChange: (mode: ExtendedHopBanMode) => void;
  inline: boolean;
  isAnyUnknown: boolean;
  copiedSummary: boolean;
  onCopySummary: () => void;
  onPrintSummary: () => void;
  reportRef: RefObject<HTMLDivElement>;
}

export function HopBanReportView({
  report,
  modeTab,
  onModeTabChange,
  inline,
  isAnyUnknown,
  copiedSummary,
  onCopySummary,
  onPrintSummary,
  reportRef,
}: HopBanReportViewProps) {
  const availableModes: readonly ExtendedHopBanMode[] = report.banBeDongNghiep
    ? ALL_MODES
    : ['HON_NHAN', 'HOP_TAC', 'CHA_ME_CON_CAI'];

  const activeEval: ExtendedHopBanModeEvaluation =
    modeTab === 'HON_NHAN'
      ? report.honNhan
      : modeTab === 'CHA_ME_CON_CAI'
        ? report.chaMeConCai
        : modeTab === 'BAN_BE_DONG_NGHIEP' && report.banBeDongNghiep
          ? report.banBeDongNghiep
          : report.hopTac;

  const isThreePillarReport = report.precision === 'INVARIANT_3_PILLAR';
  const rawFlights = report.layeredPhiHoaFlights?.[modeTab] ?? report.crossPhiHoaFlights ?? [];
  const showPhiHoa = !isThreePillarReport && rawFlights.length > 0;
  const flightsAToB = rawFlights.filter((fl) => fl.direction === 'A_TO_B');
  const flightsBToA = rawFlights.filter((fl) => fl.direction === 'B_TO_A');

  const baziResonanceHighlights: Array<{ kind: 'cat' | 'caution'; text: string }> = [];
  const seenBazi = new Set<string>();
  for (const pil of activeEval.pillars) {
    for (const h of pil.highlightsVi) {
      if (BAZI_RESONANCE_DETAIL_RE.test(h) && !seenBazi.has(h)) {
        seenBazi.add(h);
        baziResonanceHighlights.push({ kind: 'cat', text: h });
      }
    }
    for (const c of pil.cautionsVi) {
      if (BAZI_RESONANCE_DETAIL_RE.test(c) && !seenBazi.has(c)) {
        seenBazi.add(c);
        baziResonanceHighlights.push({ kind: 'caution', text: c });
      }
    }
  }

  return (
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
      {isThreePillarReport && (
        <div
          data-testid={isAnyUnknown ? 'hopban-precision-notice' : 'hopban-3pillar-banner'}
          className="vm-callout min-w-0 flex items-start gap-2 text-sm"
          style={{ color: 'var(--ink-deep)' }}
        >
          <Info size={16} strokeWidth={1.5} className="shrink-0 mt-0.5" aria-hidden="true" />
          <span>{report.precisionNoticeVi || THREE_PILLAR_BANNER_DEFAULT}</span>
        </div>
      )}

      {/* Mode Tabs */}
      <div className="min-w-0" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', flexWrap: 'wrap' }}>
        <div
          role="tablist"
          aria-label="Chọn góc nhìn Hợp bàn"
          className="min-w-0 max-w-full"
          style={{ display: 'inline-flex', gap: '0.45rem', flexWrap: 'wrap', maxWidth: '100%' }}
        >
          {availableModes.map((modeKey, idx) => {
            const modeEval =
              modeKey === 'HON_NHAN'
                ? report.honNhan
                : modeKey === 'HOP_TAC'
                  ? report.hopTac
                  : modeKey === 'CHA_ME_CON_CAI'
                    ? report.chaMeConCai
                    : report.banBeDongNghiep!;
            const isSelected = modeTab === modeKey;
            return (
              <button
                key={modeKey}
                id={`hopban-tab-${modeKey}`}
                type="button"
                role="tab"
                aria-selected={isSelected}
                aria-controls="hopban-mode-tabpanel"
                tabIndex={isSelected ? 0 : -1}
                className={`vm-btn vm-btn-sm max-w-full whitespace-normal text-left ${isSelected ? 'vm-btn-primary' : ''}`}
                style={{ minHeight: '44px' }}
                onClick={() => onModeTabChange(modeKey)}
                onKeyDown={(e) =>
                  handleRovingTabKeyDown(e, idx, availableModes.length, (nextIdx) =>
                    onModeTabChange(availableModes[nextIdx]!),
                  )
                }
              >
                {renderModeIcon(modeKey)}
                <span>
                  {MODE_TAB_META[modeKey].label} ({modeEval.totalScore}/100)
                </span>
              </button>
            );
          })}
        </div>

        <div
          data-testid="hopban-report-actions"
          className="flex flex-wrap items-center gap-2 min-w-0 max-w-full"
        >
          <span className="vm-badge vm-badge-gold max-w-full whitespace-normal text-left">
            {activeEval.bondTypeLabelVi}
          </span>
          <button
            type="button"
            data-testid="hopban-copy-summary-btn"
            className="vm-btn vm-btn-sm min-h-[44px] inline-flex items-center gap-1.5"
            onClick={onCopySummary}
          >
            {copiedSummary ? (
              <Check size={14} strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <Copy size={14} strokeWidth={1.75} aria-hidden="true" />
            )}
            <span>{copiedSummary ? 'Đã sao chép tóm tắt' : 'Sao chép tóm tắt Hợp Bàn'}</span>
          </button>
          <button
            type="button"
            data-testid="hopban-print-summary-btn"
            className="vm-btn vm-btn-sm min-h-[44px] inline-flex items-center gap-1.5"
            onClick={onPrintSummary}
          >
            <Printer size={14} strokeWidth={1.75} aria-hidden="true" />
            <span>In tóm tắt</span>
          </button>
        </div>
      </div>

      <div
        id="hopban-mode-tabpanel"
        role="tabpanel"
        aria-labelledby={`hopban-tab-${modeTab}`}
        tabIndex={0}
        className="flex flex-col gap-4 min-w-0"
      >
        {/* Score Banner with Radial Ring */}
        <div
          data-testid="hopban-score-banner"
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
                  key={`star-${idx}`}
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

          <div className="min-w-0 flex items-center gap-3">
            <ScoreRing score={activeEval.totalScore} />
            <div className="min-w-0 text-left sm:text-right">
              <div className="mono" style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--vermilion-ink)', lineHeight: 1 }}>
                {activeEval.totalScore}
                <span style={{ fontSize: '0.95rem', fontWeight: 500, color: 'var(--ink-muted)' }}>/100</span>
              </div>
              <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', marginTop: '0.25rem' }}>
                Điểm tương hợp tổng thể
              </div>
            </div>
          </div>
        </div>

        {/* Side-by-Side Core Chart Summaries */}
        <div className="min-w-0" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(240px, 100%), 1fr))', gap: '0.75rem' }}>
          {[report.personA, report.personB].map((ps, idx) => {
            const psIsThreePillar = isThreePillarReport || ps.hasConfirmedHour === false;
            return (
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
                  {ps.label} · {ps.lunarYearCanChiVi}
                  {!psIsThreePillar ? ` (${ps.cucNameVi})` : ''}
                </strong>
                <div style={{ color: 'var(--ink-secondary)' }}>
                  <strong>Nạp âm:</strong> {ps.napAmVi}
                </div>

                {psIsThreePillar ? (
                  <>
                    {ps.baziThreePillarsVi && (
                      <div style={{ color: 'var(--ink-secondary)' }}>
                        <strong>Bát Tự 3 trụ:</strong> {ps.baziThreePillarsVi}
                      </div>
                    )}
                    <div style={{ color: 'var(--ink-secondary)' }}>
                      <strong>Nhật Chủ Bát Tự:</strong> {ps.dayMasterVi} ({ps.dayMasterElementVi}) ·{' '}
                      <strong>Dụng/Hỷ Thần:</strong> {ps.dungThanElementVi}, {ps.hyThanElementVi}
                    </div>
                    <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                      12 cung Tử Vi: Chưa áp dụng (thiếu giờ sinh)
                    </div>
                  </>
                ) : (
                  <>
                    <div style={{ color: 'var(--ink-secondary)' }}>
                      <strong>Hệ cốt cách:</strong> {ps.archetypeLabelVi}
                    </div>
                    <div style={{ color: 'var(--ink-secondary)' }}>
                      <strong>Mệnh ({ps.menhBranchVi}):</strong> {(ps.menhMajorStars ?? []).join(', ') || 'Vô Chính Diệu'} ·{' '}
                      {modeTab === 'CHA_ME_CON_CAI' ? (
                        <>
                          <strong>Phụ Mẫu:</strong>{' '}
                          {(ps.phuMauMajorStars ?? []).join(', ') || 'Vô Chính Diệu'} ·{' '}
                          <strong>Tử Tức:</strong>{' '}
                          {(ps.tuTucMajorStars ?? []).join(', ') || 'Vô Chính Diệu'}
                        </>
                      ) : modeTab === 'BAN_BE_DONG_NGHIEP' ? (
                        <>
                          <strong>Nô Bộc:</strong>{' '}
                          {(ps.noBocMajorStars ?? []).join(', ') || 'Vô Chính Diệu'} ·{' '}
                          <strong>Huynh Đệ:</strong>{' '}
                          {(ps.huynhDeMajorStars ?? []).join(', ') || 'Vô Chính Diệu'}
                        </>
                      ) : (
                        <>
                          <strong>{modeTab === 'HON_NHAN' ? 'Phu Thê' : 'Quan Lộc'}:</strong>{' '}
                          {((modeTab === 'HON_NHAN' ? ps.phuTheMajorStars : ps.quanLocMajorStars) ?? []).join(', ') || 'Vô Chính Diệu'}
                        </>
                      )}
                    </div>
                    <div style={{ color: 'var(--ink-secondary)' }}>
                      <strong>Phúc Đức:</strong> {(ps.phucDucMajorStars ?? []).join(', ') || 'Vô Chính Diệu'} ·{' '}
                      <strong>Tài Bạch:</strong> {(ps.taiBachMajorStars ?? []).join(', ') || 'Vô Chính Diệu'}
                    </div>
                    <div style={{ color: 'var(--ink-secondary)' }}>
                      <strong>Nhật Chủ Bát Tự:</strong> {ps.dayMasterVi} ({ps.dayMasterElementVi}) ·{' '}
                      <strong>Dụng/Hỷ Thần:</strong> {ps.dungThanElementVi}, {ps.hyThanElementVi}
                    </div>
                    <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                      Vận hiện tại: {ps.activeDaiHanRange} (Cung {ps.activeDaiHanPalaceName})
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>

        {/* Palace Superposition */}
        {report.palaceSuperposition && !isThreePillarReport && (
          <div
            data-testid="hopban-palace-superposition"
            className="min-w-0"
            style={{
              padding: '0.85rem 1rem',
              background: 'var(--bg-recessed)',
              border: '1px solid var(--border-fine)',
              borderRadius: 'var(--radius-sm)',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.4rem',
              fontSize: '0.8125rem',
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
              <strong style={{ fontSize: '0.9375rem', color: 'var(--ink-deep)' }}>
                Chồng Bàn Tọa Độ Mệnh – Thân
              </strong>
              <span className="vm-badge vm-badge-gold">{report.palaceSuperposition.menhBranchRelationVi}</span>
            </div>
            <div style={{ color: 'var(--ink-secondary)' }}>
              <strong>{report.personA.label} → {report.personB.label}:</strong> Mệnh đóng tại cung{' '}
              {report.palaceSuperposition.aMenhInBPalace}, Thân tại cung {report.palaceSuperposition.aThanInBPalace}
            </div>
            <div style={{ color: 'var(--ink-secondary)' }}>
              <strong>{report.personB.label} → {report.personA.label}:</strong> Mệnh đóng tại cung{' '}
              {report.palaceSuperposition.bMenhInAPalace}, Thân tại cung {report.palaceSuperposition.bThanInAPalace}
            </div>
            {report.palaceSuperposition.notesVi.length > 0 && (
              <ul style={{ margin: '0.2rem 0 0', paddingLeft: '1.1rem', color: 'var(--ink-secondary)' }}>
                {report.palaceSuperposition.notesVi.map((note, idx) => (
                  <li key={`sup-note-${idx}`}>{note}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        {/* 4-Trụ Bát Tự Resonance Highlights */}
        <div
          data-testid="hopban-bazi-resonance-card"
          className="min-w-0"
          style={{
            padding: '0.85rem 1rem',
            background: 'var(--bg-recessed)',
            border: '1px solid var(--border-fine)',
            borderRadius: 'var(--radius-sm)',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.45rem',
            fontSize: '0.8125rem',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
            <strong
              className="inline-flex items-center gap-1.5"
              style={{ fontSize: '0.9375rem', color: 'var(--ink-deep)' }}
            >
              <Layers size={15} strokeWidth={1.6} aria-hidden="true" style={{ color: 'var(--astral-gold-ink)' }} />
              <span>Cộng Hưởng Bát Tự Tứ Trụ &amp; Dụng Thần Bổ Trợ</span>
            </strong>
            <span className="vm-badge">
              {report.personA.dayMasterVi} ({report.personA.dayMasterElementVi}) ↔ {report.personB.dayMasterVi} ({report.personB.dayMasterElementVi})
            </span>
          </div>
          <div style={{ color: 'var(--ink-secondary)' }}>
            <strong>Dụng / Hỷ Thần đối ứng:</strong> {report.personA.label} cần{' '}
            <strong style={{ color: 'var(--ink-deep)' }}>
              {report.personA.dungThanElementVi}, {report.personA.hyThanElementVi}
            </strong>{' '}
            · {report.personB.label} cần{' '}
            <strong style={{ color: 'var(--ink-deep)' }}>
              {report.personB.dungThanElementVi}, {report.personB.hyThanElementVi}
            </strong>
          </div>
          {baziResonanceHighlights.length > 0 && (
            <div className="flex flex-col gap-1.5 pt-0.5">
              {baziResonanceHighlights.slice(0, 4).map((item, idx) => (
                <div
                  key={`bazi-res-${idx}`}
                  className="flex items-start gap-1.5"
                  style={{ color: item.kind === 'caution' ? 'var(--vermilion-ink)' : 'var(--ink-secondary)' }}
                >
                  {item.kind === 'caution' ? (
                    <ShieldAlert size={14} strokeWidth={1.5} className="shrink-0 mt-0.5" aria-hidden="true" />
                  ) : (
                    <CheckCircle2
                      size={14}
                      strokeWidth={1.5}
                      color="var(--elem-moc)"
                      className="shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                  )}
                  <span>{item.text}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Bắc Phái Phi Tinh Analysis */}
        {report.bacPhaiAnalysis && !isThreePillarReport && (
          <div
            data-testid="hopban-bac-phai-analysis"
            className="min-w-0"
            style={{
              padding: '0.8rem 0.95rem',
              background: 'var(--bg-recessed)',
              border: '1px solid var(--border-strong)',
              borderRadius: 'var(--radius-sm)',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.4rem',
              fontSize: '0.8125rem',
            }}
          >
            <strong style={{ fontSize: '0.9375rem', color: 'var(--ink-deep)' }}>
              Luận Giải Bắc Phái Phi Tinh · Lai Nhân Cung &amp; Tự Hóa
            </strong>
            <div style={{ color: 'var(--ink-secondary)' }}>
              <strong>Lai Nhân Cung:</strong> {report.personA.label} ({report.bacPhaiAnalysis.personALaiNhanPalace}) ·{' '}
              {report.personB.label} ({report.bacPhaiAnalysis.personBLaiNhanPalace})
            </div>
            {report.bacPhaiAnalysis.laiNhanCrossHighlightsVi.map((item, idx) => (
              <div key={`bp-ln-${idx}`} style={{ color: 'var(--ink-secondary)' }}>
                • {item}
              </div>
            ))}
            {report.bacPhaiAnalysis.tuHoaCollisionsVi.map((item, idx) => (
              <div key={`bp-th-${idx}`} style={{ color: 'var(--astral-gold-ink)' }}>
                • {item}
              </div>
            ))}
            {report.bacPhaiAnalysis.songKyAlertsVi.map((item, idx) => (
              <div key={`bp-sk-${idx}`} style={{ color: 'var(--vermilion-ink)' }}>
                • {item}
              </div>
            ))}
          </div>
        )}

        {/* 5 Pillars Breakdown */}
        <div className="min-w-0">
          <h3 style={{ margin: '0 0 0.65rem', fontSize: '1rem', fontWeight: 700, color: 'var(--ink-deep)' }}>
            Phân Tích 5 Trụ Cột Tương Tác
          </h3>
          <div className="min-w-0" style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            {activeEval.pillars.map((pil) => {
              const isNotApplicable = pil.applicable === false || pil.maxScore <= 0;
              const pct =
                pil.maxScore > 0
                  ? Math.min(100, Math.max(0, Math.round((pil.score / pil.maxScore) * 100)))
                  : 0;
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
                    <span
                      className="mono"
                      style={{
                        fontSize: '0.8125rem',
                        fontWeight: 700,
                        color: isNotApplicable ? 'var(--ink-muted)' : 'var(--astral-gold-ink)',
                      }}
                    >
                      {isNotApplicable
                        ? pil.verdictVi || 'Chưa áp dụng (thiếu giờ sinh)'
                        : `${pil.score}/${pil.maxScore}đ · ${pil.verdictVi}`}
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
                    {!isNotApplicable && (
                      <div
                        style={{
                          width: `${pct}%`,
                          height: '100%',
                          background:
                            pct >= 70
                              ? 'var(--elem-moc)'
                              : pct >= 50
                                ? 'var(--astral-gold)'
                                : 'var(--vermilion-anchor)',
                        }}
                      />
                    )}
                  </div>
                  {pil.highlightsVi.map((h, idx) => (
                    <div key={`${pil.id}-hl-${idx}`} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.35rem', fontSize: '0.8125rem', color: 'var(--ink-secondary)', marginTop: '0.2rem' }}>
                      <CheckCircle2 size={14} strokeWidth={1.5} color="var(--elem-moc)" style={{ flexShrink: 0, marginTop: '0.15rem' }} aria-hidden="true" />
                      <span>{h}</span>
                    </div>
                  ))}
                  {pil.cautionsVi.map((c, idx) => (
                    <div key={`${pil.id}-ct-${idx}`} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.35rem', fontSize: '0.8125rem', color: 'var(--vermilion-ink)', marginTop: '0.2rem' }}>
                      <ShieldAlert size={14} strokeWidth={1.5} style={{ flexShrink: 0, marginTop: '0.15rem' }} aria-hidden="true" />
                      <span>{c}</span>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </div>

        {/* Cross-Chart Phi Hóa Flights (Grouped A -> B vs B -> A) */}
        {showPhiHoa && (
          <div className="min-w-0">
            <div className="min-w-0" style={{ margin: '0 0 0.55rem', display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
              <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: 'var(--ink-deep)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <ArrowLeftRight size={16} strokeWidth={1.5} aria-hidden="true" />
                <span>Mạch Phi Hóa Bay Chéo Giữa Hai Lá Số</span>
              </h3>
              <TermHelpPopover term="Mạch Phi Hóa Bay Chéo" contentClassName={inline ? undefined : 'z-[120]'}>
                Cách lá số người này kích hoạt cảm xúc, tài lộc hoặc áp lực lên cung của người kia. Phi Lộc/Khoa là nâng đỡ; Phi Kỵ là điểm dễ vướng mắc cần trao đổi rõ.
              </TermHelpPopover>
            </div>
            <div className="min-w-0 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                {
                  key: 'a-to-b',
                  title: `${report.personA.label} → ${report.personB.label}`,
                  items: flightsAToB,
                },
                {
                  key: 'b-to-a',
                  title: `${report.personB.label} → ${report.personA.label}`,
                  items: flightsBToA,
                },
              ]
                .filter((grp) => grp.items.length > 0)
                .map((grp) => (
                  <div
                    key={grp.key}
                    data-testid={`hopban-phi-hoa-group-${grp.key}`}
                    className="min-w-0 flex flex-col gap-2"
                  >
                    <div className="text-xs font-bold" style={{ color: 'var(--ink-deep)' }}>
                      {grp.title}
                    </div>
                    {grp.items.map((fl, i) => {
                      const flightImpact = fl.impactByMode?.[modeTab] ?? fl.impact;
                      const flightNote = fl.noteByMode?.[modeTab] ?? fl.noteVi;
                      const layerLabel = fl.sourceLayer
                        ? PHI_HOA_LAYER_LABELS[fl.sourceLayer]
                        : null;
                      return (
                        <div
                          key={`${fl.direction}-${fl.sourceLayer ?? 'BASE'}-${fl.transform}-${fl.targetPalaceName}-${i}`}
                          className="min-w-0 flex flex-col gap-1.5"
                          style={{
                            padding: '0.6rem 0.75rem',
                            background: 'var(--bg-recessed)',
                            border: '1px solid var(--border-fine)',
                            borderRadius: 'var(--radius-xs)',
                            fontSize: '0.8125rem',
                          }}
                        >
                          <div className="min-w-0 flex flex-wrap items-center justify-between gap-1.5">
                            <span
                              className={`vm-badge max-w-full text-left whitespace-normal min-w-0 ${
                                flightImpact === 'CAT'
                                  ? 'vm-badge-consensus'
                                  : flightImpact === 'CANH_BAO'
                                    ? 'vm-badge-vermilion'
                                    : ''
                              }`}
                            >
                              {fl.transform} ({fl.starName}) → {fl.targetPalaceName}
                            </span>
                            <div className="flex flex-wrap items-center gap-1">
                              {layerLabel && (
                                <span className="vm-badge" style={{ fontSize: '0.75rem' }}>
                                  {layerLabel}
                                  {fl.sourcePalaceName ? ` (${fl.sourcePalaceName})` : ''}
                                </span>
                              )}
                              {fl.isTuHoaCollision && (
                                <span className="vm-badge vm-badge-gold" style={{ fontSize: '0.75rem' }}>
                                  Tự Hóa
                                </span>
                              )}
                              {fl.isSongKyCollision && (
                                <span className="vm-badge vm-badge-vermilion" style={{ fontSize: '0.75rem' }}>
                                  Song Kỵ
                                </span>
                              )}
                            </div>
                          </div>
                          {flightNote && (
                            <p className="m-0 text-xs leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                              {flightNote}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* Actionable Advice & Timing */}
        <div className="vm-callout min-w-0">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 700, color: 'var(--ink-deep)', marginBottom: '0.4rem' }}>
            <Compass size={16} strokeWidth={1.5} color="var(--vermilion-ink)" aria-hidden="true" />
            <span>Nguyên tắc đồng hành &amp; Thời điểm thuận lợi</span>
          </div>
          <ul style={{ margin: '0 0 0.5rem', paddingLeft: '1.2rem', fontSize: '0.875rem', lineHeight: 1.65, color: 'var(--ink-deep)' }}>
            {activeEval.actionableAdviceVi.map((adv, idx) => (
              <li key={`adv-${modeTab}-${idx}`}>{adv}</li>
            ))}
          </ul>
          <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--ink-secondary)' }}>
            <strong>Điểm rơi thời gian:</strong> {activeEval.bestTimingHintVi}
          </p>
        </div>
      </div>
    </div>
  );
}
