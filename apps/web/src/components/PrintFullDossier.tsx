import type { ChapterDocumentV2 } from '../../../../shared/contracts/index.js';
import { sanitizeLegacyTuViScoreText } from '../lib/classicalPulseLabels';
import {
  BRANCH_ELEMENTS,
  classifyLuuDongTinhStars,
  collectDisplayMinorStars,
  formatBrightnessShortVi,
  getPalacePolarityElementVi,
  getRelativePalaceShortName,
  getStarElement,
  SHA_STAR_NAMES,
} from '../lib/starMetadata';
import {
  classifyThanSatAnchorNotesUi,
  detectBaziPhucNgamPhanNgamUi,
  resolveActiveDaiVanCanChi,
} from './bazi-liuyao/BaziFourPillarsSection';
import {
  describeBirthHour,
  describeTemporalBirth,
  isRestrictedMedicalChip,
  isRestrictedMedicalText,
} from '../lib/textDossier';
import type { BirthProfileState } from '../lib/urlState';
import type { FiveElementVi, WebFullBundle, WebPalaceViewModel } from '../types/viewModels';

type ChapterSubSectionKind = 'core' | 'interactions' | 'timing' | 'guidance';
interface ChapterSubSectionV2 {
  readonly id: string;
  readonly kind: ChapterSubSectionKind;
  readonly headingVi: string;
  readonly bodyVi: string;
  readonly highlightsVi?: readonly string[] | undefined;
}
interface DeepChapterDocumentV2 extends ChapterDocumentV2 {
  readonly sections?: readonly ChapterSubSectionV2[] | undefined;
  readonly guidanceBulletsVi?: readonly string[] | undefined;
  readonly readingMinutes?: number | undefined;
}

interface PrintFullDossierProps {
  profile: BirthProfileState;
  bundle: WebFullBundle;
}

const AVOID_BREAK_INSIDE_STYLE: React.CSSProperties = {
  breakInside: 'avoid',
  pageBreakInside: 'avoid',
};

const AVOID_BREAK_AFTER_STYLE: React.CSSProperties = {
  breakAfter: 'avoid',
  pageBreakAfter: 'avoid',
};

const AUTO_BREAK_INSIDE_STYLE: React.CSSProperties = {
  breakInside: 'auto',
  pageBreakInside: 'auto',
};

/**
 * Defense-in-depth print filter for II.11 / clinical medical rule metadata.
 */
function isRestrictedPrintRule(rule: ChapterDocumentV2['provenance']['rules'][number]): boolean {
  return (
    isRestrictedMedicalText(rule.section) ||
    isRestrictedMedicalText(rule.term) ||
    isRestrictedMedicalText(rule.sourceLabelVi) ||
    isRestrictedMedicalText(rule.meaningVi) ||
    isRestrictedMedicalText(rule.placementVi) ||
    isRestrictedMedicalText(rule.practicalCueVi) ||
    isRestrictedMedicalText(rule.toanThuNoteVi)
  );
}

function splitNonEmptyParagraphs(text: string): string[] {
  return text
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);
}

const PRINT_INTERACTION_LABEL: Readonly<Record<string, string>> = {
  NGU_HOP: 'Ngũ Hợp',
  THIEN_CAN_XUNG: 'Thiên Can Xung',
  LUC_HOP: 'Lục Hợp',
  LUC_XUNG: 'Lục Xung',
  TAM_HOP: 'Tam Hợp',
  BAN_TAM_HOP: 'Bán Tam Hợp',
  TAM_HOI: 'Tam Hội',
  TAM_HINH: 'Tam Hình',
  TU_HINH: 'Tự Hình',
  TUONG_HINH: 'Tương Hình',
  BAN_HINH: 'Bán Hình',
  TAM_HINH_DU_BO: 'Tam Hình Đủ Bộ',
  LUC_HAI: 'Lục Hại',
  TUONG_PHA: 'Tương Phá',
};

const PRINT_PILLAR_POS_LABEL: Readonly<Record<string, string>> = {
  year: 'Năm',
  month: 'Tháng',
  day: 'Ngày',
  hour: 'Giờ',
};

function normalizeNonEmptyItems(items?: readonly string[] | undefined): string[] {
  if (!items || items.length === 0) return [];
  return items.map((item) => item.trim()).filter(Boolean);
}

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

function resolvePrintStarElement(
  starName: string,
  branchIndex: number,
  explicit?: FiveElementVi,
): FiveElementVi {
  if (explicit) return explicit;
  return getStarElement(starName.replace(/^(Lưu\s+|L\.)/i, '').trim(), branchIndex);
}

function branchInnerAnchorCoords(branchIndex: number): [number, number] {
  const [col, row] = GRID_POS_BY_BRANCH[branchIndex] ?? [1, 1];
  const x = col === 1 ? 100 : col === 4 ? 300 : (col - 0.5) * 100;
  const y = row === 1 ? 100 : row === 4 ? 300 : (row - 0.5) * 100;
  return [x, y];
}

function getPrintBridgeAnchor(
  pairFirstBranch: number,
): { hostBranch: number; style: React.CSSProperties } {
  switch (pairFirstBranch) {
    case 0:
      return { hostBranch: 1, style: { right: 0, top: '16pt', transform: 'translate(50%, 0)' } };
    case 2:
      return { hostBranch: 3, style: { left: '50%', bottom: '1pt', transform: 'translate(-50%, 15%)' } };
    case 4:
      return { hostBranch: 5, style: { left: '50%', bottom: '1pt', transform: 'translate(-50%, 15%)' } };
    case 6:
      return { hostBranch: 6, style: { right: 0, bottom: '14pt', transform: 'translate(50%, 0)' } };
    case 8:
      return { hostBranch: 8, style: { left: '50%', bottom: '1pt', transform: 'translate(-50%, 15%)' } };
    default:
      return { hostBranch: 10, style: { left: '50%', bottom: '1pt', transform: 'translate(-50%, 15%)' } };
  }
}

function printSihuaClass(sihua: string): string {
  if (sihua === 'Hóa Lộc') return 'vm-print-sh-loc';
  if (sihua === 'Hóa Quyền') return 'vm-print-sh-quyen';
  if (sihua === 'Hóa Khoa') return 'vm-print-sh-khoa';
  return 'vm-print-sh-ky';
}

function renderPrintPalace(
  palace: WebPalaceViewModel,
  sameTuanTriet: boolean,
  tuanBridgeAnchor: { hostBranch: number; style: React.CSSProperties },
  trietBridgeAnchor: { hostBranch: number; style: React.CSSProperties },
  activeDaiHanBranch: number | null,
  luuNienBranch: number,
  isPhiTinh: boolean,
) {
  const [col, row] = GRID_POS_BY_BRANCH[palace.branchIndex] ?? [1, 1];
  const oppositeBranch = (palace.branchIndex + 6) % 12;
  const branchElem = BRANCH_ELEMENTS[palace.branchIndex] ?? 'Thổ';
  const polarityElem = getPalacePolarityElementVi(palace.branchIndex);
  // ponytail: print border seam bridges already render TUẦN/TRIỆT stamps, so strip all variants from minor stars
  const visibleMinorStars = collectDisplayMinorStars(palace, isPhiTinh).filter(
    (s) => !isTuanTrietVariant(s.name),
  );
  const catStars = visibleMinorStars.filter(
    (s) => !SHA_STAR_NAMES.has(s.name) && s.sihuaTransform !== 'Hóa Kỵ',
  );
  const hungStars = visibleMinorStars.filter(
    (s) => SHA_STAR_NAMES.has(s.name) || s.sihuaTransform === 'Hóa Kỵ',
  );
  const luuDong = isPhiTinh ? { cat: [], hung: [] } : classifyLuuDongTinhStars(palace);
  const dvShort =
    activeDaiHanBranch !== null
      ? getRelativePalaceShortName(activeDaiHanBranch, palace.branchIndex)
      : '';
  const lnShort = getRelativePalaceShortName(luuNienBranch, palace.branchIndex);

  return (
    <div
      key={palace.branchIndex}
      className={`laso-palace ${palace.isMenh ? 'menh-palace' : ''}`}
      style={{ gridColumn: col, gridRow: row }}
    >
      <div className="vm-print-palace-body">
        <div className="laso-palace-head">
          <span className="laso-canchi">
            {palace.stemVi[0]}.{palace.branchVi}{' '}
            <span className={`elem-${branchElem}`} style={{ fontWeight: 700 }}>
              {polarityElem}
            </span>
          </span>
          <span className={`laso-palace-name ${palace.isMenh ? 'is-menh' : ''}`}>
            {palace.palaceName}
            {palace.isThan ? ' · THÂN' : ''}
          </span>
          <span className="laso-daihan">{palace.daiHanStartAge}</span>
        </div>

        <div className="vm-print-stars">
          {palace.majorStars.length > 0 ? (
            palace.majorStars.map((st) => {
              const elem = resolvePrintStarElement(st.name, palace.branchIndex, st.elementVi);
              const br = formatBrightnessShortVi(st.brightness);
              return (
                <div key={st.name} className="vm-print-major-star">
                  <strong className={`elem-${elem}`}>
                    {st.name}
                    {br ? <span className="vm-print-bright"> ({br})</span> : ''}
                  </strong>
                  {st.sihuaTransform ? (
                    <span className={`vm-print-sihua ${printSihuaClass(st.sihuaTransform)}`}>
                      {st.sihuaTransform.replace('Hóa ', '')}
                    </span>
                  ) : null}
                </div>
              );
            })
          ) : (
            <div className="vm-print-vcd">
              <em>Vô Chính Diệu</em>
              {!isPhiTinh && palace.borrowedMajorStars.length > 0 ? (
                <div className="vm-print-borrowed">
                  Mượn:{' '}
                  {palace.borrowedMajorStars.map((st, idx) => {
                    const elem = resolvePrintStarElement(st.name, oppositeBranch, st.elementVi);
                    const br = formatBrightnessShortVi(st.brightness);
                    return (
                      <span key={st.name}>
                        {idx > 0 ? ', ' : ''}
                        <span className={`elem-${elem}`} style={{ fontWeight: 600 }}>
                          {st.name}
                          {br ? ` (${br})` : ''}
                        </span>
                      </span>
                    );
                  })}
                </div>
              ) : null}
            </div>
          )}
        </div>

        {(catStars.length > 0 || hungStars.length > 0 || luuDong.cat.length > 0 || luuDong.hung.length > 0) && (
          <div className="vm-print-minor-grid">
            <div className="vm-print-minor-col vm-print-minor-cat">
              {catStars.map((s, idx) => {
                const elem = resolvePrintStarElement(s.name, palace.branchIndex, s.elementVi);
                const br = formatBrightnessShortVi(s.brightness);
                return (
                  <span key={`${s.name}-${idx}`} className={`vm-print-minor-item elem-${elem}`}>
                    {s.name}
                    {br ? <span className="vm-print-bright"> ({br})</span> : null}
                    {s.sihuaTransform ? (
                      <span className={`vm-print-sihua ${printSihuaClass(s.sihuaTransform)}`}>
                        {s.sihuaTransform.replace('Hóa ', '')}
                      </span>
                    ) : null}
                  </span>
                );
              })}
              {luuDong.cat.map((s, idx) => (
                <span key={`ld-c-${s.label}-${idx}`} className={`vm-print-minor-item elem-${s.elementVi}`} style={{ fontStyle: 'italic' }}>
                  {s.label}
                </span>
              ))}
            </div>
            <div className="vm-print-minor-col vm-print-minor-hung">
              {hungStars.map((s, idx) => {
                const elem = resolvePrintStarElement(s.name, palace.branchIndex, s.elementVi);
                const br = formatBrightnessShortVi(s.brightness);
                return (
                  <span key={`${s.name}-${idx}`} className={`vm-print-minor-item elem-${elem}`}>
                    {s.name}
                    {br ? <span className="vm-print-bright"> ({br})</span> : null}
                    {s.sihuaTransform ? (
                      <span className={`vm-print-sihua ${printSihuaClass(s.sihuaTransform)}`}>
                        {s.sihuaTransform.replace('Hóa ', '')}
                      </span>
                    ) : null}
                  </span>
                );
              })}
              {luuDong.hung.map((s, idx) => (
                <span key={`ld-h-${s.label}-${idx}`} className={`vm-print-minor-item elem-${s.elementVi}`} style={{ fontStyle: 'italic', fontWeight: 700 }}>
                  {s.label}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="laso-palace-foot">
        <span className="vm-print-foot-role">{dvShort ? `ĐV.${dvShort}` : ''}</span>
        <span className={`elem-${resolvePrintStarElement(palace.trangSinhLabel, palace.branchIndex)}`} style={{ fontWeight: 700 }}>
          {palace.trangSinhLabel}
        </span>
        <span className="vm-print-foot-role">{lnShort ? `LN.${lnShort}` : ''}</span>
      </div>

      {sameTuanTriet && tuanBridgeAnchor.hostBranch === palace.branchIndex && (
        <div className="vm-print-bridge" style={tuanBridgeAnchor.style}>
          <span className="vm-print-tt-stamp is-triet">TUẦN · TRIỆT</span>
        </div>
      )}
      {!sameTuanTriet && tuanBridgeAnchor.hostBranch === palace.branchIndex && (
        <div className="vm-print-bridge" style={tuanBridgeAnchor.style}>
          <span className="vm-print-tt-stamp">TUẦN</span>
        </div>
      )}
      {!sameTuanTriet && trietBridgeAnchor.hostBranch === palace.branchIndex && (
        <div className="vm-print-bridge" style={trietBridgeAnchor.style}>
          <span className="vm-print-tt-stamp is-triet">TRIỆT</span>
        </div>
      )}
    </div>
  );
}

/**
 * Hidden on screen (`display: none`), revealed exclusively in `@media print`
 * so Ctrl+P / Save as PDF outputs a complete multi-page A4 archival dossier:
 * Page 1: 12-Palace 4x4 Chart · Page 2: BaZi Four Pillars & 10-Decade Cycles · Page 3+: 6 Handbook Chapters.
 */
export function PrintFullDossier({ profile, bundle }: PrintFullDossierProps) {
  const { activeSheet: sheet, temporal, bazi, expertReport, numerology, convergence } = bundle;
  const birthHour = describeBirthHour(profile);
  const birth = describeTemporalBirth(temporal, birthHour);
  const chapters = expertReport?.chapters ?? [];
  const synth = bazi.dungThanSynthesis ?? bazi.phuUcDungThan;
  const displayName = profile.fullName.trim() || 'Lá Số Cá Nhân';
  const isInvariantOnly = Boolean(
    sheet.isInvariantMasked ||
      bundle.effectiveShichenBranch === null ||
      expertReport?.mode === 'INVARIANT_ONLY' ||
      sheet.palacesByBranch.length < 12,
  );
  const solarDateOnly =
    temporal.inputEcho.isoWallClock.slice(0, 10) ||
    `${String(profile.year).padStart(4, '0')}-${String(profile.month).padStart(2, '0')}-${String(profile.day).padStart(2, '0')}`;

  // Page 2 Tiết Khí / Lập Xuân boundary notice
  const bg = bazi.boundaryGuard;
  const legacyLapXuanFlag = Boolean(
    (bazi as { lapXuanBoundary?: unknown }).lapXuanBoundary,
  );
  const temporalLunarY = temporal.pillars.lunarYearPillar.labelVi.trim();
  const temporalBaziY = temporal.pillars.baziYearPillar.labelVi.trim();
  const hasLapXuanNotice = Boolean(
    legacyLapXuanFlag ||
      bg?.isLapXuanDivergent ||
      (bg?.lunarYearPillarVi &&
        bg?.baziYearPillarVi &&
        bg.lunarYearPillarVi.trim() !== bg.baziYearPillarVi.trim()) ||
      (temporalLunarY && temporalBaziY && temporalLunarY !== temporalBaziY),
  );
  const termGapMin =
    bg?.termGapMin != null
      ? bg.termGapMin
      : temporal.solarTerm?.minSecondsToTermBoundary != null
        ? Math.round(temporal.solarTerm.minSecondsToTermBoundary / 60)
        : null;
  const hasTermProximityNotice = Boolean(
    bg?.isSolarTermDayAmbiguity ||
      (bg?.termGapMin != null && bg.termGapMin <= 1440) ||
      temporal.uncertainty?.isSolarTermBoundaryAmbiguous ||
      temporal.uncertainty?.isSolarTermDayAmbiguity ||
      (temporal.solarTerm?.minSecondsToTermBoundary != null &&
        temporal.solarTerm.minSecondsToTermBoundary <= 86_400),
  );
  const showPrintTietKhiNotice = hasLapXuanNotice || hasTermProximityNotice;
  const noticeLunarY = (bg?.lunarYearPillarVi?.trim() || temporalLunarY) || '';
  const noticeBaziY = (bg?.baziYearPillarVi?.trim() || temporalBaziY) || '';
  const noticeTermName = bg?.termNameVi || temporal.solarTerm?.termNameVi || '';
  const noticeNextTermName = bg?.nextTermNameVi || temporal.solarTerm?.nextTermNameVi || '';

  const printPersonalYearDisplay = numerology
    ? numerology.personalYearMaster
      ? `${numerology.personalYearMaster}/${numerology.personalYear}`
      : String(numerology.personalYear)
    : '';
  const printActivePinnacle =
    numerology?.pinnacles.find((p) => p.isActive) ?? numerology?.pinnacles[0] ?? null;
  const printChaldeanDisplay =
    numerology && numerology.chaldeanExpression !== null
      ? numerology.chaldeanCompound !== null
        ? `${numerology.chaldeanExpression} (${numerology.chaldeanCompound})`
        : String(numerology.chaldeanExpression)
      : '—';
  const doc = bundle.readingDocument;
  const dateReading = doc?.dateReading;
  const tanBienBirthContext =
    sheet.silo === 'nam-phai'
      ? (doc?.tanBienBirthContext ?? dateReading?.tanBienBirthContext)
      : undefined;
  const docChapters: readonly DeepChapterDocumentV2[] | null =
    !isInvariantOnly && doc?.mode === 'full_6_chapters' && doc.chapters.length > 0
      ? doc.chapters
      : null;

  const invariantBranchByPos: Record<'year' | 'month' | 'day', string> = {
    year: bazi.pillars[0]?.branchVi ?? '',
    month: bazi.pillars[1]?.branchVi ?? '',
    day: bazi.pillars[2]?.branchVi ?? '',
  };
  const visibleThanSat = (bazi.thanSat ?? []).flatMap((ts) => {
    if (!isInvariantOnly) return [ts];
    const invPositions = ts.pillarPositions.filter(
      (pos): pos is 'year' | 'month' | 'day' => pos !== 'hour',
    );
    if (invPositions.length === 0) return [];
    const invBranches = Array.from(
      new Set(invPositions.map((pos) => invariantBranchByPos[pos]).filter(Boolean)),
    );
    return [{ ...ts, pillarPositions: invPositions, branchesVi: invBranches }];
  });
  const printGuardPillars = isInvariantOnly
    ? bazi.pillars.filter((p) => p.roleVi !== 'Giờ')
    : bazi.pillars;
  const thanSatNotes = classifyThanSatAnchorNotesUi(
    visibleThanSat,
    printGuardPillars,
    bazi.dayMasterStemVi,
  );

  const activePrintDaiVan = !isInvariantOnly
    ? (bazi.daiVanList.find((dv) => dv.isCurrent === true) ??
       (bazi.luuNien?.activeDaiVanIndex != null
         ? (bazi.daiVanList.find((dv) => dv.index === bazi.luuNien!.activeDaiVanIndex) ??
            (bazi.luuNien.activeDaiVanIndex >= 1
              ? bazi.daiVanList[bazi.luuNien.activeDaiVanIndex - 1]
              : undefined))
         : undefined))
    : undefined;
  const activePrintDaiVanCanChi = !isInvariantOnly
    ? resolveActiveDaiVanCanChi(bazi, activePrintDaiVan)
    : null;
  const luuNienPhucPhan = bazi.luuNien
    ? detectBaziPhucNgamPhanNgamUi(
        printGuardPillars,
        bazi.luuNien.pillar.stemVi,
        bazi.luuNien.pillar.branchVi,
        activePrintDaiVanCanChi,
      )
    : null;
  const printLnStemInts = (bazi.luuNien?.interactions?.stemInteractions ?? []).filter(
    (si) => !isInvariantOnly || !si.positions.includes('hour'),
  );
  const printLnBranchInts = (bazi.luuNien?.interactions?.branchInteractions ?? []).filter(
    (bi) => !isInvariantOnly || !bi.positions.includes('hour'),
  );
  const printLnSummaryFallback =
    printLnStemInts.length === 0 && printLnBranchInts.length === 0
      ? (bazi.luuNien?.interactions?.summaryTags ?? [])
      : [];
  const printLnLabels = [
    ...(luuNienPhucPhan?.labelsVi ?? []),
    ...printLnStemInts.map(
      (si) =>
        `${PRINT_INTERACTION_LABEL[si.kind] ?? si.kind}: ${si.stemsVi.join('–')}${si.resultElementVi ? ` (${si.resultElementVi})` : ''}`,
    ),
    ...printLnBranchInts.map(
      (bi) =>
        `${PRINT_INTERACTION_LABEL[bi.kind] ?? bi.kind}: ${bi.branchesVi.join('–')}${bi.resultElementVi ? ` → ${bi.resultElementVi}` : ''}`,
    ),
    ...printLnSummaryFallback.map((tag) => PRINT_INTERACTION_LABEL[tag] ?? tag),
  ];

  return (
    <aside
      className="vm-print-dossier"
      data-testid="print-full-dossier"
      aria-label="Hồ sơ lá số bản in lưu trữ đầy đủ"
    >
      {/* Page 1: Traditional 4x4 Zi Wei Chart OR Archival 3-Pillar Invariant Cover */}
      <section className="vm-print-section">
        {isInvariantOnly ? (
          <>
            <header className="vm-print-header">
              <div>
                <strong>VẬN MỆNH · HỒ SƠ THEO NGÀY (CHƯA KHÓA GIỜ SINH)</strong>
              </div>
              <div>Mã kiểm chứng {bundle.chartSha256.slice(0, 16)}</div>
            </header>

            <div className="vm-print-invariant-card" data-testid="print-invariant-cover">
              <p className="vm-print-invariant-kicker">CHẾ ĐỘ BẢO TOÀN · CHƯA KHÓA GIỜ SINH</p>
              <div className="vm-print-center-title">{displayName}</div>
              <div className="vm-print-center-meta">
                {sheet.yinYangLabelVi ?? (profile.gender === 'male' ? 'Nam Mạng' : 'Nữ Mạng')} ·{' '}
                {sheet.napAmVi}
              </div>
              <p className="vm-print-prose" style={{ marginTop: '6pt' }}>
                Giờ sinh chưa được xác nhận nên hồ sơ bản in tạm ẩn bản đồ 12 cung Tử Vi, Cục số,
                Mệnh Chủ / Thân Chủ và Giờ Mặt Trời Thật. Chỉ lưu trữ phần suy ra từ ngày – tháng –
                năm sinh, tính tại 12:00. Ba trụ này có thể đổi nếu ngày sinh gần ranh giới tiết khí
                hoặc giờ sinh nằm trong 23:00–23:59.
              </p>
              <dl className="vm-print-center-dl">
                <div>
                  <dt>Dương lịch</dt>
                  <dd>
                    {solarDateOnly} ({temporal.timezone.utcOffsetLabel}) · Chưa khóa giờ sinh
                  </dd>
                </div>
                <div>
                  <dt>Âm lịch</dt>
                  <dd>
                    {temporal.lunarActive.lunarDay}/{temporal.lunarActive.lunarMonth}
                    {temporal.lunarActive.isLeapMonth ? ' (Nhuận)' : ''}/
                    {temporal.lunarActive.lunarYear}
                  </dd>
                </div>
                <div>
                  <dt>Nơi sinh</dt>
                  <dd>{temporal.location.canonicalName}</dd>
                </div>
                <div>
                  <dt>3 trụ theo ngày (Năm · Tháng · Ngày)</dt>
                  <dd>
                    {temporal.pillars.baziYearPillar.labelVi} ·{' '}
                    {temporal.pillars.baziMonthPillar.labelVi} · {temporal.pillars.dayPillar.labelVi}
                  </dd>
                </div>
                <div>
                  <dt>Trạng thái giờ sinh</dt>
                  <dd>
                    {profile.hourCertaintyMode === 'TIME_WINDOW'
                      ? 'Khoảng giờ (chưa khóa canh giờ)'
                      : 'Chưa rõ giờ sinh'}
                  </dd>
                </div>
                <div>
                  <dt>Mã kiểm chứng SHA-256</dt>
                  <dd>{bundle.chartSha256.slice(0, 16)}</dd>
                </div>
              </dl>
            </div>
          </>
        ) : (() => {
          const tuanStart = Math.min(sheet.tuanBranches[0], sheet.tuanBranches[1]);
          const trietStart = Math.min(sheet.trietBranches[0], sheet.trietBranches[1]);
          const sameTuanTriet = tuanStart === trietStart;
          const tuanBridgeAnchor = getPrintBridgeAnchor(tuanStart);
          const trietBridgeAnchor = getPrintBridgeAnchor(trietStart);
          const mBranch = sheet.menhBranch >= 0 && sheet.menhBranch <= 11 ? sheet.menhBranch : 0;
          const [mx, my] = branchInnerAnchorCoords(mBranch);
          const [t1x, t1y] = branchInnerAnchorCoords((mBranch + 4) % 12);
          const [t2x, t2y] = branchInnerAnchorCoords((mBranch + 8) % 12);
          const [xx, xy] = branchInnerAnchorCoords((mBranch + 6) % 12);
          const printIsPhiTinh = sheet.silo === 'bac-phai-phi-tinh';
          const printLuuNienBranch =
            sheet.luuNienSummary?.luuNienPalaceBranch ?? (((profile.targetYear - 4) % 12) + 12) % 12;
          const printDaiHanBranch =
            sheet.luuNienSummary?.activeDaiHanPalaceBranch ??
            sheet.palacesByBranch.find(
              (p) =>
                (sheet.luuNienSummary?.nominalAge ?? 0) >= p.daiHanStartAge &&
                (sheet.luuNienSummary?.nominalAge ?? 0) <= p.daiHanEndAge,
            )?.branchIndex ??
            null;

          return (
            <>
              <header className="vm-print-header">
                <div>
                  <strong>LÁ SỐ TỬ VI · VẬN MỆNH</strong>
                  <span> · {sheet.siloLabelVi}</span>
                </div>
                <div>
                  Lưu Niên {profile.targetYear} · Mã kiểm chứng {bundle.chartSha256.slice(0, 16)}
                </div>
              </header>

              <div className="laso-grid vm-print-chart-grid">
                {ORDERED_GRID_BRANCHES.map((bIdx) =>
                  renderPrintPalace(
                    sheet.palacesByBranch[bIdx]!,
                    sameTuanTriet,
                    tuanBridgeAnchor,
                    trietBridgeAnchor,
                    printDaiHanBranch,
                    printLuuNienBranch,
                    printIsPhiTinh,
                  ),
                )}

                <svg
                  className="vm-print-sightlines"
                  viewBox="0 0 400 400"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path d={`M ${mx} ${my} L ${t1x} ${t1y}`} fill="none" stroke="#991B1B" strokeWidth="1.2" strokeOpacity="0.45" vectorEffect="non-scaling-stroke" />
                  <path d={`M ${mx} ${my} L ${t2x} ${t2y}`} fill="none" stroke="#991B1B" strokeWidth="1.2" strokeOpacity="0.45" vectorEffect="non-scaling-stroke" />
                  <path d={`M ${t1x} ${t1y} L ${t2x} ${t2y}`} fill="none" stroke="#991B1B" strokeWidth="0.9" strokeOpacity="0.28" vectorEffect="non-scaling-stroke" />
                  <path d={`M ${mx} ${my} L ${xx} ${xy}`} fill="none" stroke="#9A6F22" strokeWidth="1.2" strokeDasharray="4 4" strokeOpacity="0.62" vectorEffect="non-scaling-stroke" />
                </svg>

                <div className="laso-center">
                  <div className="vm-print-center-content">
                    <div className="vm-print-center-crest">THIÊN BÀN · LỊCH PHÁP ĐẠI VIỆT</div>
                    <div className="vm-print-center-title">{displayName}</div>
                    <div className="vm-print-center-meta">
                      {sheet.yinYangLabelVi ?? (profile.gender === 'male' ? 'Nam Mạng' : 'Nữ Mạng')}
                      {sheet.amDuongLyVi ? ` (${sheet.amDuongLyVi})` : ''} · {sheet.napAmVi} ·{' '}
                      <strong>{sheet.cucNameVi}</strong>
                      {sheet.menhCucRelationVi ? ` (${sheet.menhCucRelationVi})` : ''}
                    </div>
                    <dl className="vm-print-center-dl">
                      <div>
                        <dt>Dương lịch</dt>
                        <dd>
                          {birth.solarDate}
                        </dd>
                      </div>
                      <div>
                        <dt>Âm lịch</dt>
                        <dd>
                          {temporal.lunarActive.lunarDay}/{temporal.lunarActive.lunarMonth}
                          {temporal.lunarActive.isLeapMonth ? ' (Nhuận)' : ''}/
                          {temporal.lunarActive.lunarYear}
                        </dd>
                      </div>
                      <div>
                        <dt>{birth.solarClock ? 'Giờ Mặt Trời Thật' : 'Giờ sinh'}</dt>
                        <dd className="vm-print-tst">
                          {birth.solarClock ?? birthHour.label}
                        </dd>
                      </div>
                      <div>
                        <dt>Nơi sinh</dt>
                        <dd>{temporal.location.canonicalName}</dd>
                      </div>
                      <div>
                        <dt>Mệnh Chủ / Thân Chủ</dt>
                        <dd>
                          {sheet.menhChu} · {sheet.thanChu}
                          {sheet.laiNhanCung ? (
                            <span style={{ whiteSpace: 'nowrap' }}>
                              {' · '}Lai Nhân: {sheet.laiNhanCung.primaryPalaceName}
                            </span>
                          ) : null}
                        </dd>
                      </div>
                      <div>
                        <dt>Tứ Trụ</dt>
                        <dd>
                          {temporal.pillars.baziYearPillar.labelVi} ·{' '}
                          {temporal.pillars.baziMonthPillar.labelVi} ·{' '}
                          {temporal.pillars.dayPillar.labelVi} · {temporal.pillars.hourPillar.labelVi}
                        </dd>
                      </div>
                    </dl>
                  </div>
                </div>
              </div>

              <footer className="vm-print-legend">
                <span>
                  M: Miếu · V: Vượng · Đ: Đắc · B: Bình hòa · H: Hãm ·{' '}
                  <strong className="elem-Kim">Kim</strong> ·{' '}
                  <strong className="elem-Mộc">Mộc</strong> ·{' '}
                  <strong className="elem-Thủy">Thủy</strong> ·{' '}
                  <strong className="elem-Hỏa">Hỏa</strong> ·{' '}
                  <strong className="elem-Thổ">Thổ</strong>
                </span>
                <span>Cột trái: Cát tinh · Cột phải: Hung/Sát tinh · vanmenh-tuvi.vercel.app</span>
              </footer>
            </>
          );
        })()}
      </section>

      {/* Page 2: BaZi Four Pillars (or 3-Pillar Masked Invariant Table) */}
      <section className="vm-print-section vm-print-page-break">
        <h2 className="vm-print-h2">
          {isInvariantOnly
            ? `Bát Tự 3 Trụ Theo Ngày · Nhật Chủ ${bazi.dayMasterStemVi} (${bazi.dayMasterElement} · Chế độ bảo toàn 3 trụ)`
            : `Tứ Trụ Bát Tự · Nhật Chủ ${bazi.dayMasterStemVi} (${bazi.dayMasterElement} · ${bazi.strengthLabelVi})`}
        </h2>

        <table aria-label="Bảng Tứ Trụ Bát Tự" className="vm-print-bazi-table">
          <thead>
            <tr>
              <th>Trụ</th>
              <th>Can Chi</th>
              <th>Thập Thần</th>
              <th>Nạp Âm</th>
              <th>Trường Sinh</th>
              <th>Tàng Can</th>
              <th>Không Vong</th>
            </tr>
          </thead>
          <tbody>
            {bazi.pillars.map((p) => {
              const isMaskedHour = isInvariantOnly && p.roleVi === 'Giờ';
              if (isMaskedHour) {
                return (
                  <tr key={p.roleVi}>
                    <td>
                      <strong>Trụ Giờ</strong>
                    </td>
                    <td>Chưa rõ · Chưa khóa giờ</td>
                    <td>Chế độ bảo toàn (3 trụ)</td>
                    <td>Chờ khóa giờ sinh</td>
                    <td>—</td>
                    <td>—</td>
                    <td>—</td>
                  </tr>
                );
              }
              return (
                <tr key={p.roleVi}>
                  <td>
                    <strong>Trụ {p.roleVi}</strong>
                  </td>
                  <td>
                    {p.stemVi} {p.branchVi}
                  </td>
                  <td>{p.tenGodStemVi}</td>
                  <td>{p.napAmVi}</td>
                  <td>{p.trangSinhVi ?? '—'}</td>
                  <td>
                    {p.hiddenStems
                      .map((hs) => `${hs.stemVi} (${hs.tenGodVi} ${hs.weightPct}%)`)
                      .join(', ')}
                  </td>
                  <td>{p.tuanKhongVi}</td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <div className="vm-print-bazi-notes">
          {showPrintTietKhiNotice && (
            <p data-testid="print-tiet-khi-notice" style={AVOID_BREAK_INSIDE_STYLE}>
              <strong>Lưu ý ranh giới Tiết Khí{hasLapXuanNotice ? ' & Lập Xuân' : ''}:</strong>{' '}
              {hasLapXuanNotice && noticeLunarY && noticeBaziY
                ? `Bát Tự đổi năm theo tiết Lập Xuân (Âm lịch ${noticeLunarY} · Trụ Năm Bát Tự ${noticeBaziY}). `
                : hasLapXuanNotice
                  ? 'Ngày sinh nằm quanh giao điểm Lập Xuân nên Trụ Năm Bát Tự có thể khác năm Âm lịch. '
                  : ''}
              {hasTermProximityNotice
                ? `Thời điểm sinh gần mốc chuyển tiết khí${noticeTermName ? ` (${noticeTermName}${noticeNextTermName ? ` → ${noticeNextTermName}` : ''})` : ''}${termGapMin !== null ? ` (cách khoảng ${termGapMin >= 60 ? `${Math.round(termGapMin / 60)} giờ` : `${termGapMin} phút`})` : ''}, nên Trụ Năm/Tháng phụ thuộc giờ giao tiết chính xác.`
                : 'Trụ Năm và Trụ Tháng Bát Tự phân định theo lịch Tiết Khí thay vì ngày mùng 1 Tết Âm lịch.'}
            </p>
          )}
          <p data-testid="print-bazi-dieu-hau-summary">
            <strong>Điều Hậu (Cùng Thông Bảo Giám):</strong>{' '}
            {isInvariantOnly
              ? (dateReading?.dieuHauNoteVi ?? bazi.dieuHauSummaryVi)
              : bazi.dieuHauSummaryVi}
          </p>
          {!isInvariantOnly && synth && (
            <p>
              <strong>Dụng Thần / Hỷ Thần / Kỵ Thần:</strong> Dụng Thần {synth.dungThanElementVi} ·
              Hỷ Thần {synth.hyThanElementVi}
              {synth.kyThanElementsVi.length > 0
                ? ` · Kỵ Thần: ${synth.kyThanElementsVi.join(', ')}`
                : ''}
              . {'benhDuocSummaryVi' in synth ? synth.benhDuocSummaryVi : synth.summaryVi}
            </p>
          )}
          {!isInvariantOnly && bazi.daiVanList.length > 0 && (
            <p>
              <strong>Chu kỳ Đại Vận 100 năm ({bazi.daiVanList.length} đại vận):</strong>{' '}
              {bazi.daiVanList
                .map((dv) => `${dv.startAge}–${dv.endAge}t: ${dv.labelVi} (${dv.tenGodVi})`)
                .join(' · ')}
            </p>
          )}
          {bazi.luuNien && (
            <p data-testid="print-bazi-luu-nien">
              <strong>Lưu Niên Bát Tự ({bazi.luuNien.targetYear}):</strong>{' '}
              {bazi.luuNien.pillar.labelVi} ({bazi.luuNien.stemTenGod} · {bazi.luuNien.napAmVi} ·{' '}
              {bazi.luuNien.truongSinhVi})
              {printLnLabels.length > 0 ? ` — ${printLnLabels.join(' · ')}` : ''}
            </p>
          )}
          {visibleThanSat.length > 0 && (
            <p data-testid="print-bazi-than-sat">
              <strong>{isInvariantOnly ? 'Thần Sát (3 trụ theo ngày):' : 'Thần Sát Bát Tự:'}</strong>{' '}
              {visibleThanSat
                .map((ts, idx) => {
                  const note = thanSatNotes[idx];
                  const posLabel = ts.pillarPositions
                    .map((pos) => PRINT_PILLAR_POS_LABEL[pos] ?? pos)
                    .join(', ');
                  const footnote =
                    note?.isYinYangBlade && note.classicalNoteVi ? ` [${note.classicalNoteVi}]` : '';
                  return `${ts.nameVi} — Trụ ${posLabel} (${ts.branchesVi.join(', ')})${note?.anchorVi ? ` · ${note.anchorVi}` : ''}${footnote}`;
                })
                .join(' ; ')}
            </p>
          )}
          {isInvariantOnly && (
            <p>
              <strong>Lưu ý chế độ bảo toàn:</strong> Tỷ trọng Vượng/Nhược 4 trụ, Tương tác Trụ Giờ
              và mốc khởi Đại Vận theo Tiết Khí phụ thuộc giờ sinh chính xác nên được tạm ẩn cho tới
              khi hoàn tất Khảo Giờ Sinh.
            </p>
          )}
        </div>

        {(numerology || convergence) && (
          <div
            data-testid="print-numerology-convergence"
            className="vm-print-bazi-notes break-inside-avoid"
            style={{
              ...AVOID_BREAK_INSIDE_STYLE,
              marginTop: '8pt',
              paddingTop: '6pt',
              borderTop: '1px solid #d4c7b4',
            }}
          >
            <h3
              className="vm-print-h3 break-after-avoid"
              style={{ ...AVOID_BREAK_AFTER_STYLE, marginTop: 0, marginBottom: '4pt' }}
            >
              Thần Số Học &amp; Hội Tụ Đông–Tây
              {convergence ? ` · Hội tụ ${convergence.alignmentScore}/100` : ''}
              {convergence?.isProvisional || isInvariantOnly ? ' (Tạm tính — chưa khóa giờ)' : ''}
            </h3>
            {numerology && (
              <p>
                <strong>Chỉ số cốt lõi:</strong> Chủ đạo {numerology.lifePath} · Sứ mệnh{' '}
                {numerology.expression !== null ? numerology.expression : '—'} · Linh hồn{' '}
                {numerology.soulUrge !== null ? numerology.soulUrge : '—'} · Nhân cách{' '}
                {numerology.personality !== null ? numerology.personality : '—'} · Năm cá nhân{' '}
                {printPersonalYearDisplay} · Chaldean {printChaldeanDisplay} ·{' '}
                {numerology.solarSignVi} ({numerology.solarElementVi})
                {printActivePinnacle
                  ? ` · Đỉnh ${printActivePinnacle.index} đang sống: Số ${printActivePinnacle.number} (${printActivePinnacle.endAge !== null ? `${printActivePinnacle.startAge}–${printActivePinnacle.endAge}t` : `${printActivePinnacle.startAge}t+`})`
                  : ''}
                {numerology.karmicDebts.length > 0
                  ? ` · Nợ nghiệp: ${numerology.karmicDebts.join(', ')}`
                  : ''}
                .
              </p>
            )}
            {convergence && (
              <>
                <p>
                  <strong>Hội tụ 3 hệ:</strong> {convergence.headlineVi}. {convergence.timingPulseVi}
                </p>
                <p>
                  <strong>Trọng tâm hành động:</strong> {convergence.actionableFocusVi}
                </p>
              </>
            )}
          </div>
        )}
      </section>

      {/* Page 3+: Style A 6-Chapter ReadingDocumentV2 OR Invariant Archival Summary */}
      {isInvariantOnly ? (
        <section className="vm-print-section vm-print-page-break">
          <h2 className="vm-print-h2">Tổng Hợp Luận Giải Bảo Toàn (Chưa Khóa Giờ Sinh)</h2>
          <article
            className="vm-print-chapter"
            data-testid="print-invariant-summary"
            style={AUTO_BREAK_INSIDE_STYLE}
          >
            <h3 className="vm-print-h3" style={AVOID_BREAK_AFTER_STYLE}>
              {dateReading?.headlineVi ??
                expertReport?.invariantFallback?.headlineVi ??
                'Đang đọc theo ngày (chưa rõ giờ sinh)'}
            </h3>
            <p className="vm-print-prose">
              {dateReading?.explanationVi ??
                expertReport?.invariantFallback?.explanationVi ??
                'Các phần phụ thuộc giờ sinh (12 cung Tử Vi và phần luận theo năm) được tạm ẩn cho đến khi bạn nhập giờ sinh; phần đang in chỉ dựa trên ngày tháng năm sinh.'}
            </p>
            {dateReading && dateReading.dayOnlyBaziNotesVi.length > 0 && (
              <div data-testid="print-day-only-bazi">
                <h4 className="vm-print-h3">Quan sát Bát Tự từ 3 trụ đã biết (Tử Bình Chân Thuyên)</h4>
                <ul className="vm-print-invariant-list">
                  {dateReading.dayOnlyBaziNotesVi.map((line, idx) => (
                    <li key={`day-bazi-${idx}`} className="vm-print-prose">
                      {line}
                    </li>
                  ))}
                </ul>
                {dateReading.dieuHauNoteVi && (
                  <p className="vm-print-prose">
                    <strong>Điều Hậu (Cùng Thông Bảo Giám):</strong> {dateReading.dieuHauNoteVi}
                  </p>
                )}
              </div>
            )}
            {tanBienBirthContext && tanBienBirthContext.items.length > 0 && (
              <div data-testid="print-day-only-tan-bien">
                <h4 className="vm-print-h3">Bối cảnh Bản Mệnh và Mùa sinh (Tử Vi Đẩu Số Tân Biên)</h4>
                {tanBienBirthContext.items.map((item) => (
                  <p key={`${item.section}-${item.labelVi}`} className="vm-print-prose">
                    <strong>{item.labelVi}:</strong> {item.detailVi}{' '}
                    <span className="vm-print-citations">({item.sourceVi})</span>
                  </p>
                ))}
              </div>
            )}
            {dateReading?.hourRectificationHintVi && (
              <p className="vm-print-prose">{dateReading.hourRectificationHintVi}</p>
            )}
            {doc?.methodologyFooterVi && (
              <p className="vm-print-citations">{doc.methodologyFooterVi}</p>
            )}
          </article>
        </section>
      ) : docChapters && doc ? (
        <section
          className="vm-print-section vm-print-page-break"
          data-testid="print-six-chapters-grounded"
        >
          <h2 className="vm-print-h2">Luận giải 6 chương có căn cứ ({sheet.siloLabelVi})</h2>
          <div
            className="vm-print-chapter"
            data-testid="print-hero-summary"
            style={AUTO_BREAK_INSIDE_STYLE}
          >
            <h3 className="vm-print-h3" style={AVOID_BREAK_AFTER_STYLE}>
              {doc.hero.headlineVi}
            </h3>
            {doc.hero.subtitleVi && <p className="vm-print-prose">{doc.hero.subtitleVi}</p>}
            {doc.hero.chartBasisMetaVi && (
              <p className="vm-print-citations">{doc.hero.chartBasisMetaVi}</p>
            )}
            {doc.hero.keyTakeawaysVi.length > 0 && (
              <ul className="vm-print-invariant-list">
                {doc.hero.keyTakeawaysVi.map((point, idx) => (
                  <li key={`hero-pt-${idx}`} className="vm-print-prose">
                    {point}
                  </li>
                ))}
              </ul>
            )}
            {doc.siloBoundaryNoteVi && (
              <p className="vm-print-prose">{doc.siloBoundaryNoteVi}</p>
            )}
          </div>
          {docChapters.map((ch, idx) => {
            const sections = (ch.sections ?? []).filter((sec) =>
              Boolean(
                sec.headingVi.trim() ||
                  sec.bodyVi.trim() ||
                  normalizeNonEmptyItems(sec.highlightsVi).length > 0,
              ),
            );
            const guidanceBullets = normalizeNonEmptyItems(ch.guidanceBulletsVi);
            const readingMinutes =
              typeof ch.readingMinutes === 'number' &&
              Number.isFinite(ch.readingMinutes) &&
              ch.readingMinutes > 0
                ? Math.round(ch.readingMinutes)
                : null;
            const safeProvenanceRules = ch.provenance.rules.filter((r) => !isRestrictedPrintRule(r));
            const safeBaziBasis =
              ch.provenance.baziBasis && !isRestrictedMedicalText(ch.provenance.baziBasis.sourceVi)
                ? ch.provenance.baziBasis
                : undefined;
            const safeRuleCount =
              safeProvenanceRules.length === ch.provenance.rules.length
                ? ch.provenance.ruleCount
                : safeProvenanceRules.length;

            return (
              <article
                key={ch.id}
                id={`chapter-print-${ch.id}`}
                className="vm-print-chapter"
                style={sections.length > 0 ? AUTO_BREAK_INSIDE_STYLE : undefined}
              >
                <h3 className="vm-print-h3 break-after-avoid" style={AVOID_BREAK_AFTER_STYLE}>
                  Chương {idx + 1} · {ch.titleVi}
                </h3>
                {readingMinutes !== null && (
                  <p
                    className="vm-print-citations break-after-avoid"
                    data-testid={`print-chapter-reading-time-${ch.id}`}
                    style={{
                      ...AVOID_BREAK_AFTER_STYLE,
                      marginTop: 0,
                      marginBottom: '4pt',
                    }}
                  >
                    Đọc khoảng: ~{readingMinutes} phút
                  </p>
                )}
                {ch.leadParagraphVi && <p className="vm-print-prose">{ch.leadParagraphVi}</p>}
                {sections.length > 0 && (
                  <div
                    className="vm-print-chapter-sections"
                    data-testid={`print-chapter-sections-${ch.id}`}
                  >
                    {sections.map((sec) => {
                      const paragraphs = splitNonEmptyParagraphs(sec.bodyVi);
                      const highlights = normalizeNonEmptyItems(sec.highlightsVi);
                      return (
                        <section
                          key={sec.id}
                          className="vm-print-subsection break-inside-avoid"
                          data-section-kind={sec.kind}
                          data-testid={`print-chapter-subsection-${ch.id}-${sec.id}`}
                          style={{
                            ...AVOID_BREAK_INSIDE_STYLE,
                            marginTop: '6pt',
                          }}
                        >
                          {sec.headingVi.trim() && (
                            <h4
                              className="vm-print-subsection-heading break-after-avoid"
                              style={{
                                ...AVOID_BREAK_AFTER_STYLE,
                                fontSize: '9.3pt',
                                fontWeight: 700,
                                margin: '0 0 3pt',
                                color: '#2d261e',
                              }}
                            >
                              {sec.headingVi}
                            </h4>
                          )}
                          {paragraphs.map((para, pIdx) => (
                            <p key={`${sec.id}-p-${pIdx}`} className="vm-print-prose">
                              {para}
                            </p>
                          ))}
                          {highlights.length > 0 && (
                            <ul
                              className="vm-print-invariant-list vm-print-subsection-highlights break-inside-avoid"
                              data-testid={`print-subsection-highlights-${ch.id}-${sec.id}`}
                              style={{
                                ...AVOID_BREAK_INSIDE_STYLE,
                                marginTop: '3pt',
                                marginBottom: '4pt',
                              }}
                            >
                              {highlights.map((item, hIdx) => (
                                <li key={`${sec.id}-hl-${hIdx}`} className="vm-print-prose">
                                  {item}
                                </li>
                              ))}
                            </ul>
                          )}
                        </section>
                      );
                    })}
                  </div>
                )}
                {ch.practicalImplicationVi && (
                  <p className="vm-print-prose">
                    <strong>Hàm ý thực tế:</strong> {ch.practicalImplicationVi}
                  </p>
                )}
                {guidanceBullets.length > 0 && (
                  <div
                    className="vm-print-guidance break-inside-avoid"
                    data-testid={`print-chapter-guidance-${ch.id}`}
                    style={{
                      ...AVOID_BREAK_INSIDE_STYLE,
                      marginTop: '5pt',
                      marginBottom: '5pt',
                    }}
                  >
                    <h4
                      className="vm-print-guidance-heading break-after-avoid"
                      style={{
                        ...AVOID_BREAK_AFTER_STYLE,
                        fontSize: '9pt',
                        fontWeight: 700,
                        margin: '0 0 3pt',
                        color: '#2d261e',
                      }}
                    >
                      Gợi ý hành động cụ thể
                    </h4>
                    <ul
                      className="vm-print-invariant-list"
                      style={{ marginTop: '2pt', marginBottom: 0 }}
                    >
                      {guidanceBullets.map((bullet, bIdx) => (
                        <li key={`${ch.id}-guide-${bIdx}`} className="vm-print-prose">
                          {bullet}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {ch.culturalScopeNoteVi && (
                  <p className="vm-print-prose">{ch.culturalScopeNoteVi}</p>
                )}
                {ch.baziBlock && (
                  <div
                    className="break-inside-avoid"
                    data-testid={`print-bazi-crosscheck-${ch.id}`}
                    style={AVOID_BREAK_INSIDE_STYLE}
                  >
                    <p className="vm-print-prose">
                      <strong>Đối chiếu Bát Tự — {ch.baziBlock.verdictLabelVi}:</strong>{' '}
                      {ch.baziBlock.summaryVi}{' '}
                      {ch.baziBlock.comparisonSummaryVi
                        ? `${ch.baziBlock.comparisonSummaryVi} `
                        : ''}
                      {ch.baziBlock.practicalShiftVi}
                    </p>
                    {ch.baziBlock.dieuHauNoteVi && (
                      <p data-testid={`print-bazi-dieu-hau-${ch.id}`} className="vm-print-prose">
                        <strong>Điều Hậu (Cùng Thông Bảo Giám):</strong>{' '}
                        {ch.baziBlock.dieuHauNoteVi}
                      </p>
                    )}
                  </div>
                )}
                {ch.abstentionVi && <p className="vm-print-prose">{ch.abstentionVi}</p>}
                {ch.id === 'ban-than' &&
                  tanBienBirthContext &&
                  tanBienBirthContext.items.length > 0 && (
                    <div
                      className="break-inside-avoid"
                      data-testid="print-verified-ban-than-birth-context"
                      style={AVOID_BREAK_INSIDE_STYLE}
                    >
                      {tanBienBirthContext.items.map((item) => (
                        <p key={`${item.section}-${item.labelVi}`} className="vm-print-prose">
                          <strong>{item.labelVi}:</strong> {item.detailVi} ({item.sourceVi})
                        </p>
                      ))}
                    </div>
                  )}
                {(safeProvenanceRules.length > 0 || safeBaziBasis) && (
                  <div
                    className="vm-print-citations break-inside-avoid"
                    style={AVOID_BREAK_INSIDE_STYLE}
                  >
                    <strong>
                      {safeProvenanceRules.length > 0
                        ? `Cơ sở & Nguồn (${safeRuleCount} quy tắc):`
                        : 'Cơ sở & Nguồn:'}
                    </strong>{' '}
                    {safeProvenanceRules
                      .map((r) => `${r.term} (${r.section}, ${r.sourceLabelVi})`)
                      .join(' · ')}
                    {safeBaziBasis
                      ? `${safeProvenanceRules.length > 0 ? ' · ' : ''}${safeBaziBasis.sourceVi}`
                      : ''}
                  </div>
                )}
              </article>
            );
          })}
          {doc.methodologyFooterVi && (
            <p className="vm-print-citations" data-testid="print-methodology-footer">
              {doc.methodologyFooterVi}
            </p>
          )}
        </section>
      ) : (
        <section className="vm-print-section vm-print-page-break">
          <h2 className="vm-print-h2">Luận giải lá số ({sheet.siloLabelVi})</h2>

          {chapters.length >= 6
            ? chapters.map((ch) => {
                const safeCitations = ch.layer2Evidence.classicalCitations.filter(
                  (c) =>
                    !isRestrictedMedicalText(c.sourceVi) && !isRestrictedMedicalText(c.quoteVi),
                );
                return (
                  <article
                    key={ch.id}
                    id={`chapter-print-${ch.id}`}
                    className="vm-print-chapter"
                    style={AUTO_BREAK_INSIDE_STYLE}
                  >
                    <h3 className="vm-print-h3" style={AVOID_BREAK_AFTER_STYLE}>
                      Chương {ch.number} · {ch.titleVi} ({ch.palacesLabelVi})
                    </h3>
                    <p className="vm-print-prose">
                      <strong>{sanitizeLegacyTuViScoreText(ch.layer1Practical.bottomLineVi)}</strong>
                    </p>
                    {ch.layer1Practical.paragraphsVi.map((para, idx) => (
                      <p key={`${ch.id}-p-${idx}`} className="vm-print-prose">
                        {sanitizeLegacyTuViScoreText(para)}
                      </p>
                    ))}
                    {safeCitations.length > 0 && (
                      <div className="vm-print-citations">
                        <strong>Căn cứ cổ thư:</strong>{' '}
                        {safeCitations.map((c) => `${c.sourceVi} (${c.quoteVi})`).join(' · ')}
                      </div>
                    )}
                  </article>
                );
              })
            : bundle.domainSections.map((sec, idx) => {
                const safeItems = sec.items.filter(
                  (item) =>
                    !isRestrictedMedicalChip(item) && !isRestrictedMedicalText(item.claimVi),
                );
                const hasSafeLeadSummary = Boolean(
                  sec.leadSummaryVi && !isRestrictedMedicalText(sec.leadSummaryVi),
                );
                if (safeItems.length === 0 && !hasSafeLeadSummary) {
                  return null;
                }
                return (
                  <article
                    key={sec.id}
                    id={`chapter-print-${sec.id}`}
                    className="vm-print-chapter"
                    style={AUTO_BREAK_INSIDE_STYLE}
                  >
                    <h3 className="vm-print-h3" style={AVOID_BREAK_AFTER_STYLE}>
                      Chuyên đề {idx + 1} · {sec.titleVi}
                    </h3>
                    {hasSafeLeadSummary && <p className="vm-print-prose">{sec.leadSummaryVi}</p>}
                    {safeItems.slice(0, 4).map((item) => (
                      <p key={item.nodeId} className="vm-print-prose">
                        {item.claimVi}
                      </p>
                    ))}
                  </article>
                );
              })}
        </section>
      )}
    </aside>
  );
}
