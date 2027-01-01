import { palaceContext } from '../../shared/engine/rules/palaceContext.js';
import {
  computeDungThanDynamics,
  computeTamHopCuc,
  synthesizeUngKy,
} from '../../shared/engine/rules/liuyaoDiagnostics.js';
import { evaluateChartRules } from './chartRules.js';
import { resolveReadingHour } from './readingHour.js';
import {
  BRANCHES_VI,
  STEMS_VI,
  floorMod,
  normalizeBirthTemporal,
  sha256Canonical,
  type NormalizedBirthTemporal,
} from 'sovana-geo-time';
import {
  analyzeZiweiMultiLayerSihua,
  castDivinationAtInstant,
  compileChartIR,
  detectDinhTapCuc,
  detectStructuredPatterns,
  resolveSihuaPlacements,
  type BaziChartIR,
  type BaziPillarDetailIR,
  type ChartIR,
  type GengSihuaVariant,
  type LiuyaoChartIR,
  type ZiweiChartIR,
  type ZiweiDinhTapHitIR,
  type ZiweiDinhTapReportIR,
  type ZiweiLuuNienSihuaIR,
  type ZiweiNguyetHanEntryIR,
  type ZiweiThaiTueTuLinhIR,
} from 'sovana-kernel';
import {
  computeInvariantIntersection,
  type ConditionAST,
  type ParaconsistentConflict,
  type ProvenanceNode,
  type SolverReportIR,
} from 'sovana-solver';
import type { VanmenhRuleIR } from '@vanmenh/kb';
import {
  getKbRuleMap,
  getKbRules,
  getRectificationQuestions,
  getZhouyiHexagramMap,
  type ZhouyiHexagramClassicRecord,
} from './data.js';
import {
  buildMaskedZiweiSheet,
  maskTemporalForInvariant,
  projectInvariantThreePillarBazi,
} from './invariantSanitizer.js';
import {
  adjustTemporalToTargetShichen,
  branchFromCivilClock,
} from './rectification.js';
import { BRANCH_ELEMENTS, STEM_ELEMENTS, getStarElement, type FiveElementVi } from './starMetadata.js';
import {
  buildBaziThreePillarBoundaryNoteVi,
  buildExpertReport,
  buildInvariantExpertReport,
  cleanClassicalSource,
  isPhiTinhForbiddenCross,
} from './expertSynthesis.js';
import { resolveEffectiveBaziDungThan } from '../../shared/engine/helpers/baziPolicyGuard.js';
import { computeAnnualTransitSummary } from './expertScoring.js';
import { computeNumerologyAndConvergence } from './numerology.js';
import type { ValidatedBirthInput, ValidatedChartBundleRequest } from './validation.js';
import { vanmenhWasm } from './wasmDispatch.js';
import type { SiloMatchedRuleInput } from '../../shared/engine/composer/readingDocumentBuilder.js';
import { attachServerSiloMatchedRules } from './readingEvidenceBuilder.js';
import {
  buildSchoolLensSummary,
  extractSharpSignals,
} from './schoolMethodology.js';

function sanitizeRuleId(rawId: string): string {
  return rawId.replace(/\bVM-/g, 'KBR-');
}

function sanitizeText(text: string): string {
  return text.replace(/\bVM-/g, 'KBR-');
}

const CUC_ELEMENT_BY_NUMBER: Record<number, FiveElementVi> = {
  2: 'Thủy',
  3: 'Mộc',
  4: 'Kim',
  5: 'Thổ',
  6: 'Hỏa',
};

function computeMenhCucRelationVi(napAmVi: string, cucNumber: number): string {
  return vanmenhWasm<string>('helpers.menhCucRelation', { napAmVi, cucNumber });
}

const BUNDLE_ORGAN_DISEASE_CLAIM_RE =
  /tim mạch|thị lực|sức khỏe mắt|huyết áp|phẫu thuật|tiểu phẫu|khám mắt|khám sức khỏe định kỳ|sức khỏe di truyền|di truyền|đột quỵ|tai biến|ung thư|tiểu đường|viêm loét|xương khớp|hô hấp|tiêu hóa|thần kinh|trầm cảm|mất ngủ mãn tính|suy nhược cơ thể|chẩn đoán|điều trị|đường huyết|dạ dày|thận thủy|gan thận|gan mật|phòng bệnh sớm|phổi/i;

const BUNDLE_II11_CITATION_RE = /(?:II\.11|\b11\.[12](?:\.\d+)?\b)/i;

export function isFilteredDinhTapMedicalHit(hit: ZiweiDinhTapHitIR): boolean {
  const fields = [
    hit.nameVi,
    hit.classicalNote,
    hit.detailVi,
    hit.adviceVi,
    hit.palaceName,
    hit.hanziOriginal,
  ];
  return fields.some(
    (field) =>
      typeof field === 'string' &&
      (BUNDLE_ORGAN_DISEASE_CLAIM_RE.test(field) || BUNDLE_II11_CITATION_RE.test(field)),
  );
}

export function sanitizeDinhTapReport(report: ZiweiDinhTapReportIR): ZiweiDinhTapReportIR {
  return {
    ...report,
    activeHits: report.activeHits.filter((h) => !isFilteredDinhTapMedicalHit(h)),
    allHits: report.allHits.filter((h) => !isFilteredDinhTapMedicalHit(h)),
  };
}

function mapZiweiSheet(
  primary: ZiweiChartIR,
  alt: ZiweiChartIR,
  temporal: NormalizedBirthTemporal,
  gengVariant: GengSihuaVariant = 'default',
  includeIncomingPhiTinh = true,
  includePhiCungMatrix = true,
) {
  const multiSihua = analyzeZiweiMultiLayerSihua(primary, temporal, { gengVariant });
  const structuredPatterns = detectStructuredPatterns(primary);
  const dinhTapReport = sanitizeDinhTapReport(detectDinhTapCuc(primary, temporal.lunarActive.lunarYear));
  const isYangYear = temporal.pillars.lunarYearPillar.stemIndex % 2 === 0;
  const isYangMenh = primary.menhBranch % 2 === 0;
  const amDuongLyVi = isYangYear === isYangMenh ? 'Âm Dương Thuận Lý' : 'Âm Dương Nghịch Lý';
  const menhCucRelationVi = computeMenhCucRelationVi(primary.banMenhNapAmVi, primary.cucNumber);
  const overrideBanMenhSihua =
    primary.silo === 'bac-phai-phi-tinh' && gengVariant !== 'default'
      ? new Map(multiSihua.banMenhSihua.map((x) => [x.starName, x.transform]))
      : null;

  const palacesByBranch = primary.palaces.map((p, bIdx) => {
    const altPalace = alt.palaces[bIdx]!;
    const altMajorMap = new Map(altPalace.majorStars.map((s) => [s.name, s]));
    const altMinorMap = new Map(altPalace.minorStars.map((s) => [s.name, s]));

    const majorStars = p.majorStars.map((s) => {
      const altStar = altMajorMap.get(s.name);
      const effectiveSihua = overrideBanMenhSihua ? (overrideBanMenhSihua.get(s.name) ?? null) : s.sihuaTransform;
      const isForked = Boolean(
        altStar &&
          (altStar.sihuaTransform !== effectiveSihua || altStar.brightness !== s.brightness),
      );
      return {
        name: s.name,
        isMajor: true,
        elementVi: getStarElement(s.name, bIdx),
        brightness: s.brightness,
        sihuaTransform: effectiveSihua,
        altSiloBrightness: altStar?.brightness ?? null,
        altSiloSihua: altStar?.sihuaTransform ?? null,
        isForked,
      };
    });

    // ponytail: keep Vòng Bác Sỹ + Vòng Thái Tuế (24 stars) in minorStars so Thái Tuế, Bạch Hổ, Tang Môn, etc.
    // render in Cát/Hung columns with brightness & element colors; only Vòng Tràng Sinh sits in the palace footer
    const minorStars = p.minorStars
      .filter((s) => s.category !== 'ring' || s.name === p.bacSyStar || s.name === p.thaiTueStar)
      .map((s) => {
        const altStar = altMinorMap.get(s.name);
        const effectiveSihua = overrideBanMenhSihua ? (overrideBanMenhSihua.get(s.name) ?? null) : s.sihuaTransform;
        const isForked = Boolean(altStar && altStar.sihuaTransform !== effectiveSihua);
        return {
          name: s.name,
          isMajor: false,
          elementVi: getStarElement(s.name, bIdx),
          brightness: s.brightness,
          sihuaTransform: effectiveSihua,
          altSiloSihua: altStar?.sihuaTransform ?? null,
          isForked,
        };
      });

    const oppAltPalace = alt.palaces[(bIdx + 6) % 12]!;
    const oppAltMajorMap = new Map(oppAltPalace.majorStars.map((s) => [s.name, s]));
    const borrowedMajorStars = p.borrowedMajorStars.map((s) => {
      const altStar = oppAltMajorMap.get(s.name);
      const effectiveSihua = overrideBanMenhSihua ? (overrideBanMenhSihua.get(s.name) ?? null) : s.sihuaTransform;
      const isForked = Boolean(
        altStar &&
          (altStar.sihuaTransform !== effectiveSihua || altStar.brightness !== s.brightness),
      );
      return {
        name: s.name,
        isMajor: true,
        elementVi: getStarElement(s.name, (bIdx + 6) % 12),
        brightness: s.brightness,
        sihuaTransform: effectiveSihua,
        altSiloBrightness: altStar?.brightness ?? null,
        altSiloSihua: altStar?.sihuaTransform ?? null,
        isForked,
      };
    });

    const tuHoaInfo = multiSihua.tuHoaByBranch[bIdx];
    return {
      branchIndex: p.branchIndex,
      branchVi: p.branchVi,
      stemIndex: p.stemIndex,
      stemVi: p.stemVi,
      palaceName: p.palaceName,
      isMenh: p.isMenh,
      isThan: p.isThan,
      tuanTrung: p.tuanTrung,
      trietLo: p.trietLo,
      daiHanStartAge: p.daiHanStartAge,
      daiHanEndAge: p.daiHanEndAge,
      trangSinhLabel: p.trangSinhStar,
      thaiTueLabel: p.thaiTueStar,
      bacSyLabel: p.bacSyStar,
      majorStars,
      minorStars,
      voChinhDieu: p.voChinhDieu,
      borrowedMajorStars,
      tamKhongTypes: [...p.tamKhongTypes],
      tuLinhPresent: [...p.tuLinhPresent],
      luuDongTinh: primary.luuNien?.luuDongTinhByBranch?.[bIdx]
        ? [...primary.luuNien.luuDongTinhByBranch[bIdx]!]
        : [],
      tieuHanBranchIndex: p.tieuHanBranchIndex,
      tieuHanBranchVi: p.tieuHanBranchVi,
      ...(includeIncomingPhiTinh
        ? {
            selfTransforms: tuHoaInfo?.selfTransforms ?? [],
            oppositeOutwardTransforms: tuHoaInfo?.oppositeOutwardTransforms ?? [],
            centripetalTransforms: tuHoaInfo?.centripetalTransforms ?? [],
            tuHoaClass: tuHoaInfo?.tuHoaClass ?? 'NONE',
            hasSongTuHoa: tuHoaInfo?.hasSongTuHoa ?? false,
            songTuHoaKind: tuHoaInfo?.songTuHoaKind ?? 'NONE',
            incomingPhiTinh: multiSihua.incomingPhiTinhByBranch[bIdx] ?? [],
          }
        : {}),
    };
  });

  const lunarBirthYear = temporal.lunarActive.lunarYear;
  const serverActiveDaiHanBranch = primary.luuNien?.activeDaiHanPalaceBranch ?? null;
  const daiHanCycles = [...primary.palaces]
    .sort((a, b) => a.daiHanStartAge - b.daiHanStartAge)
    .slice(0, 10)
    .map((p, idx) => ({
      index: idx + 1,
      branchIndex: p.branchIndex,
      branchVi: p.branchVi,
      stemIndex: p.stemIndex,
      stemVi: p.stemVi,
      palaceName: p.palaceName,
      startAge: p.daiHanStartAge,
      endAge: p.daiHanEndAge,
      startYear: lunarBirthYear + p.daiHanStartAge - 1,
      endYear: lunarBirthYear + p.daiHanEndAge - 1,
      isCurrent: serverActiveDaiHanBranch !== null && p.branchIndex === serverActiveDaiHanBranch,
      transforms: resolveSihuaPlacements(primary, p.stemIndex, gengVariant),
    }));

  return {
    silo: primary.silo,
    siloLabelVi: primary.siloNameVi,
    gengSihuaVariant: multiSihua.gengVariant,
    yinYangLabelVi: primary.yinYangLabelVi,
    amDuongLyVi,
    menhCucRelationVi,
    cucNumber: primary.cucNumber,
    cucNameVi: primary.cucNameVi,
    napAmVi: primary.banMenhNapAmVi,
    menhBranch: primary.menhBranch,
    thanBranch: primary.thanBranch,
    menhChu: primary.menhChuStar,
    thanChu: primary.thanChuStar,
    tuanBranches: primary.tuanTrungBranches,
    trietBranches: primary.trietLoBranches,
    palacesByBranch,
    thaiTueTamHopTuLinh: primary.thaiTueTamHopTuLinh as ZiweiThaiTueTuLinhIR,
    luuNienSihua: (primary.luuNien?.luuNienSihua ?? []) as ZiweiLuuNienSihuaIR[],
    nguyetHan: (primary.luuNien?.nguyetHan ?? []) as ZiweiNguyetHanEntryIR[],
    laiNhanCung: multiSihua.laiNhanCung,
    dongHan: multiSihua.dongHan,
    daiHanSihua: multiSihua.daiHanSihua,
    daiHanCycles,
    luuNguyetSihua: multiSihua.luuNguyetSihua,
    ...(primary.silo === 'bac-phai-phi-tinh' && includePhiCungMatrix
      ? {
          phiCungMatrix: multiSihua.phiCungMatrix,
          outboundPhiTinhByBranch: multiSihua.outboundPhiTinhByBranch,
        }
      : {}),
    structuredPatterns,
    dinhTapReport,
    ...(primary.luuNien
      ? {
          luuNienSummary: {
            targetYear: primary.luuNien.targetYear,
            yearCanChiVi: primary.luuNien.yearCanChiVi,
            nominalAge: primary.luuNien.nominalAge,
            luuNienPalaceBranch: primary.luuNien.luuNienPalaceBranch,
            tieuHanPalaceBranch: primary.luuNien.tieuHanPalaceBranch,
            activeDaiHanPalaceBranch: primary.luuNien.activeDaiHanPalaceBranch,
          },
        }
      : {}),
  };
}

function mapBaziPillar(roleVi: string, detail: BaziPillarDetailIR) {
  return {
    roleVi,
    stemVi: detail.pillar.stemVi,
    branchVi: detail.pillar.branchVi,
    stemElement: (STEM_ELEMENTS[detail.pillar.stemIndex] ?? 'Thổ') as FiveElementVi,
    branchElement: (BRANCH_ELEMENTS[detail.pillar.branchIndex] ?? 'Thổ') as FiveElementVi,
    tenGodStemVi: detail.stemTenGod,
    napAmVi: detail.napAmVi,
    trangSinhVi: detail.trangSinhVi,
    tuanKhongVi: detail.tuanKhongVi.join('·'),
    hiddenStems: detail.hiddenStems.map((hs) => ({
      stemVi: hs.stemVi,
      elementVi: (STEM_ELEMENTS[hs.stemIndex] ?? 'Thổ') as FiveElementVi,
      tenGodVi: hs.tenGod,
      weightPct: Math.round(hs.weightBps / 10),
    })),
  };
}

function mapBaziViewModel(b: BaziChartIR) {
  const strengthLabelVi =
    b.strengthClass === 'THAN_VUONG'
      ? 'Thân Vượng'
      : b.strengthClass === 'THAN_NHUOC'
        ? 'Thân Nhược'
        : 'Trung Hòa Cân Bằng';

  const pillars = [
    mapBaziPillar('Năm', b.yearPillar),
    mapBaziPillar('Tháng', b.monthPillar),
    mapBaziPillar('Ngày', b.dayPillar),
    mapBaziPillar('Giờ', b.hourPillar),
  ];
  const dayMasterElement = (STEM_ELEMENTS[b.dayMasterStemIndex] ?? 'Thổ') as FiveElementVi;
  const effective = resolveEffectiveBaziDungThan({
    dayMasterStemVi: b.dayMasterStemVi,
    dayMasterElement,
    strengthClass: b.strengthClass,
    pillars,
    phuUcDungThan: b.phuUcDungThan,
    dungThanSynthesis: b.dungThanSynthesis,
    strengthBreakdown: b.strengthBreakdown as unknown as Record<string, unknown>,
  });

  const normalizedDungThanSynthesis = b.dungThanSynthesis
    ? {
        ...b.dungThanSynthesis,
        priorityMode: (effective.priorityMode ??
          b.dungThanSynthesis.priorityMode) as BaziChartIR['dungThanSynthesis']['priorityMode'],
        dungThanElementVi: effective.dungThanElementVi ?? b.dungThanSynthesis.dungThanElementVi,
        hyThanElementVi: effective.hyThanElementVi ?? b.dungThanSynthesis.hyThanElementVi,
        kyThanElementsVi:
          effective.kyThanElementsVi.length > 0
            ? [...effective.kyThanElementsVi]
            : b.dungThanSynthesis.kyThanElementsVi,
        specialPattern:
          effective.specialPattern as BaziChartIR['dungThanSynthesis']['specialPattern'],
        benhDuocSummaryVi: effective.benhDuocSummaryVi || b.dungThanSynthesis.benhDuocSummaryVi,
      }
    : b.dungThanSynthesis;

  const normalizedPhuUcDungThan = b.phuUcDungThan
    ? {
        ...b.phuUcDungThan,
        method: (effective.method ??
          b.phuUcDungThan.method) as BaziChartIR['phuUcDungThan']['method'],
        dungThanElementVi: effective.dungThanElementVi ?? b.phuUcDungThan.dungThanElementVi,
        hyThanElementVi: effective.hyThanElementVi ?? b.phuUcDungThan.hyThanElementVi,
        kyThanElementsVi:
          effective.kyThanElementsVi.length > 0
            ? [...effective.kyThanElementsVi]
            : b.phuUcDungThan.kyThanElementsVi,
        summaryVi:
          effective.wasDowngradedFromFalseTong ||
          effective.isTrueTongCach ||
          (effective.wasHyThanReconciled &&
            b.phuUcDungThan.hyThanElementVi !== effective.hyThanElementVi)
            ? effective.benhDuocSummaryVi || b.phuUcDungThan.summaryVi
            : b.phuUcDungThan.summaryVi,
      }
    : b.phuUcDungThan;

  const normalizedStrengthBreakdown =
    b.strengthBreakdown && effective.wasDowngradedFromFalseTong
      ? {
          ...b.strengthBreakdown,
          specialPattern: 'NONE' as BaziChartIR['strengthBreakdown']['specialPattern'],
          specialPatternLabelVi: 'Bình thường (Chính Cách)',
        }
      : b.strengthBreakdown;

  return {
    dayMasterStemVi: b.dayMasterStemVi,
    dayMasterElement,
    dayMasterScoreBps: b.dayMasterScoreBps,
    strengthClass: b.strengthClass,
    strengthLabelVi,
    pillars,
    dieuHauSummaryVi: b.dieuHau.summaryVi,
    dieuHauGodsVi: b.dieuHau.primaryGodStemsVi,
    climateAuditNoteVi: b.climateAuditNote,
    daiVanStartAge: b.daiVanStartAgeYears,
    daiVanStartDetail: b.daiVanStartDetail,
    phuUcDungThan: normalizedPhuUcDungThan,
    dungThanSynthesis: normalizedDungThanSynthesis,
    strengthBreakdown: normalizedStrengthBreakdown,
    interactions: b.interactions,
    luuNien: b.luuNien,
    luuNguyet: b.luuNguyet,
    taiYuan: b.taiYuan,
    mingGong: b.mingGong,
    thanSat: b.thanSat,
    daiVanList: b.daiVan.map((dv) => ({
      index: dv.index,
      startAge: dv.startAge,
      endAge: dv.endAge,
      startYear: dv.startYear,
      endYear: dv.endYear,
      labelVi: dv.pillar.labelVi,
      tenGodVi: dv.stemTenGod,
      napAmVi: dv.napAmVi,
      elementVi: dv.elementVi,
      truongSinhVi: dv.truongSinhVi,
      tuanKhongVi: dv.tuanKhongVi.join('·'),
      isCurrent: b.luuNien?.activeDaiVanIndex === dv.index,
    })),
  };
}

function toZhouyiSummary(rec: ZhouyiHexagramClassicRecord) {
  return {
    kingWenNumber: rec.kingWenNumber,
    nameZh: rec.nameZh,
    nameVi: rec.nameVi,
    hanViet: rec.hanViet,
    polarity: rec.polarity,
    coreThemeVi: rec.coreThemeVi,
    quaiTuZh: rec.quaiTuZh,
    quaiTuVi: rec.quaiTuVi,
    daiTuongZh: rec.daiTuongZh,
    daiTuongVi: rec.daiTuongVi,
    phanBoiChauRef: rec.phanBoiChauRef,
    phanBoiChauExcerptVi: rec.phanBoiChauExcerptVi,
    modernInterpretationVi: rec.modernInterpretationVi,
    everydaySymbolsVi: rec.everydaySymbolsVi,
    actionableAdviceVi: rec.actionableAdviceVi,
  };
}

function buildZhouyiClassicReading(liuyao: LiuyaoChartIR) {
  const zhouyiMap = getZhouyiHexagramMap();
  const primaryRec = zhouyiMap.get(liuyao.primaryHexagram.kingWenNumber);
  if (!primaryRec) return null;
  const transformedRec = liuyao.hasMovingLines
    ? (zhouyiMap.get(liuyao.transformedHexagram.kingWenNumber) ?? null)
    : null;
  const movingSet = new Set(liuyao.movingLines);
  const movingLineTexts = primaryRec.lines.filter((ln) => movingSet.has(ln.lineNumber));
  const useExtraLine =
    liuyao.movingLines.length === 6 && primaryRec.extraLine ? primaryRec.extraLine : null;

  return {
    primary: toZhouyiSummary(primaryRec),
    transformed: transformedRec ? toZhouyiSummary(transformedRec) : null,
    movingLineTexts,
    allLines: primaryRec.lines,
    extraLine: useExtraLine,
    classicalSource:
      'Chu Dịch (周易 · Quái Từ, Đại Tượng, 384 Hào Từ) & Chu Dịch Quốc Văn Diễn Giải — Phan Bội Châu (Public Domain)',
  };
}

function mapLiuyaoViewModel(liuyao: LiuyaoChartIR, inquiryTimeLabelVi: string) {
  const phucByLine = new Map(
    liuyao.phucThan.map((pt) => [
      pt.lineNumber,
      `${pt.missingRelativeVi} (${STEMS_VI[pt.stemIndex] ?? ''} ${pt.branchVi})`,
    ]),
  );
  const phucDetailsByLine = new Map(
    liuyao.phucThan.map((pt) => [
      pt.lineNumber,
      {
        missingRelativeVi: pt.missingRelativeVi,
        stemVi: STEMS_VI[pt.stemIndex] ?? '',
        branchVi: pt.branchVi,
        elementVi: pt.elementVi,
        status: pt.status,
        phiSinhPhuc: pt.phiSinhPhuc,
        phiKhacPhuc: pt.phiKhacPhuc,
        phucKhacPhi: pt.phucKhacPhi,
        phiBlocksPhuc: pt.phiBlocksPhuc,
        reasonsVi: pt.reasonsVi,
        phiThanBranchVi: pt.phiThanBranchVi,
        phiThanRelativeVi: pt.phiThanRelativeVi,
      },
    ]),
  );
  const dta = liuyao.dungThanAnalysis;
  const zhouyiClassic = buildZhouyiClassicReading(liuyao);
  const tamHopCuc = computeTamHopCuc(liuyao.lines);
  const dungThanDynamics = computeDungThanDynamics(liuyao, tamHopCuc);
  const ungKy = synthesizeUngKy(liuyao, tamHopCuc);

  return {
    primaryNameVi: liuyao.primaryHexagram.nameVi,
    primaryHouseVi: `${liuyao.primaryHexagram.houseNameVi} (${liuyao.primaryHexagram.houseElementVi})`,
    transformedNameVi: liuyao.hasMovingLines ? liuyao.transformedHexagram.nameVi : null,
    tuanKhongVi: liuyao.tuanKhongBranches.map((b) => BRANCHES_VI[b]).join(' · '),
    nguyetPhaBranchVi: BRANCHES_VI[liuyao.nguyetPhaBranch] ?? '',
    nhatThanBranchVi: BRANCHES_VI[liuyao.nhatThanBranch] ?? '',
    movingLines: liuyao.movingLines,
    inquiryTimeLabelVi,
    castMethod: liuyao.method,
    dungThan: {
      relativeVi: dta.dungThanRelativeVi,
      elementVi: dta.dungThanElementVi,
      effectiveTargetVi: dta.effectiveTargetVi,
      source: dta.dungThanSource,
      primaryLine: dta.primaryDungThanLine,
      lineNumbers: dta.dungThanLineNumbers,
      isLuongHien: dta.isLuongHien,
    },
    nguyenThan: {
      relativeVi: dta.nguyenThanRelativeVi,
      elementVi: dta.nguyenThanElementVi,
    },
    kyThan: {
      relativeVi: dta.kyThanRelativeVi,
      elementVi: dta.kyThanElementVi,
    },
    cuuThan: {
      relativeVi: dta.cuuThanRelativeVi,
      elementVi: dta.cuuThanElementVi,
    },
    dungThanAnalysis: dta,
    hexagramDiagnostics: liuyao.hexagramDiagnostics,
    tamHopCuc,
    dungThanDynamics,
    ungKy,
    zhouyiClassic,
    linesBottomToTop: liuyao.lines.map((ln) => ({
      lineNumber: ln.lineNumber,
      rawVal: ln.rawValue,
      isYang: ln.isYang,
      isMoving: ln.isMoving,
      isThe: ln.isThe,
      isUng: ln.isUng,
      branchVi: ln.branchVi,
      stemVi: ln.stemVi,
      elementVi: (ln.elementVi as FiveElementVi) || 'Thổ',
      relativeVi: ln.relativeVi,
      sixBeastVi: ln.beastVi,
      seasonStrength: ln.seasonStrength,
      ...(ln.monthStage4Vi ? { monthStage4Vi: ln.monthStage4Vi } : {}),
      ...(ln.dayStage4Vi ? { dayStage4Vi: ln.dayStage4Vi } : {}),
      ...(ln.tuanKhongKind && ln.tuanKhongKind !== 'NONE' ? { tuanKhongKind: ln.tuanKhongKind } : {}),
      ...(ln.nguyetPhaStatus && ln.nguyetPhaStatus !== 'NONE' ? { nguyetPhaStatus: ln.nguyetPhaStatus } : {}),
      ...(ln.isNhatXung ? { isNhatXung: true } : {}),
      ...(ln.isAmDong ? { isAmDong: true } : {}),
      ...(ln.isNhatPha ? { isNhatPha: true } : {}),
      ...(ln.isDongTan ? { isDongTan: true } : {}),
      ...(ln.transformationTags.length > 0 ? { transformationTags: ln.transformationTags } : {}),
      ...(ln.transformedRelativeVi ? { transformedRelativeVi: ln.transformedRelativeVi } : {}),
      ...(ln.transformedBranchVi ? { transformedBranchVi: ln.transformedBranchVi } : {}),
      phucThanVi: phucByLine.get(ln.lineNumber) ?? null,
      ...(phucDetailsByLine.has(ln.lineNumber)
        ? { phucThanDetails: phucDetailsByLine.get(ln.lineNumber)! }
        : {}),
    })),
  };
}

interface SanitizedChip {
  nodeId: string;
  domain?: string | undefined;
  badgeText: string;
  silo: string;
  stratum: number;
  polarity: 'CAT' | 'HUNG' | 'TRUNG';
  claimVi: string;
  actionableAdviceVi?: string | undefined;
  classicalSource: string;
  premisesSummaryVi: string;
  isConflictMember?: boolean | undefined;
  hanziOriginal?: string | undefined;
  hanViet?: string | undefined;
  literalMeaningVi?: string | undefined;
  rarityPct?: number | undefined;
  frequencyBps?: number | undefined;
  classicalStatus?: 'verified' | 'unreachable' | 'disputed' | 'editorial_synthesis' | undefined;
}

function nodeToProvenanceChip(
  node: ProvenanceNode,
  conflictNodeSet: Set<string>,
  kbRuleMap: Map<string, VanmenhRuleIR>,
): SanitizedChip {
  const siloLabel =
    node.silo === 'nam-phai'
      ? 'Nam Phái'
      : node.silo === 'toan-thu'
        ? 'Toàn Thư'
        : node.silo === 'bac-phai-phi-tinh'
          ? 'Bắc Phái Phi Tinh'
          : node.silo === 'bazi'
            ? 'Bát Tự'
            : node.silo === 'liuyao'
              ? 'Lục Hào'
              : 'Giao thoa Tử Vi × Bát Tự';

  const kbRule = kbRuleMap.get(node.nodeId);
  const safeNodeId = sanitizeRuleId(node.nodeId);
  const safeParents = node.parentNodeIds.map(sanitizeRuleId);
  const safeFacts = node.matchedFacts.map(sanitizeText);
  const shortFact = safeFacts[0] ?? `Mã ${safeNodeId}`;

  const baseSource = cleanClassicalSource(sanitizeText(node.classicalSource));
  const cleanedSource = node.silo === 'cross' && kbRule?.classicalStatus === 'editorial_synthesis'
    ? 'Tổng hợp Tử Vi và Bát Tự · ' + baseSource
    : baseSource;

  return {
    nodeId: safeNodeId,
    domain: node.domain,
    badgeText: `${siloLabel} · ${shortFact} · ${cleanedSource}`,
    silo: node.silo,
    stratum: node.stratum,
    polarity: node.polarity,
    claimVi: sanitizeText(node.claimVi),
    ...(node.actionableAdviceVi ? { actionableAdviceVi: sanitizeText(node.actionableAdviceVi) } : {}),
    classicalSource: cleanedSource,
    premisesSummaryVi:
      safeFacts.length > 0
        ? safeFacts.join(' ∧ ')
        : safeParents.length > 0
          ? `Suy dẫn từ nút [${safeParents.join(', ')}]`
          : `Khớp tiên đề ${safeNodeId}`,
    isConflictMember: conflictNodeSet.has(node.nodeId),
    ...(kbRule?.hanziOriginal ? { hanziOriginal: kbRule.hanziOriginal } : {}),
    ...(kbRule?.hanViet ? { hanViet: kbRule.hanViet } : {}),
    ...(kbRule?.literalMeaningVi ? { literalMeaningVi: kbRule.literalMeaningVi } : {}),
    ...(kbRule?.rarityPct !== undefined ? { rarityPct: kbRule.rarityPct } : {}),
    ...(kbRule?.frequencyBps !== undefined ? { frequencyBps: kbRule.frequencyBps } : {}),
    ...(kbRule?.classicalStatus ? { classicalStatus: kbRule.classicalStatus } : {}),
  };
}

function sanitizeConflicts(conflicts: readonly ParaconsistentConflict[]): ParaconsistentConflict[] {
  return conflicts.map((cf) => ({
    ...cf,
    positiveNodeIds: cf.positiveNodeIds.map(sanitizeRuleId),
    negativeNodeIds: cf.negativeNodeIds.map(sanitizeRuleId),
    resolutionHintVi: sanitizeText(cf.resolutionHintVi),
  }));
}

type MappedZiweiSheet = ReturnType<typeof mapZiweiSheet> | ReturnType<typeof buildMaskedZiweiSheet>;
const UNKNOWN_HOUR_STRENGTH_LABEL_VI = 'Chưa xác định (thiếu giờ sinh)';
type BaziBoundaryGuard = {
  isSolarTermDayAmbiguity: boolean;
  termGapMin: number | null;
  isLapXuanDivergent: boolean;
  lunarYearPillarVi: string;
  baziYearPillarVi: string;
  termNameVi: string | undefined;
  nextTermNameVi: string | undefined;
};

type MappedBaziView = Omit<
  ReturnType<typeof mapBaziViewModel>,
  | 'pillars'
  | 'mingGong'
  | 'dayMasterScoreBps'
  | 'strengthClass'
  | 'phuUcDungThan'
  | 'dungThanSynthesis'
  | 'strengthBreakdown'
> & {
  dayMasterScoreBps: number | null;
  strengthClass: ReturnType<typeof mapBaziViewModel>['strengthClass'] | null;
  phuUcDungThan?: ReturnType<typeof mapBaziViewModel>['phuUcDungThan'] | undefined;
  dungThanSynthesis?: ReturnType<typeof mapBaziViewModel>['dungThanSynthesis'] | undefined;
  strengthBreakdown?: ReturnType<typeof mapBaziViewModel>['strengthBreakdown'] | undefined;
  mingGong?: ReturnType<typeof mapBaziViewModel>['mingGong'] | undefined;
  boundaryGuard?: BaziBoundaryGuard | undefined;
  pillars: Array<
    Omit<ReturnType<typeof mapBaziPillar>, 'stemElement' | 'branchElement' | 'trangSinhVi'> & {
      stemElement: FiveElementVi | '—';
      branchElement: FiveElementVi | '—';
      trangSinhVi?: string | undefined;
    }
  >;
};

function isFilteredBundleMedicalOrTatAchNode(
  node: {
    domain?: string | null | undefined;
    silo?: string | null | undefined;
    claimVi?: string | null | undefined;
    actionableAdviceVi?: string | null | undefined;
    classicalSource?: string | null | undefined;
  },
  kbRule?: VanmenhRuleIR,
): boolean {
  const dom = String(node.domain || kbRule?.domain || '');
  const silo = String(node.silo || kbRule?.silo || '');
  if (dom === 'tat_ach' && silo !== 'bazi') return true;
  const claim = node.claimVi || kbRule?.claimVi || '';
  const advice = node.actionableAdviceVi || kbRule?.actionableAdviceVi || '';
  const source = node.classicalSource || kbRule?.classicalSource || '';
  return (
    BUNDLE_ORGAN_DISEASE_CLAIM_RE.test(claim) ||
    BUNDLE_ORGAN_DISEASE_CLAIM_RE.test(advice) ||
    BUNDLE_II11_CITATION_RE.test(source) ||
    BUNDLE_II11_CITATION_RE.test(claim)
  );
}

function buildDomainSections(
  input: ValidatedBirthInput,
  chart: ChartIR,
  activeSheet: MappedZiweiSheet,
  bazi: MappedBaziView,
  liuyao: ReturnType<typeof mapLiuyaoViewModel>,
  report: SolverReportIR,
  kbRuleMap: Map<string, VanmenhRuleIR>,
  isInvariantIntersection = false,
) {
  // Security Judge #2 P1-1: strip all Ziwei/non-Bazi tat_ach nodes, clinical/organ claims,
  // and II.11 / 11.1.* / 11.2.* citations before emitting chips, domainSections, or conflicts.
  const allowedNodes = report.nodes.filter(
    (n) => !isFilteredBundleMedicalOrTatAchNode(n, kbRuleMap.get(n.nodeId)),
  );
  const allowedRawNodeIds = new Set(allowedNodes.map((n) => n.nodeId));
  const filteredConflicts = report.conflicts.flatMap((cf) => {
    const pos = cf.positiveNodeIds.filter((id) => allowedRawNodeIds.has(id));
    const neg = cf.negativeNodeIds.filter((id) => allowedRawNodeIds.has(id));
    if (pos.length === 0 || neg.length === 0) return [];
    if (
      BUNDLE_ORGAN_DISEASE_CLAIM_RE.test(cf.resolutionHintVi) ||
      BUNDLE_II11_CITATION_RE.test(cf.resolutionHintVi)
    ) {
      return [];
    }
    return [{ ...cf, positiveNodeIds: pos, negativeNodeIds: neg }];
  });

  const conflictNodeSet = new Set<string>();
  for (const cf of filteredConflicts) {
    for (const id of cf.positiveNodeIds) conflictNodeSet.add(id);
    for (const id of cf.negativeNodeIds) conflictNodeSet.add(id);
  }

  // Keep mappedChips dual-silo so ScholarlyXRayDrawer & CROSS_SILO conflicts remain intact
  const palaces = activeSheet.palacesByBranch as ReturnType<typeof mapZiweiSheet>['palacesByBranch'];
  const hasPalaces = !isInvariantIntersection && palaces.length === 12;
  const contexts = new Map<string, ReturnType<typeof palaceContext>>();
  const mappedChips = allowedNodes.map(n => {
    const chip = nodeToProvenanceChip(n, conflictNodeSet, kbRuleMap);
    if (n.silo === 'cross' && n.domain === 'tai') {
      const descriptions = n.matchedFacts.flatMap(fact => {
        const parts = fact.split(':');
        if (parts[0] === 'ziwei' && parts[2] === 'star_in_palace' && parts.length === 5)
          return [parts[4] + ' tọa ' + parts[3]];
        if (parts[0] === 'ziwei' && parts[2] === 'star_brightness_in' && parts.length === 6)
          return [parts[4] + ' tại ' + parts[3] + ' ở mức ' + parts[5]];
        if (parts[0] === 'bazi' && parts[1] === 'strength') {
          const labels: Record<string, string> = { THAN_VUONG: 'thân vượng', THAN_NHUOC: 'thân nhược', CAN_BANG: 'cân bằng' };
          return labels[parts[2] ?? ''] ? ['Bát Tự được phân loại ' + labels[parts[2]!]] : [];
        }
        return [];
      });
      const unique = [...new Set(descriptions)];
      return unique.length ? { ...chip, claimVi: chip.claimVi + ' Dấu hiệu ghi nhận gồm ' + unique.join(', ') + '.' } : chip;
    }
    if (!hasPalaces || !/^VM-(CT|ST)-/.test(n.nodeId)) return chip;
    const when = kbRuleMap.get(n.nodeId)?.when;
    const fact = when?.op === 'and' ? when.args[0] : when;
    if (!fact || !('palace' in fact)) return chip;
    const palace = palaces.find(p => p.palaceName === fact.palace ||
      (fact.palace === 'Nô Bộc' && p.palaceName === 'Giao Hữu'));
    if (!palace) return chip;
    const reading = contexts.get(fact.palace) ?? palaceContext(palace,palaces);
    contexts.set(fact.palace,reading);
    const detail = reading.overview ?? 'Điều cần đối chiếu là ' + reading.focus + '.';
    return { ...chip, claimVi: chip.claimVi + ' ' + detail };
  }).filter((chip) => !isFilteredBundleMedicalOrTatAchNode(chip));
  const sanitizedConflicts = sanitizeConflicts(filteredConflicts);

  const activeSilo = input.activeSilo;
  const byDomain = (domains: string[]) => {
    const seen = new Set<string>();
    return mappedChips.filter(chip => {
      if (chip.domain === undefined || !domains.includes(chip.domain)) return false;
      const rawRule = kbRuleMap.get(chip.nodeId.replace(/^KBR-/, 'VM-'));
      const allowedBySilo =
        chip.silo === activeSilo ||
        chip.silo === 'bazi' ||
        (chip.silo === 'cross' &&
          !isPhiTinhForbiddenCross(
            {
              silo: chip.silo,
              claimVi: chip.claimVi,
              classicalSource: chip.classicalSource,
              matchedFacts: [chip.premisesSummaryVi],
            },
            activeSilo,
            rawRule,
          ));
      if (!allowedBySilo) return false;
      if (chip.isConflictMember || chip.classicalStatus !== 'editorial_synthesis') return true;
      const key = JSON.stringify([chip.domain, chip.silo, chip.polarity, chip.classicalSource, chip.claimVi]);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  };

  const conflictsByDomain = (domains: string[]) =>
    sanitizedConflicts.filter((c) => domains.includes(c.domain));

  const menhPalace = hasPalaces ? palaces[activeSheet.menhBranch] : undefined;
  const quanPalace = hasPalaces ? palaces[(activeSheet.menhBranch + 4) % 12] : undefined;
  const taiPalace = hasPalaces ? palaces[(activeSheet.menhBranch + 8) % 12] : undefined;
  const diPalace = hasPalaces ? palaces[(activeSheet.menhBranch + 6) % 12] : undefined;
  const phuThePalace = hasPalaces
    ? (palaces.find((p) => p.palaceName === 'Phu Thê') ?? palaces[0])
    : undefined;

  const borrowedDesc = menhPalace
    ? menhPalace.borrowedMajorStars
        .map((s) => `${s.name}${s.brightness ? ` (${s.brightness})` : ''}`)
        .join(', ')
    : '';
  const tamKhongDesc =
    menhPalace && menhPalace.tamKhongTypes.length > 0
      ? `; hội Không Vong: ${menhPalace.tamKhongTypes.join(', ')}`
      : '';
  const menhMajorDesc = !menhPalace
    ? ''
    : menhPalace.majorStars.length > 0
      ? menhPalace.majorStars
          .map((s) => `${s.name}${s.brightness ? ` (${s.brightness})` : ''}`)
          .join(', ')
      : `Vô Chính Diệu (mượn đối cung ${diPalace?.branchVi ?? '—'}: ${borrowedDesc || '—'}${tamKhongDesc})`;

  const makeBaselineChip = (
    nodeId: string,
    badgeText: string,
    silo: string,
    claimVi: string,
    adviceVi: string,
    source: string,
    premise: string,
  ): SanitizedChip => ({
    nodeId,
    badgeText,
    silo,
    stratum: 1,
    polarity: 'TRUNG',
    claimVi,
    actionableAdviceVi: adviceVi,
    classicalSource: source,
    premisesSummaryVi: premise,
  });

  const makeInvariantPendingChip = (
    nodeId: string,
    titleVi: string,
    claimVi: string,
    adviceVi: string,
    premise: string,
  ): SanitizedChip =>
    makeBaselineChip(
      nodeId,
      `${titleVi} · Phụ thuộc giờ sinh chính xác`,
      activeSheet.silo,
      claimVi,
      adviceVi,
      'Nguyên tắc lọc điểm chung theo ngày sinh',
      `invariantIntersection=true ∧ ${premise}`,
    );

  const sec1Items = byDomain(['menh', 'phuc', 'huynh_de', 'phu_mau']);
  if (!isInvariantIntersection && menhPalace && diPalace && menhPalace.voChinhDieu) {
    const tuanTrietDesc = [
      menhPalace.tuanTrung ? 'Tuần Trung' : '',
      menhPalace.trietLo ? 'Triệt Lộ' : '',
    ]
      .filter(Boolean)
      .join(' & ');
    sec1Items.unshift(
      makeBaselineChip(
        'CORE-MENH-VCD',
        `Mệnh Vô Chính Diệu tại ${menhPalace.branchVi} · Mượn đối cung ${diPalace.branchVi}: ${borrowedDesc || '—'}`,
        activeSheet.silo,
        `Cung Mệnh tại ${menhPalace.stemVi} ${menhPalace.branchVi} thuộc thế Vô Chính Diệu, mượn trực tiếp hệ Chính tinh từ đối cung Thiên Di (${diPalace.branchVi}): [${borrowedDesc || 'Vô Chính Diệu'}]${
          menhPalace.tamKhongTypes.length > 0
            ? `, hội [${menhPalace.tamKhongTypes.join(', ')}] giúp tăng khả năng xoay chuyển linh hoạt`
            : ''
        }${tuanTrietDesc ? ` (${tuanTrietDesc} trấn cung giữ độ ổn định)` : ''}.`,
        'Tận dụng sự linh hoạt của Mệnh Vô Chính Diệu để mượn lực môi trường, quý nhân và trục Thiên Di làm bệ phóng dài hạn.',
        activeSheet.silo === 'bac-phai-phi-tinh'
          ? 'Tử Vi Đẩu Số Toàn Thư · Bắc Phái Phi Tinh Tứ Hóa (Mệnh Vô Chính Diệu)'
          : activeSheet.silo === 'toan-thu'
            ? 'Tử Vi Đẩu Số Toàn Thư · Đẩu Số Cốt Tủy Phú (Mệnh Vô Chính Diệu)'
            : 'Tử Vi Đẩu Số Tân Biên & Đẩu Số Cốt Tủy Phú (Mệnh Vô Chính Diệu)',
        `voChinhDieu=true ∧ borrowed=[${borrowedDesc}] ∧ tamKhong=[${menhPalace.tamKhongTypes.join(',')}]`,
      ),
    );
  } else if (sec1Items.length === 0) {
    sec1Items.push(
      isInvariantIntersection || !menhPalace
        ? makeInvariantPendingChip(
            'INVARIANT-MENH-PENDING',
            'Bản mệnh',
            'Tính cách cốt lõi ở Cung Mệnh thay đổi theo từng khung giờ sinh; bạn có thể quay lại Bước 2 để chọn khung giờ phù hợp nhất nhằm xem chi tiết.',
            'Ưu tiên đối chiếu các nhận định Bát Tự và các chuyên đề có điểm chung bên dưới khi chưa chốt giờ sinh.',
            'menhInvariantCount=0',
          )
        : makeBaselineChip(
            'CORE-MENH-01',
            `Cung Mệnh ${menhPalace.branchVi} · ${menhMajorDesc} · ${activeSheet.cucNameVi}`,
            activeSheet.silo,
            `Mệnh lập tại cung ${menhPalace.stemVi} ${menhPalace.branchVi} (${menhMajorDesc}), bản mệnh ${activeSheet.napAmVi} phối hợp ${activeSheet.cucNameVi}, tạo trục cốt cách nền tảng giữa Mệnh (${menhPalace.branchVi}) và Thân cư tại cung ${activeSheet.palacesByBranch[activeSheet.thanBranch]?.palaceName}.`,
            'Tận dụng nhịp độ ổn định của Cục số để tích lũy chuyên môn dài hạn thay vì phân tán nguồn lực.',
            activeSheet.silo === 'bac-phai-phi-tinh'
              ? 'Tử Vi Đẩu Số Toàn Thư · Bắc Phái Phi Tinh Tứ Hóa'
              : activeSheet.silo === 'toan-thu'
                ? 'Tử Vi Đẩu Số Toàn Thư Q.1'
                : 'Tử Vi Đẩu Số Tân Biên & Toàn Thư Q.1',
            `menhBranch=${menhPalace.branchVi} ∧ cuc=${activeSheet.cucNameVi}`,
          ),
    );
  }

  const sec2Items = byDomain(['quan']);
  if (sec2Items.length === 0) {
    if (isInvariantIntersection || !quanPalace || !menhPalace || !taiPalace) {
      sec2Items.push(
        makeInvariantPendingChip(
          'INVARIANT-QUAN-PENDING',
          'Sự nghiệp',
          'Khía cạnh công việc và Cung Quan Lộc thay đổi đáng kể giữa các khung giờ sinh còn lại; hãy chọn khung giờ sát nhất ở Bước 2 để xem chi tiết.',
          'Bạn có thể quay lại Bước 2 để chọn một khung giờ gần nhất với trải nghiệm nghề nghiệp của bản thân.',
          'quanInvariantCount=0',
        ),
      );
    } else {
      const quanStars =
        quanPalace.majorStars.map((s) => `${s.name}${s.brightness ? ` (${s.brightness})` : ''}`).join(', ') ||
        'Vô Chính Diệu';
      sec2Items.push(
        makeBaselineChip(
          'CORE-QUAN-01',
          `Cung Quan Lộc ${quanPalace.branchVi} · ${quanStars} · Tam Phương Hội Chiếu`,
          activeSheet.silo,
          `Cung Quan Lộc tọa tại ${quanPalace.stemVi} ${quanPalace.branchVi} với tổ hợp [${quanStars}], tam hợp cùng Mệnh (${menhPalace.branchVi}) và Tài Bạch (${taiPalace.branchVi}) định hình phong cách gây dựng sự nghiệp thực chất.`,
          'Xây dựng hệ thống năng lực có chiều sâu chuyên môn và quy trình rõ ràng.',
          activeSheet.silo === 'bac-phai-phi-tinh'
            ? 'Tử Vi Đẩu Số Toàn Thư · Bắc Phái Phi Tinh (Quan Lộc)'
            : activeSheet.silo === 'toan-thu'
              ? 'Tử Vi Đẩu Số Toàn Thư Q.2 · Quan Lộc'
              : 'Tử Vi Nghiệm Lý & Đẩu Số Toàn Thư',
          `quanPalace=${quanPalace.branchVi} ∧ stars=[${quanStars}]`,
        ),
      );
    }
  }

  const sec3Items = byDomain(['tai', 'dien']);
  if (sec3Items.length === 0) {
    if (isInvariantIntersection || !taiPalace) {
      sec3Items.push(
        makeInvariantPendingChip(
          'INVARIANT-TAI-PENDING',
          'Tài chính & Nhà cửa',
          'Khía cạnh tài chính và điền sản phụ thuộc nhiều vào vị trí Cung Tài Bạch theo giờ sinh; hãy chọn khung giờ phù hợp ở Bước 2 để xem chi tiết.',
          'Giữ nguyên tắc cân đối dòng tiền dự phòng trước khi chốt được khung giờ sinh chính xác.',
          'taiInvariantCount=0',
        ),
      );
    } else {
      const taiStars =
        taiPalace.majorStars.map((s) => `${s.name}${s.brightness ? ` (${s.brightness})` : ''}`).join(', ') ||
        'Vô Chính Diệu';
      sec3Items.push(
        makeBaselineChip(
          'CORE-TAI-01',
          `Cung Tài Bạch ${taiPalace.branchVi} · ${taiStars} · Điền Sản`,
          activeSheet.silo,
          `Trục Tài Bạch tại ${taiPalace.stemVi} ${taiPalace.branchVi} (${taiStars}) cho thấy dòng tiền gắn chặt với giá trị chuyên môn thực tế và khả năng chuyển hóa tích lũy sang tài sản hữu hình ở cung Điền Trạch.`,
          'Ưu tiên giữ sẵn một khoản tiền mặt phòng thân song song với phần để dành lâu dài.',
          'Tử Vi Đẩu Số Toàn Thư Q.2',
          `taiPalace=${taiPalace.branchVi} ∧ stars=[${taiStars}]`,
        ),
      );
    }
  }

  const sec4Items = byDomain(['phu_the', 'tu_tuc']);
  if (sec4Items.length === 0) {
    if (isInvariantIntersection || !phuThePalace) {
      sec4Items.push(
        makeInvariantPendingChip(
          'INVARIANT-PHUTHE-PENDING',
          'Tình cảm & Gia đình',
          'Khía cạnh hôn nhân và Cung Phu Thê phụ thuộc nhiều vào giờ sinh chính xác; hãy chọn khung giờ phù hợp nhất ở Bước 2 để xem chi tiết.',
          'Bạn có thể quay lại Bước 2 để chọn trực tiếp một khung giờ đại diện nếu muốn đối chiếu thêm.',
          'phutheInvariantCount=0',
        ),
      );
    } else {
      const ptStars =
        phuThePalace.majorStars.map((s) => `${s.name}${s.brightness ? ` (${s.brightness})` : ''}`).join(', ') ||
        'Vô Chính Diệu';
      sec4Items.push(
        makeBaselineChip(
          'CORE-PHUTHE-01',
          `Cung Phu Thê ${phuThePalace.branchVi} · ${ptStars} · Gia Đạo`,
          activeSheet.silo,
          `Cung Phu Thê an tại ${phuThePalace.stemVi} ${phuThePalace.branchVi} (${ptStars}), đối chiếu trực tiếp với cung Quan Lộc, phản ánh sự cân bằng giữa trách nhiệm sự nghiệp và sự thấu hiểu đồng hành trong đời sống hôn nhân.`,
          'Đề cao đối thoại thẳng thắn, tôn trọng không gian phát triển riêng của người đồng hành.',
          activeSheet.silo === 'bac-phai-phi-tinh'
            ? 'Tử Vi Đẩu Số Toàn Thư · Bắc Phái Phi Tinh (Phu Thê)'
            : activeSheet.silo === 'toan-thu'
              ? 'Tử Vi Đẩu Số Toàn Thư Q.2 · Tam Thê Thiếp'
              : 'Tử Vi Đẩu Số Tân Biên',
          `phuThePalace=${phuThePalace.branchVi} ∧ stars=[${ptStars}]`,
        ),
      );
    }
  }

  const sec5Items = [
    isInvariantIntersection
      ? makeBaselineChip(
          'CORE-BAZI-DIEUHAU',
          `Bát Tự · Nhật Chủ ${bazi.dayMasterStemVi} (${bazi.strengthLabelVi}) · Cùng Thông Bảo Giám`,
          'bazi',
          `Nhật Chủ ${bazi.dayMasterStemVi} (${bazi.dayMasterElement}) đang ở chế độ bảo toàn 3 trụ (chưa đủ dữ kiện trụ Giờ để xác định cường độ Nhật Chủ hay Dụng Thần Phù Ức). Theo phép Điều Hậu: ${bazi.dieuHauSummaryVi}`,
          `${bazi.climateAuditNoteVi || 'Điều tiết nhịp sinh hoạt, giấc ngủ và môi trường làm việc hài hòa với khí hậu thực địa.'}`,
          'Cùng Thông Bảo Giám',
          `dayMaster=${bazi.dayMasterStemVi} ∧ hourKnown=false ∧ month=${bazi.pillars[1]!.branchVi}`,
        )
      : makeBaselineChip(
          'CORE-BAZI-DIEUHAU',
          `Bát Tự · Nhật Chủ ${bazi.dayMasterStemVi} (${bazi.strengthLabelVi}) · Cùng Thông Bảo Giám`,
          'bazi',
          `Nhật Chủ ${bazi.dayMasterStemVi} (${bazi.dayMasterElement}) đạt tỷ trọng nâng đỡ ${((bazi.dayMasterScoreBps ?? 0) / 100).toFixed(1)}% (${bazi.strengthLabelVi}). Theo phép Điều Hậu: ${bazi.dieuHauSummaryVi}`,
          `${bazi.climateAuditNoteVi || 'Điều tiết nhịp sinh hoạt, giấc ngủ và môi trường làm việc hài hòa với khí hậu thực địa.'}`,
          'Cùng Thông Bảo Giám & Uyên Hải Tử Bình',
          `dayMaster=${bazi.dayMasterStemVi} ∧ scoreBps=${bazi.dayMasterScoreBps ?? 0} ∧ month=${bazi.pillars[1]!.branchVi}`,
        ),
    // Security H1 cultural-only boundary: filter out Ziwei/non-Bazi tat_ach organ/pathology rules,
    // keeping only Bazi dieuHau / lifestyle wellness balance chips (matches palaceEvidence.ts & expertSynthesis.ts).
    ...byDomain(['tat_ach']).filter((chip) => chip.silo === 'bazi'),
  ];

  const mig = chart.temporal.migration;
  const migChip =
    isInvariantIntersection || !diPalace
      ? makeInvariantPendingChip(
          'INVARIANT-THIENDI-PENDING',
          'Đi xa & Thiên Di',
          mig && mig.isSignificantMigration
            ? `Khoảng cách lập nghiệp xa nơi sinh khoảng ${(mig.distanceMeters / 1000).toFixed(0)} km (từ ${chart.temporal.location.canonicalName} đến ${input.currentLocation}). Cung Thiên Di và phương vị kích hoạt cụ thể phụ thuộc vào giờ sinh chính xác; hãy chọn khung giờ sát nhất ở Bước 2 để xem chi tiết.`
            : 'Vị trí Cung Thiên Di và hướng ngoại giao lập nghiệp thay đổi theo khung giờ sinh; hãy chọn khung giờ sát nhất ở Bước 2 để đối chiếu chi tiết.',
          'Bạn có thể quay lại Bước 2 để đối chiếu thêm các mốc trải nghiệm và chốt khung giờ sinh phù hợp nhất.',
          'thienDiInvariantCount=0',
        )
      : mig && mig.isSignificantMigration
        ? makeBaselineChip(
            'CORE-GEO-VINCENTY',
            `Đi xa lập nghiệp · ${(mig.distanceMeters / 1000).toFixed(0)} km · Hướng Cung ${mig.palaceBranchVi}`,
            'cross',
            `Việc chuyển từ ${chart.temporal.location.canonicalName} đến ${input.currentLocation} (khoảng ${(mig.distanceMeters / 1000).toFixed(0)} km) được đối chiếu với cung ${activeSheet.palacesByBranch[mig.palaceBranch]?.palaceName} (${mig.palaceBranchVi}).`,
            'Tận dụng mạng lưới giao thương và môi trường mở tại nơi ở mới để mở rộng cơ hội phát triển.',
            'Tử Vi Đẩu Số · Cung Thiên Di & Hướng Di Chuyển',
            `distance=${Math.round(mig.distanceMeters)}m ∧ azimuth=${mig.forwardAzimuthDeg.toFixed(2)}° -> branch=${mig.palaceBranchVi}`,
          )
        : makeBaselineChip(
            'CORE-GEO-LOCAL',
            `Cung Thiên Di ${diPalace.branchVi} · Lập nghiệp Bản Quán`,
            activeSheet.silo,
            `Hiện lập nghiệp trong phạm vi bản quán (hoặc chưa khai báo dịch chuyển ≥ 30 km). Cung Thiên Di tại ${diPalace.stemVi} ${diPalace.branchVi} đóng vai trò đối trọng ngoại giao và cơ hội hợp tác từ xa.`,
            'Nếu bạn đang sống xa quê (trên 30 km), có thể nhập nơi ở hiện tại ở Bước 1 (Tùy chọn nâng cao) để xem thêm gợi ý.',
            'Tử Vi Đẩu Số Toàn Thư · Thiên Di Luận',
            `thienDiBranch=${diPalace.branchVi}`,
          );
  const sec6Items = [migChip, ...byDomain(['thien_di', 'no_boc'])];

  const activeZion =
    input.activeSilo === 'bac-phai-phi-tinh' && chart.ziweiBacPhaiPhiTinh
      ? chart.ziweiBacPhaiPhiTinh
      : input.activeSilo === 'toan-thu'
        ? chart.ziweiToanThu
        : chart.ziweiNamPhai;
  const ln = activeZion.luuNien;
  const luuNienBranch = ln ? ln.luuNienPalaceBranch : floorMod(input.targetYear - 4, 12);
  const luuNienPalace = hasPalaces ? activeSheet.palacesByBranch[luuNienBranch] : undefined;
  const daiHanBranch = ln?.activeDaiHanPalaceBranch ?? activeSheet.menhBranch;
  const daiHanPalace = hasPalaces ? activeSheet.palacesByBranch[daiHanBranch] : undefined;
  const nominalAgeVi =
    activeSheet.luuNienSummary?.nominalAge ??
    ln?.nominalAge ??
    Math.max(1, input.targetYear - (chart.temporal.lunarActive.lunarYear || input.year) + 1);

  const sec7Items: SanitizedChip[] = [
    isInvariantIntersection || !luuNienPalace || !daiHanPalace
      ? makeInvariantPendingChip(
          `INVARIANT-LUUNIEN-${input.targetYear}`,
          `Vận năm ${input.targetYear}`,
          `Năm ${input.targetYear} (${nominalAgeVi} tuổi Âm), vai trò cung Lưu Niên và Đại Hạn hiện hành phụ thuộc vào giờ sinh chính xác; hãy chốt khung giờ sinh ở Bước 2 để xem điểm rơi chi tiết từng tháng.`,
          'Giữ nhịp kế hoạch thận trọng theo mùa trong năm và tham khảo thêm quẻ Chu Dịch bên dưới khi cần quyết định tức thời.',
          `targetYear=${input.targetYear} ∧ luuNienInvariant=pending`,
        )
      : makeBaselineChip(
          `CORE-LUUNIEN-${input.targetYear}`,
          `Lưu Niên ${input.targetYear} · Cung ${luuNienPalace.palaceName} (${luuNienPalace.branchVi}) · ĐH ${daiHanPalace.daiHanStartAge}–${daiHanPalace.daiHanEndAge}`,
          activeSheet.silo,
          `Trong năm ${input.targetYear} (${nominalAgeVi} tuổi Âm), Lưu Niên Thái Tuế nhập cung ${luuNienPalace.palaceName} (${luuNienPalace.stemVi} ${luuNienPalace.branchVi}), giao hội cùng Đại Hạn hiện hành tại cung ${daiHanPalace.palaceName} (${daiHanPalace.daiHanStartAge}–${daiHanPalace.daiHanEndAge} tuổi). Trọng tâm năm xoay quanh trục ${luuNienPalace.palaceName} và tam hợp chiếu.`,
          `Chủ động rà soát kế hoạch tài chính, công việc theo nhịp Lưu Niên ${input.targetYear}–${input.targetYear + 1} để đón điểm rơi thuận lợi.`,
          activeSheet.silo === 'bac-phai-phi-tinh'
            ? 'Bắc Phái Phi Tinh Tứ Hóa · Lưu Niên & Đại Hạn Pháp'
            : activeSheet.silo === 'toan-thu'
              ? 'Tử Vi Đẩu Số Toàn Thư · Lưu Niên & Đại Hạn Pháp'
              : 'Tử Vi Nghiệm Lý · Lưu Niên & Đại Hạn Pháp',
          `targetYear=${input.targetYear} ∧ luuNienBranch=${luuNienPalace.branchVi} ∧ daiHan=${daiHanPalace.palaceName}`,
        ),
    makeBaselineChip(
      'CORE-LIUYAO-SYNC',
      `Chu Dịch · Quẻ ${liuyao.primaryNameVi}${liuyao.transformedNameVi ? ` → ${liuyao.transformedNameVi}` : ''} · Tăng San Bốc Dịch`,
      'liuyao',
      `${liuyao.inquiryTimeLabelVi} (tách biệt giờ sinh) đắc quẻ ${liuyao.primaryNameVi} thuộc ${liuyao.primaryHouseVi}${
        liuyao.transformedNameVi
          ? `, động hào [${liuyao.movingLines.join(', ')}] biến sang quẻ ${liuyao.transformedNameVi}`
          : ' (sáu hào tĩnh tại, lấy hào Thế và Nhật Nguyệt làm chuẩn)'
      }; Tuần không tại [${liuyao.tuanKhongVi}], Nguyệt phá tại ${liuyao.nguyetPhaBranchVi}.`,
      'Quan sát thời điểm xuất không / thực không của hào Dụng Thần để chọn nhịp hành động.',
      'Tăng San Bốc Dịch & Mai Hoa Dịch Số',
      `hexagram=${liuyao.primaryNameVi} ∧ moving=[${liuyao.movingLines.join(',')}]`,
    ),
  ];

  const sections = [
    {
      id: 'menh-cuc',
      eyebrowVi: 'CHUYÊN ĐỀ 01 · TỔNG QUAN BẢN MỆNH',
      titleVi: 'Tính Cách Cốt Lõi & Đời Sống Tinh Thần',
      leadSummaryVi: 'Những nét tính cách nền tảng và chỗ dựa tinh thần của bạn.',
      items: sec1Items,
      conflicts: conflictsByDomain(['menh', 'phuc', 'huynh_de', 'phu_mau']),
    },
    {
      id: 'quan-loc',
      eyebrowVi: 'CHUYÊN ĐỀ 02 · CÔNG VIỆC & SỰ NGHIỆP',
      titleVi: 'Sự Nghiệp, Vị Thế & Phong Cách Làm Việc',
      leadSummaryVi: 'Xu hướng phát triển nghề nghiệp và cách làm việc phù hợp nhất với bạn.',
      items: sec2Items,
      conflicts: conflictsByDomain(['quan']),
    },
    {
      id: 'tai-dien',
      eyebrowVi: 'CHUYÊN ĐỀ 03 · TÀI CHÍNH & NHÀ CỬA',
      titleVi: 'Tiền Bạc, Thu Nhập & Tích Lũy Tài Sản',
      leadSummaryVi: 'Cách tạo thu nhập bền vững và quản lý tài sản dài hạn.',
      items: sec3Items,
      conflicts: conflictsByDomain(['tai', 'dien']),
    },
    {
      id: 'phu-the',
      eyebrowVi: 'CHUYÊN ĐỀ 04 · TÌNH CẢM & GIA ĐÌNH',
      titleVi: 'Tình Duyên, Hôn Nhân & Hòa Khí Gia Đình',
      leadSummaryVi: 'Cách gắn kết với người bạn đời và giữ gìn hạnh phúc gia đình.',
      items: sec4Items,
      conflicts: conflictsByDomain(['phu_the', 'tu_tuc']),
    },
    {
      id: 'co-dia-dieu-hau',
      eyebrowVi: 'CHUYÊN ĐỀ 05 · SỨC KHỎE & CÂN BẰNG',
      titleVi: 'Thể Trạng Sức Khỏe & Cân Bằng Ngũ Hành',
      leadSummaryVi: 'Lưu ý về sức khỏe và nhịp sinh hoạt phù hợp theo thể trạng của bạn.',
      items: sec5Items,
      conflicts: conflictsByDomain(['tat_ach']),
    },
    {
      id: 'phuong-vi-di-cu',
      eyebrowVi: 'CHUYÊN ĐỀ 06 · ĐI XA & GIAO TIẾP BÊN NGOÀI',
      titleVi: 'Đi Xa Lập Nghiệp & Quan Hệ Bên Ngoài (Cung Thiên Di)',
      leadSummaryVi: 'Gợi ý hướng phát triển khi đi xa, chuyển nơi ở hoặc hợp tác bên ngoài.',
      items: sec6Items,
      conflicts: conflictsByDomain(['thien_di', 'no_boc']),
    },
    {
      id: 'van-han-luu-nien',
      eyebrowVi: `CHUYÊN ĐỀ 07 · VẬN TRÌNH NĂM ${input.targetYear}`,
      titleVi: `Tổng Quan Vận Trình & Điểm Rơi Năm ${input.targetYear}`,
      leadSummaryVi: `Những điểm đáng chú ý trong năm ${input.targetYear} và gợi ý hành động thực tế.`,
      items: sec7Items,
      conflicts: [],
    },
  ];

  const allChips = [...mappedChips];
  if (allChips.length === 0) {
    for (const s of sections) {
      allChips.push(...s.items);
    }
  }

  return { sections, allChips, sanitizedConflicts };
}

const SILO_DOMAIN_TO_PALACE_VI: Readonly<Record<string, string>> = {
  menh: 'Mệnh',
  phuc: 'Phúc Đức',
  quan: 'Quan Lộc',
  tai: 'Tài Bạch',
  dien: 'Điền Trạch',
  phu_the: 'Phu Thê',
  thien_di: 'Thiên Di',
  phu_mau: 'Phụ Mẫu',
  huynh_de: 'Huynh Đệ',
  tu_tuc: 'Tử Tức',
  no_boc: 'Nô Bộc',
};

const BARE_PALACE_LABELS = new Set(Object.values(SILO_DOMAIN_TO_PALACE_VI));

function sanitizeSiloRuleText(raw: string, silo: 'toan-thu' | 'bac-phai-phi-tinh'): string {
  let out = sanitizeText(raw)
    .replace(/^\s*\[[^\]]+\]\s*/g, '')
    .replace(/\b[a-z0-9_-]+\.md:\d+\b/gi, '')
    .replace(/\s*\(\s*zh_[^)]*\)/gi, '')
    .replace(/\s*·\s*zh_[^\s)]+/gi, '')
    .replace(/\bL\d{3,6}\b/g, '')
    .replace(/\bdòng\s+\d+\b/gi, '')
    .replace(/phẫu thuật/gi, 'vận hành thực chiến')
    .replace(/\(\s*\)/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
  if (silo === 'bac-phai-phi-tinh') {
    out = out.replace(/Toàn Thư/gi, 'Bắc Phái');
  }
  return out;
}

function cleanSiloClassicalSourceVi(rawSource: string, silo: 'toan-thu' | 'bac-phai-phi-tinh'): string {
  if (silo === 'bac-phai-phi-tinh') {
    return 'Bắc Phái Phi Tinh Tứ Hóa';
  }
  const cleaned = cleanClassicalSource(sanitizeText(rawSource));
  if (/卷一/.test(cleaned)) return 'Tử Vi Đẩu Số Toàn Thư · Quyển 1';
  if (/卷二/.test(cleaned)) return 'Tử Vi Đẩu Số Toàn Thư · Quyển 2';
  if (/卷三/.test(cleaned)) return 'Tử Vi Đẩu Số Toàn Thư · Quyển 3';
  if (/卷四/.test(cleaned)) return 'Tử Vi Đẩu Số Toàn Thư · Quyển 4';
  return 'Tử Vi Đẩu Số Toàn Thư';
}

function extractSiloTerm(
  rawClaimVi: string,
  matchedFacts: readonly string[],
  palace: string,
  silo: 'toan-thu' | 'bac-phai-phi-tinh',
): string {
  const bracketMatch = /^\s*\[([^\]]+)\]/.exec(rawClaimVi);
  const bracket = bracketMatch?.[1] ?? '';
  const parts = bracket.split('·').map((s) => s.trim()).filter(Boolean);
  const tail = parts.length > 1 ? parts[parts.length - 1]! : '';

  if (silo === 'bac-phai-phi-tinh' && tail) {
    return tail;
  }
  if (tail && !BARE_PALACE_LABELS.has(tail)) {
    return tail;
  }

  const stars: string[] = [];
  for (const fact of matchedFacts) {
    const segs = fact.split(':');
    if (segs[0] === 'ziwei' && (segs[2] === 'star_in_palace' || segs[2] === 'star_brightness_in') && segs[4]) {
      if (!stars.includes(segs[4])) stars.push(segs[4]);
    } else if (segs[0] === 'ziwei' && segs[2] === 'sihua_in_palace' && segs[4]) {
      if (!stars.includes(segs[4])) stars.push(segs[4]);
    }
  }
  if (stars.length > 0) {
    return stars.slice(0, 2).join(' – ');
  }
  return palace;
}

function extractServerSiloMatchedRules(
  silo: 'nam-phai' | 'toan-thu' | 'bac-phai-phi-tinh',
  solverReport: SolverReportIR,
  kbRuleMap: Map<string, VanmenhRuleIR>,
  activeSheet: MappedZiweiSheet,
): readonly SiloMatchedRuleInput[] {
  const branchByPalace = new Map<string, string>();
  for (const p of activeSheet.palacesByBranch) {
    branchByPalace.set(p.palaceName, p.branchVi);
  }

  const out: SiloMatchedRuleInput[] = [];
  const seen = new Set<string>();

  for (const node of solverReport.nodes) {
    if (node.silo !== silo) continue;
    const kbRule = kbRuleMap.get(node.nodeId) as (VanmenhRuleIR & { subTradition?: string }) | undefined;
    if (isFilteredBundleMedicalOrTatAchNode(node, kbRule)) continue;

    const isZhongzhouRule =
      node.nodeId.startsWith('VM-ZZ60-') || kbRule?.subTradition === 'zhongzhou-tam-hop';

    if (silo === 'nam-phai' && !isZhongzhouRule) continue;
    if (silo === 'toan-thu' && kbRule?.classicalStatus !== 'verified') continue;

    const ruleId = sanitizeRuleId(node.nodeId);
    if (seen.has(ruleId)) continue;
    if (silo === 'toan-thu' && !/^KBR-(?:TT|TH)-/.test(ruleId)) continue;
    if (silo === 'bac-phai-phi-tinh' && !/^KBR-BP-/.test(ruleId)) continue;
    if (silo === 'nam-phai' && !/^KBR-ZZ60-/.test(ruleId) && !isZhongzhouRule) continue;
    seen.add(ruleId);

    const palace = SILO_DOMAIN_TO_PALACE_VI[node.domain] ?? 'Mệnh';
    const branchVi = branchByPalace.get(palace);
    const term =
      silo === 'nam-phai'
        ? extractSiloTerm(node.claimVi, node.matchedFacts, palace, 'toan-thu')
        : extractSiloTerm(node.claimVi, node.matchedFacts, palace, silo);
    const claimVi =
      silo === 'nam-phai'
        ? sanitizeText(node.claimVi).replace(/^\s*\[[^\]]+\]\s*/g, '').trim()
        : sanitizeSiloRuleText(node.claimVi, silo);
    if (!claimVi) continue;

    const actionableAdviceVi = node.actionableAdviceVi
      ? silo === 'nam-phai'
        ? sanitizeText(node.actionableAdviceVi).trim()
        : sanitizeSiloRuleText(node.actionableAdviceVi, silo)
      : undefined;
    const classicalSourceVi =
      silo === 'nam-phai'
        ? 'Trung Châu Phái · Vương Đình Chi (60 Tinh Hệ)'
        : cleanSiloClassicalSourceVi(node.classicalSource, silo);
    const section =
      silo === 'nam-phai'
        ? 'Trung Châu · 60 Tinh Hệ'
        : silo === 'toan-thu'
          ? ruleId.startsWith('KBR-TH-')
            ? 'Toàn Thư · Tứ Hóa'
            : `Toàn Thư · ${palace}`
          : `Phi Tinh · ${palace}`;
    const placementVi =
      silo === 'nam-phai'
        ? `Cung ${palace}${branchVi ? ` (${branchVi})` : ''}: ${term} theo 60 Tinh Hệ Trung Châu.`
        : silo === 'toan-thu'
          ? `Cung ${palace}${branchVi ? ` (${branchVi})` : ''}: ${term} theo hệ Toàn Thư.`
          : `Trục ${palace}${branchVi ? ` (${branchVi})` : ''}: ${term}.`;
    const flipConditionVi =
      silo === 'nam-phai'
        ? `Đổi sắc thái khi Kiến Cát hoặc Kiến Sát, gia hội Tứ Hóa tại ${palace}.`
        : silo === 'toan-thu'
          ? `Đổi sắc thái khi độ sáng miếu–hãm đổi vị trí, gặp Tuần–Triệt hoặc sát tinh hội chiếu tại ${palace}.`
          : `Đổi chiều khi gặp Tự Hóa hoặc đại vận xung trục ${palace}.`;

    out.push({
      ruleId,
      silo,
      domain: node.domain,
      polarity: node.polarity,
      stratum: node.stratum,
      palace,
      section,
      term,
      claimVi,
      ...(actionableAdviceVi ? { actionableAdviceVi } : {}),
      classicalSourceVi,
      placementVi,
      flipConditionVi,
    });
  }

  return out;
}

export function buildSolverSafeInvariantBazi(invariantBazi: BaziChartIR): BaziChartIR {
  // Rust WASM sovana-solver@0.7.0 requires unsigned indices (>= 0) and valid serde shapes;
  // strip hour-dependent strength & Phù Ức Dụng Thần fields so known-hour values never leak
  // into downstream solver or invariant rule evaluation.
  return {
    ...invariantBazi,
    dayMasterScoreBps: 0,
    strengthClass: 'CAN_BANG',
    phuUcDungThan: {
      method: 'CAN_BANG_DIEU_TIET',
      dungThanElementVi: '',
      hyThanElementVi: '',
      kyThanElementsVi: [],
      thieuHanhElementsVi: [],
      summaryVi: '',
    },
    dungThanSynthesis: {
      priorityMode: 'DIEU_HAU_PRIMARY',
      dungThanElementVi: '',
      hyThanElementVi: '',
      nhanThanElementVi: '',
      kyThanElementsVi: [],
      dieuHauPrimaryStemsVi: [...invariantBazi.dieuHau.primaryGodStemsVi],
      thongQuanElementVi: null,
      specialPattern: 'NONE',
      benhDuocSummaryVi: '',
    },
    strengthBreakdown: {
      dacLenh: false,
      monthPhaseVi: '',
      dacDia: false,
      rootedPositions: [],
      dacTro: false,
      supportScoreBps: 0,
      tietHaoKhacScoreBps: 0,
      interactionAdjustmentBps: 0,
      effectiveDayMasterScoreBps: 0,
      effectiveStrengthClass: 'CAN_BANG',
      specialPattern: 'NONE',
      specialPatternLabelVi: '',
    },
    hourPillar: {
      ...invariantBazi.hourPillar,
      pillar: {
        ...invariantBazi.hourPillar.pillar,
        stemIndex: Math.max(0, invariantBazi.hourPillar.pillar.stemIndex),
        branchIndex: Math.max(0, invariantBazi.hourPillar.pillar.branchIndex),
      },
      tuanKhongBranches: [
        Math.max(0, invariantBazi.hourPillar.tuanKhongBranches[0]),
        Math.max(0, invariantBazi.hourPillar.tuanKhongBranches[1]),
      ],
    },
  };
}

function conditionUsesHourDependentBaziStrength(cond: ConditionAST | undefined): boolean {
  if (!cond) return false;
  if (
    cond.op === 'bazi_strength_is' ||
    cond.op === 'bazi_dung_than_is' ||
    cond.op === 'bazi_special_pattern_is'
  ) {
    return true;
  }
  if (cond.op === 'and' || cond.op === 'or') {
    return cond.args.some((arg) => conditionUsesHourDependentBaziStrength(arg));
  }
  if (cond.op === 'not') {
    return conditionUsesHourDependentBaziStrength(cond.arg);
  }
  return false;
}

function stripHourDependentBaziStrengthFromReport(
  report: SolverReportIR,
  kbRuleMap: Map<string, VanmenhRuleIR>,
): SolverReportIR {
  const blockedIds = new Set<string>();
  for (const node of report.nodes) {
    const rule = kbRuleMap.get(node.nodeId);
    const hasStrengthFact = node.matchedFacts.some(
      (f) =>
        f.startsWith('bazi:strength:') ||
        f.startsWith('bazi:dung_than:') ||
        f.startsWith('bazi:special_pattern:'),
    );
    if (hasStrengthFact || conditionUsesHourDependentBaziStrength(rule?.when)) {
      blockedIds.add(node.nodeId);
    }
  }
  // Propagate removal to any derived nodes whose parent was stripped.
  let changed = true;
  while (changed) {
    changed = false;
    for (const node of report.nodes) {
      if (blockedIds.has(node.nodeId)) continue;
      if (node.parentNodeIds.some((pid) => blockedIds.has(pid))) {
        blockedIds.add(node.nodeId);
        changed = true;
      }
    }
  }
  if (blockedIds.size === 0) return report;
  const nodes = report.nodes.filter((n) => !blockedIds.has(n.nodeId));
  const keptIdSet = new Set(nodes.map((n) => n.nodeId));
  const conflicts = report.conflicts
    .map((cf) => ({
      ...cf,
      positiveNodeIds: cf.positiveNodeIds.filter((id) => keptIdSet.has(id)),
      negativeNodeIds: cf.negativeNodeIds.filter((id) => keptIdSet.has(id)),
    }))
    .filter((cf) => cf.positiveNodeIds.length > 0 && cf.negativeNodeIds.length > 0);
  return {
    ...report,
    nodes,
    conflicts,
  };
}

export function computeServerChartBundle(
  req: ValidatedChartBundleRequest,
):
  | { ok: true; bundle: Record<string, unknown>; siloMatchedRules?: readonly SiloMatchedRuleInput[] }
  | { ok: false; message: string } {
  const input = req.birthInput;
  const resolved = resolveReadingHour(req);
  if (!resolved.ok) return resolved;
  const {
    canonicalInput, baseInput, baseTemporal, effectiveBranch, effectiveTemporal,
    rectState, cachedCandidateCharts, isInvariant: isInvariantIntersection,
  } = resolved;
  const civilBranch = branchFromCivilClock(canonicalInput.hour, canonicalInput.minute);
  const chart = compileChartIR({
    temporal: effectiveTemporal,
    gender: input.gender,
    targetYear: input.targetYear,
    ...(input.activeSilo === 'bac-phai-phi-tinh' ? { includeBacPhaiPhiTinh: true } : {}),
  });

  const inquiryLoc = input.currentLocation.trim() || input.birthLocation.trim() || 'Hà Nội';
  let inquiry: ReturnType<typeof castDivinationAtInstant>;
  try {
    inquiry = castDivinationAtInstant({
      nowMs: req.inquiryNowMs,
      location: inquiryLoc,
      ...(req.customCoinLines ? { lines: req.customCoinLines } : {}),
      ...(req.focusRelative ? { focusRelative: req.focusRelative } : {}),
    });
  } catch {
    try {
      inquiry = castDivinationAtInstant({
        nowMs: req.inquiryNowMs,
        location: baseInput.location,
        ...(req.customCoinLines ? { lines: req.customCoinLines } : {}),
        ...(req.focusRelative ? { focusRelative: req.focusRelative } : {}),
      });
    } catch {
      inquiry = castDivinationAtInstant({
        nowMs: req.inquiryNowMs,
        location: 'Hà Nội',
        ...(req.customCoinLines ? { lines: req.customCoinLines } : {}),
        ...(req.focusRelative ? { focusRelative: req.focusRelative } : {}),
      });
    }
  }
  const liuyaoIr: LiuyaoChartIR = inquiry.liuyao;
  const invariantBazi = isInvariantIntersection ? projectInvariantThreePillarBazi(chart.bazi) : null;
  const solverSafeInvariantBazi: BaziChartIR | null = invariantBazi
    ? buildSolverSafeInvariantBazi(invariantBazi)
    : null;
  const evalChart: ChartIR = {
    ...chart,
    ...(solverSafeInvariantBazi ? { bazi: solverSafeInvariantBazi } : {}),
    liuyao: liuyaoIr,
  };

  const rules = getKbRules();
  const kbRuleMap = getKbRuleMap();
  const questionBank = getRectificationQuestions();

  let solverReport: SolverReportIR;
  if (isInvariantIntersection) {
    let intersectedReport: SolverReportIR | null = null;
    if (rectState && rectState.status === 'INVARIANT_INTERSECTION') {
      const surviving = [...rectState.candidates]
        .filter((c) => c.probMicro >= 50_000)
        .sort((a, b) => a.shichenBranch - b.shichenBranch);
      if (surviving.length >= 2) {
        const chartByBranch = new Map<number, ChartIR>(
          (cachedCandidateCharts ?? []).map((c) => [c.temporal.trueSolarTime.shichenBranch, c]),
        );
        const candidateReports = surviving.map((cand) => {
          const cached = chartByBranch.get(cand.shichenBranch);
          const candChart =
            cached ??
            compileChartIR({
              temporal: adjustTemporalToTargetShichen(baseInput, baseTemporal, cand.shichenBranch),
              gender: input.gender,
              targetYear: input.targetYear,
            });
          return {
            shichenBranch: cand.shichenBranch,
            probMicro: cand.probMicro,
            report: evaluateChartRules(
              { ...candChart, bazi: solverSafeInvariantBazi!, liuyao: liuyaoIr },
              { careerCategory: input.careerCategory },
            ),
          };
        });
        const inv = computeInvariantIntersection(candidateReports, solverSafeInvariantBazi!);
        const invIdSet = new Set(inv.invariantNodes.map((n) => n.nodeId));
        const baseRep = candidateReports[0]!.report;
        const filteredConflicts = baseRep.conflicts
          .map((cf) => ({
            ...cf,
            positiveNodeIds: cf.positiveNodeIds.filter((id) => invIdSet.has(id)),
            negativeNodeIds: cf.negativeNodeIds.filter((id) => invIdSet.has(id)),
          }))
          .filter((cf) => cf.positiveNodeIds.length > 0 && cf.negativeNodeIds.length > 0);
        intersectedReport = {
          ...baseRep,
          nodes: inv.invariantNodes,
          conflicts: filteredConflicts,
        };
      }
    }
    const rawInvariantReport =
      intersectedReport ??
      evaluateChartRules(evalChart, {
        careerCategory: input.careerCategory,
      }, true);
    solverReport = stripHourDependentBaziStrengthFromReport(rawInvariantReport, kbRuleMap);
  } else {
    solverReport = evaluateChartRules(evalChart, {
      careerCategory: input.careerCategory,
    });
  }

  const gengVariant = input.gengSihuaVariant ?? 'default';
  const civilTimeMeta = {
    formattedTime: `${String(canonicalInput.hour).padStart(2, '0')}:${String(canonicalInput.minute).padStart(2, '0')}:00`,
    shichenBranch: civilBranch,
    shichenBranchVi: BRANCHES_VI[civilBranch]!,
    isDivergentFromSolar: civilBranch !== baseTemporal.trueSolarTime.shichenBranch,
  };
  const termGapSec = effectiveTemporal.solarTerm?.minSecondsToTermBoundary ?? Infinity;
  const isLapXuanDivergent =
    effectiveTemporal.pillars.lunarYearPillar.labelVi !==
    effectiveTemporal.pillars.baziYearPillar.labelVi;
  let crossesSolarTermOnBirthDay = false;
  if (termGapSec <= 172_800) {
    const boundaryDayLocation = baseInput.location;
    const boundaryTz = baseInput.ianaTimeZone ? { ianaTimeZone: baseInput.ianaTimeZone } : {};
    const dayStartTemporal = normalizeBirthTemporal({
      year: canonicalInput.year,
      month: canonicalInput.month,
      day: canonicalInput.day,
      hour: 0,
      minute: 0,
      location: boundaryDayLocation,
      ...boundaryTz,
      calendarMode: input.calendarMode,
      leapMonthPolicy: input.leapMonthPolicy,
      lateZiPolicy: input.lateZiPolicy,
    });
    const dayEndTemporal = normalizeBirthTemporal({
      year: canonicalInput.year,
      month: canonicalInput.month,
      day: canonicalInput.day,
      hour: 23,
      minute: 59,
      location: boundaryDayLocation,
      ...boundaryTz,
      calendarMode: input.calendarMode,
      leapMonthPolicy: input.leapMonthPolicy,
      lateZiPolicy: input.lateZiPolicy,
    });
    crossesSolarTermOnBirthDay =
      dayStartTemporal.pillars.baziYearPillar.labelVi !==
        dayEndTemporal.pillars.baziYearPillar.labelVi ||
      dayStartTemporal.pillars.baziMonthPillar.labelVi !==
        dayEndTemporal.pillars.baziMonthPillar.labelVi;
  }
  const isSolarTermDayAmbiguity =
    termGapSec <= 86_400 || isLapXuanDivergent || crossesSolarTermOnBirthDay;
  const boundaryGuard: BaziBoundaryGuard = {
    isSolarTermDayAmbiguity,
    termGapMin: Number.isFinite(termGapSec) ? Math.round(termGapSec / 60) : null,
    isLapXuanDivergent,
    lunarYearPillarVi: effectiveTemporal.pillars.lunarYearPillar.labelVi,
    baziYearPillarVi: effectiveTemporal.pillars.baziYearPillar.labelVi,
    termNameVi: effectiveTemporal.solarTerm?.termNameVi,
    nextTermNameVi: effectiveTemporal.solarTerm?.nextTermNameVi,
  };
  const rawWireTemporal = isInvariantIntersection
    ? maskTemporalForInvariant(effectiveTemporal, input)
    : {
        ...effectiveTemporal,
        inputEcho: {
          ...baseTemporal.inputEcho,
          timeMode: input.timeMode,
        },
        trueSolarTime: baseTemporal.trueSolarTime,
        timeMode: input.timeMode,
        ...(canonicalInput.hourCertaintyMode === 'EXACT_TIME' ? { civilTime: civilTimeMeta } : {}),
      };
  const wireTemporal = {
    ...rawWireTemporal,
    uncertainty: {
      ...rawWireTemporal.uncertainty,
      isSolarTermDayAmbiguity,
    },
  };

  const includeAltSilos = req.includeAltSilos ?? true;
  const includeXray = req.includeXray ?? true;

  let wireNamPhaiSheet: MappedZiweiSheet;
  let wireToanThuSheet: MappedZiweiSheet;
  let wireBacPhaiSheet: MappedZiweiSheet | undefined;
  let wireActiveSheet: MappedZiweiSheet;

  if (isInvariantIntersection) {
    const yearCanChiVi = `${STEMS_VI[floorMod(input.targetYear - 4, 10)]!} ${BRANCHES_VI[floorMod(input.targetYear - 4, 12)]!}`;
    const nominalAge = Math.max(
      1,
      input.targetYear - (effectiveTemporal.lunarActive.lunarYear || input.year) + 1,
    );
    const sharedMasked = {
      gengSihuaVariant: gengVariant,
      yinYangLabelVi: chart.ziweiNamPhai.yinYangLabelVi,
      napAmVi: chart.ziweiNamPhai.banMenhNapAmVi,
      targetYear: input.targetYear,
      yearCanChiVi,
      nominalAge,
    };
    wireNamPhaiSheet = buildMaskedZiweiSheet({
      ...sharedMasked,
      silo: 'nam-phai',
      siloLabelVi: chart.ziweiNamPhai.siloNameVi,
    });
    wireToanThuSheet = buildMaskedZiweiSheet({
      ...sharedMasked,
      silo: 'toan-thu',
      siloLabelVi: chart.ziweiToanThu.siloNameVi,
    });
    wireBacPhaiSheet = chart.ziweiBacPhaiPhiTinh
      ? buildMaskedZiweiSheet({
          ...sharedMasked,
          silo: 'bac-phai-phi-tinh',
          siloLabelVi: chart.ziweiBacPhaiPhiTinh.siloNameVi,
        })
      : undefined;
    wireActiveSheet =
      input.activeSilo === 'bac-phai-phi-tinh' && wireBacPhaiSheet
        ? wireBacPhaiSheet
        : input.activeSilo === 'toan-thu'
          ? wireToanThuSheet
          : wireNamPhaiSheet;
  } else {
    const includePhiOnNonBacPhai = includeXray;
    const needNamPhaiFallback =
      input.activeSilo === 'bac-phai-phi-tinh' && !chart.ziweiBacPhaiPhiTinh;
    const namPhaiSheet =
      includeAltSilos || input.activeSilo === 'nam-phai' || needNamPhaiFallback
        ? mapZiweiSheet(
            chart.ziweiNamPhai,
            chart.ziweiToanThu,
            effectiveTemporal,
            gengVariant,
            includePhiOnNonBacPhai,
          )
        : undefined;
    const toanThuSheet =
      includeAltSilos || input.activeSilo === 'toan-thu'
        ? mapZiweiSheet(
            chart.ziweiToanThu,
            chart.ziweiNamPhai,
            effectiveTemporal,
            gengVariant,
            includePhiOnNonBacPhai,
          )
        : undefined;
    const bacPhaiSheet =
      chart.ziweiBacPhaiPhiTinh && (includeAltSilos || input.activeSilo === 'bac-phai-phi-tinh')
        ? mapZiweiSheet(
            chart.ziweiBacPhaiPhiTinh,
            chart.ziweiToanThu,
            effectiveTemporal,
            gengVariant,
            true,
            includeXray,
          )
        : undefined;
    wireNamPhaiSheet = namPhaiSheet!;
    wireToanThuSheet = toanThuSheet!;
    wireBacPhaiSheet = bacPhaiSheet;
    wireActiveSheet =
      input.activeSilo === 'bac-phai-phi-tinh' && bacPhaiSheet
        ? bacPhaiSheet
        : input.activeSilo === 'toan-thu'
          ? toanThuSheet!
          : namPhaiSheet!;
  }

  const baziVm = mapBaziViewModel(invariantBazi ?? chart.bazi);
  const wireBazi: MappedBaziView = isInvariantIntersection
    ? {
        ...baziVm,
        boundaryGuard,
        dayMasterScoreBps: null,
        strengthClass: null,
        strengthLabelVi: UNKNOWN_HOUR_STRENGTH_LABEL_VI,
        phuUcDungThan: undefined,
        dungThanSynthesis: undefined,
        strengthBreakdown: undefined,
        mingGong: undefined,
        pillars: baziVm.pillars.map((p) =>
          p.roleVi === 'Giờ'
            ? {
                ...p,
                stemVi: 'Chưa rõ',
                branchVi: 'Chưa khóa giờ',
                stemElement: '—' as const,
                branchElement: '—' as const,
                tenGodStemVi: 'Chế độ bảo toàn (3 trụ)',
                napAmVi: 'Chờ khóa giờ sinh',
                trangSinhVi: undefined,
                tuanKhongVi: '—',
                hiddenStems: [],
              }
            : p,
        ),
      }
    : {
        ...baziVm,
        boundaryGuard,
      };

  const liuyaoVm = mapLiuyaoViewModel(liuyaoIr, inquiry.inquiryTimeLabelVi);

  const { sections, allChips, sanitizedConflicts } = includeXray
    ? buildDomainSections(
        input,
        chart,
        wireActiveSheet,
        wireBazi,
        liuyaoVm,
        solverReport,
        kbRuleMap,
        isInvariantIntersection,
      )
    : {
        sections: [],
        allChips: [],
        sanitizedConflicts: [],
      };

  const activeSheetIr =
    input.activeSilo === 'bac-phai-phi-tinh' && chart.ziweiBacPhaiPhiTinh
      ? chart.ziweiBacPhaiPhiTinh
      : input.activeSilo === 'toan-thu'
        ? chart.ziweiToanThu
        : chart.ziweiNamPhai;
  const rawBaseExpertReport = isInvariantIntersection
    ? buildInvariantExpertReport({
        targetYear: input.targetYear,
        birthYear: effectiveTemporal.lunarActive.lunarYear || input.year,
        bazi: invariantBazi!,
        isSolarTermDayAmbiguity,
        ...(effectiveTemporal.solarTerm?.termNameVi
          ? { solarTermNameVi: effectiveTemporal.solarTerm.termNameVi }
          : {}),
      })
    : buildExpertReport({
        input,
        temporal: effectiveTemporal,
        chart,
        activeSheetIr,
        menhCucRelationVi: wireActiveSheet.menhCucRelationVi,
        ...('structuredPatterns' in wireActiveSheet && wireActiveSheet.structuredPatterns
          ? { patterns: wireActiveSheet.structuredPatterns } : {}),
        ...('dinhTapReport' in wireActiveSheet && wireActiveSheet.dinhTapReport && effectiveTemporal.lunarActive.lunarYear
          ? { dinhTap: wireActiveSheet.dinhTapReport } : {}),
        solverReport,
        kbRuleMap,
      });
  const baseExpertReport = isInvariantIntersection
    ? {
        ...rawBaseExpertReport,
        headline: {
          ...rawBaseExpertReport.headline,
          cucMenhPlainVi:
            'Chưa xác định cường độ Nhật Chủ và Dụng Thần Phù Ức (thiếu giờ sinh); cần xác nhận giờ sinh để luận đủ Tứ Trụ.',
        },
        ...(rawBaseExpertReport.invariantFallback
          ? {
              invariantFallback: {
                ...rawBaseExpertReport.invariantFallback,
                baziHighlightsVi: [
                  `Nhật Chủ (trụ Ngày): ${wireBazi.dayMasterStemVi} thuộc hành ${wireBazi.dayMasterElement} — chưa xác định cường độ Nhật Chủ và Dụng Thần Phù Ức vì thiếu trụ Giờ.`,
                  wireBazi.dieuHauSummaryVi ||
                    'Cân bằng nếp sinh hoạt theo mùa giúp duy trì sức bền ổn định.',
                  buildBaziThreePillarBoundaryNoteVi({
                    yearPillarLabel: `${wireBazi.pillars[0]!.stemVi} ${wireBazi.pillars[0]!.branchVi}`,
                    monthPillarLabel: `${wireBazi.pillars[1]!.stemVi} ${wireBazi.pillars[1]!.branchVi}`,
                    dayPillarLabel: `${wireBazi.pillars[2]!.stemVi} ${wireBazi.pillars[2]!.branchVi}`,
                    isSolarTermDayAmbiguity,
                    ...(effectiveTemporal.solarTerm?.termNameVi
                      ? { solarTermNameVi: effectiveTemporal.solarTerm.termNameVi }
                      : {}),
                  }),
                ],
              },
            }
          : {}),
      }
    : rawBaseExpertReport;
  const expertReport = isInvariantIntersection
    ? baseExpertReport
    : {
        ...baseExpertReport,
        annualTransitSummary: computeAnnualTransitSummary(
          activeSheetIr,
          effectiveTemporal,
          baseExpertReport.palaceScores,
          baseExpertReport.monthlyWave,
          input.targetYear,
        ),
      };

  const chartSha256 = isInvariantIntersection
    ? sha256Canonical({
        schemaVersion: '1.0.0',
        mode: 'INVARIANT_ONLY',
        gender: input.gender,
        temporal: wireTemporal,
        bazi: invariantBazi!,
        activeSilo: input.activeSilo,
        targetYear: input.targetYear,
      })
    : sha256Canonical(chart);
  const solverSha256 = sha256Canonical(solverReport);

  const menhPalaceForConvergence =
    !isInvariantIntersection && wireActiveSheet.menhBranch >= 0
      ? wireActiveSheet.palacesByBranch[wireActiveSheet.menhBranch]
      : undefined;
  const activeDaiHanForConvergence = !isInvariantIntersection
    ? wireActiveSheet.daiHanCycles.find((c) => c.isCurrent) ?? null
    : null;
  const { numerology, convergence } = computeNumerologyAndConvergence({
    fullName: canonicalInput.fullName,
    year: canonicalInput.year,
    month: canonicalInput.month,
    day: canonicalInput.day,
    targetYear: canonicalInput.targetYear,
    isInvariantOnly: isInvariantIntersection,
    ziwei: isInvariantIntersection
      ? { napAmVi: wireActiveSheet.napAmVi }
      : {
          napAmVi: wireActiveSheet.napAmVi,
          menhStars: menhPalaceForConvergence
            ? menhPalaceForConvergence.voChinhDieu
              ? ['Vô Chính Diệu']
              : menhPalaceForConvergence.majorStars.map((s) => s.name)
            : [],
          isVoChinhDieu: menhPalaceForConvergence?.voChinhDieu ?? false,
          cucNameVi: wireActiveSheet.cucNameVi,
          cucElementVi: CUC_ELEMENT_BY_NUMBER[wireActiveSheet.cucNumber] ?? null,
          activeDaiHan: activeDaiHanForConvergence
            ? {
                palaceName: activeDaiHanForConvergence.palaceName,
                startAge: activeDaiHanForConvergence.startAge,
                endAge: activeDaiHanForConvergence.endAge,
              }
            : null,
        },
    bazi: {
      dayMasterStemVi: wireBazi.dayMasterStemVi,
      dayMasterElement: wireBazi.dayMasterElement,
      strengthLabelVi: wireBazi.strengthLabelVi,
      dungThanElementVi: isInvariantIntersection
        ? null
        : ((wireBazi.dungThanSynthesis?.dungThanElementVi ??
            wireBazi.phuUcDungThan?.dungThanElementVi) as FiveElementVi | undefined) ?? null,
      hyThanElementVi: isInvariantIntersection
        ? null
        : ((wireBazi.dungThanSynthesis?.hyThanElementVi ??
            wireBazi.phuUcDungThan?.hyThanElementVi) as FiveElementVi | undefined) ?? null,
    },
  });

  // Always include classical Lục Hào diagnostics (hexagramDiagnostics, dungThanAnalysis,
  // tamHopCuc, dungThanDynamics, ungKy, and per-line phucThanDetails) regardless of includeXray.
  const wireLiuyao = liuyaoVm;

  const wireExpertReport =
    includeXray || isInvariantIntersection
      ? expertReport
      : {
          ...expertReport,
          chapters: [],
          daiHanRoadmap: [],
          qaPresets: { topics: [], suggestedQuestions: [] },
          sixAspects: expertReport.sixAspects.map((aspect) => ({
            ...aspect,
            citations: [],
          })),
          palaceScores: expertReport.palaceScores.map(
            ({ breakdown: _breakdown, ...rest }) => rest,
          ),
        };

  const siloMatchedRules: readonly SiloMatchedRuleInput[] =
    !isInvariantIntersection
      ? extractServerSiloMatchedRules(input.activeSilo, solverReport, kbRuleMap, wireActiveSheet)
      : [];

  const wireBaziOut =
    includeXray || isInvariantIntersection
      ? wireBazi
      : {
          ...wireBazi,
          luuNguyet: [],
        };

  const schoolLens = !isInvariantIntersection
    ? buildSchoolLensSummary({
        school: input.activeSilo,
        activeSheet: activeSheetIr,
        temporal: effectiveTemporal,
        menhCucRelationVi: wireActiveSheet.menhCucRelationVi,
        ...('structuredPatterns' in wireActiveSheet && wireActiveSheet.structuredPatterns
          ? { patterns: wireActiveSheet.structuredPatterns }
          : {}),
        gengVariant,
        targetYear: input.targetYear,
      })
    : undefined;
  const sharpSignals =
    !isInvariantIntersection && schoolLens
      ? extractSharpSignals({
          chart,
          activeSheet: activeSheetIr,
          temporal: effectiveTemporal,
          solverReport,
          baziAssessment: {
            strengthLabelVi: wireBazi.strengthLabelVi,
            dungThanElementVi:
              wireBazi.dungThanSynthesis?.dungThanElementVi ??
              wireBazi.phuUcDungThan?.dungThanElementVi ??
              '',
            hyThanElementVi:
              wireBazi.dungThanSynthesis?.hyThanElementVi ??
              wireBazi.phuUcDungThan?.hyThanElementVi ??
              '',
          },
          schoolLens,
          ...('structuredPatterns' in wireActiveSheet && wireActiveSheet.structuredPatterns
            ? { patterns: wireActiveSheet.structuredPatterns }
            : {}),
        })
      : undefined;

  const bundlePayload: Record<string, unknown> = {
    temporal: wireTemporal,
    effectiveShichenBranch: isInvariantIntersection ? null : effectiveBranch,
    activeSheet: wireActiveSheet,
    ...(includeAltSilos
      ? {
          namPhaiSheet: wireNamPhaiSheet,
          toanThuSheet: wireToanThuSheet,
          ...(wireBacPhaiSheet ? { bacPhaiSheet: wireBacPhaiSheet } : {}),
        }
      : {}),
    consensusMode: isInvariantIntersection
      ? !chart.empiricalForks.hasSihuaFork
      : chart.empiricalForks.consensusMode,
    hasSihuaFork: chart.empiricalForks.hasSihuaFork,
    forkedStars: chart.empiricalForks.forkedStars.map(
      (f) => `${f.starName} (NP: ${f.namPhaiSihua ?? '—'} / TT: ${f.toanThuSihua ?? '—'})`,
    ),
    bazi: wireBaziOut,
    liuyao: wireLiuyao,
    domainSections: sections,
    allProvenanceChips: allChips,
    conflicts: sanitizedConflicts,
    chartSha256,
    solverSha256,
    rawCanonicalChartJson: '',
    totalKbRulesLoaded: rules.length,
    totalQuestionsLoaded: questionBank.length,
    expertReport: wireExpertReport,
    ...(schoolLens ? { schoolLens } : {}),
    ...(sharpSignals ? { sharpSignals } : {}),
    numerology,
    convergence,
  };

  if (siloMatchedRules.length > 0) {
    attachServerSiloMatchedRules(bundlePayload, siloMatchedRules);
  }

  return {
    ok: true,
    bundle: bundlePayload,
    ...(siloMatchedRules.length > 0 ? { siloMatchedRules } : {}),
  };
}
