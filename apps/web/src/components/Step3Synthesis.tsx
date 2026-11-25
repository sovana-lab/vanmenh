import { useState } from 'react';
import {
  ArrowRight,
  BookOpenCheck,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  FileImage,
  Scale,
} from 'lucide-react';
import { AnimatePresence, m, useReducedMotion } from 'motion/react';
import type { BirthProfileState } from '../lib/urlState';
import type {
  WebDomainSection,
  WebFullBundle,
  WebProvenanceChip,
  WebRectificationViewModel,
} from '../types/viewModels';
import { DonateSection } from './DonateSection';
import { ExecutiveSummaryCard } from './ExecutiveSummaryCard';
import { MonthlyTransitTimeline } from './MonthlyTransitTimeline';
import { ScholarlyXRayDrawer } from './ScholarlyXRayDrawer';

export interface Step3SynthesisProps {
  profile?: BirthProfileState;
  bundle?: WebFullBundle;
  rectification?: WebRectificationViewModel | null;
  showScholarlyXRay?: boolean;
  onOpenXRay?: () => void;
  onSelectBranch?: (branchIndex: number) => void;
  sections?: WebDomainSection[];
  totalKbRulesLoaded?: number;
  chartSha256?: string;
  solverSha256?: string;
  onOpenExportPoster?: () => void;
  onCopyTextDossier?: () => void;
  copiedToast?: boolean;
}

export function Step3Synthesis({
  profile,
  bundle,
  rectification = null,
  showScholarlyXRay = false,
  onOpenXRay,
  onSelectBranch,
  sections,
  totalKbRulesLoaded,
  chartSha256,
  solverSha256,
  onOpenExportPoster,
  onCopyTextDossier,
  copiedToast = false,
}: Step3SynthesisProps) {
  const shouldReduceMotion = useReducedMotion();
  const [expandedChipIds, setExpandedChipIds] = useState<Record<string, boolean>>({});
  const [internalXRayOpen, setInternalXRayOpen] = useState(false);

  const effectiveSections = sections ?? bundle?.domainSections ?? [];
  const effectiveTotalRules = totalKbRulesLoaded ?? bundle?.totalKbRulesLoaded ?? 0;
  const effectiveChartSha = chartSha256 ?? bundle?.chartSha256 ?? '';
  const effectiveSolverSha = solverSha256 ?? bundle?.solverSha256 ?? '';

  function toggleChip(nodeId: string) {
    setExpandedChipIds((prev) => ({
      ...prev,
      [nodeId]: !prev[nodeId],
    }));
  }

  function handleOpenXRayDrawer() {
    if (onOpenXRay) {
      onOpenXRay();
      return;
    }
    if (bundle) {
      setInternalXRayOpen(true);
    }
  }

  function renderChipBlock(item: WebProvenanceChip, idx: number) {
    const isExpanded = Boolean(expandedChipIds[item.nodeId]);
    const itemNum = String(idx + 1).padStart(2, '0');
    return (
      <div
        key={`${item.nodeId}-${idx}`}
        style={{
          padding: '0.95rem 0',
          borderTop: idx === 0 ? 'none' : '1px solid var(--border-fine)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.6rem' }}>
          <span className="vm-section-index" style={{ flexShrink: 0 }}>
            {itemNum}
          </span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <p
              style={{
                margin: '0 0 0.5rem',
                fontSize: '0.96875rem',
                color: 'var(--ink-deep)',
                lineHeight: 1.65,
              }}
            >
              {item.claimVi}
            </p>

            {item.actionableAdviceVi && (
              <p
                style={{
                  margin: '0 0 0.65rem',
                  fontSize: '0.9375rem',
                  color: 'var(--ink-secondary)',
                  lineHeight: 1.6,
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '0.4rem',
                }}
              >
                <ArrowRight
                  size={16}
                  strokeWidth={1.5}
                  color="var(--vermilion-ink)"
                  style={{ flexShrink: 0, marginTop: '0.25rem' }}
                  aria-hidden="true"
                />
                <span>
                  <strong>Gợi ý ứng xử:</strong> {item.actionableAdviceVi}
                </span>
              </p>
            )}

            {/* Provenance Source Toggle (>= 44px touch target) */}
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.5rem' }}>
              <button
                type="button"
                className={`prov-chip ${isExpanded ? 'expanded' : ''}`}
                aria-expanded={isExpanded}
                onClick={() => toggleChip(item.nodeId)}
              >
                <span>{item.classicalSource}</span>
                {isExpanded ? (
                  <ChevronUp size={15} strokeWidth={1.5} aria-hidden="true" />
                ) : (
                  <ChevronDown size={15} strokeWidth={1.5} aria-hidden="true" />
                )}
              </button>

              {item.isConflictMember && (
                <button
                  type="button"
                  className="prov-chip"
                  style={{
                    borderColor: 'var(--astral-gold-border)',
                    background: 'var(--astral-gold-soft)',
                    color: 'var(--astral-gold-ink)',
                  }}
                  onClick={() => toggleChip(item.nodeId)}
                >
                  <Scale size={14} strokeWidth={1.5} aria-hidden="true" />
                  <span>Nam Phái &amp; Bắc Phái có góc nhìn khác</span>
                </button>
              )}
            </div>

            {/* Humane Classical Citation Drawer (Technical X-Ray details hidden unless showScholarlyXRay) */}
            <AnimatePresence initial={false}>
              {isExpanded && (
                <m.div
                  className="prov-drawer"
                  initial={shouldReduceMotion ? false : { opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={shouldReduceMotion ? undefined : { opacity: 0, y: -4 }}
                  transition={{ duration: shouldReduceMotion ? 0 : 0.16, ease: [0.22, 1, 0.36, 1] }}
                >
                  <div style={{ display: 'grid', gap: '0.35rem', fontSize: '0.875rem', color: 'var(--ink-secondary)' }}>
                    <div>
                      <strong style={{ color: 'var(--ink-deep)' }}>Tính chất:</strong>{' '}
                      <span>
                        {item.polarity === 'CAT'
                          ? 'Thuận lợi (Cát)'
                          : item.polarity === 'HUNG'
                            ? 'Lưu ý thử thách (Hung)'
                            : 'Trung hòa'}
                      </span>
                    </div>
                    <div>
                      <strong style={{ color: 'var(--ink-deep)' }}>Điển tịch tham chiếu:</strong>{' '}
                      {item.classicalSource}
                    </div>
                    {(item.hanziOriginal || item.hanViet) && (
                      <div>
                        <strong style={{ color: 'var(--ink-deep)' }}>Nguyên văn cổ thư:</strong>{' '}
                        {item.hanziOriginal && <span lang="zh-Hant">{item.hanziOriginal}</span>}
                        {item.hanziOriginal && item.hanViet ? ' — ' : ''}
                        {item.hanViet && <em>{item.hanViet}</em>}
                      </div>
                    )}
                    {item.literalMeaningVi && (
                      <div>
                        <strong style={{ color: 'var(--ink-deep)' }}>Nghĩa sát chữ:</strong>{' '}
                        {item.literalMeaningVi}
                      </div>
                    )}
                    {item.rarityPct !== undefined && (
                      <div>
                        <strong style={{ color: 'var(--ink-deep)' }}>Tỷ lệ gặp trên thực tế:</strong>{' '}
                        <span className="mono">{item.rarityPct.toFixed(2)}%</span> trên 100.000 lá số
                      </div>
                    )}

                    {showScholarlyXRay && (
                      <div
                        className="mono"
                        style={{
                          marginTop: '0.25rem',
                          paddingTop: '0.45rem',
                          borderTop: '1px solid var(--border-fine)',
                          fontSize: '0.75rem',
                          color: 'var(--ink-muted)',
                          display: 'grid',
                          gap: '0.2rem',
                        }}
                      >
                        <div>
                          nodeId={item.nodeId} · silo={item.silo} · stratum={item.stratum}
                          {item.frequencyBps !== undefined ? ` · ${item.frequencyBps} bps` : ''}
                        </div>
                        <div>Điều kiện cấu trúc: {item.premisesSummaryVi}</div>
                      </div>
                    )}
                  </div>
                </m.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {rectification?.status === 'INVARIANT_INTERSECTION' && (
        <div className="vm-callout vm-callout-gold" role="status">
          <strong>Đang hiển thị các điểm chung chắc chắn (giờ sinh chưa chốt cố định):</strong> Bản
          đồ 12 cung bên dưới tạm lấy một khung giờ đại diện để minh họa, còn phần luận giải chi
          tiết đã được lọc chỉ giữ lại những nhận định đúng chung trên các khung giờ sinh khả dĩ của
          bạn.
        </div>
      )}

      {/* 1. 60-Second Plain-Vietnamese Executive Summary */}
      {profile && bundle && <ExecutiveSummaryCard profile={profile} bundle={bundle} />}

      {/* 2. 12-Month Lunar Transit Timeline */}
      {bundle && <MonthlyTransitTimeline sheet={bundle.activeSheet} onSelectBranch={onSelectBranch} />}

      {/* 3. Synthesis Header & Opt-In Scholarly Verification Bar */}
      <section className="vm-card" aria-labelledby="step3-synthesis-heading">
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: '1rem',
            flexWrap: 'wrap',
          }}
        >
          <div>
            <h2 id="step3-synthesis-heading" className="vm-section-title">
              Luận Giải Chi Tiết Từng Khía Cạnh
            </h2>
            <p className="vm-subtitle">
              {rectification?.status === 'INVARIANT_INTERSECTION' ? (
                <>
                  Tổng hợp{' '}
                  <strong>{bundle?.allProvenanceChips.length ?? effectiveTotalRules} nhận định chung</strong>{' '}
                  từ Tử Vi, Bát Tự và Chu Dịch đúng trên mọi khung giờ còn phù hợp; có thể bấm từng
                  mục để xem thêm nguồn tham khảo.
                </>
              ) : (
                <>
                  Tổng hợp <strong>{effectiveTotalRules} nhận định</strong> từ Tử Vi, Bát Tự và Chu
                  Dịch bằng ngôn ngữ dễ hiểu; có thể bấm từng mục để xem thêm nguồn tham khảo.
                </>
              )}
            </p>
          </div>

          <div style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap' }}>
            {(onOpenXRay || bundle) && (
              <button type="button" className="vm-btn" onClick={handleOpenXRayDrawer}>
                <BookOpenCheck size={16} strokeWidth={1.5} aria-hidden="true" />
                <span>Kiểm chứng Học thuật &amp; Cổ thư gốc</span>
              </button>
            )}
            {onCopyTextDossier && (
              <button type="button" className="vm-btn" onClick={onCopyTextDossier}>
                {copiedToast ? (
                  <Check size={16} strokeWidth={1.5} aria-hidden="true" />
                ) : (
                  <Copy size={16} strokeWidth={1.5} aria-hidden="true" />
                )}
                <span>
                  {copiedToast ? 'Đã chép nội dung!' : 'Sao chép toàn bộ (.TXT)'}
                </span>
              </button>
            )}
            {onOpenExportPoster && (
              <button type="button" className="vm-btn vm-btn-primary" onClick={onOpenExportPoster}>
                <FileImage size={16} strokeWidth={1.5} aria-hidden="true" />
                <span>Lưu ảnh lá số (.PNG / .SVG)</span>
              </button>
            )}
          </div>
        </div>

        {showScholarlyXRay && effectiveChartSha && (
          <div
            className="mono"
            style={{
              marginTop: '0.9rem',
              paddingTop: '0.75rem',
              borderTop: '1px solid var(--border-fine)',
              display: 'flex',
              gap: '1.25rem',
              flexWrap: 'wrap',
              fontSize: '0.75rem',
              color: 'var(--ink-muted)',
            }}
          >
            <span>ChartIR SHA-256: {effectiveChartSha.slice(0, 24)}…</span>
            {effectiveSolverSha && <span>SolverDAG SHA-256: {effectiveSolverSha.slice(0, 24)}…</span>}
          </div>
        )}
      </section>

      {/* 4. 7 Humane Vietnamese Domain Chapters */}
      {effectiveSections.map((sec, secIdx) => (
        <section key={sec.id} className="vm-card" aria-labelledby={`sec-heading-${sec.id}`}>
          <div className="vm-card-header">
            <div>
              <h3 id={`sec-heading-${sec.id}`} className="vm-section-title">
                <span className="vm-section-index" style={{ marginRight: '0.55rem' }}>
                  {String(secIdx + 1).padStart(2, '0')}
                </span>
                {sec.titleVi}
              </h3>
              <p className="vm-subtitle">{sec.leadSummaryVi}</p>
            </div>
            <span className="vm-badge">{sec.items.length} luận điểm</span>
          </div>

          {/* School Divergence Callouts */}
          {sec.conflicts.map((conf) => (
            <div key={conf.conflictId} className="vm-callout vm-callout-gold" style={{ marginBottom: '0.9rem' }}>
              <div
                style={{
                  fontWeight: 700,
                  color: 'var(--astral-gold-ink)',
                  fontSize: '0.8125rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                }}
              >
                <Scale size={15} strokeWidth={1.5} aria-hidden="true" />
                <span>
                  Góc nhìn khác nhau giữa các phái ({conf.kind === 'CROSS_SILO' ? 'Nam / Bắc Phái' : 'Nội tại'})
                </span>
              </div>
              <div style={{ marginTop: '0.25rem', color: 'var(--ink-secondary)', fontSize: '0.9375rem' }}>
                {conf.resolutionHintVi}
              </div>
            </div>
          ))}

          <div>{sec.items.map((item, idx) => renderChipBlock(item, idx))}</div>
        </section>
      ))}

      {/* 5. Non-Intrusive Post-Reading VietQR Donate Moment */}
      <DonateSection variant="inline" />

      {/* Internal fallback Scholarly X-Ray Drawer if caller did not supply onOpenXRay */}
      {bundle && !onOpenXRay && (
        <ScholarlyXRayDrawer
          open={internalXRayOpen}
          onClose={() => setInternalXRayOpen(false)}
          bundle={bundle}
          rectification={rectification}
        />
      )}
    </div>
  );
}
