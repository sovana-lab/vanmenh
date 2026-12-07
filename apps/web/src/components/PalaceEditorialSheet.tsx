import { useEffect, useState } from 'react';
import { m } from 'motion/react';
import { ArrowLeftRight, Check, Compass, ZoomIn } from 'lucide-react';
import { BRANCHES_VI, STEMS_VI } from '../lib/constants';
import { getRelativePalaceShortName, SHA_STAR_NAMES } from '../lib/starMetadata';
import { formatCalendarModeVi, type ActiveSiloMode } from '../lib/urlState';
import type {
  WebDaiHanCycleViewModel,
  WebPalaceViewModel,
  WebProvenanceChip,
  WebStarViewModel,
  WebTemporalViewModel,
  WebZiweiSheetViewModel,
} from '../types/viewModels';
import { DaiVanTimelineScrubber } from './DaiVanTimelineScrubber';
import { MobilePalaceDeck } from './MobilePalaceDeck';
import { SelectedPalaceDrawer } from './SelectedPalaceDrawer';

interface PalaceEditorialSheetProps {
  profileName?: string;
  gender?: 'male' | 'female';
  sheet: WebZiweiSheetViewModel;
  temporal?: WebTemporalViewModel;
  provenanceChips?: WebProvenanceChip[];
  showScholarlyXRay?: boolean;
  consensusMode?: boolean;
  hasSihuaFork?: boolean;
  forkedStars?: string[];
  activeSilo?: ActiveSiloMode;
  targetYear?: number;
  selectedBranch?: number | null;
  openDrawerNonce?: number;
  chartSha256?: string;
  showDualDiff?: boolean;
  onToggleSilo?: (silo: ActiveSiloMode) => void;
  onToggleDualDiff?: () => void;
  onChangeTargetYear?: (year: number) => void;
  onSelectBranch?: (branchIndex: number) => void;
}

// Grid cell placement [col 1..4, row 1..4] for each Earthly Branch 0..11
const GRID_POS_BY_BRANCH: readonly [number, number][] = [
  [3, 4], // 0 Tý
  [2, 4], // 1 Sửu
  [1, 4], // 2 Dần
  [1, 3], // 3 Mão
  [1, 2], // 4 Thìn
  [1, 1], // 5 Tỵ
  [2, 1], // 6 Ngọ
  [3, 1], // 7 Mùi
  [4, 1], // 8 Thân
  [4, 2], // 9 Dậu
  [4, 3], // 10 Tuất
  [4, 4], // 11 Hợi
] as const;

const ORDERED_GRID_BRANCHES = [5, 6, 7, 8, 4, 9, 3, 10, 2, 1, 0, 11] as const;

function branchCenterCoords(branchIndex: number): [number, number] {
  const [col, row] = GRID_POS_BY_BRANCH[branchIndex] ?? [1, 1];
  return [(col - 0.5) * 100, (row - 0.5) * 100];
}

function getCellBridgeAnchor(
  pairFirstBranch: number,
): { hostBranch: number; style: React.CSSProperties } {
  // ponytail: anchor bridges directly to a host palace cell border so dynamic CSS grid row heights never misalign TUẦN/TRIỆT
  switch (pairFirstBranch) {
    case 0: // Tý (3,4) & Sửu (2,4) -> Sửu top-right corner on exact vertical seam bordering Thiên Bàn
      return {
        hostBranch: 1,
        style: { right: 0, top: 0, transform: 'translate(50%, -50%)' },
      };
    case 2: // Dần (1,4) & Mão (1,3) -> exact horizontal border between Mão & Dần
      return {
        hostBranch: 3,
        style: { left: '72%', bottom: 0, transform: 'translate(-50%, 50%)' },
      };
    case 4: // Thìn (1,2) & Tỵ (1,1) -> exact horizontal border between Tỵ & Thìn
      return {
        hostBranch: 5,
        style: { left: '72%', bottom: 0, transform: 'translate(-50%, 50%)' },
      };
    case 6: // Ngọ (2,1) & Mùi (3,1) -> Ngọ bottom-right corner on exact vertical seam bordering Thiên Bàn
      return {
        hostBranch: 6,
        style: { right: 0, bottom: 0, transform: 'translate(50%, 50%)' },
      };
    case 8: // Thân (4,1) & Dậu (4,2) -> exact horizontal border between Thân & Dậu
      return {
        hostBranch: 8,
        style: { left: '28%', bottom: 0, transform: 'translate(-50%, 50%)' },
      };
    default: // (10,11) Tuất (4,3) & Hợi (4,4) -> exact horizontal border between Tuất & Hợi
      return {
        hostBranch: 10,
        style: { left: '28%', bottom: 0, transform: 'translate(-50%, 50%)' },
      };
  }
}

function sihuaBadgeStyle(sihua: string): React.CSSProperties {
  if (sihua === 'Hóa Lộc') {
    return {
      background: 'var(--elem-moc-bg)',
      color: 'var(--elem-moc)',
      border: '1px solid var(--border-strong)',
    };
  }
  if (sihua === 'Hóa Quyền') {
    return {
      background: 'var(--elem-hoa-bg)',
      color: 'var(--elem-hoa)',
      border: '1px solid var(--border-strong)',
    };
  }
  if (sihua === 'Hóa Khoa') {
    return {
      background: 'var(--elem-thuy-bg)',
      color: 'var(--elem-thuy)',
      border: '1px solid var(--border-strong)',
    };
  }
  return {
    background: 'var(--ink-deep)',
    color: 'var(--bg-surface)',
    border: '1px solid var(--ink-deep)',
  };
}

function renderStarItem(star: WebStarViewModel, showDualDiff: boolean) {
  return (
    <div key={star.name} style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
      <div className="laso-major-star">
        <span className={`elem-${star.elementVi}`}>
          {star.name}
          {star.brightness ? (
            <span className="mono" style={{ fontSize: '0.75rem', fontWeight: 500 }}>
              {' '}({star.brightness})
            </span>
          ) : null}
        </span>
        {star.sihuaTransform && (
          <span
            className="mono"
            style={{
              ...sihuaBadgeStyle(star.sihuaTransform),
              fontSize: '0.75rem',
              fontWeight: 700,
              padding: '0.05rem 0.35rem',
              borderRadius: 'var(--radius-xs)',
              whiteSpace: 'nowrap',
            }}
          >
            {star.sihuaTransform.replace('Hóa ', '')}
          </span>
        )}
      </div>
      {showDualDiff && star.isForked && (
        <span
          className="mono"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.25rem',
            fontSize: '0.75rem',
            color: 'var(--astral-gold-ink)',
            background: 'var(--astral-gold-soft)',
            padding: '0.1rem 0.35rem',
            borderRadius: 'var(--radius-xs)',
          }}
        >
          <ArrowLeftRight size={12} strokeWidth={1.5} aria-hidden="true" />
          <span>
            Khác phái: {star.altSiloSihua ?? 'Không Hóa'}
            {star.altSiloBrightness && star.altSiloBrightness !== star.brightness
              ? ` · ${star.altSiloBrightness}`
              : ''}
          </span>
        </span>
      )}
    </div>
  );
}

export function PalaceEditorialSheet({
  profileName = 'Hồ Sơ Lá Số',
  gender = 'male',
  sheet,
  temporal,
  provenanceChips = [],
  showScholarlyXRay = false,
  consensusMode = true,
  hasSihuaFork = false,
  forkedStars = [],
  activeSilo,
  targetYear,
  selectedBranch,
  openDrawerNonce = 0,
  chartSha256,
  showDualDiff = false,
  onToggleSilo,
  onToggleDualDiff,
  onChangeTargetYear,
  onSelectBranch,
}: PalaceEditorialSheetProps) {
  const [internalBranch, setInternalBranch] = useState<number>(sheet.menhBranch);
  const [isDrawerOpen, setIsDrawerOpen] = useState<boolean>(false);
  const [zoomPct, setZoomPct] = useState<100 | 125 | 150>(100);
  const [mobileBoardMode, setMobileBoardMode] = useState<'cards' | 'grid'>('cards');
  const [selectedDaiHanBranch, setSelectedDaiHanBranch] = useState<number | null>(null);
  const [showDvMenhOverlay, setShowDvMenhOverlay] = useState<boolean>(true);
  const [showDvSihuaOverlay, setShowDvSihuaOverlay] = useState<boolean>(true);

  useEffect(() => {
    setSelectedDaiHanBranch(null);
  }, [sheet]);

  useEffect(() => {
    if (openDrawerNonce > 0) {
      setIsDrawerOpen(true);
    }
  }, [openDrawerNonce]);

  if (sheet.isInvariantMasked || sheet.palacesByBranch.length < 12) {
    return null;
  }

  const activeBranch =
    selectedBranch !== undefined ? selectedBranch : internalBranch;

  const effectiveTargetYear =
    sheet.luuNienSummary?.targetYear ?? targetYear ?? new Date().getFullYear();
  const eastAsianAge =
    sheet.luuNienSummary?.nominalAge ??
    (temporal ? Math.max(1, effectiveTargetYear - temporal.lunarActive.lunarYear + 1) : 1);
  const luuNienBranch =
    sheet.luuNienSummary?.luuNienPalaceBranch ?? ((effectiveTargetYear - 4) % 12 + 12) % 12;
  const serverActiveDaiHanBranch =
    sheet.luuNienSummary?.activeDaiHanPalaceBranch ??
    sheet.palacesByBranch.find(
      (p) => eastAsianAge >= p.daiHanStartAge && eastAsianAge <= p.daiHanEndAge,
    )?.branchIndex ??
    null;

  const daiHanCycles: WebDaiHanCycleViewModel[] =
    sheet.daiHanCycles && sheet.daiHanCycles.length >= 10
      ? sheet.daiHanCycles
      : [...sheet.palacesByBranch]
          .sort((a, b) => a.daiHanStartAge - b.daiHanStartAge)
          .slice(0, 10)
          .map((p, idx) => {
            const birthYear =
              temporal?.lunarActive.lunarYear ?? effectiveTargetYear - eastAsianAge + 1;
            const isCurr =
              serverActiveDaiHanBranch !== null && p.branchIndex === serverActiveDaiHanBranch;
            return {
              index: idx + 1,
              branchIndex: p.branchIndex,
              branchVi: p.branchVi,
              stemIndex: p.stemIndex,
              stemVi: p.stemVi,
              palaceName: p.palaceName,
              startAge: p.daiHanStartAge,
              endAge: p.daiHanEndAge,
              startYear: birthYear + p.daiHanStartAge - 1,
              endYear: birthYear + p.daiHanEndAge - 1,
              isCurrent: isCurr,
              transforms: isCurr ? (sheet.daiHanSihua?.transforms ?? []) : [],
            };
          });

  const effectiveDaiHanBranch =
    selectedDaiHanBranch ?? serverActiveDaiHanBranch ?? daiHanCycles[0]?.branchIndex ?? null;
  const matchedDaiHanCycle =
    daiHanCycles.find((c) => c.branchIndex === effectiveDaiHanBranch) ?? null;
  const effectiveDaiHanTransforms =
    matchedDaiHanCycle && matchedDaiHanCycle.transforms.length > 0
      ? matchedDaiHanCycle.transforms
      : effectiveDaiHanBranch === serverActiveDaiHanBranch
        ? (sheet.daiHanSihua?.transforms ?? [])
        : [];

  const nguyetHanByBranch = new Map<number, number>();
  for (const nh of sheet.nguyetHan) {
    nguyetHanByBranch.set(nh.branchIndex, nh.lunarMonth);
  }
  const luuNienSihuaByBranch = new Map<number, string[]>();
  for (const sh of sheet.luuNienSihua) {
    const arr = luuNienSihuaByBranch.get(sh.branchIndex) ?? [];
    arr.push(`L.${sh.transform.replace('Hóa ', '')}`);
    luuNienSihuaByBranch.set(sh.branchIndex, arr);
  }
  const daiHanSihuaByBranch = new Map<number, string[]>();
  if (showDvSihuaOverlay) {
    for (const sh of effectiveDaiHanTransforms) {
      const arr = daiHanSihuaByBranch.get(sh.branchIndex) ?? [];
      arr.push(`ĐV.${sh.transform.replace('Hóa ', '')}`);
      daiHanSihuaByBranch.set(sh.branchIndex, arr);
    }
  }

  const effectiveSilo = activeSilo ?? sheet.silo;

  const tamPhuongBranches =
    activeBranch !== null
      ? new Set([
          activeBranch,
          (activeBranch + 4) % 12,
          (activeBranch + 8) % 12,
          (activeBranch + 6) % 12,
        ])
      : new Set<number>();

  const tuanStart = Math.min(sheet.tuanBranches[0], sheet.tuanBranches[1]);
  const trietStart = Math.min(sheet.trietBranches[0], sheet.trietBranches[1]);
  const sameTuanTriet = tuanStart === trietStart;
  const tuanBridgeAnchor = getCellBridgeAnchor(tuanStart);
  const trietBridgeAnchor = getCellBridgeAnchor(trietStart);

  function handleSelectPalace(branchIndex: number) {
    setInternalBranch(branchIndex);
    setIsDrawerOpen(true);
    onSelectBranch?.(branchIndex);
  }

  function handlePreviewBranch(branchIndex: number) {
    setInternalBranch(branchIndex);
    onSelectBranch?.(branchIndex);
  }

  const drawerPalace =
    isDrawerOpen && activeBranch !== null
      ? sheet.palacesByBranch[activeBranch] ?? null
      : null;

  // Geodesic sightline coordinates for Tam Phương Tứ Chính
  const sightlineData = (() => {
    if (activeBranch === null) return null;
    const [sx, sy] = branchCenterCoords(activeBranch);
    const [t1x, t1y] = branchCenterCoords((activeBranch + 4) % 12);
    const [t2x, t2y] = branchCenterCoords((activeBranch + 8) % 12);
    const [xx, xy] = branchCenterCoords((activeBranch + 6) % 12);
    return {
      tamHopPath1: `M ${sx} ${sy} L ${t1x} ${t1y}`,
      tamHopPath2: `M ${sx} ${sy} L ${t2x} ${t2y}`,
      tamHopChord: `M ${t1x} ${t1y} L ${t2x} ${t2y}`,
      xungChieuPath: `M ${sx} ${sy} L ${xx} ${xy}`,
    };
  })();

  function renderPalaceCell(palace: WebPalaceViewModel) {
    const [col, row] = GRID_POS_BY_BRANCH[palace.branchIndex]!;
    const isSelected = activeBranch === palace.branchIndex;
    const isTamPhuong = tamPhuongBranches.has(palace.branchIndex);
    const isActiveDaiHan =
      effectiveDaiHanBranch !== null
        ? effectiveDaiHanBranch === palace.branchIndex
        : eastAsianAge >= palace.daiHanStartAge && eastAsianAge <= palace.daiHanEndAge;
    const isLuuNien = palace.branchIndex === luuNienBranch;
    const nguyetMonth = nguyetHanByBranch.get(palace.branchIndex);
    const dvSihuaTags = daiHanSihuaByBranch.get(palace.branchIndex) ?? [];
    const lnSihuaTags = luuNienSihuaByBranch.get(palace.branchIndex) ?? [];
    const dvRoleShort =
      showDvMenhOverlay && effectiveDaiHanBranch !== null
        ? getRelativePalaceShortName(effectiveDaiHanBranch, palace.branchIndex)
        : '';
    const lnRoleShort = getRelativePalaceShortName(luuNienBranch, palace.branchIndex);

    const catStars = palace.minorStars.filter(
      (s) => !SHA_STAR_NAMES.has(s.name) && s.sihuaTransform !== 'Hóa Kỵ',
    );
    const hungStars = palace.minorStars.filter(
      (s) => SHA_STAR_NAMES.has(s.name) || s.sihuaTransform === 'Hóa Kỵ',
    );

    return (
      <div
        key={palace.branchIndex}
        style={{
          gridColumn: col,
          gridRow: row,
          background: isSelected
            ? 'var(--vermilion-soft)'
            : isTamPhuong
              ? 'var(--astral-gold-soft)'
              : undefined,
        }}
        className={`laso-palace ${isSelected ? 'selected' : ''} ${palace.isMenh ? 'menh-palace' : ''} ${isActiveDaiHan && showDvMenhOverlay ? 'is-active-daihan' : ''}`}
        tabIndex={0}
        role="button"
        onClick={() => handleSelectPalace(palace.branchIndex)}
        onKeyDown={(e) => {
          const target = e.target as HTMLElement | null;
          if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleSelectPalace(palace.branchIndex);
            return;
          }
          const grid = e.currentTarget.closest('.laso-grid');
          if (!grid) return;
          const cells = Array.from(grid.querySelectorAll<HTMLElement>('.laso-palace[role="button"]'));
          const idx = cells.indexOf(e.currentTarget);
          if (idx < 0 || cells.length === 0) return;
          let nextIdx: number | null = null;
          if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
            nextIdx = (idx + 1) % cells.length;
          } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
            nextIdx = (idx - 1 + cells.length) % cells.length;
          } else if (e.key === 'Home') {
            nextIdx = 0;
          } else if (e.key === 'End') {
            nextIdx = cells.length - 1;
          }
          if (nextIdx !== null) {
            e.preventDefault();
            const nextBranch = ORDERED_GRID_BRANCHES[nextIdx];
            if (nextBranch !== undefined) {
              handlePreviewBranch(nextBranch);
            }
            cells[nextIdx]?.focus({ preventScroll: false });
          }
        }}
      >
        <div>
          <div className="laso-palace-head">
            <span className="laso-canchi">
              {palace.stemVi[0]}.{palace.branchVi}
            </span>
            <span className={`laso-palace-name ${palace.isMenh ? 'is-menh' : ''}`}>
              {palace.palaceName}
              {palace.isThan ? ' · THÂN' : ''}
            </span>
            <span
              className="laso-daihan"
              title={
                nguyetMonth !== undefined
                  ? `Đại hạn từ ${palace.daiHanStartAge} tuổi · Nguyệt hạn Tháng ${nguyetMonth} (${effectiveTargetYear})`
                  : 'Tuổi bắt đầu Đại Hạn'
              }
            >
              {palace.daiHanStartAge}
              {nguyetMonth !== undefined ? ` · Th.${nguyetMonth}` : ''}
            </span>
          </div>

          {/* Major Stars */}
          <div className="laso-major-stars" style={{ marginTop: '0.35rem' }}>
            {palace.majorStars.length > 0 ? (
              palace.majorStars.map((st) => renderStarItem(st, showDualDiff))
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', fontStyle: 'italic' }}>
                  Vô Chính Diệu
                </span>
                {palace.borrowedMajorStars.length > 0 && (
                  <span
                    className="mono"
                    style={{ fontSize: '0.75rem', color: 'var(--ink-secondary)', fontStyle: 'italic' }}
                  >
                    Mượn:{' '}
                    {palace.borrowedMajorStars
                      .map((st) => `${st.name}${st.brightness ? ` (${st.brightness})` : ''}`)
                      .join(', ')}
                  </span>
                )}
                {palace.tamKhongTypes.length > 0 && (
                  <div style={{ display: 'flex', gap: '0.25rem', flexWrap: 'wrap' }}>
                    {palace.tamKhongTypes.map((tk) => (
                      <span
                        key={tk}
                        className="vm-badge"
                        style={{ fontSize: '0.75rem', padding: '0.05rem 0.35rem', color: 'var(--ink-secondary)' }}
                      >
                        {tk}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Two-column Auxiliary Stars */}
          <div className="laso-minor-stars" style={{ marginTop: '0.4rem' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
              {catStars.map((s) => (
                <span key={s.name} className={`elem-${s.elementVi}`} style={{ fontWeight: s.sihuaTransform ? 700 : 500 }}>
                  {s.name}
                  {s.brightness ? ` (${s.brightness})` : ''}
                  {s.sihuaTransform ? ` [${s.sihuaTransform.replace('Hóa ', '')}]` : ''}
                </span>
              ))}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
              {hungStars.map((s) => (
                <span key={s.name} className={`elem-${s.elementVi}`} style={{ fontWeight: 600 }}>
                  {s.name}
                  {s.brightness ? ` (${s.brightness})` : ''}
                  {s.sihuaTransform ? ` [${s.sihuaTransform.replace('Hóa ', '')}]` : ''}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Palace Footer: Tràng Sinh, Thái Tuế, Đại Hạn / Đồng Hạn / Lưu Niên / Tự Hóa & Tuần/Triệt markers */}
        <div>
          {(isActiveDaiHan ||
            isLuuNien ||
            sheet.dongHan?.activeEntry?.branchIndex === palace.branchIndex ||
            (effectiveSilo === 'bac-phai-phi-tinh' &&
              (sheet.laiNhanCung?.primaryBranchIndex === palace.branchIndex ||
                (palace.tuHoaClass && palace.tuHoaClass !== 'NONE'))) ||
            (palace.selfTransforms && palace.selfTransforms.length > 0) ||
            dvSihuaTags.length > 0 ||
            lnSihuaTags.length > 0 ||
            palace.luuDongTinh.length > 0) && (
            <div style={{ display: 'flex', gap: '0.25rem', flexWrap: 'wrap', marginBottom: '0.25rem' }}>
              {effectiveSilo === 'bac-phai-phi-tinh' &&
                sheet.laiNhanCung?.primaryBranchIndex === palace.branchIndex && (
                  <span className="vm-badge vm-badge-vermilion" style={{ fontSize: '0.75rem', padding: '0.05rem 0.35rem' }}>
                    Lai Nhân Cung
                  </span>
                )}
              {effectiveSilo === 'bac-phai-phi-tinh' &&
                palace.tuHoaClass &&
                palace.tuHoaClass !== 'NONE' && (
                  <span className="vm-badge vm-badge-gold" style={{ fontSize: '0.75rem', padding: '0.05rem 0.35rem' }}>
                    {palace.tuHoaClass === 'SONG_TU_HOA'
                      ? 'Song Tự Hóa'
                      : palace.tuHoaClass === 'HUONG_TAM'
                        ? 'Hướng Tâm'
                        : 'Ly Tâm'}
                  </span>
                )}
              {sheet.dongHan?.activeEntry?.branchIndex === palace.branchIndex && (
                <span className="vm-badge vm-badge-gold" style={{ fontSize: '0.75rem', padding: '0.05rem 0.35rem' }}>
                  Đồng hạn {sheet.dongHan.activeEntry.nominalAge}t
                </span>
              )}
              {isActiveDaiHan && (
                <span className="vm-badge vm-badge-gold" style={{ fontSize: '0.75rem', padding: '0.05rem 0.35rem' }}>
                  ĐH {palace.daiHanStartAge}–{palace.daiHanEndAge}t
                </span>
              )}
              {isLuuNien && (
                <span className="vm-badge vm-badge-vermilion" style={{ fontSize: '0.75rem', padding: '0.05rem 0.35rem' }}>
                  LN {effectiveTargetYear}
                </span>
              )}
              {palace.selfTransforms?.map((th) => (
                <span
                  key={`tu-${th.transform}-${th.starName}`}
                  className="vm-badge"
                  style={{ fontSize: '0.75rem', padding: '0.05rem 0.35rem' }}
                  title={`Cung Can ${palace.stemVi} tự ${th.transform} (${th.starName})`}
                >
                  Tự {th.transform.replace('Hóa ', '')}
                </span>
              ))}
              {dvSihuaTags.map((tag) => (
                <span
                  key={`dv-sh-${tag}`}
                  className="vm-badge vm-badge-gold"
                  style={{ fontSize: '0.75rem', padding: '0.05rem 0.32rem' }}
                  title={`Đại Hạn ${tag}`}
                >
                  {tag}
                </span>
              ))}
              {lnSihuaTags.map((tag) => (
                <span
                  key={`ln-sh-${tag}`}
                  className="vm-badge vm-badge-vermilion"
                  style={{ fontSize: '0.75rem', padding: '0.05rem 0.32rem' }}
                  title={`Lưu Niên ${effectiveTargetYear} ${tag}`}
                >
                  {tag}
                </span>
              ))}
              {palace.luuDongTinh.length > 0 && (
                <span
                  className="mono"
                  style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}
                  title={palace.luuDongTinh.join(', ')}
                >
                  {palace.luuDongTinh.join(' · ')}
                </span>
              )}
            </div>
          )}
          {(dvRoleShort || lnRoleShort) && (
            <div
              className="mono"
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                gap: '0.3rem',
                fontSize: '0.75rem',
                color: 'var(--ink-muted)',
                marginBottom: '0.15rem',
              }}
            >
              <span
                style={
                  dvRoleShort === 'Mệnh'
                    ? { fontWeight: 700, color: 'var(--astral-gold-ink)' }
                    : undefined
                }
              >
                {dvRoleShort ? `ĐV.${dvRoleShort}` : ''}
              </span>
              <span>{lnRoleShort ? `LN.${lnRoleShort}` : ''}</span>
            </div>
          )}
          <div className="laso-palace-foot">
            <span>{palace.thaiTueLabel}</span>
            <span style={{ display: 'inline-flex', gap: '0.25rem' }}>
              {palace.tuanTrung && (
                <span className="tuan-triet-pill" style={{ fontSize: '0.75rem', padding: '0.02rem 0.32rem' }}>
                  T
                </span>
              )}
              {palace.trietLo && (
                <span className="tuan-triet-pill triet" style={{ fontSize: '0.75rem', padding: '0.02rem 0.32rem' }}>
                  Tr
                </span>
              )}
            </span>
            <span style={{ fontWeight: 600 }}>{palace.trangSinhLabel}</span>
          </div>
        </div>
        {sameTuanTriet && tuanBridgeAnchor.hostBranch === palace.branchIndex && (
          <div
            style={{
              position: 'absolute',
              zIndex: 5,
              pointerEvents: 'none',
              ...tuanBridgeAnchor.style,
            }}
          >
            <span className="tuan-triet-pill triet">TUẦN · TRIỆT</span>
          </div>
        )}
        {!sameTuanTriet && tuanBridgeAnchor.hostBranch === palace.branchIndex && (
          <div
            style={{
              position: 'absolute',
              zIndex: 5,
              pointerEvents: 'none',
              ...tuanBridgeAnchor.style,
            }}
          >
            <span className="tuan-triet-pill">TUẦN</span>
          </div>
        )}
        {!sameTuanTriet && trietBridgeAnchor.hostBranch === palace.branchIndex && (
          <div
            style={{
              position: 'absolute',
              zIndex: 5,
              pointerEvents: 'none',
              ...trietBridgeAnchor.style,
            }}
          >
            <span className="tuan-triet-pill triet">TRIỆT</span>
          </div>
        )}
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {/* Editorial Sheet Toolbar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.75rem',
          flexWrap: 'wrap',
          paddingBottom: '0.85rem',
          borderBottom: '1px solid var(--border-fine)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          {onToggleSilo && (
            <div
              role="group"
              aria-label="Chọn trường phái Tử Vi"
              style={{ display: 'inline-flex', gap: '0.35rem', flexWrap: 'wrap' }}
            >
              <button
                type="button"
                className={`vm-btn vm-btn-sm ${effectiveSilo === 'nam-phai' ? 'vm-btn-ink' : ''}`}
                onClick={() => onToggleSilo('nam-phai')}
              >
                Nam Phái (VN)
              </button>
              <button
                type="button"
                className={`vm-btn vm-btn-sm ${effectiveSilo === 'toan-thu' ? 'vm-btn-ink' : ''}`}
                onClick={() => onToggleSilo('toan-thu')}
              >
                Đẩu Số Toàn Thư
              </button>
              <button
                type="button"
                className={`vm-btn vm-btn-sm ${effectiveSilo === 'bac-phai-phi-tinh' ? 'vm-btn-ink' : ''}`}
                onClick={() => onToggleSilo('bac-phai-phi-tinh')}
              >
                Bắc Phái Phi Tinh
              </button>
            </div>
          )}

          {onToggleDualDiff && (
            <button
              type="button"
              className={`vm-btn vm-btn-sm ${showDualDiff ? 'vm-btn-primary' : ''}`}
              onClick={onToggleDualDiff}
            >
              {showDualDiff ? (
                <Check size={14} strokeWidth={1.5} aria-hidden="true" />
              ) : (
                <ArrowLeftRight size={14} strokeWidth={1.5} aria-hidden="true" />
              )}
              <span>{showDualDiff ? 'Đang so sánh 2 trường phái' : 'So sánh Nam / Bắc Phái'}</span>
            </button>
          )}

          {consensusMode ? (
            <span className="vm-badge vm-badge-consensus">Hai phái đọc giống nhau</span>
          ) : (
            <span className="vm-badge vm-badge-vermilion" title={forkedStars.join(', ')}>
              Có điểm khác giữa 2 phái{hasSihuaFork && forkedStars.length > 0 ? `: ${forkedStars.join(', ')}` : ''}
            </span>
          )}
        </div>

        {/* Zoom Controls (100% / 125% / 150%) + Đại Hạn / Lưu Niên Year Selector */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
          <div
            role="group"
            aria-label="Thu phóng bản đồ 12 cung"
            className={mobileBoardMode === 'cards' ? 'vm-grid-only-control' : undefined}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}
          >
            <ZoomIn size={16} strokeWidth={1.5} aria-hidden="true" style={{ color: 'var(--ink-muted)' }} />
            {([100, 125, 150] as const).map((pct) => (
              <button
                key={pct}
                type="button"
                aria-pressed={zoomPct === pct}
                className={`vm-btn vm-btn-sm ${zoomPct === pct ? 'vm-btn-ink' : ''}`}
                style={{ minHeight: '44px', minWidth: '44px', padding: '0.35rem 0.55rem', fontSize: '0.75rem' }}
                onClick={() => setZoomPct(pct)}
              >
                {pct}%
              </button>
            ))}
          </div>

          {onChangeTargetYear && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <label htmlFor="vm-target-year" className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-secondary)' }}>
                Lưu Niên ({eastAsianAge} tuổi Âm):
              </label>
              <select
                id="vm-target-year"
                className="vm-select mono"
                style={{ width: 'auto', minHeight: '44px', padding: '0.35rem 0.65rem' }}
                value={effectiveTargetYear}
                onChange={(e) => onChangeTargetYear(Number(e.target.value))}
              >
                {(() => {
                  const currentYear = new Date().getFullYear();
                  const years = Array.from({ length: 11 }, (_, idx) => currentYear - 2 + idx);
                  if (!years.includes(effectiveTargetYear)) {
                    years.push(effectiveTargetYear);
                    years.sort((a, b) => a - b);
                  }
                  return years.map((y) => {
                    const stem = STEMS_VI[((y - 4) % 10 + 10) % 10] ?? '';
                    const branch = BRANCHES_VI[((y - 4) % 12 + 12) % 12] ?? '';
                    return (
                      <option key={y} value={y}>
                        {y} · {stem} {branch}
                      </option>
                    );
                  });
                })()}
              </select>
            </div>
          )}
        </div>
      </div>

      {/* 100-Year 10-Đại-Vận Interactive Timeline Scrubber */}
      <DaiVanTimelineScrubber
        cycles={daiHanCycles}
        selectedBranch={effectiveDaiHanBranch}
        currentBranch={serverActiveDaiHanBranch}
        showDvMenhOverlay={showDvMenhOverlay}
        showDvSihuaOverlay={showDvSihuaOverlay}
        activeTransforms={effectiveDaiHanTransforms}
        onSelectBranch={(b) => setSelectedDaiHanBranch(b)}
        onResetToCurrent={() => setSelectedDaiHanBranch(null)}
        onToggleDvMenh={() => setShowDvMenhOverlay((v) => !v)}
        onToggleDvSihua={() => setShowDvSihuaOverlay((v) => !v)}
      />

      {/* Mobile Mode Switch: Readable Vertical Cards vs Traditional 4x4 Grid */}
      <div className="vm-mobile-board-switch" style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
        <button
          type="button"
          className={`vm-quick-city-pill ${mobileBoardMode === 'cards' ? 'active' : ''}`}
          aria-pressed={mobileBoardMode === 'cards'}
          onClick={() => setMobileBoardMode('cards')}
        >
          Thẻ đọc dọc (Dễ đọc)
        </button>
        <button
          type="button"
          className={`vm-quick-city-pill ${mobileBoardMode === 'grid' ? 'active' : ''}`}
          aria-pressed={mobileBoardMode === 'grid'}
          onClick={() => setMobileBoardMode('grid')}
        >
          Bảng 4×4 truyền thống
        </button>
      </div>

      {/* Mobile-First 12-Palace Stacked Deck */}
      <div className={mobileBoardMode === 'cards' ? 'vm-mobile-deck-visible' : 'vm-mobile-deck-hidden'}>
        <MobilePalaceDeck
          sheet={sheet}
          selectedBranch={activeBranch}
          activeDaiHanBranch={effectiveDaiHanBranch}
          showDvMenhOverlay={showDvMenhOverlay}
          daiHanSihuaByBranch={daiHanSihuaByBranch}
          onSelectBranch={handlePreviewBranch}
          onOpenDrawer={handleSelectPalace}
        />
      </div>

      {/* 4x4 Traditional 12-Palace Sheet with Bounded Scroll & Zoom */}
      <div
        className={`laso-sheet-wrap laso-scroll-wrap ${mobileBoardMode === 'grid' ? 'vm-force-grid-mobile' : ''}`}
        style={{ maxWidth: '100%', overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}
      >
        <div
          className="laso-grid"
          style={{
            position: 'relative',
            width: zoomPct === 100 ? '100%' : `${zoomPct}%`,
            minWidth: zoomPct === 100 ? undefined : `${zoomPct}%`,
          }}
        >
          {ORDERED_GRID_BRANCHES.map((bIdx) => renderPalaceCell(sheet.palacesByBranch[bIdx]!))}

          {/* Tam Phương Tứ Chính Sightlines */}
          {sightlineData && activeBranch !== null && (
            <svg
              viewBox="0 0 400 400"
              preserveAspectRatio="none"
              aria-hidden="true"
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                pointerEvents: 'none',
                zIndex: 3,
              }}
            >
              <g key={`sightlines-${activeBranch}`}>
                <m.path
                  d={sightlineData.tamHopPath1}
                  fill="none"
                  stroke="var(--vermilion-anchor)"
                  strokeWidth="1.5"
                  strokeOpacity="0.62"
                  vectorEffect="non-scaling-stroke"
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                />
                <m.path
                  d={sightlineData.tamHopPath2}
                  fill="none"
                  stroke="var(--vermilion-anchor)"
                  strokeWidth="1.5"
                  strokeOpacity="0.62"
                  vectorEffect="non-scaling-stroke"
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                />
                <m.path
                  d={sightlineData.tamHopChord}
                  fill="none"
                  stroke="var(--vermilion-anchor)"
                  strokeWidth="1.1"
                  strokeOpacity="0.38"
                  vectorEffect="non-scaling-stroke"
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                />
                <m.path
                  d={sightlineData.xungChieuPath}
                  fill="none"
                  stroke="var(--astral-gold)"
                  strokeWidth="1.5"
                  strokeDasharray="5 5"
                  vectorEffect="non-scaling-stroke"
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: 0.85 }}
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                />
              </g>
            </svg>
          )}

          {/* Center 2x2 Thiên Bàn (Archival Dossier Plaque) */}
          <div className="laso-center">
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
                <span className="vm-section-index">
                  LÁ SỐ 12 CUNG · {sheet.siloLabelVi.toUpperCase()}
                </span>
                {showScholarlyXRay ? (
                  <span className="sovana-badge">
                    <Compass size={14} strokeWidth={1.5} aria-hidden="true" />
                    <span>THIÊN BÀN GỐC</span>
                  </span>
                ) : (
                  <span className="vm-badge vm-badge-vermilion">
                    <Compass size={14} strokeWidth={1.5} aria-hidden="true" />
                    <span>THIÊN BÀN</span>
                  </span>
                )}
              </div>

              <h3 style={{ margin: '0.4rem 0 0.2rem', fontSize: '1.125rem', fontWeight: 700, color: 'var(--ink-deep)' }}>
                {profileName?.trim() || 'Lá Số Cá Nhân'}
              </h3>
              <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                {sheet.yinYangLabelVi ?? (gender === 'male' ? 'Nam Mạng' : 'Nữ Mạng')}
                {sheet.amDuongLyVi ? ` (${sheet.amDuongLyVi})` : ''}
                {temporal ? ` · Năm ${temporal.pillars.lunarYearPillar.labelVi}` : ''} ·{' '}
                {sheet.napAmVi} · <strong>{sheet.cucNameVi}</strong>
                {sheet.menhCucRelationVi ? ` (${sheet.menhCucRelationVi})` : ''}
              </div>
            </div>

            {/* Central Metadata Grid */}
            <dl
              style={{
                margin: 0,
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '0.5rem 0.85rem',
                paddingTop: '0.65rem',
                borderTop: '1px solid var(--border-fine)',
                fontSize: '0.8125rem',
              }}
            >
              {temporal && (
                <div>
                  <dt style={{ color: 'var(--ink-muted)', fontSize: '0.75rem' }}>Dương lịch gốc:</dt>
                  <dd className="mono" style={{ margin: 0, fontWeight: 600, fontSize: '0.75rem' }}>
                    {temporal.inputEcho.isoWallClock.replace('T', ' ')} ({temporal.timezone.utcOffsetLabel})
                  </dd>
                </div>
              )}
              {temporal && (
                <div>
                  <dt style={{ color: 'var(--ink-muted)', fontSize: '0.75rem' }}>Giờ Mặt Trời Thật:</dt>
                  <dd className="mono" style={{ margin: 0, fontWeight: 700, fontSize: '0.75rem', color: 'var(--vermilion-ink)' }}>
                    {temporal.trueSolarTime.formattedTime} (Giờ {temporal.trueSolarTime.shichenBranchVi})
                  </dd>
                </div>
              )}
              {temporal && (
                <div>
                  <dt style={{ color: 'var(--ink-muted)', fontSize: '0.75rem' }}>
                    Âm lịch ({formatCalendarModeVi(temporal.lunarActive.calendarMode)}):
                  </dt>
                  <dd className="mono" style={{ margin: 0, fontWeight: 600, fontSize: '0.75rem' }}>
                    {temporal.lunarActive.lunarDay}/{temporal.lunarActive.lunarMonth}
                    {temporal.lunarActive.isLeapMonth ? ' (Nhuận)' : ''}/{temporal.lunarActive.lunarYear}
                  </dd>
                </div>
              )}
              {temporal && (
                <div>
                  <dt style={{ color: 'var(--ink-muted)', fontSize: '0.75rem' }}>Tọa độ nơi sinh:</dt>
                  <dd className="mono" style={{ margin: 0, fontWeight: 600, fontSize: '0.75rem' }}>
                    {temporal.location.lat.toFixed(3)}°N, {temporal.location.lon.toFixed(3)}°E
                  </dd>
                </div>
              )}
              <div>
                <dt style={{ color: 'var(--ink-muted)', fontSize: '0.75rem' }}>
                  Mệnh Chủ / Thân Chủ{sheet.laiNhanCung ? ' / Lai Nhân' : ''}:
                </dt>
                <dd style={{ margin: 0, fontWeight: 600, fontSize: '0.8125rem' }}>
                  {sheet.menhChu} · {sheet.thanChu}
                  {sheet.laiNhanCung
                    ? ` · ${sheet.laiNhanCung.primaryPalaceName} (${sheet.laiNhanCung.stemVi[0]}.${sheet.laiNhanCung.primaryBranchVi})`
                    : ''}
                </dd>
              </div>
              {temporal && (
                <div>
                  <dt style={{ color: 'var(--ink-muted)', fontSize: '0.75rem' }}>Tứ Trụ Bát Tự:</dt>
                  <dd className="mono" style={{ margin: 0, fontWeight: 600, fontSize: '0.75rem' }}>
                    {temporal.pillars.baziYearPillar.labelVi} · {temporal.pillars.baziMonthPillar.labelVi} ·{' '}
                    {temporal.pillars.dayPillar.labelVi} · {temporal.pillars.hourPillar.labelVi}
                  </dd>
                </div>
              )}
            </dl>

            <div
              className="mono"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '0.4rem',
                fontSize: '0.75rem',
                color: 'var(--ink-muted)',
                borderTop: '1px solid var(--border-fine)',
                paddingTop: '0.45rem',
              }}
            >
              <span>
                {showScholarlyXRay && chartSha256
                  ? `SHA-256: ${chartSha256.slice(0, 16)}…`
                  : `Lưu Niên ${effectiveTargetYear} · ${sheet.luuNienSummary?.yearCanChiVi ?? ''}`}
              </span>
              {temporal && <span>Tiết khí: {temporal.solarTerm.termNameVi}</span>}
            </div>
          </div>
        </div>
      </div>

      {/* Slide-Over Palace Deep-Dive Drawer */}
      <SelectedPalaceDrawer
        palace={drawerPalace}
        sheet={sheet}
        provenanceChips={provenanceChips}
        showScholarlyXRay={showScholarlyXRay}
        onSelectBranch={handleSelectPalace}
        onClose={() => setIsDrawerOpen(false)}
      />
    </div>
  );
}
