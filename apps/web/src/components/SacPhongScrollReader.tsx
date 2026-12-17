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
  onOpenShare?: () => void;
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
        padding: '0.26rem 0.58rem',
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
  onOpenShare,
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
      style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}
    >
      {/* Selected Kim Sách Palace Quick-Card */}
      <AnimatePresence mode="wait" initial={false}>
        <m.section
          key={selectedPalace.branchIndex}
          className="vm-card vm-palace-hero-card"
          aria-labelledby="sac-phong-palace-heading"
          initial={shouldReduceMotion ? false : { opacity: 0, x: slideDir * 16 }}
          animate={{ opacity: 1, x: 0 }}
          exit={shouldReduceMotion ? undefined : { opacity: 0, x: slideDir * -14 }}
          transition={{ duration: shouldReduceMotion ? 0 : 0.2, ease: [0.22, 1, 0.36, 1] }}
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
          <div className="vm-card-header" style={{ marginBottom: '0.85rem' }}>
            <div>
              <span className="vm-section-index">Kim Sách đương cung · Đồng bộ tinh bàn</span>
              <h1
                id="sac-phong-palace-heading"
                className="vm-section-title"
                style={{
                  marginTop: '0.2rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  flexWrap: 'wrap',
                }}
              >
                <span className="vm-han-seal vm-han-seal-lg" aria-hidden="true" lang="zh-Hant">
                  {PALACE_HAN_SEALS[selectedPalace.palaceName] ?? '星'}
                </span>
                <span className="vm-chapter-title" style={{ fontSize: 'clamp(1.45rem, 2.5vw, 1.85rem)' }}>
                  Cung {selectedPalace.palaceName}
                </span>
                <span style={{ color: 'var(--ink-secondary)', fontSize: '1.0625rem', fontWeight: 700 }}>
                  · {selectedPalace.stemVi} {selectedPalace.branchVi}
                </span>
              </h1>
              <p className="vm-subtitle" style={{ fontSize: '0.9375rem' }}>
                Đại hạn {selectedPalace.daiHanStartAge}–{selectedPalace.daiHanEndAge} tuổi ·{' '}
                {selectedPalace.trangSinhLabel} · {selectedPalace.thaiTueLabel}
              </p>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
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
              marginBottom: '0.8rem',
            }}
          >
            {selectedPalace.isMenh && (
              <span className="vm-badge vm-badge-vermilion">Mệnh chủ cục</span>
            )}
            {selectedPalace.isThan && <span className="vm-badge vm-badge-gold">Thân cư</span>}
            <span className={`vm-badge ${isActiveDaiHan ? 'vm-badge-gold' : ''}`}>
              Đại hạn {selectedPalace.daiHanStartAge}–{selectedPalace.daiHanEndAge} tuổi
            </span>
            {isLuuNienHere && luuNienSummary && (
              <span className="vm-badge vm-badge-vermilion">
                Lưu Niên {luuNienSummary.targetYear} ({luuNienSummary.yearCanChiVi})
              </span>
            )}
            {selectedPalace.tuanTrung && (
              <span className="tuan-triet-pill" title="Tuần Không: giảm xung lực cực đoan, chậm chắc giai đoạn đầu">
                Tuần Trung
              </span>
            )}
            {selectedPalace.trietLo && (
              <span className="tuan-triet-pill triet" title="Triệt Lộ: cản trở lúc khởi đầu, về sau dễ đổi hướng linh hoạt">
                Triệt Lộ
              </span>
            )}
            {selectedPalace.tamKhongTypes
              .filter((tk) => tk !== 'Tuần' && tk !== 'Triệt')
              .map((tk) => (
                <span key={tk} className="vm-badge">
                  {tk}
                </span>
              ))}
          </div>

          {/* Major Stars or Vô Chính Diệu Borrowed Stars */}
          <div style={{ marginBottom: '0.9rem' }}>
            <div
              className="mono"
              style={{
                fontSize: '0.75rem',
                fontWeight: 600,
                color: 'var(--ink-muted)',
                marginBottom: '0.42rem',
              }}
            >
              Chính tinh tọa thủ
            </div>

            {selectedPalace.voChinhDieu ? (
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.42rem' }}>
                <span
                  className="vm-badge vm-badge-gold"
                  title="Cung không có Chính Tinh nên lấy bộ sao ở cung đối diện chiếu sang làm trọng tâm"
                >
                  {`Vô Chính Diệu · mượn đối cung ${oppositePalace?.palaceName ?? ''} (${oppositePalace?.branchVi ?? ''})`}
                </span>
                {selectedPalace.borrowedMajorStars.map((st) => renderQuickStarBadge(st, 'borrowed'))}
              </div>
            ) : (
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.42rem' }}>
                {selectedPalace.majorStars.map((st) => renderQuickStarBadge(st, 'major'))}
              </div>
            )}
          </div>

          {/* Tam Hợp & Đối Cung Quick-Jump Bar */}
          <div
            style={{
              paddingTop: '0.8rem',
              borderTop: '1px solid var(--border-fine)',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: '0.45rem',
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
                marginRight: '0.2rem',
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
        onOpenShare={onOpenShare}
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
