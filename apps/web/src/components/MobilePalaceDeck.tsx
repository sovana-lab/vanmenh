import { useRef, useState, type CSSProperties, type TouchEvent } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, PanelRightOpen } from 'lucide-react';
import { partitionLuuStars } from '../lib/luuNienHelpers';
import { collectDisplayMinorStars, getRelativePalaceShortName, getStarElement, SHA_STAR_NAMES } from '../lib/starMetadata';
import type { ActiveSiloMode } from '../lib/urlState';
import type {
  FiveElementVi,
  LuuNienLayerPrefs,
  WebExpertPalaceScore,
  WebPalaceViewModel,
  WebZiweiSheetViewModel,
} from '../types/viewModels';
import {
  annualPulseBadgeClass,
  deriveClassicalPalaceProfile,
} from './palace-editorial/palaceGeometry';
import { scoreTierBadgeClass } from './studio/PalaceDetailContent';

export interface MobilePalaceDeckProps {
  sheet: WebZiweiSheetViewModel;
  activeSilo?: ActiveSiloMode;
  selectedBranch: number | null;
  activeDaiHanBranch?: number | null;
  showDvMenhOverlay?: boolean;
  showLnSihuaOverlay?: boolean;
  luuNienLayers?: LuuNienLayerPrefs;
  effectiveTargetYear?: number;
  luuNienBranch?: number;
  tieuHanPalaceBranch?: number | null;
  nguyetHanByBranch?: ReadonlyMap<number, number>;
  daiHanSihuaByBranch?: ReadonlyMap<number, string[]>;
  luuNienSihuaByBranch?: ReadonlyMap<number, string[]>;
  palaceScores?: readonly WebExpertPalaceScore[];
  onSelectBranch: (branchIndex: number) => void;
  onOpenDrawer?: (branchIndex: number) => void;
}

const DECK_FOCUS_RING =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring-ink)]';

function formatSiloPillLabel(silo: ActiveSiloMode): string {
  if (silo === 'bac-phai-phi-tinh') return 'Bắc Phái Phi Tinh';
  if (silo === 'toan-thu') return 'Toàn Thư';
  return 'Nam Phái';
}

function formatDeckBrightness(brightness: string): string {
  const trimmed = brightness.normalize('NFC').trim();
  const norm = trimmed.toLowerCase();
  if (norm === 'm' || norm === 'miếu' || norm.startsWith('miếu ')) return 'Miếu';
  if (norm === 'v' || norm === 'vượng' || norm.startsWith('vượng ')) return 'Vượng';
  if (norm === 'đ' || norm === 'đắc' || norm.startsWith('đắc ')) return 'Đắc';
  if (norm === 'b' || norm === 'bình' || norm.startsWith('bình ')) return 'Bình';
  if (norm === 'h' || norm === 'hãm' || norm.startsWith('hãm ')) return 'Hãm';
  return trimmed;
}

const CORE_PALACE_NAMES = ['Mệnh', 'Quan Lộc', 'Tài Bạch', 'Phu Thê'] as const;
const TUAN_TRIET_VARIANTS: ReadonlySet<string> = new Set([
  'tuần',
  'tuần trung',
  'tuần không',
  'triệt',
  'triệt lộ',
  'triệt không',
  'tuần · triệt',
  'tuần triệt',
]);

function isTuanTrietVariant(label: string): boolean {
  return TUAN_TRIET_VARIANTS.has(label.normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase());
}

function resolveStarElement(
  starName: string,
  branchIndex: number,
  explicit?: FiveElementVi,
): FiveElementVi {
  if (explicit) return explicit;
  const normalized = starName.replace(/^(Lưu\s+|L\.)/i, '').trim();
  return getStarElement(normalized, branchIndex);
}

function getSihuaSealClass(sihua: string): string {
  if (sihua === 'Hóa Lộc') return 'is-loc';
  if (sihua === 'Hóa Quyền') return 'is-quyen';
  if (sihua === 'Hóa Khoa') return 'is-khoa';
  return 'is-ky';
}

function getSihuaSealStyle(sihua: string): CSSProperties {
  if (sihua === 'Hóa Lộc') {
    return {
      background: 'var(--sihua-loc-bg)',
      color: 'var(--sihua-loc-ink)',
      border: '1px solid var(--sihua-loc-border)',
    };
  }
  if (sihua === 'Hóa Quyền') {
    return {
      background: 'var(--sihua-quyen-bg)',
      color: 'var(--sihua-quyen-ink)',
      border: '1px solid var(--sihua-quyen-border)',
    };
  }
  if (sihua === 'Hóa Khoa') {
    return {
      background: 'var(--sihua-khoa-bg)',
      color: 'var(--sihua-khoa-ink)',
      border: '1px solid var(--sihua-khoa-border)',
    };
  }
  return {
    background: 'var(--sihua-ky-bg)',
    color: 'var(--sihua-ky-ink)',
    border: '1px solid var(--sihua-ky-border)',
  };
}

function PalaceMobileCard({
  palace,
  isSelected,
  isCore,
  isActiveDaiHan,
  isPhiTinh,
  isLaiNhan,
  showLnStars,
  showLnTieuHanNguyet,
  isLuuNienThaiTue,
  isTieuHanTarget,
  effectiveTargetYear,
  nguyetMonth,
  dvRoleShort,
  dvSihuaTags,
  lnSihuaTags,
  palaceScore,
  fallbackAnnualYear,
  onSelect,
  onInspect,
}: {
  palace: WebPalaceViewModel;
  isSelected: boolean;
  isCore: boolean;
  isActiveDaiHan: boolean;
  isPhiTinh: boolean;
  isLaiNhan: boolean;
  showLnStars: boolean;
  showLnTieuHanNguyet: boolean;
  isLuuNienThaiTue: boolean;
  isTieuHanTarget: boolean;
  effectiveTargetYear?: number;
  nguyetMonth?: number;
  dvRoleShort: string;
  dvSihuaTags: readonly string[];
  lnSihuaTags: readonly string[];
  palaceScore?: WebExpertPalaceScore;
  fallbackAnnualYear?: number | null;
  onSelect: () => void;
  onInspect?: () => void;
}) {
  const effectiveMajors = palace.voChinhDieu ? palace.borrowedMajorStars : palace.majorStars;
  const starBranch = palace.voChinhDieu ? (palace.branchIndex + 6) % 12 : palace.branchIndex;
  const classicalProfile = palaceScore ? deriveClassicalPalaceProfile(palaceScore) : null;
  const resolvedAnnualYear = palaceScore?.annualYear ?? fallbackAnnualYear ?? null;
  const showAnnualPulse = Boolean(
    palaceScore &&
      classicalProfile &&
      (resolvedAnnualYear !== null ||
        typeof palaceScore.annualDelta === 'number' ||
        Boolean(palaceScore.classicalProfile?.annualPulseVi) ||
        Boolean(palaceScore.annualBreakdown)),
  );
  // ponytail: card header already renders Tuần/Triệt badges, so strip all variants from minor stars
  const visibleMinorStars = collectDisplayMinorStars(palace, isPhiTinh).filter(
    (s) => !isTuanTrietVariant(s.name),
  );
  const catStars = visibleMinorStars.filter(
    (s) => !SHA_STAR_NAMES.has(s.name) && s.sihuaTransform !== 'Hóa Kỵ',
  );
  const satStars = visibleMinorStars.filter(
    (s) => SHA_STAR_NAMES.has(s.name) || s.sihuaTransform === 'Hóa Kỵ',
  );

  return (
    <article
      data-testid={`mobile-palace-card-${palace.branchIndex}`}
      data-selected={isSelected ? 'true' : 'false'}
      className={`vm-mobile-palace-card ${isCore ? 'is-core' : ''} ${isActiveDaiHan ? 'is-active-daihan' : ''}`}
      onClick={(e) => {
        const target = e.target as HTMLElement | null;
        if (target?.closest('button, a, input, select, textarea')) return;
        onSelect();
      }}
      style={{
        borderRadius: '12px',
        padding: '1rem',
        borderWidth: isSelected || isActiveDaiHan ? '1.5px' : '1px',
        borderColor: isSelected
          ? 'var(--vermilion-anchor)'
          : isActiveDaiHan
            ? 'var(--astral-gold)'
            : 'var(--hairline-subtle, var(--border-fine))',
        minWidth: 0,
        cursor: 'pointer',
      }}
    >
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.45rem', minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem', flexWrap: 'wrap', minWidth: 0 }}>
          <strong style={{ fontSize: '1.0625rem', fontWeight: 700, color: 'var(--ink-deep)', whiteSpace: 'nowrap' }}>
            Cung {palace.palaceName}
          </strong>
          <span className="mono" style={{ fontSize: '0.875rem', color: 'var(--ink-secondary)', whiteSpace: 'nowrap' }}>
            {palace.stemVi} {palace.branchVi} · ĐH {palace.daiHanStartAge}–{palace.daiHanEndAge}
          </span>
        </div>

        <div style={{ display: 'flex', gap: '0.3rem', flexWrap: 'wrap', alignItems: 'center', minWidth: 0, maxWidth: '100%' }}>
          {palaceScore && classicalProfile && (
            <span
              className={`mono ${scoreTierBadgeClass(palaceScore.tierVi)} whitespace-nowrap`}
              data-testid={`mobile-palace-score-pill-${palace.branchIndex}`}
              style={{
                fontSize: '0.8125rem',
                wordSpacing: 'normal',
                letterSpacing: 'normal',
                whiteSpace: 'nowrap',
                flexShrink: 0,
                maxWidth: '100%',
              }}
            >
              {classicalProfile.tierLabelVi}
            </span>
          )}
          {palace.isMenh && <span className="vm-badge vm-badge-vermilion whitespace-nowrap" style={{ fontSize: '0.8125rem' }}>Mệnh</span>}
          {palace.isThan && <span className="vm-badge vm-badge-gold whitespace-nowrap" style={{ fontSize: '0.8125rem' }}>Thân</span>}
          {isPhiTinh && isLaiNhan && (
            <span className="vm-badge vm-badge-vermilion whitespace-nowrap" style={{ fontSize: '0.8125rem' }}>
              Lai Nhân Cung
            </span>
          )}
          {isPhiTinh &&
            palace.selfTransforms?.map((th) => (
              <span key={`tu-${th.transform}-${th.starName}`} className="vm-badge vm-badge-gold" style={{ fontSize: '0.8125rem' }}>
                Tự {th.transform.replace('Hóa ', '')} ↑
              </span>
            ))}
          {dvRoleShort && (
            <span
              className={`vm-badge ${isActiveDaiHan ? 'vm-badge-gold' : ''}`}
              style={{ fontSize: '0.8125rem', fontWeight: isActiveDaiHan ? 700 : 600 }}
            >
              ĐV.{dvRoleShort}
            </span>
          )}
          {dvSihuaTags.map((tag) => (
            <span key={tag} className="vm-badge vm-badge-gold" style={{ fontSize: '0.8125rem' }}>
              {tag}
            </span>
          ))}
          {isLuuNienThaiTue && (
            <span className="vm-badge vm-badge-vermilion whitespace-nowrap" style={{ fontSize: '0.8125rem' }}>
              L.Thái Tuế{effectiveTargetYear ? ` ${effectiveTargetYear}` : ''}
            </span>
          )}
          {isTieuHanTarget && (
            <span className="vm-badge vm-badge-gold whitespace-nowrap" style={{ fontSize: '0.8125rem' }}>
              Tiểu Hạn
            </span>
          )}
          {lnSihuaTags.map((tag) => (
            <span key={tag} className="vm-badge vm-badge-vermilion" style={{ fontSize: '0.8125rem' }}>
              {tag}
            </span>
          ))}
          {palace.tuanTrung && <span className="tuan-triet-pill tuan">TUẦN</span>}
          {palace.trietLo && <span className="tuan-triet-pill triet">TRIỆT</span>}
        </div>
      </div>

      {/* Classical 2-Axis Natal Summary + Separated Annual Rhythm Tag */}
      {palaceScore && classicalProfile && (
        <div
          data-testid={`mobile-palace-classical-strip-${palace.branchIndex}`}
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: '0.35rem',
            minWidth: 0,
            maxWidth: '100%',
          }}
        >
          <span
            data-testid={`mobile-palace-2axis-pill-${palace.branchIndex}`}
            className="vm-badge whitespace-nowrap"
            style={{
              fontSize: '0.75rem',
              wordSpacing: 'normal',
              letterSpacing: 'normal',
              whiteSpace: 'nowrap',
              maxWidth: '100%',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {`Nội lực ${classicalProfile.strengthVi} · ${classicalProfile.pressureVi}`}
          </span>
          {showAnnualPulse && (
            <span
              data-testid={`mobile-palace-annual-pill-${palace.branchIndex}`}
              className={`${annualPulseBadgeClass(classicalProfile.annualPulseVi)} whitespace-nowrap`}
              style={{
                fontSize: '0.75rem',
                wordSpacing: 'normal',
                letterSpacing: 'normal',
                whiteSpace: 'nowrap',
                maxWidth: '100%',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {resolvedAnnualYear
                ? `Nhịp năm ${resolvedAnnualYear}: ${classicalProfile.annualPulseVi}`
                : `Nhịp năm: ${classicalProfile.annualPulseVi}`}
            </span>
          )}
        </div>
      )}

      {/* Major Stars Row — Clean 17px Display Typography + Element Dot + Inline Hóa Seal */}
      <div className="vm-mobile-major-stars" data-testid="mobile-major-stars">
        {palace.voChinhDieu && (
          <span
            className="laso-vcd-label"
            style={{ fontSize: '0.84rem', fontWeight: 600 }}
          >
            Vô Chính Diệu (mượn đối cung)
          </span>
        )}
        {effectiveMajors.map((s) => {
          const elem = resolveStarElement(s.name, starBranch, s.elementVi);
          const br = s.brightness ? formatDeckBrightness(s.brightness) : null;
          return (
            <span
              key={s.name}
              className={`vm-mobile-major-star elem-${elem}`}
            >
              <span className="vm-mobile-elem-dot" aria-hidden="true" />
              <span>{s.name}</span>
              {br && (
                <span
                  className="vm-mobile-major-brightness whitespace-nowrap"
                  data-brightness={br}
                >
                  ({br})
                </span>
              )}
              {s.sihuaTransform && (
                <span
                  className={`mono laso-sihua-pill ${getSihuaSealClass(s.sihuaTransform)}`}
                  data-sihua={s.sihuaTransform}
                  style={getSihuaSealStyle(s.sihuaTransform)}
                >
                  {s.sihuaTransform}
                </span>
              )}
            </span>
          );
        })}
      </div>

      {/* 2-Column Readable Cát / Sát Split */}
      <div className="vm-mobile-palace-cols">
        <div>
          <div style={{ fontSize: '0.8125rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--jade-ink)', marginBottom: '0.3rem' }}>
            {isPhiTinh ? 'Tứ Hóa phụ tinh' : 'Phụ & Cát tinh'}
          </div>
          <div style={{ fontSize: '0.91rem', lineHeight: 1.55, color: 'var(--ink-deep)' }}>
            {catStars.length > 0
              ? catStars.map((s, idx) => (
                  <span key={`${s.name}-${idx}`}>
                    {idx > 0 ? ', ' : ''}
                    <span
                      className={`elem-${resolveStarElement(s.name, palace.branchIndex, s.elementVi)} whitespace-nowrap`}
                      style={{ fontWeight: s.sihuaTransform ? 700 : 500 }}
                    >
                      {s.name}
                    </span>
                    {s.sihuaTransform && (
                      <span
                        className={`mono laso-sihua-pill ${getSihuaSealClass(s.sihuaTransform)}`}
                        style={{ ...getSihuaSealStyle(s.sihuaTransform), marginLeft: '0.25rem' }}
                      >
                        {s.sihuaTransform.replace('Hóa ', '')}
                      </span>
                    )}
                  </span>
                ))
              : '—'}
            {showLnStars && (() => {
              const luuCat = partitionLuuStars(palace.luuDongTinh).catStars;
              if (luuCat.length === 0) return null;
              return (
                <span data-testid="mobile-luu-cat-stars" style={{ fontStyle: 'italic', fontWeight: 600, color: '#0F766E' }}>
                  {catStars.length > 0 ? ', ' : ''}
                  {luuCat.join(', ')}
                </span>
              );
            })()}
          </div>
        </div>
        {(!isPhiTinh || satStars.length > 0 || (showLnStars && partitionLuuStars(palace.luuDongTinh).hungStars.length > 0)) && (
          <div>
            <div style={{ fontSize: '0.8125rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--vermilion-ink)', marginBottom: '0.3rem' }}>
              Sát tinh{showLnStars ? ' & Lưu niên' : ''}
            </div>
            <div style={{ fontSize: '0.91rem', lineHeight: 1.55, color: 'var(--ink-secondary)' }}>
              {satStars.length > 0
                ? satStars.map((s, idx) => (
                    <span key={`${s.name}-${idx}`}>
                      {idx > 0 ? ', ' : ''}
                      <span
                        className={`elem-${resolveStarElement(s.name, palace.branchIndex, s.elementVi)} whitespace-nowrap`}
                        style={{ fontWeight: 600 }}
                      >
                        {s.name}
                      </span>
                      {s.sihuaTransform && (
                        <span
                          className={`mono laso-sihua-pill ${getSihuaSealClass(s.sihuaTransform)}`}
                          style={{ ...getSihuaSealStyle(s.sihuaTransform), marginLeft: '0.25rem' }}
                        >
                          {s.sihuaTransform.replace('Hóa ', '')}
                        </span>
                      )}
                    </span>
                  ))
                : 'Ít sát tinh'}
              {showLnStars && (() => {
                const luuHung = partitionLuuStars(palace.luuDongTinh).hungStars;
                if (luuHung.length === 0) return null;
                return (
                  <div data-testid="mobile-luu-hung-stars" style={{ marginTop: '0.2rem', fontSize: '0.85rem', fontStyle: 'italic', fontWeight: 600, color: '#2563EB' }}>
                    {luuHung.join(', ')}
                  </div>
                );
              })()}
            </div>
          </div>
        )}
      </div>

      {showLnTieuHanNguyet && (palace.tieuHanBranchVi || nguyetMonth !== undefined) && (
        <div
          data-testid={`mobile-card-footer-3col-${palace.branchIndex}`}
          className="mono"
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr auto 1fr',
            alignItems: 'center',
            gap: '0.5rem',
            fontSize: '0.8125rem',
            borderTop: '1px solid var(--hairline-subtle, var(--border-fine))',
            paddingTop: '0.45rem',
          }}
        >
          <span style={{ justifySelf: 'start' }}>
            {palace.tieuHanBranchVi ? (
              <span
                className={
                  isTieuHanTarget
                    ? 'rounded px-1.5 py-0.5 bg-[var(--vermilion-soft)] text-[var(--vermilion-ink)] font-bold'
                    : 'font-semibold text-[var(--ink-secondary)]'
                }
              >
                TH: {palace.tieuHanBranchVi}
              </span>
            ) : null}
          </span>
          <span className={`elem-${resolveStarElement(palace.trangSinhLabel, palace.branchIndex)} font-semibold`}>
            {palace.trangSinhLabel}
          </span>
          <span style={{ justifySelf: 'end', fontWeight: 700, color: '#0F766E' }}>
            {nguyetMonth !== undefined ? `Tháng ${nguyetMonth}` : ''}
          </span>
        </div>
      )}

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap', borderTop: '1px solid var(--hairline-subtle, var(--border-fine))', paddingTop: '0.55rem' }}>
        {!isPhiTinh ? (
          <span style={{ fontSize: '0.8125rem', color: 'var(--ink-muted)' }}>
            <span className={`elem-${resolveStarElement(palace.trangSinhLabel, palace.branchIndex)}`}>
              {palace.trangSinhLabel}
            </span>
            {' · '}
            <span className={`elem-${resolveStarElement(palace.thaiTueLabel, palace.branchIndex)}`}>
              {palace.thaiTueLabel}
            </span>
          </span>
        ) : (
          <span className="mono" style={{ fontSize: '0.8125rem', color: 'var(--ink-muted)' }}>
            Cung Can {palace.stemVi}
          </span>
        )}
        <button
          type="button"
          className={`vm-btn vm-btn-sm min-h-[44px] min-w-[44px] ${DECK_FOCUS_RING}`}
          style={{ minHeight: '44px', minWidth: '44px', fontSize: '0.8125rem' }}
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
  activeSilo,
  selectedBranch,
  activeDaiHanBranch = null,
  showDvMenhOverlay = false,
  showLnSihuaOverlay = false,
  luuNienLayers,
  effectiveTargetYear,
  luuNienBranch,
  tieuHanPalaceBranch = null,
  nguyetHanByBranch,
  daiHanSihuaByBranch,
  luuNienSihuaByBranch,
  palaceScores,
  onSelectBranch,
  onOpenDrawer,
}: MobilePalaceDeckProps) {
  const [showRemaining, setShowRemaining] = useState(false);
  const touchStartRef = useRef<{ x: number; y: number; ignored: boolean } | null>(null);
  const activeBranch = selectedBranch ?? sheet.menhBranch;
  const activePalace = sheet.palacesByBranch[activeBranch] ?? sheet.palacesByBranch[0]!;
  const effectiveSilo: ActiveSiloMode = activeSilo ?? sheet.silo;
  const isPhiTinh = effectiveSilo === 'bac-phai-phi-tinh';
  const scoreMap = new Map(palaceScores?.map((s) => [s.branchIndex, s]) ?? []);
  const tamPhuongSet = new Set([
    (activeBranch + 4) % 12,
    (activeBranch + 8) % 12,
    (activeBranch + 6) % 12,
  ]);

  const showLnStars = luuNienLayers ? luuNienLayers.showStars : showLnSihuaOverlay;
  const showLnTieuHanNguyet = luuNienLayers ? luuNienLayers.showTieuHanNguyet : showLnSihuaOverlay;
  const showLnSihua = luuNienLayers ? luuNienLayers.showSihua : showLnSihuaOverlay;
  const isAnyLnActive = showLnStars || showLnTieuHanNguyet || showLnSihua;
  const resolvedLnBranch = luuNienBranch ?? sheet.luuNienSummary?.luuNienPalaceBranch;
  const resolvedThBranch = tieuHanPalaceBranch ?? sheet.luuNienSummary?.tieuHanPalaceBranch ?? null;
  const resolvedYear = effectiveTargetYear ?? sheet.luuNienSummary?.targetYear;

  const getDvProps = (branchIndex: number) => ({
    isActiveDaiHan: showDvMenhOverlay && activeDaiHanBranch !== null && activeDaiHanBranch === branchIndex,
    isPhiTinh,
    isLaiNhan: isPhiTinh && sheet.laiNhanCung?.primaryBranchIndex === branchIndex,
    showLnStars,
    showLnTieuHanNguyet,
    isLuuNienThaiTue: isAnyLnActive && resolvedLnBranch !== undefined && resolvedLnBranch === branchIndex,
    isTieuHanTarget: showLnTieuHanNguyet && resolvedThBranch !== null && resolvedThBranch === branchIndex,
    effectiveTargetYear: resolvedYear,
    nguyetMonth: showLnTieuHanNguyet ? nguyetHanByBranch?.get(branchIndex) : undefined,
    dvRoleShort:
      showDvMenhOverlay && activeDaiHanBranch !== null
        ? getRelativePalaceShortName(activeDaiHanBranch, branchIndex)
        : '',
    dvSihuaTags: daiHanSihuaByBranch?.get(branchIndex) ?? [],
    lnSihuaTags: showLnSihua ? (luuNienSihuaByBranch?.get(branchIndex) ?? []) : [],
    palaceScore: scoreMap.get(branchIndex),
    fallbackAnnualYear: sheet.luuNienSummary?.targetYear ?? null,
  });

  const corePalaces = CORE_PALACE_NAMES.map((name) =>
    sheet.palacesByBranch.find((p) => p.palaceName === name),
  ).filter((p): p is WebPalaceViewModel => Boolean(p));

  const coreBranchSet = new Set(corePalaces.map((p) => p.branchIndex));
  const selectedOutsideCore =
    !coreBranchSet.has(activeBranch) ? sheet.palacesByBranch[activeBranch] : null;
  const remainingPalaces = sheet.palacesByBranch.filter(
    (p) => !coreBranchSet.has(p.branchIndex) && p.branchIndex !== selectedOutsideCore?.branchIndex,
  );
  const quickJumpPalaces = [
    ...corePalaces,
    ...sheet.palacesByBranch.filter((p) => !coreBranchSet.has(p.branchIndex)),
  ];

  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    const touch = e.touches[0];
    if (!touch) return;
    const target = e.target as HTMLElement | null;
    const ignored = Boolean(target?.closest('[data-quick-jump-rail="true"]'));
    touchStartRef.current = { x: touch.clientX, y: touch.clientY, ignored };
  };

  const handleTouchEnd = (e: TouchEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start || start.ignored) return;
    const touch = e.changedTouches[0];
    if (!touch) return;
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      onSelectBranch(dx < 0 ? (activeBranch + 1) % 12 : (activeBranch + 11) % 12);
    }
  };

  return (
    <div
      data-testid="mobile-palace-deck"
      data-active-silo={effectiveSilo}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', minWidth: 0, maxWidth: '100%' }}
    >
      {/* Explicit WCAG 2.2 AA Non-Drag Navigation Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.5rem',
          flexWrap: 'wrap',
          minWidth: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap', minWidth: 0 }}>
          <span style={{ fontSize: '0.92rem', fontWeight: 700, color: 'var(--ink-deep)' }}>
            Địa Bàn · Cung {activePalace.palaceName} ({activePalace.branchVi})
          </span>
          <span
            data-testid="mobile-deck-silo-badge"
            className={`mono vm-badge whitespace-nowrap ${
              effectiveSilo === 'bac-phai-phi-tinh'
                ? 'vm-badge-vermilion'
                : effectiveSilo === 'toan-thu'
                  ? 'vm-badge-gold'
                  : ''
            }`}
            style={{ fontSize: '0.75rem' }}
          >
            {formatSiloPillLabel(effectiveSilo)}
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexShrink: 0 }}>
          <button
            type="button"
            className={`vm-btn vm-btn-sm min-h-[44px] min-w-[44px] ${DECK_FOCUS_RING}`}
            aria-label="Cung trước"
            style={{ minWidth: '44px', minHeight: '44px' }}
            onClick={() => onSelectBranch((activeBranch + 11) % 12)}
          >
            <ChevronLeft size={16} aria-hidden="true" />
            <span>Trước</span>
          </button>
          <button
            type="button"
            className={`vm-btn vm-btn-sm min-h-[44px] min-w-[44px] ${DECK_FOCUS_RING}`}
            aria-label="Cung tiếp"
            style={{ minWidth: '44px', minHeight: '44px' }}
            onClick={() => onSelectBranch((activeBranch + 1) % 12)}
          >
            <span>Tiếp</span>
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* 12-Palace Quick-Jump Pill Rail */}
      <div
        data-testid="mobile-palace-quick-jump"
        data-quick-jump-rail="true"
        role="group"
        aria-label="Chọn nhanh 12 cung trên Địa Bàn"
        className="flex flex-nowrap items-center gap-1.5 overflow-x-auto overscroll-x-contain pb-1 max-w-full"
        style={{ WebkitOverflowScrolling: 'touch', scrollbarWidth: 'none' }}
      >
        {quickJumpPalaces.map((p) => {
          const isCurrent = p.branchIndex === activeBranch;
          const isTp = tamPhuongSet.has(p.branchIndex);
          return (
            <button
              key={`qj-${p.branchIndex}`}
              type="button"
              data-testid={`mobile-quick-jump-${p.branchIndex}`}
              data-tam-phuong={isTp ? 'true' : 'false'}
              aria-pressed={isCurrent}
              aria-label={`Chọn nhanh Cung ${p.palaceName} (${p.branchVi})${isTp ? ' · Tam Phương Tứ Chính' : ''}`}
              onClick={() => onSelectBranch(p.branchIndex)}
              className={`inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center gap-1 rounded-md border px-2.5 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${DECK_FOCUS_RING} ${
                isCurrent
                  ? 'border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] text-[var(--vermilion-ink)]'
                  : isTp
                    ? 'border-[var(--astral-gold-border)] bg-[var(--astral-gold-soft)] text-[var(--astral-gold-ink)]'
                    : 'border-[var(--border-fine)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-deep)]'
              }`}
            >
              <span>{p.palaceName}</span>
              <span className="mono text-[11px] opacity-80">{p.branchVi}</span>
            </button>
          );
        })}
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
        className={`vm-btn min-h-[44px] min-w-[44px] ${DECK_FOCUS_RING}`}
        aria-expanded={showRemaining}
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
            <span>Xem thêm {remainingPalaces.length} cung còn lại trên Địa Bàn</span>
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
