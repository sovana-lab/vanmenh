import { useEffect, useRef, useState } from 'react';
import { BookOpenCheck, Scale, ShieldCheck, X } from 'lucide-react';
import { AnimatePresence, m, useReducedMotion } from 'motion/react';
import { ensureClassicalCjkFont } from '../lib/loadClassicalCjkFont';
import { isRestrictedMedicalChip, isRestrictedMedicalConflict } from '../lib/textDossier';
import { useDialogA11y } from '../lib/useDialogA11y';
import type { WebFullBundle, WebRectificationViewModel } from '../types/viewModels';

export interface ScholarlyXRayDrawerProps {
  open: boolean;
  onClose: () => void;
  bundle: WebFullBundle;
  rectification?: WebRectificationViewModel | null;
}

export function ScholarlyXRayDrawer({
  open,
  onClose,
  bundle,
  rectification,
}: ScholarlyXRayDrawerProps) {
  const shouldReduceMotion = useReducedMotion();
  const [onlyClassicalQuotes, setOnlyClassicalQuotes] = useState(true);
  const dialogRef = useRef<HTMLElement | null>(null);
  useDialogA11y(open, onClose, dialogRef);

  useEffect(() => {
    if (open) {
      void ensureClassicalCjkFont();
    }
  }, [open]);

  const safeProvenanceChips = bundle.allProvenanceChips.filter(
    (c) => !isRestrictedMedicalChip(c),
  );
  const safeConflicts = bundle.conflicts.filter((cf) => !isRestrictedMedicalConflict(cf));
  const classicalChips = safeProvenanceChips.filter(
    (c) => Boolean(c.hanziOriginal || c.hanViet || c.literalMeaningVi || c.rarityPct !== undefined),
  );
  const displayedChips =
    onlyClassicalQuotes && classicalChips.length > 0 ? classicalChips : safeProvenanceChips;

  const lonCorrMin = (bundle.temporal.trueSolarTime.longitudeCorrectionMs / 60_000).toFixed(2);
  const eotMin = (bundle.temporal.trueSolarTime.eotMs / 60_000).toFixed(2);

  return (
    <AnimatePresence>
      {open && (
        <m.div
          className="vm-drawer-backdrop"
          initial={shouldReduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={shouldReduceMotion ? undefined : { opacity: 0 }}
          transition={{ duration: shouldReduceMotion ? 0 : 0.18 }}
          onClick={onClose}
        >
          <m.aside
            ref={dialogRef}
            tabIndex={-1}
            className="vm-xray-drawer"
            role="dialog"
            aria-modal="true"
            aria-labelledby="xray-drawer-title"
            initial={shouldReduceMotion ? false : { opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={shouldReduceMotion ? undefined : { opacity: 0, x: 24 }}
            transition={{
              duration: shouldReduceMotion ? 0 : 0.22,
              ease: [0.22, 1, 0.36, 1],
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                gap: '0.75rem',
                paddingBottom: '0.9rem',
                borderBottom: '1px solid var(--border-fine)',
              }}
            >
              <div>
                <span className="sovana-badge">
                  <BookOpenCheck size={14} strokeWidth={1.5} aria-hidden="true" />
                  PHỤ LỤC ĐỐI CHIẾU HỌC THUẬT
                </span>
                <h2
                  id="xray-drawer-title"
                  className="vm-section-title"
                  style={{ marginTop: '0.5rem', fontSize: '1.25rem' }}
                >
                  Kiểm chứng Học thuật &amp; Cổ thư gốc
                </h2>
                <p className="vm-subtitle" style={{ fontSize: '0.875rem' }}>
                  Lớp kiểm chứng dành cho nhà nghiên cứu: nguyên văn Hán–Việt, tần suất trên 100.000 lá số, hàm băm
                  toàn vẹn và tham số thiên văn.
                </p>
              </div>
              <button
                type="button"
                className="vm-btn vm-btn-sm"
                style={{ minWidth: '44px', minHeight: '44px', padding: '0 0.65rem', flexShrink: 0 }}
                aria-label="Đóng ngăn kiểm chứng học thuật"
                onClick={onClose}
              >
                <X size={18} strokeWidth={1.5} aria-hidden="true" />
              </button>
            </div>

            {/* 1. Cryptographic & Astronomical Telemetry */}
            <section aria-labelledby="xray-telemetry-heading">
              <h3
                id="xray-telemetry-heading"
                style={{
                  margin: '0 0 0.5rem',
                  fontSize: '0.9375rem',
                  fontWeight: 700,
                  color: 'var(--ink-deep)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                }}
              >
                <ShieldCheck size={16} strokeWidth={1.5} color="var(--vermilion-ink)" aria-hidden="true" />
                <span>Chuẩn Thiên văn, Trắc địa &amp; Hàm băm Toàn vẹn</span>
              </h3>
              <div
                className="mono"
                style={{
                  padding: '0.85rem',
                  background: 'var(--bg-recessed)',
                  border: '1px solid var(--border-fine)',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: '0.75rem',
                  lineHeight: 1.65,
                  color: 'var(--ink-secondary)',
                  display: 'grid',
                  gap: '0.35rem',
                  overflowWrap: 'anywhere',
                }}
              >
                <div style={{ wordBreak: 'break-all' }}>
                  <strong>ChartIR SHA-256:</strong> {bundle.chartSha256}
                </div>
                <div style={{ wordBreak: 'break-all' }}>
                  <strong>SolverDAG SHA-256:</strong> {bundle.solverSha256}
                </div>
                <div>
                  <strong>Chuẩn Thiên văn:</strong> JPL DE440s · Meeus ΔT (EoT {eotMin} phút · Kinh tuyến {lonCorrMin}{' '}
                  phút) · WGS-84 Vincenty
                </div>
                <div>
                  <strong>Chế độ Múi giờ &amp; Lịch:</strong> regimeId={bundle.temporal.timezone.regimeId} · zoneId=
                  {bundle.temporal.timezone.zoneId} ({bundle.temporal.timezone.utcOffsetLabel})
                </div>
                {rectification && (
                  <div>
                    <strong>Entropy Định Bàn Bayes:</strong> {rectification.entropyBits.toFixed(3)} bits (khởi tạo{' '}
                    {rectification.initialEntropyBits.toFixed(3)} bits · {rectification.status})
                  </div>
                )}
              </div>
            </section>

            {/* 2. Cross-System / Paraconsistent Conflicts */}
            <section
              aria-labelledby="xray-conflicts-heading"
              style={{ paddingTop: '0.85rem', borderTop: '1px solid var(--border-fine)' }}
            >
              <h3
                id="xray-conflicts-heading"
                style={{
                  margin: '0 0 0.5rem',
                  fontSize: '0.9375rem',
                  fontWeight: 700,
                  color: 'var(--ink-deep)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                }}
              >
                <Scale size={16} strokeWidth={1.5} color="var(--astral-gold-ink)" aria-hidden="true" />
                <span>Đối chiếu Lưỡng thuyết Đa hệ ({safeConflicts.length})</span>
              </h3>
              {safeConflicts.length === 0 ? (
                <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--ink-secondary)' }}>
                  Các hệ quy chiếu Nam Phái, Toàn Thư và Bát Tự không phát sinh xung đột đa trị trên lá số này.
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {safeConflicts.map((cf) => (
                    <div key={cf.conflictId} className="vm-callout vm-callout-gold" style={{ fontSize: '0.875rem' }}>
                      <div className="mono" style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--astral-gold-ink)' }}>
                        {cf.conflictId} · {cf.kind} · domain={cf.domain}
                      </div>
                      <div style={{ marginTop: '0.25rem' }}>{cf.resolutionHintVi}</div>
                      <div className="mono" style={{ marginTop: '0.25rem', fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                        Cát: [{cf.positiveNodeIds.join(', ')}] vs Hung: [{cf.negativeNodeIds.join(', ')}]
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* 3. Classical Quotations & Empirical Rarity */}
            <section
              aria-labelledby="xray-classics-heading"
              style={{ paddingTop: '0.85rem', borderTop: '1px solid var(--border-fine)' }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.5rem',
                  flexWrap: 'wrap',
                  marginBottom: '0.65rem',
                }}
              >
                <h3 id="xray-classics-heading" style={{ margin: 0, fontSize: '0.9375rem', fontWeight: 700 }}>
                  Trích dẫn Cổ thư &amp; Tần suất Thực nghiệm ({displayedChips.length})
                </h3>
                <button
                  type="button"
                  className="vm-btn vm-btn-sm"
                  onClick={() => setOnlyClassicalQuotes((v) => !v)}
                >
                  {onlyClassicalQuotes
                    ? `Xem tất cả nút (${safeProvenanceChips.length})`
                    : `Chỉ xem mục có Cổ thư (${classicalChips.length})`}
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {displayedChips.map((chip, idx) => (
                  <article
                    key={`${chip.nodeId}-${idx}`}
                    style={{
                      padding: '0.75rem 0',
                      borderTop: '1px solid var(--border-fine)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.35rem',
                      fontSize: '0.875rem',
                    }}
                  >
                    <div
                      className="mono"
                      style={{
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        color: 'var(--vermilion-ink)',
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: '0.45rem',
                      }}
                    >
                      <span>{chip.nodeId}</span>
                      <span>·</span>
                      <span>silo={chip.silo}</span>
                      <span>·</span>
                      <span>stratum={chip.stratum}</span>
                      {chip.classicalStatus && (
                        <>
                          <span>·</span>
                          <span>
                            {chip.classicalStatus === 'verified'
                              ? 'verified'
                              : chip.classicalStatus === 'disputed'
                                ? 'disputed'
                                : chip.classicalStatus === 'editorial_synthesis'
                                  ? 'Tổng hợp kỹ thuật'
                                  : 'unreachable'}
                          </span>
                        </>
                      )}
                    </div>

                    <div style={{ fontWeight: 600, color: 'var(--ink-deep)' }}>{chip.classicalSource}</div>

                    {(chip.hanziOriginal || chip.hanViet) && (
                      <div style={{ color: 'var(--ink-deep)' }}>
                        {chip.hanziOriginal && <span lang="zh-Hant">{chip.hanziOriginal}</span>}
                        {chip.hanziOriginal && chip.hanViet ? ' — ' : ''}
                        {chip.hanViet && <em>{chip.hanViet}</em>}
                      </div>
                    )}

                    {chip.literalMeaningVi && (
                      <div style={{ color: 'var(--ink-secondary)' }}>
                        <strong>Nghĩa sát chữ:</strong> {chip.literalMeaningVi}
                      </div>
                    )}

                    {(chip.rarityPct !== undefined || chip.frequencyBps !== undefined) && (
                      <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                        Độ hiếm thực nghiệm (100.000 lá số):{' '}
                        {chip.rarityPct !== undefined ? `${chip.rarityPct.toFixed(3)}%` : '—'} (
                        {chip.frequencyBps ??
                          (chip.rarityPct !== undefined ? Math.round(chip.rarityPct * 100) : 0)}{' '}
                        bps)
                      </div>
                    )}

                    <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', overflowWrap: 'anywhere' }}>
                      Tiền đề khớp: {chip.premisesSummaryVi}
                    </div>
                  </article>
                ))}
              </div>
            </section>
          </m.aside>
        </m.div>
      )}
    </AnimatePresence>
  );
}
