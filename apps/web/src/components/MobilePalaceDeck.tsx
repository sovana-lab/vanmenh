import { useState, type CSSProperties } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, PanelRightOpen } from 'lucide-react';
import { collectDisplayMinorStars, getRelativePalaceShortName, getStarElement, SHA_STAR_NAMES } from '../lib/starMetadata';
import type {
  FiveElementVi,
  WebExpertPalaceScore,
  WebPalaceViewModel,
  WebZiweiSheetViewModel,
} from '../types/viewModels';

export interface MobilePalaceDeckProps {
  sheet: WebZiweiSheetViewModel;
  selectedBranch: number | null;
  activeDaiHanBranch?: number | null;
  showDvMenhOverlay?: boolean;
  showLnSihuaOverlay?: boolean;
  daiHanSihuaByBranch?: ReadonlyMap<number, string[]>;
  luuNienSihuaByBranch?: ReadonlyMap<number, string[]>;
  palaceScores?: readonly WebExpertPalaceScore[];
  onSelectBranch: (branchIndex: number) => void;
  onOpenDrawer?: (branchIndex: number) => void;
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
  showLnSihuaOverlay,
  dvRoleShort,
  dvSihuaTags,
  lnSihuaTags,
  palaceScore,
  onSelect,
  onInspect,
}: {
  palace: WebPalaceViewModel;
  isSelected: boolean;
  isCore: boolean;
  isActiveDaiHan: boolean;
  isPhiTinh: boolean;
  isLaiNhan: boolean;
  showLnSihuaOverlay: boolean;
  dvRoleShort: string;
  dvSihuaTags: readonly string[];
  lnSihuaTags: readonly string[];
  palaceScore?: WebExpertPalaceScore;
  onSelect: () => void;
  onInspect?: () => void;
}) {
  const effectiveMajors = palace.voChinhDieu ? palace.borrowedMajorStars : palace.majorStars;
  const starBranch = palace.voChinhDieu ? (palace.branchIndex + 6) % 12 : palace.branchIndex;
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
      className={`vm-mobile-palace-card ${isCore ? 'is-core' : ''} ${isActiveDaiHan ? 'is-active-daihan' : ''}`}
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
      }}
    >
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.45rem' }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem', flexWrap: 'wrap' }}>
          <strong style={{ fontSize: '1.0625rem', fontWeight: 700, color: 'var(--ink-deep)' }}>
            Cung {palace.palaceName}
          </strong>
          <span className="mono" style={{ fontSize: '0.875rem', color: 'var(--ink-secondary)' }}>
            {palace.stemVi} {palace.branchVi} · ĐH {palace.daiHanStartAge}–{palace.daiHanEndAge}
          </span>
        </div>

        <div style={{ display: 'flex', gap: '0.3rem', flexWrap: 'wrap' }}>
          {palaceScore && (
            <span
              className="mono vm-badge"
              data-testid={`mobile-palace-score-pill-${palace.branchIndex}`}
              style={{ fontSize: '0.8125rem', wordSpacing: 'normal', letterSpacing: 'normal' }}
            >
              {`${palaceScore.score}/100 · ${palaceScore.tierVi}`}
            </span>
          )}
          {palace.isMenh && <span className="vm-badge vm-badge-vermilion" style={{ fontSize: '0.8125rem' }}>Mệnh</span>}
          {palace.isThan && <span className="vm-badge vm-badge-gold" style={{ fontSize: '0.8125rem' }}>Thân</span>}
          {isPhiTinh && isLaiNhan && (
            <span className="vm-badge vm-badge-vermilion" style={{ fontSize: '0.8125rem' }}>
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
          {lnSihuaTags.map((tag) => (
            <span key={tag} className="vm-badge vm-badge-vermilion" style={{ fontSize: '0.8125rem' }}>
              {tag}
            </span>
          ))}
          {palace.tuanTrung && <span className="tuan-triet-pill tuan">TUẦN</span>}
          {palace.trietLo && <span className="tuan-triet-pill triet">TRIỆT</span>}
        </div>
      </div>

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
          return (
            <span
              key={s.name}
              className={`vm-mobile-major-star elem-${elem}`}
            >
              <span className="vm-mobile-elem-dot" aria-hidden="true" />
              <span>{s.name}</span>
              {s.brightness && (
                <span className="vm-mobile-major-brightness">({s.brightness})</span>
              )}
              {s.sihuaTransform && (
                <span
                  className={`mono laso-sihua-pill ${getSihuaSealClass(s.sihuaTransform)}`}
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
                      className={`elem-${resolveStarElement(s.name, palace.branchIndex, s.elementVi)}`}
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
          </div>
        </div>
        {(!isPhiTinh || satStars.length > 0 || (showLnSihuaOverlay && palace.luuDongTinh.length > 0)) && (
          <div>
            <div style={{ fontSize: '0.8125rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--vermilion-ink)', marginBottom: '0.3rem' }}>
              Sát tinh{showLnSihuaOverlay ? ' & Lưu niên' : ''}
            </div>
            <div style={{ fontSize: '0.91rem', lineHeight: 1.55, color: 'var(--ink-secondary)' }}>
              {satStars.length > 0
                ? satStars.map((s, idx) => (
                    <span key={`${s.name}-${idx}`}>
                      {idx > 0 ? ', ' : ''}
                      <span
                        className={`elem-${resolveStarElement(s.name, palace.branchIndex, s.elementVi)}`}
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
              {showLnSihuaOverlay && palace.luuDongTinh.length > 0 && (
                <div style={{ marginTop: '0.25rem', fontSize: '0.8125rem', fontWeight: 600 }}>
                  ✦{' '}
                  {palace.luuDongTinh.map((st, idx) => (
                    <span key={`${st}-${idx}`}>
                      {idx > 0 ? ', ' : ''}
                      <span className={`elem-${resolveStarElement(st, palace.branchIndex)}`}>{st}</span>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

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
          className="vm-btn vm-btn-sm"
          style={{ minHeight: '44px', fontSize: '0.8125rem' }}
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
  showDvMenhOverlay = false,
  showLnSihuaOverlay = false,
  daiHanSihuaByBranch,
  luuNienSihuaByBranch,
  palaceScores,
  onSelectBranch,
  onOpenDrawer,
}: MobilePalaceDeckProps) {
  const [showRemaining, setShowRemaining] = useState(false);
  const activeBranch = selectedBranch ?? sheet.menhBranch;
  const activePalace = sheet.palacesByBranch[activeBranch] ?? sheet.palacesByBranch[0]!;
  const isPhiTinh = sheet.silo === 'bac-phai-phi-tinh';
  const scoreMap = new Map(palaceScores?.map((s) => [s.branchIndex, s]) ?? []);

  const getDvProps = (branchIndex: number) => ({
    isActiveDaiHan: showDvMenhOverlay && activeDaiHanBranch !== null && activeDaiHanBranch === branchIndex,
    isPhiTinh,
    isLaiNhan: isPhiTinh && sheet.laiNhanCung?.primaryBranchIndex === branchIndex,
    showLnSihuaOverlay,
    dvRoleShort:
      showDvMenhOverlay && activeDaiHanBranch !== null
        ? getRelativePalaceShortName(activeDaiHanBranch, branchIndex)
        : '',
    dvSihuaTags: daiHanSihuaByBranch?.get(branchIndex) ?? [],
    lnSihuaTags: showLnSihuaOverlay ? (luuNienSihuaByBranch?.get(branchIndex) ?? []) : [],
    palaceScore: scoreMap.get(branchIndex),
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
        <span style={{ fontSize: '0.92rem', fontWeight: 700, color: 'var(--ink-deep)' }}>
          Địa Bàn · Cung {activePalace.palaceName} ({activePalace.branchVi})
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
