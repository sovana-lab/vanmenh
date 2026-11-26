import { useState } from 'react';
import {
  ArrowRight,
  BookOpenCheck,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  FileImage,
  Moon,
  Scale,
  Sun,
} from 'lucide-react';
import { AnimatePresence, m, useReducedMotion } from 'motion/react';
import { sacredAudio } from '../lib/sacredAudio';
import type { SacredTheme } from '../lib/theme';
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
import { StructuredPatternsPanel } from './StructuredPatternsPanel';

export type SacredScrollTheme = SacredTheme;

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
  selectedBranch?: number;
  scrollTheme?: SacredScrollTheme;
  onChangeScrollTheme?: (nextTheme: SacredScrollTheme) => void;
  activeChapterId?: string;
  onChangeActiveChapterId?: (chapterId: string) => void;
}

const CHAPTER_SHORT_LABELS: Record<string, string> = {
  'menh-cuc': 'Cốt cách',
  'quan-loc': 'Sự nghiệp',
  'tai-dien': 'Tài sản',
  'phu-the': 'Tình duyên',
  'co-dia-dieu-hau': 'Sức khỏe',
  'phuong-vi-di-cu': 'Thiên di',
  'van-han-luu-nien': 'Vận năm',
};

const CHAPTER_HAN_SEALS: Record<string, string> = {
  'menh-cuc': '命',
  'quan-loc': '官',
  'tai-dien': '財',
  'phu-the': '緣',
  'co-dia-dieu-hau': '壽',
  'phuong-vi-di-cu': '遷',
  'van-han-luu-nien': '運',
};

export const PALACE_TO_CHAPTER_ID: Record<string, string> = {
  'Mệnh': 'menh-cuc',
  'Phúc Đức': 'menh-cuc',
  'Phụ Mẫu': 'menh-cuc',
  'Huynh Đệ': 'menh-cuc',
  'Quan Lộc': 'quan-loc',
  'Tài Bạch': 'tai-dien',
  'Điền Trạch': 'tai-dien',
  'Phu Thê': 'phu-the',
  'Tử Tức': 'phu-the',
  'Tật Ách': 'co-dia-dieu-hau',
  'Thiên Di': 'phuong-vi-di-cu',
  'Nô Bộc': 'phuong-vi-di-cu',
  'Giao Hữu': 'phuong-vi-di-cu',
};

const FORBIDDEN_DEFAULT_TOKENS = [
  'SHA-256',
  'Stratum',
  'Axiom Silo',
  'Church-Rosser',
  'Millibits',
  'DE440s',
  'WGS-84',
  'Vincenty',
  'VN_HISTORICAL',
  `${String.fromCharCode(35)}hash`,
  'Định bàn mù',
];

function formatHumaneBadge(badgeText: string, showScholarlyXRay: boolean): string {
  const normalized = badgeText.replace(/\s*\u2014\s*/g, ' · ').trim();
  if (showScholarlyXRay) return normalized;

  const segments = normalized
    .split('·')
    .map((seg) => seg.trim())
    .filter((seg) => {
      if (!seg || seg === '-') return false;
      if (seg.includes('=') || /[a-z]_[a-z]/i.test(seg)) return false;
      if (/^Mã\s+[A-Z0-9-]+$/i.test(seg)) return false;
      return !FORBIDDEN_DEFAULT_TOKENS.some((tok) => seg.includes(tok));
    });

  return segments.join(' · ');
}

function formatHumaneSourceLabel(rawSource: string, showScholarlyXRay: boolean): string {
  if (showScholarlyXRay) return rawSource;
  const cleaned = rawSource.replace(/\s*\([^)]*\.md:[^)]*\)/gi, '').trim();
  return cleaned || rawSource;
}

function getShortChapterLabel(sec: WebDomainSection, index: number): string {
  return CHAPTER_SHORT_LABELS[sec.id] ?? sec.titleVi.split(',')[0]?.trim() ?? `Chương ${index + 1}`;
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
  selectedBranch,
  scrollTheme,
  onChangeScrollTheme,
  activeChapterId,
  onChangeActiveChapterId,
}: Step3SynthesisProps) {
  const shouldReduceMotion = useReducedMotion();
  const [expandedChipIds, setExpandedChipIds] = useState<Record<string, boolean>>({});
  const [internalXRayOpen, setInternalXRayOpen] = useState(false);
  const [internalScrollTheme, setInternalScrollTheme] = useState<SacredScrollTheme>('son-mai');
  const [internalChapterId, setInternalChapterId] = useState<string>('all');

  const effectiveScrollTheme = scrollTheme ?? internalScrollTheme;
  const effectiveChapterId = activeChapterId ?? internalChapterId;

  const effectiveSections = sections ?? bundle?.domainSections ?? [];
  const effectiveTotalRules = totalKbRulesLoaded ?? bundle?.totalKbRulesLoaded ?? 0;
  const effectiveChartSha = chartSha256 ?? bundle?.chartSha256 ?? '';
  const effectiveSolverSha = solverSha256 ?? bundle?.solverSha256 ?? '';

  const selectedPalace =
    selectedBranch !== undefined && bundle
      ? bundle.activeSheet.palacesByBranch[selectedBranch]
      : undefined;
  const syncedPalaceChapterId = selectedPalace
    ? PALACE_TO_CHAPTER_ID[selectedPalace.palaceName]
    : undefined;

  const visibleSections =
    effectiveChapterId === 'all'
      ? effectiveSections
      : effectiveSections.filter((sec) => sec.id === effectiveChapterId);
  const renderedSections = visibleSections.length > 0 ? visibleSections : effectiveSections;

  function handleSelectTheme(nextTheme: SacredScrollTheme) {
    if (nextTheme === effectiveScrollTheme) return;
    sacredAudio.playWoodblockTap();
    if (onChangeScrollTheme) {
      onChangeScrollTheme(nextTheme);
    } else {
      setInternalScrollTheme(nextTheme);
    }
  }

  function handleSelectChapter(nextChapterId: string) {
    sacredAudio.playWoodblockTap();
    if (onChangeActiveChapterId) {
      onChangeActiveChapterId(nextChapterId);
    } else {
      setInternalChapterId(nextChapterId);
    }
  }

  function toggleChip(nodeId: string) {
    sacredAudio.playWoodblockTap();
    setExpandedChipIds((prev) => ({
      ...prev,
      [nodeId]: !prev[nodeId],
    }));
  }

  function handleOpenXRayDrawer() {
    sacredAudio.playWoodblockTap();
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
    const cleanBadge = item.badgeText ? formatHumaneBadge(item.badgeText, showScholarlyXRay) : '';
    const badgeVariantClass =
      item.polarity === 'CAT'
        ? 'vm-badge-consensus'
        : item.polarity === 'HUNG'
          ? 'vm-badge-vermilion'
          : 'vm-badge-gold';

    return (
      <div
        key={`${item.nodeId}-${idx}`}
        style={{
          padding: '1.15rem 0',
          borderTop: idx === 0 ? 'none' : '1px solid var(--border-fine)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.7rem' }}>
          <span className="vm-section-index" style={{ flexShrink: 0 }}>
            {itemNum}
          </span>

          <div style={{ flex: 1, minWidth: 0 }}>
            {cleanBadge && (
              <div style={{ marginBottom: '0.55rem' }}>
                <span className={`vm-badge ${badgeVariantClass}`}>{cleanBadge}</span>
              </div>
            )}

            <p
              className="vm-sac-phong-prose"
              style={{
                margin: '0 0 0.75rem',
                maxWidth: '60ch',
                fontSize: '1.125rem',
                lineHeight: 1.8,
                color: 'var(--scroll-ink, var(--ink-deep))',
              }}
            >
              {item.claimVi}
            </p>

            {item.actionableAdviceVi && (
              <div
                className="vm-sac-phong-advice"
                style={{
                  margin: '0 0 0.75rem',
                  maxWidth: '60ch',
                  padding: '0.75rem 1rem',
                  border: '1px solid var(--border-fine)',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-recessed)',
                  color: 'var(--scroll-secondary, var(--ink-secondary))',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '0.5rem',
                }}
              >
                <ArrowRight
                  size={17}
                  strokeWidth={1.5}
                  color="var(--vermilion-ink)"
                  style={{ flexShrink: 0, marginTop: '0.28rem' }}
                  aria-hidden="true"
                />
                <span>
                  <strong style={{ color: 'var(--scroll-ink, var(--ink-deep))' }}>Gợi ý ứng xử:</strong>{' '}
                  {item.actionableAdviceVi}
                </span>
              </div>
            )}

            {/* Provenance Source Toggle (>= 44px touch target) */}
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.5rem' }}>
              <button
                type="button"
                className={`prov-chip ${isExpanded ? 'expanded' : ''}`}
                style={{ minHeight: '44px' }}
                aria-expanded={isExpanded}
                onClick={() => toggleChip(item.nodeId)}
              >
                <span>{formatHumaneSourceLabel(item.classicalSource, showScholarlyXRay)}</span>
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
                    minHeight: '44px',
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
                  <div
                    style={{
                      display: 'grid',
                      gap: '0.4rem',
                      fontSize: '0.9375rem',
                      color: 'var(--scroll-secondary, var(--ink-secondary))',
                    }}
                  >
                    <div>
                      <strong style={{ color: 'var(--scroll-ink, var(--ink-deep))' }}>Tính chất:</strong>{' '}
                      <span>
                        {item.polarity === 'CAT'
                          ? 'Thuận lợi (Cát)'
                          : item.polarity === 'HUNG'
                            ? 'Lưu ý thử thách (Hung)'
                            : 'Trung hòa'}
                      </span>
                    </div>
                    <div>
                      <strong style={{ color: 'var(--scroll-ink, var(--ink-deep))' }}>Điển tịch tham chiếu:</strong>{' '}
                      {item.classicalSource}
                    </div>
                    {(item.hanziOriginal || item.hanViet) && (
                      <div>
                        <strong style={{ color: 'var(--scroll-ink, var(--ink-deep))' }}>Nguyên văn cổ thư:</strong>{' '}
                        {item.hanziOriginal && <span lang="zh-Hant">{item.hanziOriginal}</span>}
                        {item.hanziOriginal && item.hanViet ? ' · ' : ''}
                        {item.hanViet && <em>{item.hanViet}</em>}
                      </div>
                    )}
                    {item.literalMeaningVi && (
                      <div>
                        <strong style={{ color: 'var(--scroll-ink, var(--ink-deep))' }}>Nghĩa sát chữ:</strong>{' '}
                        {item.literalMeaningVi}
                      </div>
                    )}
                    {item.rarityPct !== undefined && (
                      <div>
                        <strong style={{ color: 'var(--scroll-ink, var(--ink-deep))' }}>
                          Tỷ lệ gặp trên thực tế:
                        </strong>{' '}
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

  const wrapperContent = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {rectification?.status === 'INVARIANT_INTERSECTION' && (
        <div className="vm-callout vm-callout-gold" role="status">
          <strong>Đang hiển thị các điểm chung chắc chắn (giờ sinh chưa chốt cố định):</strong> Bản
          đồ 12 cung bên dưới tạm lấy một khung giờ đại diện để minh họa, còn phần luận giải chi
          tiết đã được lọc chỉ giữ lại những nhận định đúng chung trên các khung giờ sinh khả dĩ của
          bạn.
        </div>
      )}

      {/* Sacred Scroll Toolbar: Paper Theme Toggle + Chapter Filter Pills */}
      <section
        className="vm-card"
        aria-label="Thanh công cụ đọc cuộn Sắc Phong"
        style={{ padding: '1rem 1.25rem' }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.85rem',
            flexWrap: 'wrap',
            paddingBottom: effectiveSections.length > 0 ? '0.85rem' : 0,
            borderBottom: effectiveSections.length > 0 ? '1px solid var(--border-fine)' : 'none',
          }}
        >
          <div>
            <span className="vm-section-index">CHẾ ĐỘ ĐỌC SẮC PHONG</span>
            <p
              style={{
                margin: '0.2rem 0 0',
                fontSize: '0.9375rem',
                color: 'var(--scroll-secondary, var(--ink-secondary))',
              }}
            >
              Chọn nền đọc êm mắt và bấm từng chương để xem gọn không mỏi mắt.
            </p>
          </div>

          <div
            role="group"
            aria-label="Chế độ màu nền cuộn Sắc Phong"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              flexWrap: 'wrap',
            }}
          >
            <button
              type="button"
              className={`vm-btn vm-btn-sm ${effectiveScrollTheme === 'son-mai' ? 'vm-btn-ink' : ''}`}
              style={{ minHeight: '44px' }}
              aria-pressed={effectiveScrollTheme === 'son-mai'}
              onClick={() => handleSelectTheme('son-mai')}
            >
              <Moon size={15} strokeWidth={1.5} aria-hidden="true" />
              <span>Sơn Mài Đêm</span>
            </button>

            <button
              type="button"
              className={`vm-btn vm-btn-sm ${effectiveScrollTheme === 'hoang-giay' ? 'vm-btn-primary' : ''}`}
              style={{ minHeight: '44px' }}
              aria-pressed={effectiveScrollTheme === 'hoang-giay'}
              onClick={() => handleSelectTheme('hoang-giay')}
            >
              <Sun size={15} strokeWidth={1.5} aria-hidden="true" />
              <span>Hoàng Giấy Sáng</span>
            </button>
          </div>
        </div>

        {effectiveSections.length > 0 && (
          <div
            role="tablist"
            aria-label="Lọc theo chương luận giải"
            style={{
              display: 'flex',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '0.45rem',
              paddingTop: '0.85rem',
            }}
          >
            <button
              type="button"
              role="tab"
              aria-selected={effectiveChapterId === 'all'}
              className={`vm-btn vm-btn-sm ${effectiveChapterId === 'all' ? 'vm-btn-primary' : ''}`}
              style={{ minHeight: '44px' }}
              onClick={() => handleSelectChapter('all')}
            >
              <span>Tất cả {effectiveSections.length} chương</span>
            </button>

            {effectiveSections.map((sec, idx) => {
              const isSelected = effectiveChapterId === sec.id;
              const isOrbitMatch = syncedPalaceChapterId === sec.id && effectiveChapterId === 'all';
              return (
                <button
                  key={sec.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  className={`vm-btn vm-btn-sm ${
                    isSelected ? 'vm-btn-primary' : isOrbitMatch ? 'vm-btn-ink' : ''
                  }`}
                  style={{ minHeight: '44px' }}
                  onClick={() => handleSelectChapter(sec.id)}
                >
                  <span>{getShortChapterLabel(sec, idx)}</span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* 1. 60-Second Plain-Vietnamese Executive Summary */}
      {profile && bundle && <ExecutiveSummaryCard profile={profile} bundle={bundle} />}

      {/* 2. 12-Month Lunar Transit Timeline */}
      {bundle && <MonthlyTransitTimeline sheet={bundle.activeSheet} onSelectBranch={onSelectBranch} />}

      {/* 2b. 3-Tier Classical Patterns & 8 Định Tạp Cục Transit Patterns */}
      {bundle && (
        <StructuredPatternsPanel
          patterns={bundle.activeSheet.structuredPatterns}
          dinhTapReport={bundle.activeSheet.dinhTapReport}
          showScholarlyXRay={showScholarlyXRay}
          onSelectBranch={onSelectBranch}
        />
      )}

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
              <button
                type="button"
                className="vm-btn"
                style={{ minHeight: '44px' }}
                onClick={handleOpenXRayDrawer}
              >
                <BookOpenCheck size={16} strokeWidth={1.5} aria-hidden="true" />
                <span>Kiểm chứng Học thuật &amp; Cổ thư gốc</span>
              </button>
            )}
            {onCopyTextDossier && (
              <button
                type="button"
                className="vm-btn"
                style={{ minHeight: '44px' }}
                onClick={() => {
                  sacredAudio.playWoodblockTap();
                  onCopyTextDossier();
                }}
              >
                {copiedToast ? (
                  <Check size={16} strokeWidth={1.5} aria-hidden="true" />
                ) : (
                  <Copy size={16} strokeWidth={1.5} aria-hidden="true" />
                )}
                <span>{copiedToast ? 'Đã chép nội dung!' : 'Sao chép toàn bộ (.TXT)'}</span>
              </button>
            )}
            {onOpenExportPoster && (
              <button
                type="button"
                className="vm-btn vm-btn-primary"
                style={{ minHeight: '44px' }}
                onClick={() => {
                  sacredAudio.playWoodblockTap();
                  onOpenExportPoster();
                }}
              >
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
            <span>ChartIR SHA-256: {effectiveChartSha.slice(0, 24)}...</span>
            {effectiveSolverSha && <span>SolverDAG SHA-256: {effectiveSolverSha.slice(0, 24)}...</span>}
          </div>
        )}
      </section>

      {/* 4. Humane Vietnamese Domain Chapters (Filtered or Full 7 Chapters) */}
      {renderedSections.map((sec) => {
        const originalIdx = effectiveSections.findIndex((s) => s.id === sec.id);
        const chapterNumber = String((originalIdx >= 0 ? originalIdx : 0) + 1).padStart(2, '0');
        return (
          <m.section
            key={sec.id}
            className="vm-card"
            aria-labelledby={`sec-heading-${sec.id}`}
            initial={shouldReduceMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.2, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="vm-card-header">
              <div>
                <h3
                  id={`sec-heading-${sec.id}`}
                  className="vm-section-title"
                  style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap' }}
                >
                  <span className="vm-han-seal" aria-hidden="true" lang="zh-Hant">
                    {CHAPTER_HAN_SEALS[sec.id] ?? '道'}
                  </span>
                  <span className="vm-section-index">{chapterNumber}</span>
                  <span className="vm-brush-heading" style={{ fontSize: '1.9rem' }}>
                    {sec.titleVi}
                  </span>
                </h3>
                <p className="vm-subtitle">{sec.leadSummaryVi}</p>
              </div>
              <span className="vm-badge">{sec.items.length} luận điểm</span>
            </div>

            {/* School Divergence Callouts */}
            {sec.conflicts.map((conf) => (
              <div
                key={conf.conflictId}
                className="vm-callout vm-callout-gold"
                style={{ marginBottom: '0.9rem' }}
              >
                <div
                  style={{
                    fontWeight: 700,
                    color: 'var(--astral-gold-ink)',
                    fontSize: '0.875rem',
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
                <div
                  style={{
                    marginTop: '0.3rem',
                    color: 'var(--scroll-secondary, var(--ink-secondary))',
                    fontSize: '1rem',
                    lineHeight: 1.68,
                    maxWidth: '60ch',
                  }}
                >
                  {conf.resolutionHintVi}
                </div>
              </div>
            ))}

            <div>{sec.items.map((item, idx) => renderChipBlock(item, idx))}</div>

            {effectiveChapterId !== 'all' && effectiveSections.length > 1 && (
              <div
                style={{
                  marginTop: '1rem',
                  paddingTop: '0.85rem',
                  borderTop: '1px solid var(--border-fine)',
                  display: 'flex',
                  justifyContent: 'flex-start',
                }}
              >
                <button
                  type="button"
                  className="vm-btn vm-btn-sm"
                  style={{ minHeight: '44px' }}
                  onClick={() => handleSelectChapter('all')}
                >
                  <span>Xem lại tất cả {effectiveSections.length} chương</span>
                </button>
              </div>
            )}
          </m.section>
        );
      })}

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

  // When scrollTheme is controlled by a parent SacPhongScrollReader, avoid duplicate nested shell wrappers
  if (scrollTheme !== undefined) {
    return wrapperContent;
  }

  return (
    <div className="vm-sac-phong-shell" data-scroll-theme={effectiveScrollTheme}>
      {wrapperContent}
    </div>
  );
}
