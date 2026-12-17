import { useState } from 'react';
import { AlertTriangle, Award, CheckCircle2, ChevronDown, ChevronUp, Compass, ShieldAlert, Sparkles } from 'lucide-react';
import { AnimatePresence, m, useReducedMotion } from 'motion/react';
import { isRestrictedMedicalText } from '../lib/textDossier';
import type {
  WebDinhTapHitViewModel,
  WebDinhTapReportViewModel,
  WebPatternLevel,
  WebStructuredPatternViewModel,
} from '../types/viewModels';

export interface StructuredPatternsPanelProps {
  patterns?: WebStructuredPatternViewModel[];
  dinhTapReport?: WebDinhTapReportViewModel;
  showScholarlyXRay?: boolean;
  onSelectBranch?: (branchIndex: number) => void;
}

function levelBadgeMeta(level: WebPatternLevel): { label: string; className: string } {
  switch (level) {
    case 'THUONG_CACH':
      return { label: 'Thượng cách đắc thành', className: 'vm-badge vm-badge-consensus' };
    case 'CAT_CACH':
      return { label: 'Cát cách thuận lợi', className: 'vm-badge vm-badge-gold' };
    case 'PHA_CACH':
      return { label: 'Bị chiết giảm / Phá cách', className: 'vm-badge vm-badge-vermilion' };
    case 'CANH_BAO':
      return { label: 'Tổ hợp cần lưu tâm', className: 'vm-badge vm-badge-vermilion' };
    default:
      return { label: 'Bán cách / Trung hòa', className: 'vm-badge' };
  }
}

function isRestrictedMedicalPattern(pat: WebStructuredPatternViewModel): boolean {
  return (
    isRestrictedMedicalText(pat.nameVi) ||
    isRestrictedMedicalText(pat.descriptionVi) ||
    isRestrictedMedicalText(pat.adviceVi) ||
    isRestrictedMedicalText(pat.classicalSource) ||
    isRestrictedMedicalText(pat.hanziOriginal) ||
    (Array.isArray(pat.palaces) && pat.palaces.some(isRestrictedMedicalText)) ||
    pat.conditions.required.some(isRestrictedMedicalText) ||
    pat.conditions.bonus.some(isRestrictedMedicalText) ||
    pat.conditions.breaking.some(isRestrictedMedicalText)
  );
}

function isRestrictedMedicalDinhTapHit(hit: WebDinhTapHitViewModel): boolean {
  return (
    isRestrictedMedicalText(hit.nameVi) ||
    isRestrictedMedicalText(hit.classicalNote) ||
    isRestrictedMedicalText(hit.detailVi) ||
    isRestrictedMedicalText(hit.adviceVi) ||
    isRestrictedMedicalText(hit.palaceName) ||
    isRestrictedMedicalText(hit.hanziOriginal)
  );
}

export function StructuredPatternsPanel({
  patterns = [],
  dinhTapReport,
  showScholarlyXRay = false,
  onSelectBranch,
}: StructuredPatternsPanelProps) {
  const shouldReduceMotion = useReducedMotion();
  const [showAllDinhTap, setShowAllDinhTap] = useState(false);

  const safePatterns = patterns.filter((pat) => !isRestrictedMedicalPattern(pat));
  const activeHits = (dinhTapReport?.activeHits ?? []).filter(
    (hit) => !isRestrictedMedicalDinhTapHit(hit),
  );
  const allHits = (dinhTapReport?.allHits ?? []).filter(
    (hit) => !isRestrictedMedicalDinhTapHit(hit),
  );

  if (safePatterns.length === 0 && allHits.length === 0) {
    return null;
  }

  const displayedDinhTap: WebDinhTapHitViewModel[] = showAllDinhTap
    ? allHits
    : activeHits.length > 0
      ? activeHits
      : allHits.slice(0, 3);

  return (
    <section className="vm-card" aria-labelledby="structured-patterns-heading">
      <div className="vm-card-header" style={{ marginBottom: '1rem' }}>
        <div>
          <span className="vm-section-index">THẨM ĐỊNH CÁCH CỤC 3 TẦNG &amp; ĐỊNH TẠP CỤC</span>
          <h2 id="structured-patterns-heading" className="vm-section-title" style={{ marginTop: '0.25rem' }}>
            Cách Cục Thành – Bại &amp; Biến Chuyển Vận Hạn
          </h2>
          <p className="vm-subtitle">
            Đối chiếu đồng thời 3 tầng: điều kiện gốc thành cách, cát tinh gia hội nâng cấp và sát tinh / Không Vong làm chiết giảm lực cách cục.
          </p>
        </div>
        <span className="vm-badge vm-badge-gold">
          <Award size={14} strokeWidth={1.5} aria-hidden="true" />
          <span>{safePatterns.length} cách cục bản mệnh</span>
        </span>
      </div>

      {/* Part 1: 3-Tier Natal Structured Patterns */}
      {safePatterns.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {safePatterns.map((pat, idx) => {
            const badge = levelBadgeMeta(pat.effectiveLevel);
            return (
              <div
                key={pat.id}
                style={{
                  padding: '1rem 0',
                  borderTop: idx === 0 ? 'none' : '1px solid var(--border-fine)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.6rem',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <strong style={{ fontSize: '1.0625rem', color: 'var(--ink-deep)', fontFamily: 'var(--font-display)' }}>
                      {pat.nameVi}
                    </strong>
                    {showScholarlyXRay && (
                      <span className="mono" lang="zh-Hant" style={{ fontSize: '0.8125rem', color: 'var(--ink-muted)' }}>
                        ({pat.hanziOriginal})
                      </span>
                    )}
                    <span className={badge.className}>{badge.label}</span>
                  </div>
                  <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                    Cung liên quan: {pat.palaces.join(' · ')}
                  </span>
                </div>

                <p style={{ margin: 0, fontSize: '0.9375rem', lineHeight: 1.68, color: 'var(--ink-deep)', maxWidth: '68ch' }}>
                  {pat.descriptionVi}
                </p>

                {/* 3-Tier Conditions Breakdown: Required / Bonus / Breaking */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                    gap: '0.6rem',
                    padding: '0.65rem 0.85rem',
                    background: 'var(--bg-recessed)',
                    border: '1px solid var(--border-fine)',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: '0.8125rem',
                  }}
                >
                  <div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                        fontWeight: 700,
                        color: 'var(--ink-deep)',
                        marginBottom: '0.25rem',
                      }}
                    >
                      <CheckCircle2 size={14} strokeWidth={1.5} color="var(--elem-moc)" aria-hidden="true" />
                      <span>Điều kiện gốc ({pat.conditions.required.length})</span>
                    </div>
                    <ul style={{ margin: 0, paddingLeft: '1.1rem', color: 'var(--ink-secondary)', lineHeight: 1.5 }}>
                      {pat.conditions.required.map((req) => (
                        <li key={req}>{req}</li>
                      ))}
                    </ul>
                  </div>

                  {pat.conditions.bonus.length > 0 && (
                    <div>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.35rem',
                          fontWeight: 700,
                          color: 'var(--astral-gold-ink)',
                          marginBottom: '0.25rem',
                        }}
                      >
                        <Sparkles size={14} strokeWidth={1.5} aria-hidden="true" />
                        <span>Cát hóa nâng cấp (+{pat.conditions.bonus.length})</span>
                      </div>
                      <ul style={{ margin: 0, paddingLeft: '1.1rem', color: 'var(--ink-secondary)', lineHeight: 1.5 }}>
                        {pat.conditions.bonus.map((bn) => (
                          <li key={bn}>{bn}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {pat.conditions.breaking.length > 0 && (
                    <div>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.35rem',
                          fontWeight: 700,
                          color: 'var(--vermilion-ink)',
                          marginBottom: '0.25rem',
                        }}
                      >
                        <ShieldAlert size={14} strokeWidth={1.5} aria-hidden="true" />
                        <span>Yếu tố phá / giảm lực ({pat.conditions.breaking.length})</span>
                      </div>
                      <ul style={{ margin: 0, paddingLeft: '1.1rem', color: 'var(--ink-secondary)', lineHeight: 1.5 }}>
                        {pat.conditions.breaking.map((br) => (
                          <li key={br}>{br}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                <div style={{ fontSize: '0.875rem', color: 'var(--ink-secondary)', lineHeight: 1.6 }}>
                  <strong style={{ color: 'var(--ink-deep)' }}>Hướng phát huy:</strong> {pat.adviceVi}{' '}
                  <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                    — {pat.classicalSource}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Part 2: 8〈Định Tạp Cục〉Transit Patterns */}
      {allHits.length > 0 && (
        <div
          style={{
            marginTop: safePatterns.length > 0 ? '1.25rem' : 0,
            paddingTop: safePatterns.length > 0 ? '1.15rem' : 0,
            borderTop: safePatterns.length > 0 ? '1px solid var(--border-strong)' : 'none',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.75rem',
              flexWrap: 'wrap',
              marginBottom: '0.85rem',
            }}
          >
            <div>
              <h3 style={{ margin: 0, fontSize: '1.0625rem', fontWeight: 700, color: 'var(--ink-deep)' }}>
                Cách Cục Vận Hạn — Định Tạp Cục ({activeHits.length > 0 ? `${activeHits.length} cách đang ứng năm ${dinhTapReport?.targetYear ?? ''}` : `${allHits.length} mốc toàn đời`})
              </h3>
              <p style={{ margin: '0.2rem 0 0', fontSize: '0.875rem', color: 'var(--ink-secondary)' }}>
                Các thế vận hạn đặc biệt trong Quyển 1《Tử Vi Đẩu Số Toàn Thư》chỉ kích hoạt theo từng Đại Hạn 10 năm hoặc cặp năm Lưu Niên.
              </p>
            </div>

            {allHits.length > displayedDinhTap.length || showAllDinhTap ? (
              <button
                type="button"
                className="vm-btn vm-btn-sm"
                style={{ minHeight: '44px' }}
                aria-expanded={showAllDinhTap}
                onClick={() => setShowAllDinhTap((v) => !v)}
              >
                <span>
                  {showAllDinhTap
                    ? 'Thu gọn về vận hiện tại'
                    : `Xem trọn đời (${allHits.length} mốc vận hạn)`}
                </span>
                {showAllDinhTap ? (
                  <ChevronUp size={15} strokeWidth={1.5} aria-hidden="true" />
                ) : (
                  <ChevronDown size={15} strokeWidth={1.5} aria-hidden="true" />
                )}
              </button>
            ) : null}
          </div>

          <AnimatePresence initial={false}>
            <m.div
              key={showAllDinhTap ? 'all' : 'active'}
              initial={shouldReduceMotion ? false : { opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: shouldReduceMotion ? 0 : 0.18 }}
              style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}
            >
              {displayedDinhTap.map((hit, i) => {
                const isActiveNow = activeHits.some(
                  (a) => a.id === hit.id && a.startAge === hit.startAge,
                );
                return (
                  <div
                    key={`${hit.id}-${hit.startAge}-${i}`}
                    className={`vm-callout ${hit.polarity === 'CAT' ? 'vm-callout-gold' : ''}`}
                    style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                        {hit.polarity === 'HUNG' ? (
                          <AlertTriangle size={15} strokeWidth={1.5} color="var(--vermilion-ink)" aria-hidden="true" />
                        ) : (
                          <Compass size={15} strokeWidth={1.5} color="var(--astral-gold-ink)" aria-hidden="true" />
                        )}
                        <strong style={{ color: 'var(--ink-deep)', fontSize: '0.9375rem' }}>
                          {hit.nameVi}
                        </strong>
                        <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                          ({hit.startYear}–{hit.endYear} · {hit.startAge}–{hit.endAge} tuổi Âm)
                        </span>
                        {isActiveNow && (
                          <span className="vm-badge vm-badge-vermilion">Đang ứng vận hiện tại</span>
                        )}
                      </div>

                      {onSelectBranch && (
                        <button
                          type="button"
                          className="vm-btn vm-btn-sm"
                          style={{ minHeight: '44px' }}
                          onClick={() => onSelectBranch(hit.palaceBranch)}
                        >
                          <span>Cung {hit.palaceName} ({hit.palaceBranchVi})</span>
                        </button>
                      )}
                    </div>

                    <p style={{ margin: 0, fontSize: '0.9375rem', lineHeight: 1.6, color: 'var(--ink-deep)' }}>
                      {hit.detailVi}
                    </p>
                    <p style={{ margin: 0, fontSize: '0.875rem', lineHeight: 1.55, color: 'var(--ink-secondary)' }}>
                      <strong>Ứng xử:</strong> {hit.adviceVi}
                    </p>
                  </div>
                );
              })}
            </m.div>
          </AnimatePresence>
        </div>
      )}
    </section>
  );
}
