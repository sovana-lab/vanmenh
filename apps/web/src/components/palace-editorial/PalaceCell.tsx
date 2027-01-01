import { memo } from 'react';
import { ArrowLeftRight } from 'lucide-react';
import {
  BRANCH_ELEMENTS,
  collectDisplayMinorStars,
  getPalacePolarityElementVi,
  getRelativePalaceShortName,
  SHA_STAR_NAMES,
} from '../../lib/starMetadata';
import { partitionLuuStars } from '../../lib/luuNienHelpers';
import type {
  LuuNienLayerPrefs,
  WebExpertPalaceScore,
  WebPalaceViewModel,
  WebStarViewModel,
  WebZiweiSheetViewModel,
} from '../../types/viewModels';
import {
  GRID_POS_BY_BRANCH,
  ORDERED_GRID_BRANCHES,
  deriveClassicalPalaceProfile,
  getTierBarColor,
  isCoreOverviewAuxStar,
  isTuanTrietVariant,
  normalizeStarLabel,
  resolveStarElement,
  sihuaBadgeClass,
  sihuaBadgeStyle,
  type CellBridgeAnchor,
} from './palaceGeometry';

const NORMALIZED_SHA_STAR_NAMES: ReadonlySet<string> = new Set([
  ...Array.from(SHA_STAR_NAMES, (name) => normalizeStarLabel(name)),
  normalizeStarLabel('Hỏa Tinh'),
  normalizeStarLabel('Hoả Tinh'),
]);

function isHoaTinhName(name: string): boolean {
  const norm = normalizeStarLabel(name);
  return norm === 'hỏa tinh' || norm === 'hoả tinh';
}

function isHungAuxStar(star: WebStarViewModel): boolean {
  const normName = normalizeStarLabel(star.name);
  const normSihua = star.sihuaTransform ? normalizeStarLabel(star.sihuaTransform) : '';
  return (
    NORMALIZED_SHA_STAR_NAMES.has(normName) ||
    isHoaTinhName(normName) ||
    normSihua === 'hóa kỵ' ||
    normSihua === 'hoá kỵ'
  );
}

function formatCanonicalBrightness(brightness: string): string {
  const trimmed = brightness.normalize('NFC').trim();
  const norm = trimmed.toLowerCase();
  if (norm === 'm' || norm === 'miếu' || norm.startsWith('miếu ')) return 'Miếu';
  if (norm === 'v' || norm === 'vượng' || norm.startsWith('vượng ')) return 'Vượng';
  if (norm === 'đ' || norm === 'đắc' || norm.startsWith('đắc ')) return 'Đắc';
  if (norm === 'b' || norm === 'bình' || norm.startsWith('bình ')) return 'Bình';
  if (norm === 'h' || norm === 'hãm' || norm.startsWith('hãm ')) return 'Hãm';
  return trimmed;
}

function formatCellBrightness(brightness: string, compact: boolean): string {
  const canonical = formatCanonicalBrightness(brightness);
  if (!compact) return canonical;
  const norm = canonical.toLowerCase();
  if (norm.startsWith('miếu')) return 'M';
  if (norm.startsWith('vượng')) return 'V';
  if (norm.startsWith('đắc')) return 'Đ';
  if (norm.startsWith('bình')) return 'B';
  if (norm.startsWith('hãm')) return 'H';
  return canonical;
}

function renderStarItem(
  star: WebStarViewModel,
  branchIndex: number,
  showDualDiff: boolean,
  compactBrightness: boolean,
) {
  const elem = resolveStarElement(star.name, branchIndex, star.elementVi);
  const canonicalBrightness = star.brightness ? formatCanonicalBrightness(star.brightness) : null;
  return (
    <div key={star.name} style={{ display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0 }}>
      <div className="laso-major-star">
        <span className={`elem-${elem} laso-major-star-name`}>
          {star.name}
          {canonicalBrightness ? (
            <span
              className="mono laso-star-brightness"
              data-brightness={canonicalBrightness}
              title={canonicalBrightness}
            >
              {'\u00A0'}({formatCellBrightness(canonicalBrightness, compactBrightness)})
            </span>
          ) : null}
        </span>
        {star.sihuaTransform && (
          <span
            className={`mono laso-sihua-pill ${sihuaBadgeClass(star.sihuaTransform)}`}
            data-sihua={star.sihuaTransform}
            title={star.sihuaTransform}
            style={sihuaBadgeStyle(star.sihuaTransform)}
          >
            {star.sihuaTransform.replace('Hóa ', '')}
          </span>
        )}
      </div>
      {showDualDiff && star.isForked && (
        <span
          className="mono laso-dual-diff-pill"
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

export interface PalaceCellProps {
  palace: WebPalaceViewModel;
  sheet: WebZiweiSheetViewModel;
  activeBranch: number | null;
  tamPhuongBranches: ReadonlySet<number>;
  scoreObj?: WebExpertPalaceScore;
  isPhiTinh: boolean;
  showDualDiff: boolean;
  showAllStars?: boolean;
  showDvMenhOverlay: boolean;
  showDvSihuaOverlay: boolean;
  showLnSihuaOverlay: boolean;
  luuNienLayers?: LuuNienLayerPrefs;
  showBorrowedVcdStars: boolean;
  effectiveDaiHanBranch: number | null;
  eastAsianAge: number;
  luuNienBranch: number;
  tieuHanPalaceBranch?: number | null;
  effectiveTargetYear: number;
  nguyetMonth?: number;
  dvSihuaTags: readonly string[];
  lnSihuaTags: readonly string[];
  sameTuanTriet: boolean;
  tuanBridgeAnchor: CellBridgeAnchor;
  trietBridgeAnchor: CellBridgeAnchor;
  seamAnchors: readonly CellBridgeAnchor[];
  isTabStop?: boolean;
  compactBrightness?: boolean;
  onSelectPalace: (branchIndex: number) => void;
  onPreviewBranch: (branchIndex: number) => void;
}

export const PalaceCell = memo(function PalaceCell({
  palace,
  sheet,
  activeBranch,
  tamPhuongBranches,
  scoreObj,
  isPhiTinh,
  showDualDiff,
  showAllStars = false,
  showDvMenhOverlay,
  showDvSihuaOverlay,
  showLnSihuaOverlay,
  luuNienLayers,
  showBorrowedVcdStars,
  effectiveDaiHanBranch,
  eastAsianAge,
  luuNienBranch,
  tieuHanPalaceBranch = null,
  effectiveTargetYear,
  nguyetMonth,
  dvSihuaTags,
  lnSihuaTags,
  sameTuanTriet,
  tuanBridgeAnchor,
  trietBridgeAnchor,
  seamAnchors,
  isTabStop,
  compactBrightness = false,
  onSelectPalace,
  onPreviewBranch,
}: PalaceCellProps) {
  const [col, row] = GRID_POS_BY_BRANCH[palace.branchIndex]!;
  const oppositeBranch = (palace.branchIndex + 6) % 12;
  const isSelected = activeBranch === palace.branchIndex;
  const effectiveIsTabStop = isTabStop ?? (isSelected || (activeBranch === null && palace.isMenh));
  const isXungChieu = activeBranch !== null && palace.branchIndex === (activeBranch + 6) % 12;
  const isTamPhuong = tamPhuongBranches.has(palace.branchIndex);
  const sightlineRole: 'ban-cung' | 'xung-chieu' | 'tam-hop' | 'none' = isSelected
    ? 'ban-cung'
    : isXungChieu
      ? 'xung-chieu'
      : isTamPhuong
        ? 'tam-hop'
        : 'none';
  const identityParts = [`Cung ${palace.palaceName}`, `${palace.stemVi} ${palace.branchVi}`];
  if (palace.isMenh && palace.palaceName !== 'Mệnh') {
    identityParts.push('Mệnh');
  }
  if (palace.isThan) {
    identityParts.push('Thân cư');
  }
  if (sightlineRole === 'xung-chieu') {
    identityParts.push('Xung Chiếu (Đối cung)');
  } else if (sightlineRole === 'tam-hop') {
    identityParts.push('Tam Hợp');
  }
  const majorStarsSummary =
    palace.majorStars.length > 0
      ? `Chính tinh: ${palace.majorStars
          .map(
            (st) =>
              `${st.name}${st.brightness ? ` (${formatCanonicalBrightness(st.brightness)})` : ''}${st.sihuaTransform ? ` ${st.sihuaTransform}` : ''}`,
          )
          .join(', ')}`
      : showBorrowedVcdStars && palace.borrowedMajorStars.length > 0
        ? `Vô Chính Diệu, mượn ${palace.borrowedMajorStars.map((st) => st.name).join(', ')}`
        : 'Vô Chính Diệu';
  const classicalProfile = scoreObj ? deriveClassicalPalaceProfile(scoreObj) : null;
  const ariaLabel = [
    ...identityParts,
    majorStarsSummary,
    ...(classicalProfile
      ? [
          `Bậc ${classicalProfile.tierLabelVi} · Nội lực ${classicalProfile.strengthVi} · Áp lực ${classicalProfile.pressureVi}`,
        ]
      : []),
  ].join(', ');

  const isActiveDaiHan =
    (showDvMenhOverlay || showDvSihuaOverlay) &&
    (effectiveDaiHanBranch !== null
      ? effectiveDaiHanBranch === palace.branchIndex
      : eastAsianAge >= palace.daiHanStartAge && eastAsianAge <= palace.daiHanEndAge);
  const showLnStars = luuNienLayers ? luuNienLayers.showStars : showLnSihuaOverlay;
  const showLnTieuHanNguyet = luuNienLayers ? luuNienLayers.showTieuHanNguyet : showLnSihuaOverlay;
  const showLnSihua = luuNienLayers ? luuNienLayers.showSihua : showLnSihuaOverlay;
  const isAnyLnActive = showLnStars || showLnTieuHanNguyet || showLnSihua;
  const isLuuNien = isAnyLnActive && palace.branchIndex === luuNienBranch;
  const isTieuHanTarget =
    showLnTieuHanNguyet && tieuHanPalaceBranch !== null && tieuHanPalaceBranch === palace.branchIndex;
  const dvRoleShort =
    showDvMenhOverlay && effectiveDaiHanBranch !== null
      ? getRelativePalaceShortName(effectiveDaiHanBranch, palace.branchIndex)
      : '';
  const lnRoleShort = isAnyLnActive
    ? getRelativePalaceShortName(luuNienBranch, palace.branchIndex)
    : '';
  const partitionedLuu = showLnStars
    ? partitionLuuStars(palace.luuDongTinh)
    : { catStars: [], hungStars: [] };
  const showDongHanBadge =
    (showDvMenhOverlay || isAnyLnActive) &&
    sheet.dongHan?.activeEntry?.branchIndex === palace.branchIndex;
  const isLaiNhan = isPhiTinh && sheet.laiNhanCung?.primaryBranchIndex === palace.branchIndex;
  const selfTransforms = isPhiTinh ? (palace.selfTransforms ?? []) : [];
  const tuHoaClass = isPhiTinh ? palace.tuHoaClass : 'NONE';
  const cellLocKyFlows =
    isPhiTinh && isSelected
      ? (palace.incomingPhiTinh ?? []).filter(
          (inc) => inc.transform === 'Hóa Lộc' || inc.transform === 'Hóa Kỵ',
        )
      : [];

  // ponytail: border seam bridges (and mobile-overview T/Tr) already show Tuần/Triệt; filter all variants from body lists
  const allDisplayMinorStars = collectDisplayMinorStars(palace, isPhiTinh).filter(
    (s) => !isTuanTrietVariant(s.name),
  );
  // Compute deduplication set against ALL display minor stars so Địa Không / Thiên Không never leak into tamKhong row.
  const visibleMinorStarNames = new Set(allDisplayMinorStars.map((s) => normalizeStarLabel(s.name)));
  // In clean Tier 2 overview mode (showAllStars === false), keep Bắc Phái Phi Tinh's canonical 4 phụ tinh
  // intact, and in Nam Phái/Toàn Thư surface core classical auxiliaries (Lục Cát, Lục Sát, Lộc Mã, Đào Hồng,
  // Cô Quả) plus any star hosting Tứ Hóa so cells stay legible and populated without 105-star clutter.
  const visibleMinorStars =
    showAllStars || isPhiTinh
      ? allDisplayMinorStars
      : allDisplayMinorStars.filter(
          (s) =>
            Boolean(s.sihuaTransform?.trim()) ||
            isCoreOverviewAuxStar(s.name) ||
            isHoaTinhName(s.name),
        );
  const dedupedTamKhong = palace.tamKhongTypes.filter((tk) => {
    const norm = normalizeStarLabel(tk);
    return !isTuanTrietVariant(norm) && !visibleMinorStarNames.has(norm);
  });
  const catStars = visibleMinorStars.filter((s) => !isHungAuxStar(s));
  const hungStars = visibleMinorStars.filter((s) => isHungAuxStar(s));

  const hasFooterPills =
    isActiveDaiHan ||
    isLuuNien ||
    isTieuHanTarget ||
    showDongHanBadge ||
    isLaiNhan ||
    (isPhiTinh && tuHoaClass && tuHoaClass !== 'NONE') ||
    selfTransforms.length > 0 ||
    cellLocKyFlows.length > 0 ||
    dvSihuaTags.length > 0 ||
    lnSihuaTags.length > 0;
  const hasTrangSinhFooter = !isPhiTinh && (showAllStars || showLnTieuHanNguyet) && Boolean(palace.trangSinhLabel);
  const hasFooterRow = isPhiTinh || hasTrangSinhFooter || (showLnTieuHanNguyet && (Boolean(palace.tieuHanBranchVi) || nguyetMonth !== undefined));
  const hasAnyFooterContent = hasFooterPills || Boolean(dvRoleShort || lnRoleShort) || hasFooterRow;

  const hasSeamBottom = seamAnchors.some(
    (a) => a.orientation === 'horizontal' && a.hostBranch === palace.branchIndex,
  );
  const hasSeamTop = seamAnchors.some(
    (a) => a.orientation === 'horizontal' && a.neighborBranch === palace.branchIndex,
  );
  const hasSeamRight = seamAnchors.some(
    (a) => a.orientation === 'vertical' && a.hostBranch === palace.branchIndex,
  );
  const hasSeamLeft = seamAnchors.some(
    (a) => a.orientation === 'vertical' && a.neighborBranch === palace.branchIndex,
  );

  const sightlineBoxShadow =
    !isSelected && !(isActiveDaiHan && showDvMenhOverlay)
      ? sightlineRole === 'xung-chieu'
        ? 'inset 0 0 0 1.5px var(--jade-border)'
        : sightlineRole === 'tam-hop'
          ? 'inset 0 0 0 1px var(--astral-gold-border)'
          : undefined
      : undefined;

  return (
    <div
      data-sightline-role={sightlineRole}
      style={{
        gridColumn: col,
        gridRow: row,
        background: isSelected
          ? 'var(--vermilion-soft)'
          : sightlineRole === 'xung-chieu'
            ? 'var(--jade-soft)'
            : isTamPhuong
              ? 'var(--astral-gold-soft)'
              : undefined,
        boxShadow: sightlineBoxShadow,
        paddingTop: hasSeamTop ? '22px' : undefined,
        paddingBottom: hasSeamBottom ? '18px' : undefined,
      }}
      className={`laso-palace vm-tactile-cell min-h-[44px] min-w-[44px] ${isSelected ? 'selected' : ''} ${sightlineRole === 'tam-hop' ? 'is-tam-phuong' : ''} ${sightlineRole === 'xung-chieu' ? 'is-xung-chieu' : ''} ${palace.isMenh ? 'menh-palace' : ''} ${isActiveDaiHan && showDvMenhOverlay ? 'is-active-daihan' : ''} ${hasSeamBottom ? 'has-seam-bottom' : ''} ${hasSeamTop ? 'has-seam-top' : ''} ${hasSeamRight ? 'has-seam-right' : ''} ${hasSeamLeft ? 'has-seam-left' : ''}`}
      tabIndex={effectiveIsTabStop ? 0 : -1}
      role="button"
      aria-label={ariaLabel}
      aria-pressed={isSelected}
      onClick={() => onSelectPalace(palace.branchIndex)}
      onKeyDown={(e) => {
        const target = e.target as HTMLElement | null;
        if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelectPalace(palace.branchIndex);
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
            onPreviewBranch(nextBranch);
          }
          cells[nextIdx]?.focus({ preventScroll: false });
        }
      }}
    >
      {scoreObj && (
        <span
          className="laso-palace-tier-bar"
          aria-hidden="true"
          style={{ background: getTierBarColor(scoreObj.tierVi) }}
        />
      )}

      <div
        className="laso-palace-content"
        style={
          hasSeamRight || hasSeamLeft
            ? {
                paddingRight: hasSeamRight ? '28px' : undefined,
                paddingLeft: hasSeamLeft ? '28px' : undefined,
              }
            : undefined
        }
      >
        <div>
          <div className="laso-palace-head pt-[2px]">
            <span className={`laso-canchi laso-canchi-desktop ${isPhiTinh ? 'is-phi-stem' : ''}`}>
              {isPhiTinh ? `${palace.stemVi} ${palace.branchVi}` : `${palace.stemVi[0]}.${palace.branchVi}`}
              <span
                className={`elem-${BRANCH_ELEMENTS[palace.branchIndex] ?? 'Thổ'}`}
                style={{ marginLeft: '3px', fontSize: '0.88em', fontWeight: 700 }}
                aria-hidden="true"
              >
                {getPalacePolarityElementVi(palace.branchIndex)}
              </span>
            </span>
            <span className={`laso-palace-name leading-[1.38] ${palace.isMenh ? 'is-menh' : ''}`}>
              {palace.palaceName}
              {palace.isThan ? (
                <span className="laso-than-badge">
                  <span className="laso-than-sep"> · </span>THÂN
                </span>
              ) : null}
            </span>
            <span
              className="laso-daihan"
              title="Tuổi bắt đầu Đại Hạn"
            >
              {palace.daiHanStartAge}
            </span>
          </div>

          {/* Major Stars */}
          <div className="laso-major-stars" style={{ marginTop: '0.28rem' }}>
            {palace.majorStars.length > 0 ? (
              palace.majorStars.map((st) => renderStarItem(st, palace.branchIndex, showDualDiff, compactBrightness))
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.16rem', minWidth: 0, maxWidth: '100%' }}>
                <span className="mono laso-vcd-label">
                  Vô Chính Diệu
                </span>
                {showBorrowedVcdStars && palace.borrowedMajorStars.length > 0 && (
                  <div className="laso-borrowed-row">
                    <span className="laso-borrowed-prefix">Mượn:</span>
                    {palace.borrowedMajorStars.map((st, idx) => {
                      const elem = resolveStarElement(st.name, oppositeBranch, st.elementVi);
                      const canonicalBrightness = st.brightness ? formatCanonicalBrightness(st.brightness) : null;
                      return (
                        <span key={st.name} className="laso-borrowed-star-item">
                          <span className={`elem-${elem}`} style={{ fontWeight: 600 }}>
                            {st.name}
                            {canonicalBrightness ? (
                              <span
                                className="laso-star-brightness"
                                data-brightness={canonicalBrightness}
                                title={canonicalBrightness}
                              >
                                {'\u00A0'}({formatCellBrightness(canonicalBrightness, compactBrightness)})
                              </span>
                            ) : null}
                          </span>
                          {st.sihuaTransform && (
                            <span
                              className={`mono laso-sihua-pill ${sihuaBadgeClass(st.sihuaTransform)}`}
                              data-sihua={st.sihuaTransform}
                              title={st.sihuaTransform}
                              style={sihuaBadgeStyle(st.sihuaTransform)}
                            >
                              {st.sihuaTransform.replace('Hóa ', '')}
                            </span>
                          )}
                          {idx < palace.borrowedMajorStars.length - 1 ? <span aria-hidden="true">,</span> : null}
                        </span>
                      );
                    })}
                  </div>
                )}
                {dedupedTamKhong.length > 0 && (
                  <div className="laso-tamkhong-row" style={{ display: 'flex', gap: '0.25rem', flexWrap: 'wrap' }}>
                    {dedupedTamKhong.map((tk) => (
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

          {/* Two-column Auxiliary Stars: overview surfaces core classical auxiliaries + Tứ Hóa; showAllStars reveals full catalog */}
          {(catStars.length > 0 || hungStars.length > 0 || partitionedLuu.catStars.length > 0 || partitionedLuu.hungStars.length > 0) && (
            <div className="laso-minor-stars" style={{ marginTop: '0.24rem' }}>
              <div className="laso-minor-col laso-minor-col-cat">
                {catStars.map((s, idx) => {
                  const elem = resolveStarElement(s.name, palace.branchIndex, s.elementVi);
                  const canonicalBrightness = s.brightness ? formatCanonicalBrightness(s.brightness) : null;
                  return (
                    <span
                      key={`${s.name}-${idx}`}
                      className={`laso-minor-star-item ${s.sihuaTransform ? 'has-sihua' : 'is-plain'} elem-${elem}`}
                      style={{ fontWeight: s.sihuaTransform ? 700 : 500 }}
                    >
                      {s.name}
                      {canonicalBrightness ? (
                        <span
                          className="laso-star-brightness"
                          data-brightness={canonicalBrightness}
                          title={canonicalBrightness}
                        >
                          {compactBrightness ? '\u00A0' : ' '}({formatCellBrightness(canonicalBrightness, compactBrightness)})
                        </span>
                      ) : null}
                      {s.sihuaTransform ? (
                        <span
                          className={`mono laso-sihua-pill ${sihuaBadgeClass(s.sihuaTransform)}`}
                          data-sihua={s.sihuaTransform}
                          title={s.sihuaTransform}
                          style={sihuaBadgeStyle(s.sihuaTransform)}
                        >
                          {s.sihuaTransform.replace('Hóa ', '')}
                        </span>
                      ) : null}
                    </span>
                  );
                })}
                {partitionedLuu.catStars.map((label, idx) => (
                  <span
                    key={`ln-cat-${label}-${idx}`}
                    data-testid="luu-star-item"
                    className="laso-minor-star-item is-luu-star"
                    style={{ fontStyle: 'italic', fontWeight: 600, color: '#0F766E' }}
                  >
                    {label}
                  </span>
                ))}
              </div>
              {(!isPhiTinh || hungStars.length > 0 || partitionedLuu.hungStars.length > 0) && (
                <div className="laso-minor-col laso-minor-col-hung">
                  {hungStars.map((s, idx) => {
                    const elem = resolveStarElement(
                      isHoaTinhName(s.name) ? 'Hỏa Tinh' : s.name,
                      palace.branchIndex,
                      s.elementVi,
                    );
                    const canonicalBrightness = s.brightness ? formatCanonicalBrightness(s.brightness) : null;
                    return (
                      <span
                        key={`${s.name}-${idx}`}
                        className={`laso-minor-star-item ${s.sihuaTransform ? 'has-sihua' : 'is-plain'} elem-${elem}`}
                        style={{ fontWeight: 600 }}
                      >
                        {s.name}
                        {canonicalBrightness ? (
                          <span
                            className="laso-star-brightness"
                            data-brightness={canonicalBrightness}
                            title={canonicalBrightness}
                          >
                            {compactBrightness ? '\u00A0' : ' '}({formatCellBrightness(canonicalBrightness, compactBrightness)})
                          </span>
                        ) : null}
                        {s.sihuaTransform ? (
                          <span
                            className={`mono laso-sihua-pill ${sihuaBadgeClass(s.sihuaTransform)}`}
                            data-sihua={s.sihuaTransform}
                            title={s.sihuaTransform}
                            style={sihuaBadgeStyle(s.sihuaTransform)}
                          >
                            {s.sihuaTransform.replace('Hóa ', '')}
                          </span>
                        ) : null}
                      </span>
                    );
                  })}
                  {partitionedLuu.hungStars.map((label, idx) => (
                    <span
                      key={`ln-hung-${label}-${idx}`}
                      data-testid="luu-star-item"
                      className="laso-minor-star-item is-luu-star"
                      style={{ fontStyle: 'italic', fontWeight: 600, color: '#2563EB' }}
                    >
                      {label}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Palace Footer: Overlays (only when enabled) / Phi Tinh (only in Phi Tinh) & Tràng Sinh (only when populated) */}
        {hasAnyFooterContent && (
          <div>
          {hasFooterPills && (
            <div className="laso-palace-tags" style={{ display: 'flex', gap: '0.2rem', flexWrap: 'wrap', marginBottom: '0.22rem' }}>
              {isLaiNhan && (
                <span className="vm-badge vm-badge-vermilion" style={{ fontSize: '0.75rem', padding: '0.05rem 0.35rem' }}>
                  Lai Nhân Cung
                </span>
              )}
              {isPhiTinh &&
                tuHoaClass &&
                tuHoaClass !== 'NONE' && (
                  <span className="vm-badge vm-badge-gold" style={{ fontSize: '0.75rem', padding: '0.05rem 0.35rem' }}>
                    {tuHoaClass === 'SONG_TU_HOA'
                      ? 'Song Tự Hóa'
                      : tuHoaClass === 'HUONG_TAM'
                        ? 'Hướng Tâm ↓'
                        : 'Ly Tâm ↑'}
                  </span>
                )}
              {selfTransforms.map((th) => (
                <span
                  key={`tu-${th.transform}-${th.starName}`}
                  className={`vm-badge ${th.transform === 'Hóa Kỵ' ? 'vm-badge-vermilion' : ''}`}
                  style={{ fontSize: '0.75rem', padding: '0.05rem 0.35rem' }}
                  title={`Cung Can ${palace.stemVi} tự ${th.transform} (${th.starName})`}
                >
                  Tự {th.transform.replace('Hóa ', '')} ↑
                </span>
              ))}
              {cellLocKyFlows.slice(0, 3).map((inc, idx) => (
                <span
                  key={`lk-${inc.fromBranchIndex}-${inc.transform}-${idx}`}
                  className={`vm-badge ${inc.transform === 'Hóa Kỵ' ? 'vm-badge-vermilion' : 'vm-badge-consensus'}`}
                  style={{ fontSize: '0.75rem', padding: '0.05rem 0.35rem' }}
                  title={`${inc.fromPalaceName} (${inc.fromStemVi}) phi ${inc.transform} (${inc.starName} · ${inc.relation === 'NHAP_CUNG' ? 'Nhập' : 'Xung'})`}
                >
                  {inc.fromPalaceName}→{inc.transform.replace('Hóa ', '')}
                </span>
              ))}
              {showDongHanBadge && sheet.dongHan?.activeEntry && (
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
                <span
                  data-testid={`palace-ln-badge-${palace.branchIndex}`}
                  className="vm-badge vm-badge-vermilion"
                  style={{ fontSize: '0.75rem', padding: '0.05rem 0.35rem' }}
                  title={`L. Thái Tuế năm ${effectiveTargetYear}`}
                >
                  L.Thái Tuế {effectiveTargetYear}
                </span>
              )}
              {isTieuHanTarget && (
                <span
                  data-testid={`palace-th-badge-${palace.branchIndex}`}
                  className="vm-badge vm-badge-gold"
                  style={{ fontSize: '0.75rem', padding: '0.05rem 0.35rem' }}
                  title={`Tiểu Hạn năm ${effectiveTargetYear}`}
                >
                  Tiểu Hạn
                </span>
              )}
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
            </div>
          )}

          {(dvRoleShort || lnRoleShort) && (
            <div
              className="mono laso-overlay-roles"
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

          {hasFooterRow && (
            <div className="laso-palace-foot">
              {showLnTieuHanNguyet && palace.tieuHanBranchVi ? (
                <span
                  data-testid={`palace-tieuhan-${palace.branchIndex}`}
                  className={
                    isTieuHanTarget
                      ? 'rounded px-1 bg-[var(--vermilion-soft)] text-[var(--vermilion-ink)] font-bold'
                      : 'font-semibold text-[var(--ink-secondary)]'
                  }
                  title={`Tiểu Hạn: ${palace.tieuHanBranchVi}`}
                >
                  {palace.tieuHanBranchVi}
                </span>
              ) : (
                <span className={`laso-canchi-mobile ${isPhiTinh ? 'is-phi-stem' : ''}`}>
                  {palace.stemVi[0]}.{palace.branchVi}
                </span>
              )}
              {isPhiTinh ? (
                <span className="laso-foot-ring-label" style={{ fontWeight: 700, color: 'var(--ink-secondary)' }}>
                  Can {palace.stemVi}
                </span>
              ) : hasTrangSinhFooter ? (
                <span
                  className={`laso-foot-ring-label elem-${resolveStarElement(palace.trangSinhLabel, palace.branchIndex)}`}
                  style={{ fontWeight: 600 }}
                >
                  {palace.trangSinhLabel}
                </span>
              ) : (
                <span className="laso-foot-ring-label" aria-hidden="true" />
              )}
              {(palace.tuanTrung || palace.trietLo) && (
                <span style={{ display: 'inline-flex', gap: '0.2rem', alignItems: 'center' }}>
                  {palace.tuanTrung && (
                    <span className="tuan-triet-pill tuan laso-inline-tt">
                      T
                    </span>
                  )}
                  {palace.trietLo && (
                    <span className="tuan-triet-pill triet laso-inline-tt">
                      Tr
                    </span>
                  )}
                </span>
              )}
              {showLnTieuHanNguyet && nguyetMonth !== undefined ? (
                <span
                  data-testid={`palace-nguyet-${palace.branchIndex}`}
                  className="font-semibold text-[#0F766E] whitespace-nowrap"
                  title={`Lưu Nguyệt Tháng ${nguyetMonth} (${effectiveTargetYear})`}
                >
                  {compactBrightness ? `T.${nguyetMonth}` : `Tháng ${nguyetMonth}`}
                </span>
              ) : !showLnTieuHanNguyet && hasTrangSinhFooter ? null : (
                <span className="laso-foot-ring-label" aria-hidden="true" />
              )}
            </div>
          )}
        </div>
        )}
      </div>

      {/* Tuần / Triệt Seam Bridges (zIndex 6 above SVG sightlines and Thiên Bàn text; desktop/full-grid only) */}
      {sameTuanTriet && tuanBridgeAnchor.hostBranch === palace.branchIndex && (
        <div
          data-seam-kind="both"
          data-seam-orientation={tuanBridgeAnchor.orientation}
          className={`laso-seam-bridge ${tuanBridgeAnchor.orientation === 'vertical' ? 'is-vertical-seam' : 'is-horizontal-seam'}`}
          style={{
            position: 'absolute',
            zIndex: 6,
            pointerEvents: 'none',
            ...tuanBridgeAnchor.style,
          }}
        >
          <span className="tuan-triet-pill both">TUẦN · TRIỆT</span>
        </div>
      )}
      {!sameTuanTriet && tuanBridgeAnchor.hostBranch === palace.branchIndex && (
        <div
          data-seam-kind="tuan"
          data-seam-orientation={tuanBridgeAnchor.orientation}
          className={`laso-seam-bridge ${tuanBridgeAnchor.orientation === 'vertical' ? 'is-vertical-seam' : 'is-horizontal-seam'}`}
          style={{
            position: 'absolute',
            zIndex: 6,
            pointerEvents: 'none',
            ...tuanBridgeAnchor.style,
          }}
        >
          <span className="tuan-triet-pill tuan">TUẦN</span>
        </div>
      )}
      {!sameTuanTriet && trietBridgeAnchor.hostBranch === palace.branchIndex && (
        <div
          data-seam-kind="triet"
          data-seam-orientation={trietBridgeAnchor.orientation}
          className={`laso-seam-bridge ${trietBridgeAnchor.orientation === 'vertical' ? 'is-vertical-seam' : 'is-horizontal-seam'}`}
          style={{
            position: 'absolute',
            zIndex: 6,
            pointerEvents: 'none',
            ...trietBridgeAnchor.style,
          }}
        >
          <span className="tuan-triet-pill triet">TRIỆT</span>
        </div>
      )}
    </div>
  );
});
