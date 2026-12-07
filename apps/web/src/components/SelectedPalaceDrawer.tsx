import { useRef } from 'react';
import { AnimatePresence, m, useReducedMotion } from 'motion/react';
import { ArrowRight, BookOpen, Compass, X } from 'lucide-react';
import { SHA_STAR_NAMES } from '../lib/starMetadata';
import { useDialogA11y } from '../lib/useDialogA11y';
import type {
  WebPalaceViewModel,
  WebProvenanceChip,
  WebStarViewModel,
  WebZiweiSheetViewModel,
} from '../types/viewModels';

export interface SelectedPalaceDrawerProps {
  palace: WebPalaceViewModel | null;
  sheet: WebZiweiSheetViewModel;
  provenanceChips?: WebProvenanceChip[];
  showScholarlyXRay?: boolean;
  onSelectBranch?: (branchIndex: number) => void;
  onClose: () => void;
}

const PALACE_TO_DOMAINS: Record<string, string[]> = {
  'Mệnh': ['menh'],
  'Huynh Đệ': ['huynh_de'],
  'Phu Thê': ['phu_the'],
  'Tử Tức': ['tu_tuc'],
  'Tài Bạch': ['tai'],
  'Tật Ách': ['tat_ach'],
  'Thiên Di': ['thien_di'],
  'Nô Bộc': ['no_boc'],
  'Giao Hữu': ['no_boc'],
  'Quan Lộc': ['quan'],
  'Điền Trạch': ['dien'],
  'Phúc Đức': ['phuc'],
  'Phụ Mẫu': ['phu_mau'],
};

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

function renderStarPill(star: WebStarViewModel, keyPrefix: string) {
  return (
    <div
      key={`${keyPrefix}-${star.name}`}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '0.5rem',
        padding: '0.35rem 0.55rem',
        background: 'var(--bg-recessed)',
        border: '1px solid var(--border-fine)',
        borderRadius: 'var(--radius-xs)',
        fontSize: '0.875rem',
      }}
    >
      <span className={`elem-${star.elementVi}`} style={{ fontWeight: star.isMajor ? 700 : 600 }}>
        {star.name}
        {star.brightness ? (
          <span className="mono" style={{ fontSize: '0.75rem', fontWeight: 500, marginLeft: '0.3rem' }}>
            ({star.brightness})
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
            padding: '0.1rem 0.4rem',
            borderRadius: 'var(--radius-xs)',
            whiteSpace: 'nowrap',
          }}
        >
          {star.sihuaTransform}
        </span>
      )}
    </div>
  );
}

export function SelectedPalaceDrawer({
  palace,
  sheet,
  provenanceChips = [],
  showScholarlyXRay = false,
  onSelectBranch,
  onClose,
}: SelectedPalaceDrawerProps) {
  const shouldReduceMotion = useReducedMotion();
  const dialogRef = useRef<HTMLElement | null>(null);
  useDialogA11y(Boolean(palace), onClose, dialogRef);

  const luuNienSummary = sheet.luuNienSummary;
  const oppositeBranch = palace ? (palace.branchIndex + 6) % 12 : 0;
  const oppositePalace = sheet.palacesByBranch[oppositeBranch];
  const tamHop1Branch = palace ? (palace.branchIndex + 4) % 12 : 0;
  const tamHop2Branch = palace ? (palace.branchIndex + 8) % 12 : 0;

  const isLuuNienHere = Boolean(palace && luuNienSummary?.luuNienPalaceBranch === palace.branchIndex);
  const isTieuHanHere = Boolean(palace && luuNienSummary?.tieuHanPalaceBranch === palace.branchIndex);
  const isActiveDaiHanHere = Boolean(
    palace && luuNienSummary?.activeDaiHanPalaceBranch === palace.branchIndex,
  );

  const luuNienSihuaHere = palace
    ? sheet.luuNienSihua.filter((item) => item.branchIndex === palace.branchIndex)
    : [];
  const daiHanSihuaHere =
    palace && sheet.daiHanSihua
      ? sheet.daiHanSihua.transforms.filter((item) => item.branchIndex === palace.branchIndex)
      : [];
  const nguyetHanHere = palace
    ? sheet.nguyetHan.filter((item) => item.branchIndex === palace.branchIndex)
    : [];
  const isLaiNhanHere = Boolean(
    palace && sheet.laiNhanCung?.primaryBranchIndex === palace.branchIndex,
  );
  const isDongHanHere = Boolean(
    palace && sheet.dongHan?.activeEntry?.branchIndex === palace.branchIndex,
  );
  const selfTransformsHere = palace?.selfTransforms ?? [];
  const outwardOppositeHere = palace?.oppositeOutwardTransforms ?? [];
  const incomingPhiTinhHere = palace?.incomingPhiTinh ?? [];

  const catMinorStars = palace
    ? palace.minorStars.filter((s) => !SHA_STAR_NAMES.has(s.name) && s.sihuaTransform !== 'Hóa Kỵ')
    : [];
  const satMinorStars = palace
    ? palace.minorStars.filter((s) => SHA_STAR_NAMES.has(s.name) || s.sihuaTransform === 'Hóa Kỵ')
    : [];

  const excludedSilo = sheet.silo === 'nam-phai' ? 'toan-thu' : 'nam-phai';
  const matchingChips = palace
    ? provenanceChips.filter((chip) => {
        if (chip.silo === excludedSilo) return false;
        const mappedDomains = PALACE_TO_DOMAINS[palace.palaceName];
        if (mappedDomains && chip.domain && mappedDomains.includes(chip.domain)) {
          return true;
        }
        const needle = palace.palaceName.toLowerCase();
        return (
          chip.claimVi.toLowerCase().includes(needle) ||
          chip.badgeText.toLowerCase().includes(needle)
        );
      })
    : [];

  return (
    <AnimatePresence>
      {palace && (
        <m.div
          className="vm-drawer-backdrop"
          initial={shouldReduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={shouldReduceMotion ? undefined : { opacity: 0 }}
          transition={{ duration: shouldReduceMotion ? 0 : 0.16, ease: [0.22, 1, 0.36, 1] }}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              onClose();
            }
          }}
        >
          <m.aside
            ref={dialogRef}
            tabIndex={-1}
            className="vm-palace-drawer"
            role="dialog"
            aria-modal="true"
            aria-labelledby="vm-palace-drawer-title"
            initial={shouldReduceMotion ? false : { x: 24, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={shouldReduceMotion ? undefined : { x: 24, opacity: 0 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
            {/* Header */}
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                gap: '0.75rem',
                paddingBottom: '0.9rem',
                borderBottom: '1px solid var(--border-fine)',
              }}
            >
              <div>
                <h2 id="vm-palace-drawer-title" className="vm-section-title">
                  Cung {palace.palaceName} · {palace.stemVi} {palace.branchVi}
                </h2>
                <p className="vm-subtitle" style={{ fontSize: '0.875rem' }}>
                  Đại hạn {palace.daiHanStartAge}–{palace.daiHanEndAge} tuổi · {palace.trangSinhLabel} ·{' '}
                  {palace.thaiTueLabel}
                  {palace.bacSyLabel ? ` · ${palace.bacSyLabel}` : ''}
                </p>
              </div>
              <button
                type="button"
                className="vm-btn vm-btn-sm"
                aria-label="Đóng ngăn giải nghĩa cung"
                style={{ minWidth: '44px', minHeight: '44px', padding: '0.5rem' }}
                onClick={onClose}
              >
                <X size={18} strokeWidth={1.5} aria-hidden="true" />
              </button>
            </div>

            {/* Palace Structural Tags */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
              {palace.isMenh && <span className="vm-badge vm-badge-vermilion">MỆNH CHỦ CỤC</span>}
              {palace.isThan && <span className="vm-badge vm-badge-gold">THÂN CƯ</span>}
              {isLaiNhanHere && (
                <span className="vm-badge vm-badge-consensus">
                  LAI NHÂN CUNG ({sheet.laiNhanCung?.stemVi})
                </span>
              )}
              {isDongHanHere && sheet.dongHan?.activeEntry && (
                <span className="vm-badge vm-badge-gold">
                  ĐỒNG HẠN ({sheet.dongHan.activeEntry.nominalAge} TUỔI ÂM)
                </span>
              )}
              {isActiveDaiHanHere && (
                <span className="vm-badge vm-badge-gold">
                  ĐANG TRONG ĐẠI HẠN {palace.daiHanStartAge}–{palace.daiHanEndAge}t
                </span>
              )}
              {isLuuNienHere && luuNienSummary && (
                <span className="vm-badge vm-badge-vermilion">
                  LƯU NIÊN {luuNienSummary.targetYear} ({luuNienSummary.yearCanChiVi})
                </span>
              )}
              {isTieuHanHere && <span className="vm-badge">TIỂU HẠN NĂM NAY</span>}
              {palace.tuanTrung && <span className="tuan-triet-pill">TUẦN TRUNG</span>}
              {palace.trietLo && <span className="tuan-triet-pill triet">TRIỆT LỘ</span>}
              {palace.tamKhongTypes.map((tk) => (
                <span key={tk} className="vm-badge">
                  {tk}
                </span>
              ))}
              {palace.tuLinhPresent.map((tl) => (
                <span key={tl} className="vm-badge vm-badge-consensus">
                  Tứ Linh: {tl}
                </span>
              ))}
            </div>

            {/* Major Stars + Vô Chính Diệu Borrowed Stars */}
            <section style={{ paddingTop: '0.85rem', borderTop: '1px solid var(--border-fine)' }}>
              <h3 style={{ margin: '0 0 0.6rem', fontSize: '1rem', fontWeight: 700, color: 'var(--ink-deep)' }}>
                Chính Tinh Tọa Thủ
              </h3>

              {palace.voChinhDieu ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                  <span
                    className="mono"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                      alignSelf: 'flex-start',
                      padding: '0.3rem 0.65rem',
                      border: '1px dashed var(--border-strong)',
                      borderRadius: 'var(--radius-xs)',
                      background: 'var(--bg-recessed)',
                      color: 'var(--ink-deep)',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                    }}
                  >
                    Vô Chính Diệu — Mượn Chính tinh đối cung ({oppositePalace?.palaceName} · {oppositePalace?.branchVi})
                  </span>

                  {palace.borrowedMajorStars.length > 0 ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                      {palace.borrowedMajorStars.map((st) => renderStarPill(st, 'borrowed'))}
                    </div>
                  ) : (
                    <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--ink-secondary)' }}>
                      Đối cung cũng không có Chính tinh tọa thủ; xem xét kỹ Tứ Hóa và Tuần/Triệt, Tam Không đồng hội.
                    </p>
                  )}
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                  {palace.majorStars.map((st) => renderStarPill(st, 'major'))}
                </div>
              )}
            </section>

            {/* Minor Stars (Văn/Võ/Phụ vs Sát) */}
            <section style={{ paddingTop: '0.85rem', borderTop: '1px solid var(--border-fine)' }}>
              <h3 style={{ margin: '0 0 0.6rem', fontSize: '1rem', fontWeight: 700, color: 'var(--ink-deep)' }}>
                Phụ Tinh &amp; Sát Tinh
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '0.75rem' }}>
                <div>
                  <div
                    className="mono"
                    style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--ink-muted)', marginBottom: '0.4rem' }}
                  >
                    VĂN / VÕ / CÁT TINH ({catMinorStars.length})
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
                    {catMinorStars.length > 0 ? (
                      catMinorStars.map((st) => renderStarPill(st, 'cat'))
                    ) : (
                      <span style={{ fontSize: '0.875rem', color: 'var(--ink-muted)' }}>Không có</span>
                    )}
                  </div>
                </div>

                <div>
                  <div
                    className="mono"
                    style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--vermilion-ink)', marginBottom: '0.4rem' }}
                  >
                    SÁT / HÌNH / HAO TINH ({satMinorStars.length})
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
                    {satMinorStars.length > 0 ? (
                      satMinorStars.map((st) => renderStarPill(st, 'sat'))
                    ) : (
                      <span style={{ fontSize: '0.875rem', color: 'var(--ink-muted)' }}>Không có</span>
                    )}
                  </div>
                </div>
              </div>
            </section>

            {/* Phi Tinh & Cung Can Tự Hóa */}
            {(selfTransformsHere.length > 0 ||
              outwardOppositeHere.length > 0 ||
              incomingPhiTinhHere.length > 0) && (
              <section style={{ paddingTop: '0.85rem', borderTop: '1px solid var(--border-fine)' }}>
                <h3 style={{ margin: '0 0 0.6rem', fontSize: '1rem', fontWeight: 700, color: 'var(--ink-deep)' }}>
                  Phi Tinh &amp; Tự Hóa Cung Can ({palace.stemVi})
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.875rem' }}>
                  {selfTransformsHere.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', alignItems: 'center' }}>
                      <strong>Tự Hóa bản cung:</strong>
                      {selfTransformsHere.map((th) => (
                        <span
                          key={`self-${th.transform}-${th.starName}`}
                          className={`vm-badge ${th.transform === 'Hóa Kỵ' ? 'vm-badge-vermilion' : 'vm-badge-gold'}`}
                        >
                          Tự {th.transform}: {th.starName}
                        </span>
                      ))}
                    </div>
                  )}
                  {outwardOppositeHere.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', alignItems: 'center' }}>
                      <strong>Phóng Hóa sang đối cung ({oppositePalace?.palaceName}):</strong>
                      {outwardOppositeHere.map((th) => (
                        <span key={`opp-${th.transform}-${th.starName}`} className="vm-badge">
                          Xuất {th.transform}: {th.starName}
                        </span>
                      ))}
                    </div>
                  )}
                  {incomingPhiTinhHere.length > 0 && (
                    <div>
                      <strong>Mạch Phi Tinh chiếu/nhập từ cung khác:</strong>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginTop: '0.3rem' }}>
                        {incomingPhiTinhHere.slice(0, 8).map((inc, idx) => (
                          <span
                            key={`inc-${inc.fromBranchIndex}-${inc.transform}-${idx}`}
                            className={`vm-badge ${
                              inc.transform === 'Hóa Kỵ'
                                ? 'vm-badge-vermilion'
                                : inc.relation === 'NHAP_CUNG'
                                  ? 'vm-badge-consensus'
                                  : ''
                            }`}
                          >
                            {inc.fromPalaceName} ({inc.fromStemVi}) phi {inc.transform.replace('Hóa ', '')} ({inc.starName} ·{' '}
                            {inc.relation === 'NHAP_CUNG' ? 'nhập' : 'xung'})
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </section>
            )}

            {/* Annual & Decadal Transits: Đại Hạn Tứ Hóa, Lưu Động Tinh, Lưu Niên Tứ Hóa, Nguyệt Hạn */}
            {(daiHanSihuaHere.length > 0 ||
              palace.luuDongTinh.length > 0 ||
              luuNienSihuaHere.length > 0 ||
              nguyetHanHere.length > 0) && (
              <section style={{ paddingTop: '0.85rem', borderTop: '1px solid var(--border-fine)' }}>
                <h3 style={{ margin: '0 0 0.6rem', fontSize: '1rem', fontWeight: 700, color: 'var(--ink-deep)' }}>
                  Tứ Hóa Vận Hạn &amp; Lưu Động Tinh Năm {luuNienSummary?.targetYear ?? ''}
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.875rem' }}>
                  {daiHanSihuaHere.length > 0 && sheet.daiHanSihua && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', alignItems: 'center' }}>
                      <strong>
                        {sheet.daiHanSihua.sourceKind === 'DONG_HAN' ? 'Đồng Hạn Tứ Hóa' : 'Đại Hạn Tứ Hóa'} (Can {sheet.daiHanSihua.stemVi}):
                      </strong>
                      {daiHanSihuaHere.map((s) => (
                        <span
                          key={`dh-${s.transform}-${s.starName}`}
                          className={`vm-badge ${s.transform === 'Hóa Kỵ' ? 'vm-badge-vermilion' : 'vm-badge-consensus'}`}
                        >
                          ĐH {s.transform}: {s.starName}
                        </span>
                      ))}
                    </div>
                  )}
                  {palace.luuDongTinh.length > 0 && (
                    <div>
                      <strong>Lưu Động Tinh:</strong> {palace.luuDongTinh.join(' · ')}
                    </div>
                  )}
                  {luuNienSihuaHere.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', alignItems: 'center' }}>
                      <strong>Lưu Niên Tứ Hóa:</strong>
                      {luuNienSihuaHere.map((s) => (
                        <span
                          key={`${s.transform}-${s.starName}`}
                          className="vm-badge vm-badge-vermilion"
                        >
                          {s.transform}: {s.starName}
                        </span>
                      ))}
                    </div>
                  )}
                  {nguyetHanHere.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', alignItems: 'center' }}>
                      <strong>Nguyệt Hạn ghé cung:</strong>
                      {nguyetHanHere.map((nh) => (
                        <span key={nh.lunarMonth} className="vm-badge vm-badge-gold">
                          Tháng {nh.lunarMonth} ÂL
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </section>
            )}

            {/* Quick-Jump Tam Hợp & Xung Chiếu */}
            <section style={{ paddingTop: '0.85rem', borderTop: '1px solid var(--border-fine)' }}>
              <h3
                style={{
                  margin: '0 0 0.6rem',
                  fontSize: '1rem',
                  fontWeight: 700,
                  color: 'var(--ink-deep)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                }}
              >
                <Compass size={16} strokeWidth={1.5} aria-hidden="true" />
                <span>Các cung liên quan (Tam Hợp &amp; Đối Cung)</span>
              </h3>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                {[
                  { label: 'Tam Hợp (+4)', branch: tamHop1Branch },
                  { label: 'Tam Hợp (+8)', branch: tamHop2Branch },
                  { label: 'Xung Chiếu (+6)', branch: oppositeBranch },
                ].map(({ label, branch }) => {
                  const target = sheet.palacesByBranch[branch];
                  if (!target) return null;
                  return (
                    <button
                      key={`${label}-${branch}`}
                      type="button"
                      className="vm-btn vm-btn-sm"
                      style={{ minHeight: '44px' }}
                      onClick={() => onSelectBranch?.(branch)}
                    >
                      <span>
                        {label}: {target.palaceName} ({target.branchVi})
                      </span>
                      <ArrowRight size={14} strokeWidth={1.5} aria-hidden="true" />
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Matching Domain Provenance Chips */}
            {matchingChips.length > 0 && (
              <section style={{ paddingTop: '0.85rem', borderTop: '1px solid var(--border-fine)' }}>
                <h3
                  style={{
                    margin: '0 0 0.6rem',
                    fontSize: '1rem',
                    fontWeight: 700,
                    color: 'var(--ink-deep)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                  }}
                >
                  <BookOpen size={16} strokeWidth={1.5} aria-hidden="true" />
                  <span>Luận giải chi tiết cho cung này ({matchingChips.length})</span>
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {matchingChips.slice(0, 6).map((chip) => (
                    <div
                      key={chip.nodeId}
                      style={{
                        paddingTop: '0.6rem',
                        borderTop: '1px dashed var(--border-fine)',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '0.35rem' }}>
                        <span
                          className={`vm-badge ${
                            chip.polarity === 'CAT'
                              ? 'vm-badge-consensus'
                              : chip.polarity === 'HUNG'
                                ? 'vm-badge-vermilion'
                                : ''
                          }`}
                        >
                          {chip.badgeText}
                        </span>
                        {chip.rarityPct !== undefined && (
                          <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                            Tỷ lệ gặp: {chip.rarityPct.toFixed(2)}%
                          </span>
                        )}
                      </div>
                      <p style={{ margin: '0 0 0.35rem', fontSize: '0.9375rem', lineHeight: 1.6, color: 'var(--ink-deep)' }}>
                        {chip.claimVi}
                      </p>
                      {chip.actionableAdviceVi && (
                        <p style={{ margin: '0 0 0.3rem', fontSize: '0.875rem', color: 'var(--ink-secondary)' }}>
                          <strong>Gợi ý:</strong> {chip.actionableAdviceVi}
                        </p>
                      )}
                      {showScholarlyXRay && (
                        <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', marginTop: '0.35rem' }}>
                          {chip.hanziOriginal && <span lang="zh-Hant">{chip.hanziOriginal} </span>}
                          {chip.hanViet && <em>({chip.hanViet}) </em>}
                          {chip.literalMeaningVi ? `— ${chip.literalMeaningVi} · ` : ''}
                          Nguồn: {chip.classicalSource} · Mã: {chip.nodeId}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}
          </m.aside>
        </m.div>
      )}
    </AnimatePresence>
  );
}
