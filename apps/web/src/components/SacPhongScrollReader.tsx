import { useRef, useState } from 'react';
import { ArrowRight, BookOpen, Compass, Grid2X2 } from 'lucide-react';
import { AnimatePresence, m, useReducedMotion } from 'motion/react';
import { sacredAudio } from '../lib/sacredAudio';
import type { BirthProfileState } from '../lib/urlState';
import type {
  WebFullBundle,
  WebRectificationViewModel,
  WebStarViewModel,
} from '../types/viewModels';
import {
  PALACE_TO_CHAPTER_ID,
  Step3Synthesis,
  type SacredScrollTheme,
} from './Step3Synthesis';

export interface SacPhongScrollReaderProps {
  profile: BirthProfileState;
  bundle: WebFullBundle;
  rectification?: WebRectificationViewModel | null;
  selectedBranch: number;
  onSelectBranch: (branchIndex: number) => void;
  onOpenClassicGrid?: () => void;
  showScholarlyXRay?: boolean;
  onOpenXRay?: () => void;
  onOpenExportPoster?: () => void;
  onCopyTextDossier?: () => void;
  copiedToast?: boolean;
  scrollTheme?: SacredScrollTheme;
  onChangeScrollTheme?: (nextTheme: SacredScrollTheme) => void;
}

const CHAPTER_LABELS: Record<string, string> = {
  'menh-cuc': 'Cốt cách',
  'quan-loc': 'Sự nghiệp',
  'tai-dien': 'Tài sản',
  'phu-the': 'Tình duyên',
  'co-dia-dieu-hau': 'Sức khỏe',
  'phuong-vi-di-cu': 'Thiên di',
  'van-han-luu-nien': 'Vận năm',
};

const PALACE_HAN_SEALS: Record<string, string> = {
  'Mệnh': '命',
  'Phụ Mẫu': '父',
  'Phúc Đức': '福',
  'Điền Trạch': '田',
  'Quan Lộc': '官',
  'Nô Bộc': '友',
  'Giao Hữu': '友',
  'Thiên Di': '遷',
  'Tật Ách': '疾',
  'Tài Bạch': '財',
  'Tử Tức': '子',
  'Phu Thê': '緣',
  'Huynh Đệ': '兄',
};

function renderQuickStarBadge(star: WebStarViewModel, keyPrefix: string) {
  return (
    <span
      key={`${keyPrefix}-${star.name}`}
      className="vm-badge"
      style={{
        gap: '0.35rem',
        padding: '0.28rem 0.6rem',
        fontSize: '0.8125rem',
      }}
    >
      <span className={`elem-${star.elementVi}`} style={{ fontWeight: 700 }}>
        {star.name}
        {star.brightness ? ` (${star.brightness})` : ''}
      </span>
      {star.sihuaTransform && (
        <span style={{ color: 'var(--astral-gold-ink)', fontWeight: 700 }}>
          · {star.sihuaTransform}
        </span>
      )}
    </span>
  );
}

export function SacPhongScrollReader({
  profile,
  bundle,
  rectification = null,
  selectedBranch,
  onSelectBranch,
  onOpenClassicGrid,
  showScholarlyXRay = false,
  onOpenXRay,
  onOpenExportPoster,
  onCopyTextDossier,
  copiedToast = false,
  scrollTheme,
  onChangeScrollTheme,
}: SacPhongScrollReaderProps) {
  const shouldReduceMotion = useReducedMotion();
  const [internalScrollTheme, setInternalScrollTheme] = useState<SacredScrollTheme>('son-mai');
  const effectiveScrollTheme = scrollTheme ?? internalScrollTheme;
  const handleChangeScrollTheme = (next: SacredScrollTheme) => {
    if (onChangeScrollTheme) {
      onChangeScrollTheme(next);
    } else {
      setInternalScrollTheme(next);
    }
  };
  const [activeChapterId, setActiveChapterId] = useState<string>('all');
  const swipeStartXRef = useRef<number | null>(null);
  const swipeStartYRef = useRef<number | null>(null);

  const { activeSheet } = bundle;
  const safeBranch =
    selectedBranch >= 0 && selectedBranch < 12 ? selectedBranch : activeSheet.menhBranch;
  const prevBranchRef = useRef<number>(safeBranch);
  let slideDir: -1 | 1 = 1;
  if (prevBranchRef.current !== safeBranch) {
    const rawDelta = ((safeBranch - prevBranchRef.current + 18) % 12) - 6;
    slideDir = rawDelta < 0 ? -1 : 1;
    prevBranchRef.current = safeBranch;
  }
  const selectedPalace =
    activeSheet.palacesByBranch[safeBranch] ?? activeSheet.palacesByBranch[activeSheet.menhBranch]!;

  const oppositeBranch = (selectedPalace.branchIndex + 6) % 12;
  const tamHop1Branch = (selectedPalace.branchIndex + 4) % 12;
  const tamHop2Branch = (selectedPalace.branchIndex + 8) % 12;
  const oppositePalace = activeSheet.palacesByBranch[oppositeBranch];

  const luuNienSummary = activeSheet.luuNienSummary;
  const isActiveDaiHan = luuNienSummary?.activeDaiHanPalaceBranch === selectedPalace.branchIndex;
  const isLuuNienHere = luuNienSummary?.luuNienPalaceBranch === selectedPalace.branchIndex;

  const mappedChapterId = PALACE_TO_CHAPTER_ID[selectedPalace.palaceName] ?? 'menh-cuc';
  const mappedChapterLabel = CHAPTER_LABELS[mappedChapterId] ?? 'Cốt cách';

  function handleSelectRelatedBranch(nextBranch: number) {
    sacredAudio.playWoodblockTap();
    onSelectBranch(nextBranch);
    if (activeChapterId !== 'all') {
      const nextPalace = activeSheet.palacesByBranch[nextBranch];
      if (nextPalace) {
        const nextChap = PALACE_TO_CHAPTER_ID[nextPalace.palaceName];
        if (nextChap) setActiveChapterId(nextChap);
      }
    }
  }

  return (
    <div
      className="vm-sac-phong-shell"
      data-scroll-theme={effectiveScrollTheme}
      style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}
    >
      {/* Selected 3D Kim Sách Palace Quick-Card */}
      <AnimatePresence mode="wait" initial={false}>
        <m.section
          key={selectedPalace.branchIndex}
          className="vm-card vm-palace-hero-card"
          aria-labelledby="sac-phong-palace-heading"
          initial={shouldReduceMotion ? false : { opacity: 0, x: slideDir * 22, y: 4 }}
          animate={{ opacity: 1, x: 0, y: 0 }}
          exit={shouldReduceMotion ? undefined : { opacity: 0, x: slideDir * -18, y: -2 }}
          transition={{ duration: shouldReduceMotion ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
          onPointerDown={(e) => {
            swipeStartXRef.current = e.clientX;
            swipeStartYRef.current = e.clientY;
          }}
          onPointerUp={(e) => {
            if (swipeStartXRef.current === null || swipeStartYRef.current === null) return;
            const dx = e.clientX - swipeStartXRef.current;
            const dy = e.clientY - swipeStartYRef.current;
            swipeStartXRef.current = null;
            swipeStartYRef.current = null;
            // Trigger sequential palace rotation on horizontal swipe (ignoring vertical scroll)
            if (Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
              const dir = dx < 0 ? 1 : -1;
              sacredAudio.playSwipeWhoosh(dir);
              onSelectBranch(safeBranch + dir);
            }
          }}
          onPointerCancel={() => {
            swipeStartXRef.current = null;
            swipeStartYRef.current = null;
          }}
        >
          <div className="vm-card-header" style={{ marginBottom: '0.9rem' }}>
            <div>
              <span className="vm-section-index">KIM SÁCH ĐƯƠNG CUNG · ĐỒNG BỘ TINH BÀN</span>
              <h2
                id="sac-phong-palace-heading"
                className="vm-section-title"
                style={{
                  marginTop: '0.2rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.55rem',
                  flexWrap: 'wrap',
                }}
              >
                <span className="vm-han-seal vm-han-seal-lg" aria-hidden="true" lang="zh-Hant">
                  {PALACE_HAN_SEALS[selectedPalace.palaceName] ?? '星'}
                </span>
                <span className="vm-brush-heading" style={{ fontSize: '2.15rem' }}>
                  Cung {selectedPalace.palaceName}
                </span>
                <span style={{ color: 'var(--ink-secondary)', fontSize: '1.15rem', fontWeight: 700 }}>
                  · {selectedPalace.stemVi} {selectedPalace.branchVi}
                </span>
              </h2>
              <p className="vm-subtitle" style={{ fontSize: '0.9375rem' }}>
                Đại hạn {selectedPalace.daiHanStartAge}-{selectedPalace.daiHanEndAge} tuổi ·{' '}
                {selectedPalace.trangSinhLabel} · {selectedPalace.thaiTueLabel}
              </p>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
              <button
                type="button"
                className="vm-btn vm-btn-sm"
                style={{ minHeight: '44px' }}
                onClick={() => {
                  sacredAudio.playWoodblockTap();
                  setActiveChapterId((prev) =>
                    prev === mappedChapterId ? 'all' : mappedChapterId,
                  );
                }}
              >
                <BookOpen size={15} strokeWidth={1.5} aria-hidden="true" />
                <span>
                  {activeChapterId === mappedChapterId
                    ? 'Đang lọc chương của cung này'
                    : `Đọc chương ${mappedChapterLabel}`}
                </span>
              </button>

              <button
                type="button"
                className="vm-btn"
                style={{ minHeight: '44px' }}
                onClick={() => {
                  sacredAudio.playWoodblockTap();
                  onOpenClassicGrid?.();
                }}
              >
                <Grid2X2 size={16} strokeWidth={1.5} aria-hidden="true" />
                <span>Mở Bản Đồ 12 Cung 4x4 Cổ Điển</span>
              </button>
            </div>
          </div>

          {/* Structural Palace Badges: Mệnh/Thân, Đại Hạn, Lưu Niên, Tuần/Triệt */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: '0.4rem',
              marginBottom: '0.85rem',
            }}
          >
            {selectedPalace.isMenh && (
              <span className="vm-badge vm-badge-vermilion">MỆNH CHỦ CỤC</span>
            )}
            {selectedPalace.isThan && <span className="vm-badge vm-badge-gold">THÂN CƯ</span>}
            <span className={`vm-badge ${isActiveDaiHan ? 'vm-badge-gold' : ''}`}>
              Đại hạn {selectedPalace.daiHanStartAge}-{selectedPalace.daiHanEndAge} tuổi
            </span>
            {isLuuNienHere && luuNienSummary && (
              <span className="vm-badge vm-badge-vermilion">
                Lưu Niên {luuNienSummary.targetYear} ({luuNienSummary.yearCanChiVi})
              </span>
            )}
            {selectedPalace.tuanTrung && <span className="tuan-triet-pill">TUẦN TRUNG</span>}
            {selectedPalace.trietLo && <span className="tuan-triet-pill triet">TRIỆT LỘ</span>}
            {selectedPalace.tamKhongTypes
              .filter((tk) => tk !== 'Tuần' && tk !== 'Triệt')
              .map((tk) => (
                <span key={tk} className="vm-badge">
                  {tk}
                </span>
              ))}
          </div>

          {/* Major Stars or Vô Chính Diệu Borrowed Stars */}
          <div style={{ marginBottom: '0.95rem' }}>
            <div
              className="mono"
              style={{
                fontSize: '0.75rem',
                fontWeight: 600,
                color: 'var(--ink-muted)',
                marginBottom: '0.45rem',
              }}
            >
              CHÍNH TINH TỌA THỦ
            </div>

            {selectedPalace.voChinhDieu ? (
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.45rem' }}>
                <span className="vm-badge vm-badge-gold">
                  Vô Chính Diệu · mượn đối cung {oppositePalace?.palaceName} ({oppositePalace?.branchVi})
                </span>
                {selectedPalace.borrowedMajorStars.map((st) => renderQuickStarBadge(st, 'borrowed'))}
              </div>
            ) : (
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.45rem' }}>
                {selectedPalace.majorStars.map((st) => renderQuickStarBadge(st, 'major'))}
              </div>
            )}
          </div>

          {/* Tam Hợp & Đối Cung Quick-Jump Bar */}
          <div
            style={{
              paddingTop: '0.85rem',
              borderTop: '1px solid var(--border-fine)',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: '0.5rem',
            }}
          >
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                fontSize: '0.875rem',
                fontWeight: 600,
                color: 'var(--scroll-secondary, var(--ink-secondary))',
                marginRight: '0.25rem',
              }}
            >
              <Compass size={15} strokeWidth={1.5} aria-hidden="true" />
              <span>Tam Hợp &amp; Đối Cung:</span>
            </span>

            {[
              { label: 'Tam Hợp', branch: tamHop1Branch },
              { label: 'Tam Hợp', branch: tamHop2Branch },
              { label: 'Đối Cung', branch: oppositeBranch },
            ].map(({ label, branch }) => {
              const target = activeSheet.palacesByBranch[branch];
              if (!target) return null;
              return (
                <button
                  key={`${label}-${branch}`}
                  type="button"
                  className="vm-btn vm-btn-sm"
                  style={{ minHeight: '44px' }}
                  onClick={() => handleSelectRelatedBranch(branch)}
                >
                  <span>
                    {label}: {target.palaceName} ({target.branchVi})
                  </span>
                  <ArrowRight size={14} strokeWidth={1.5} aria-hidden="true" />
                </button>
              );
            })}
          </div>
        </m.section>
      </AnimatePresence>

      {/* Main Sacred Scroll Synthesis Experience */}
      <Step3Synthesis
        profile={profile}
        bundle={bundle}
        rectification={rectification}
        showScholarlyXRay={showScholarlyXRay}
        onOpenXRay={onOpenXRay}
        onSelectBranch={onSelectBranch}
        onOpenExportPoster={onOpenExportPoster}
        onCopyTextDossier={onCopyTextDossier}
        copiedToast={copiedToast}
        selectedBranch={safeBranch}
        scrollTheme={effectiveScrollTheme}
        onChangeScrollTheme={handleChangeScrollTheme}
        activeChapterId={activeChapterId}
        onChangeActiveChapterId={setActiveChapterId}
      />
    </div>
  );
}
