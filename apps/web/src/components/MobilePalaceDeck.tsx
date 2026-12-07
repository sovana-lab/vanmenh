import { useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, PanelRightOpen } from 'lucide-react';
import { getRelativePalaceShortName, SHA_STAR_NAMES } from '../lib/starMetadata';
import type { WebPalaceViewModel, WebZiweiSheetViewModel } from '../types/viewModels';

export interface MobilePalaceDeckProps {
  sheet: WebZiweiSheetViewModel;
  selectedBranch: number | null;
  activeDaiHanBranch?: number | null;
  showDvMenhOverlay?: boolean;
  daiHanSihuaByBranch?: ReadonlyMap<number, string[]>;
  onSelectBranch: (branchIndex: number) => void;
  onOpenDrawer?: (branchIndex: number) => void;
}

const CORE_PALACE_NAMES = ['Mệnh', 'Quan Lộc', 'Tài Bạch', 'Phu Thê'] as const;

function PalaceMobileCard({
  palace,
  isSelected,
  isCore,
  isActiveDaiHan,
  dvRoleShort,
  dvSihuaTags,
  onSelect,
  onInspect,
}: {
  palace: WebPalaceViewModel;
  isSelected: boolean;
  isCore: boolean;
  isActiveDaiHan: boolean;
  dvRoleShort: string;
  dvSihuaTags: readonly string[];
  onSelect: () => void;
  onInspect?: () => void;
}) {
  const effectiveMajors = palace.voChinhDieu ? palace.borrowedMajorStars : palace.majorStars;
  const catStars = palace.minorStars.filter((s) => !SHA_STAR_NAMES.has(s.name));
  const satStars = palace.minorStars.filter((s) => SHA_STAR_NAMES.has(s.name));

  return (
    <article
      className={`vm-mobile-palace-card ${isCore ? 'is-core' : ''} ${isActiveDaiHan ? 'is-active-daihan' : ''}`}
      style={{
        borderWidth: isSelected || isActiveDaiHan ? '2px' : '1px',
        borderColor: isSelected
          ? 'var(--vermilion-anchor)'
          : isActiveDaiHan
            ? 'var(--astral-gold)'
            : undefined,
      }}
    >
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.4rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
          <strong style={{ fontSize: '1.05rem', color: 'var(--ink-deep)' }}>
            Cung {palace.palaceName}
          </strong>
          <span className="mono" style={{ fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
            {palace.stemVi} {palace.branchVi} · ĐH {palace.daiHanStartAge}–{palace.daiHanEndAge}
          </span>
        </div>

        <div style={{ display: 'flex', gap: '0.3rem', flexWrap: 'wrap' }}>
          {palace.isMenh && <span className="vm-badge vm-badge-vermilion" style={{ fontSize: '0.72rem' }}>Mệnh</span>}
          {palace.isThan && <span className="vm-badge vm-badge-gold" style={{ fontSize: '0.72rem' }}>Thân</span>}
          {dvRoleShort && (
            <span
              className={`vm-badge ${isActiveDaiHan ? 'vm-badge-gold' : ''}`}
              style={{ fontSize: '0.72rem', fontWeight: isActiveDaiHan ? 700 : 600 }}
            >
              ĐV.{dvRoleShort}
            </span>
          )}
          {dvSihuaTags.map((tag) => (
            <span key={tag} className="vm-badge vm-badge-gold" style={{ fontSize: '0.72rem' }}>
              {tag}
            </span>
          ))}
          {palace.tuanTrung && <span className="vm-badge vm-badge-vermilion" style={{ fontSize: '0.72rem' }}>Tuần</span>}
          {palace.trietLo && <span className="vm-badge vm-badge-vermilion" style={{ fontSize: '0.72rem' }}>Triệt</span>}
        </div>
      </div>

      {/* Major Stars Row */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', alignItems: 'center' }}>
        {palace.voChinhDieu && (
          <span className="vm-badge" style={{ fontSize: '0.78rem', fontWeight: 700 }}>
            Vô Chính Diệu (mượn đối cung)
          </span>
        )}
        {effectiveMajors.map((s) => (
          <span
            key={s.name}
            className="vm-badge"
            style={{ fontSize: '0.86rem', fontWeight: 700, padding: '0.24rem 0.58rem' }}
          >
            <span className={`elem-${s.elementVi}`}>
              {s.name}
              {s.brightness ? ` (${s.brightness})` : ''}
            </span>
            {s.sihuaTransform && (
              <span style={{ color: 'var(--vermilion-ink)', marginLeft: '0.25rem' }}>
                · {s.sihuaTransform}
              </span>
            )}
          </span>
        ))}
      </div>

      {/* 2-Column Readable Cát / Sát Split */}
      <div className="vm-mobile-palace-cols">
        <div>
          <div style={{ fontSize: '0.74rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--jade-ink, #166534)', marginBottom: '0.25rem' }}>
            Phụ &amp; Cát tinh
          </div>
          <div style={{ fontSize: '0.86rem', lineHeight: 1.55, color: 'var(--ink-deep)' }}>
            {catStars.length > 0
              ? catStars
                  .slice(0, 7)
                  .map((s) => `${s.name}${s.sihuaTransform ? ` [${s.sihuaTransform}]` : ''}`)
                  .join(', ')
              : '—'}
          </div>
        </div>
        <div>
          <div style={{ fontSize: '0.74rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--vermilion-ink)', marginBottom: '0.25rem' }}>
            Sát tinh &amp; Lưu niên
          </div>
          <div style={{ fontSize: '0.86rem', lineHeight: 1.55, color: 'var(--ink-secondary)' }}>
            {satStars.length > 0
              ? satStars.slice(0, 5).map((s) => s.name).join(', ')
              : 'Ít sát tinh'}
            {palace.luuDongTinh.length > 0 && (
              <div style={{ marginTop: '0.25rem', fontSize: '0.8rem', color: 'var(--astral-gold-ink)', fontWeight: 600 }}>
                ✦ {palace.luuDongTinh.join(', ')}
              </div>
            )}
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', borderTop: '1px solid var(--border-fine)', paddingTop: '0.55rem' }}>
        <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
          {palace.trangSinhLabel} · {palace.thaiTueLabel}
        </span>
        <button
          type="button"
          className="vm-btn vm-btn-sm"
          style={{ minHeight: '44px' }}
          onClick={() => {
            onSelect();
            onInspect?.();
          }}
        >
          <PanelRightOpen size={14} aria-hidden="true" />
          <span>Xem chi tiết Cung {palace.palaceName}</span>
        </button>
      </div>
    </article>
  );
}

export function MobilePalaceDeck({
  sheet,
  selectedBranch,
  activeDaiHanBranch = null,
  showDvMenhOverlay = true,
  daiHanSihuaByBranch,
  onSelectBranch,
  onOpenDrawer,
}: MobilePalaceDeckProps) {
  const [showRemaining, setShowRemaining] = useState(false);
  const activeBranch = selectedBranch ?? sheet.menhBranch;
  const activePalace = sheet.palacesByBranch[activeBranch] ?? sheet.palacesByBranch[0]!;
  const getDvProps = (branchIndex: number) => ({
    isActiveDaiHan: showDvMenhOverlay && activeDaiHanBranch !== null && activeDaiHanBranch === branchIndex,
    dvRoleShort:
      showDvMenhOverlay && activeDaiHanBranch !== null
        ? getRelativePalaceShortName(activeDaiHanBranch, branchIndex)
        : '',
    dvSihuaTags: daiHanSihuaByBranch?.get(branchIndex) ?? [],
  });

  const corePalaces = CORE_PALACE_NAMES.map((name) =>
    sheet.palacesByBranch.find((p) => p.palaceName === name),
  ).filter((p): p is WebPalaceViewModel => Boolean(p));

  const coreBranchSet = new Set(corePalaces.map((p) => p.branchIndex));
  // If user selected one of the remaining 8 palaces, keep it visible at top too
  const selectedOutsideCore =
    !coreBranchSet.has(activeBranch) ? sheet.palacesByBranch[activeBranch] : null;
  const remainingPalaces = sheet.palacesByBranch.filter(
    (p) => !coreBranchSet.has(p.branchIndex) && p.branchIndex !== selectedOutsideCore?.branchIndex,
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
      {/* Explicit WCAG 2.2 AA Non-Drag Navigation Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.5rem',
          flexWrap: 'wrap',
        }}
      >
        <span className="mono" style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--ink-deep)' }}>
          12 CUNG ĐỌC DỌC · ĐANG CHỌN: {activePalace.palaceName.toUpperCase()} ({activePalace.branchVi})
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <button
            type="button"
            className="vm-btn vm-btn-sm"
            aria-label="Cung trước"
            style={{ minWidth: '44px', minHeight: '44px' }}
            onClick={() => onSelectBranch((activeBranch + 11) % 12)}
          >
            <ChevronLeft size={16} aria-hidden="true" />
            <span>Trước</span>
          </button>
          <button
            type="button"
            className="vm-btn vm-btn-sm"
            aria-label="Cung tiếp"
            style={{ minWidth: '44px', minHeight: '44px' }}
            onClick={() => onSelectBranch((activeBranch + 1) % 12)}
          >
            <span>Tiếp</span>
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Selected palace if outside core 4 */}
      {selectedOutsideCore && (
        <PalaceMobileCard
          palace={selectedOutsideCore}
          isSelected
          isCore={false}
          {...getDvProps(selectedOutsideCore.branchIndex)}
          onSelect={() => onSelectBranch(selectedOutsideCore.branchIndex)}
          onInspect={() => onOpenDrawer?.(selectedOutsideCore.branchIndex)}
        />
      )}

      {/* 4 Core Palaces First */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        {corePalaces.map((palace) => (
          <PalaceMobileCard
            key={palace.branchIndex}
            palace={palace}
            isSelected={palace.branchIndex === activeBranch}
            isCore
            {...getDvProps(palace.branchIndex)}
            onSelect={() => onSelectBranch(palace.branchIndex)}
            onInspect={() => onOpenDrawer?.(palace.branchIndex)}
          />
        ))}
      </div>

      {/* Progressive Disclosure for Remaining 8 Palaces */}
      <button
        type="button"
        className="vm-btn"
        style={{ width: '100%', minHeight: '46px', justifyContent: 'center' }}
        onClick={() => setShowRemaining((v) => !v)}
      >
        {showRemaining ? (
          <>
            <ChevronUp size={16} aria-hidden="true" />
            <span>Thu gọn 8 cung phụ</span>
          </>
        ) : (
          <>
            <ChevronDown size={16} aria-hidden="true" />
            <span>Xem thêm {remainingPalaces.length} cung còn lại trên bàn cờ</span>
          </>
        )}
      </button>

      {showRemaining && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {remainingPalaces.map((palace) => (
            <PalaceMobileCard
              key={palace.branchIndex}
              palace={palace}
              isSelected={palace.branchIndex === activeBranch}
              isCore={false}
              {...getDvProps(palace.branchIndex)}
              onSelect={() => onSelectBranch(palace.branchIndex)}
              onInspect={() => onOpenDrawer?.(palace.branchIndex)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
