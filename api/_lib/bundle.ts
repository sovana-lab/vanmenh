import {
  BRANCHES_VI,
  STEMS_VI,
  floorMod,
  normalizeBirthTemporal,
  sha256Canonical,
  type NormalizedBirthTemporal,
} from '@sovana/geo-time';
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
  type LiuyaoChartIR,
  type ZiweiChartIR,
  type ZiweiLuuNienSihuaIR,
  type ZiweiNguyetHanEntryIR,
  type ZiweiThaiTueTuLinhIR,
} from '@sovana/kernel';
import {
  computeInvariantIntersection,
  evaluateRulesDAG,
  type ParaconsistentConflict,
  type ProvenanceNode,
  type RectificationState,
  type SolverReportIR,
} from '@sovana/solver';
import type { VanmenhRuleIR } from '@vanmenh/kb';
import { getKbRuleMap, getKbRules, getRectificationQuestions } from './data.js';
import {
  adjustTemporalToTargetShichen,
  applyServerRectificationAnswers,
  compile12CandidateChartsServer,
  initServerRectificationSession,
  makeBaseNormalizeInput,
} from './rectification.js';
import { BRANCH_ELEMENTS, STEM_ELEMENTS, getStarElement, type FiveElementVi } from './starMetadata.js';
import {
  buildExpertReport,
  buildInvariantExpertReport,
  cleanClassicalSource,
} from './expertSynthesis.js';
import type { ValidatedBirthInput, ValidatedChartBundleRequest } from './validation.js';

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

const ELEMENT_GENERATES: Record<FiveElementVi, FiveElementVi> = {
  Kim: 'Thủy',
  Thủy: 'Mộc',
  Mộc: 'Hỏa',
  Hỏa: 'Thổ',
  Thổ: 'Kim',
};

const ELEMENT_OVERCOMES: Record<FiveElementVi, FiveElementVi> = {
  Kim: 'Mộc',
  Mộc: 'Thổ',
  Thổ: 'Thủy',
  Thủy: 'Hỏa',
  Hỏa: 'Kim',
};

function computeMenhCucRelationVi(napAmVi: string, cucNumber: number): string {
  const tokens = napAmVi.trim().split(/\s+/);
  const last = tokens[tokens.length - 1] as FiveElementVi | undefined;
  const cucEl = CUC_ELEMENT_BY_NUMBER[cucNumber];
  if (!last || !cucEl || !(last in ELEMENT_GENERATES)) return '';
  if (last === cucEl) return `Mệnh Cục bình hòa (${last})`;
  if (ELEMENT_GENERATES[last] === cucEl) return `Mệnh ${last} sinh Cục ${cucEl}`;
  if (ELEMENT_GENERATES[cucEl] === last) return `Cục ${cucEl} sinh Mệnh ${last}`;
  if (ELEMENT_OVERCOMES[last] === cucEl) return `Mệnh ${last} khắc Cục ${cucEl}`;
  return `Cục ${cucEl} khắc Mệnh ${last}`;
}

function mapZiweiSheet(
  primary: ZiweiChartIR,
  alt: ZiweiChartIR,
  temporal: NormalizedBirthTemporal,
) {
  const multiSihua = analyzeZiweiMultiLayerSihua(primary, temporal);
  const structuredPatterns = detectStructuredPatterns(primary);
  const dinhTapReport = detectDinhTapCuc(primary, temporal.lunarActive.lunarYear);
  const isYangYear = temporal.pillars.lunarYearPillar.stemIndex % 2 === 0;
  const isYangMenh = primary.menhBranch % 2 === 0;
  const amDuongLyVi = isYangYear === isYangMenh ? 'Âm Dương Thuận Lý' : 'Âm Dương Nghịch Lý';
  const menhCucRelationVi = computeMenhCucRelationVi(primary.banMenhNapAmVi, primary.cucNumber);

  const palacesByBranch = primary.palaces.map((p, bIdx) => {
    const altPalace = alt.palaces[bIdx]!;
    const altMajorMap = new Map(altPalace.majorStars.map((s) => [s.name, s]));
    const altMinorMap = new Map(altPalace.minorStars.map((s) => [s.name, s]));

    const majorStars = p.majorStars.map((s) => {
      const altStar = altMajorMap.get(s.name);
      const isForked = Boolean(
        altStar &&
          (altStar.sihuaTransform !== s.sihuaTransform || altStar.brightness !== s.brightness),
      );
      return {
        name: s.name,
        isMajor: true,
        elementVi: getStarElement(s.name, bIdx),
        brightness: s.brightness,
        sihuaTransform: s.sihuaTransform,
        altSiloBrightness: altStar?.brightness ?? null,
        altSiloSihua: altStar?.sihuaTransform ?? null,
        isForked,
      };
    });

    // ponytail: keep Vòng Bác Sỹ (12 stars) in minorStars so they render with brightness & element colors;
    // Thái Tuế and Tràng Sinh rings render in dedicated palace footer slots
    const minorStars = p.minorStars
      .filter((s) => s.category !== 'ring' || s.name === p.bacSyStar)
      .map((s) => {
        const altStar = altMinorMap.get(s.name);
        const isForked = Boolean(altStar && altStar.sihuaTransform !== s.sihuaTransform);
        return {
          name: s.name,
          isMajor: false,
          elementVi: getStarElement(s.name, bIdx),
          brightness: s.brightness,
          sihuaTransform: s.sihuaTransform,
          altSiloSihua: altStar?.sihuaTransform ?? null,
          isForked,
        };
      });

    const oppAltPalace = alt.palaces[(bIdx + 6) % 12]!;
    const oppAltMajorMap = new Map(oppAltPalace.majorStars.map((s) => [s.name, s]));
    const borrowedMajorStars = p.borrowedMajorStars.map((s) => {
      const altStar = oppAltMajorMap.get(s.name);
      const isForked = Boolean(
        altStar &&
          (altStar.sihuaTransform !== s.sihuaTransform || altStar.brightness !== s.brightness),
      );
      return {
        name: s.name,
        isMajor: true,
        elementVi: getStarElement(s.name, (bIdx + 6) % 12),
        brightness: s.brightness,
        sihuaTransform: s.sihuaTransform,
        altSiloBrightness: altStar?.brightness ?? null,
        altSiloSihua: altStar?.sihuaTransform ?? null,
        isForked,
      };
    });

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
      selfTransforms: multiSihua.tuHoaByBranch[bIdx]?.selfTransforms ?? [],
      oppositeOutwardTransforms: multiSihua.tuHoaByBranch[bIdx]?.oppositeOutwardTransforms ?? [],
      incomingPhiTinh: multiSihua.incomingPhiTinhByBranch[bIdx] ?? [],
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
      transforms: resolveSihuaPlacements(primary, p.stemIndex),
    }));

  return {
    silo: primary.silo,
    siloLabelVi: primary.siloNameVi,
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

  return {
    dayMasterStemVi: b.dayMasterStemVi,
    dayMasterElement: (STEM_ELEMENTS[b.dayMasterStemIndex] ?? 'Thổ') as FiveElementVi,
    dayMasterScoreBps: b.dayMasterScoreBps,
    strengthClass: b.strengthClass,
    strengthLabelVi,
    pillars: [
      mapBaziPillar('Năm', b.yearPillar),
      mapBaziPillar('Tháng', b.monthPillar),
      mapBaziPillar('Ngày', b.dayPillar),
      mapBaziPillar('Giờ', b.hourPillar),
    ],
    dieuHauSummaryVi: b.dieuHau.summaryVi,
    dieuHauGodsVi: b.dieuHau.primaryGodStemsVi,
    climateAuditNoteVi: b.climateAuditNote,
    daiVanStartAge: b.daiVanStartAgeYears,
    daiVanStartDetail: b.daiVanStartDetail,
    phuUcDungThan: b.phuUcDungThan,
    taiYuan: b.taiYuan,
    mingGong: b.mingGong,
    thanSat: b.thanSat,
    daiVanList: b.daiVan.map((dv) => ({
      startAge: dv.startAge,
      endAge: dv.endAge,
      startYear: dv.startYear,
      endYear: dv.endYear,
      labelVi: dv.pillar.labelVi,
      tenGodVi: dv.stemTenGod,
      napAmVi: dv.napAmVi,
      tuanKhongVi: dv.tuanKhongVi.join('·'),
    })),
  };
}

function mapLiuyaoViewModel(liuyao: LiuyaoChartIR, inquiryTimeLabelVi: string) {
  const phucByLine = new Map(
    liuyao.phucThan.map((pt) => [
      pt.lineNumber,
      `${pt.missingRelativeVi} (${STEMS_VI[pt.stemIndex] ?? ''} ${pt.branchVi})`,
    ]),
  );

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
      ...(ln.transformedRelativeVi ? { transformedRelativeVi: ln.transformedRelativeVi } : {}),
      ...(ln.transformedBranchVi ? { transformedBranchVi: ln.transformedBranchVi } : {}),
      phucThanVi: phucByLine.get(ln.lineNumber) ?? null,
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
  classicalStatus?: 'verified' | 'unreachable' | 'disputed' | undefined;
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

  const cleanedSource = cleanClassicalSource(sanitizeText(node.classicalSource));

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

function buildDomainSections(
  input: ValidatedBirthInput,
  chart: ChartIR,
  activeSheet: ReturnType<typeof mapZiweiSheet>,
  bazi: ReturnType<typeof mapBaziViewModel>,
  liuyao: ReturnType<typeof mapLiuyaoViewModel>,
  report: SolverReportIR,
  kbRuleMap: Map<string, VanmenhRuleIR>,
  isInvariantIntersection = false,
) {
  const conflictNodeSet = new Set<string>();
  for (const cf of report.conflicts) {
    for (const id of cf.positiveNodeIds) conflictNodeSet.add(id);
    for (const id of cf.negativeNodeIds) conflictNodeSet.add(id);
  }

  // Keep mappedChips dual-silo so ScholarlyXRayDrawer & CROSS_SILO conflicts remain intact
  const mappedChips = report.nodes.map((n) => nodeToProvenanceChip(n, conflictNodeSet, kbRuleMap));
  const sanitizedConflicts = sanitizeConflicts(report.conflicts);

  const excludedZiweiSilo = input.activeSilo === 'nam-phai' ? 'toan-thu' : 'nam-phai';
  const byDomain = (domains: string[]) =>
    report.nodes
      .filter((n) => domains.includes(n.domain) && n.silo !== excludedZiweiSilo)
      .map((n) => nodeToProvenanceChip(n, conflictNodeSet, kbRuleMap));

  const conflictsByDomain = (domains: string[]) =>
    sanitizedConflicts.filter((c) => domains.includes(c.domain));

  const menhPalace = activeSheet.palacesByBranch[activeSheet.menhBranch]!;
  const quanPalace = activeSheet.palacesByBranch[(activeSheet.menhBranch + 4) % 12]!;
  const taiPalace = activeSheet.palacesByBranch[(activeSheet.menhBranch + 8) % 12]!;
  const diPalace = activeSheet.palacesByBranch[(activeSheet.menhBranch + 6) % 12]!;
  const phuThePalace =
    activeSheet.palacesByBranch.find((p) => p.palaceName === 'Phu Thê') ?? activeSheet.palacesByBranch[0]!;

  const borrowedDesc = menhPalace.borrowedMajorStars
    .map((s) => `${s.name}${s.brightness ? ` (${s.brightness})` : ''}`)
    .join(', ');
  const tamKhongDesc =
    menhPalace.tamKhongTypes.length > 0 ? `; hội Không Vong: ${menhPalace.tamKhongTypes.join(', ')}` : '';
  const menhMajorDesc =
    menhPalace.majorStars.length > 0
      ? menhPalace.majorStars.map((s) => `${s.name}${s.brightness ? ` (${s.brightness})` : ''}`).join(', ')
      : `Vô Chính Diệu (mượn đối cung ${diPalace.branchVi}: ${borrowedDesc || '—'}${tamKhongDesc})`;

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
  if (!isInvariantIntersection && menhPalace.voChinhDieu) {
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
        activeSheet.silo === 'toan-thu'
          ? 'Tử Vi Đẩu Số Toàn Thư · Đẩu Số Cốt Tủy Phú (Mệnh Vô Chính Diệu)'
          : 'Tử Vi Đẩu Số Tân Biên & Đẩu Số Cốt Tủy Phú (Mệnh Vô Chính Diệu)',
        `voChinhDieu=true ∧ borrowed=[${borrowedDesc}] ∧ tamKhong=[${menhPalace.tamKhongTypes.join(',')}]`,
      ),
    );
  } else if (sec1Items.length === 0) {
    sec1Items.push(
      isInvariantIntersection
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
            activeSheet.silo === 'toan-thu'
              ? 'Tử Vi Đẩu Số Toàn Thư Q.1'
              : 'Tử Vi Đẩu Số Tân Biên & Toàn Thư Q.1',
            `menhBranch=${menhPalace.branchVi} ∧ cuc=${activeSheet.cucNameVi}`,
          ),
    );
  }

  const sec2Items = byDomain(['quan']);
  if (sec2Items.length === 0) {
    if (isInvariantIntersection) {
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
          activeSheet.silo === 'toan-thu'
            ? 'Tử Vi Đẩu Số Toàn Thư Q.2 · Quan Lộc'
            : 'Tử Vi Nghiệm Lý & Đẩu Số Toàn Thư',
          `quanPalace=${quanPalace.branchVi} ∧ stars=[${quanStars}]`,
        ),
      );
    }
  }

  const sec3Items = byDomain(['tai', 'dien']);
  if (sec3Items.length === 0) {
    if (isInvariantIntersection) {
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
          'Ưu tiên phân bổ kỷ luật giữa thanh khoản dự phòng và tài sản tích lũy dài hạn.',
          'Tử Vi Đẩu Số Toàn Thư Q.2',
          `taiPalace=${taiPalace.branchVi} ∧ stars=[${taiStars}]`,
        ),
      );
    }
  }

  const sec4Items = byDomain(['phu_the', 'tu_tuc']);
  if (sec4Items.length === 0) {
    if (isInvariantIntersection) {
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
          activeSheet.silo === 'toan-thu'
            ? 'Tử Vi Đẩu Số Toàn Thư Q.2 · Tam Thê Thiếp'
            : 'Tử Vi Đẩu Số Tân Biên',
          `phuThePalace=${phuThePalace.branchVi} ∧ stars=[${ptStars}]`,
        ),
      );
    }
  }

  const sec5Items = [
    makeBaselineChip(
      'CORE-BAZI-DIEUHAU',
      `Bát Tự · Nhật Chủ ${bazi.dayMasterStemVi} (${bazi.strengthLabelVi}) · Cùng Thông Bảo Giám`,
      'bazi',
      `Nhật Chủ ${bazi.dayMasterStemVi} (${bazi.dayMasterElement}) đạt tỷ trọng nâng đỡ ${(bazi.dayMasterScoreBps / 100).toFixed(1)}% (${bazi.strengthLabelVi}). Theo phép Điều Hậu: ${bazi.dieuHauSummaryVi}`,
      `${bazi.climateAuditNoteVi || 'Điều tiết nhịp sinh hoạt, giấc ngủ và môi trường làm việc hài hòa với khí hậu thực địa.'}`,
      'Cùng Thông Bảo Giám & Uyên Hải Tử Bình',
      `dayMaster=${bazi.dayMasterStemVi} ∧ scoreBps=${bazi.dayMasterScoreBps} ∧ month=${bazi.pillars[1]!.branchVi}`,
    ),
    ...byDomain(['tat_ach']),
  ];

  const mig = chart.temporal.migration;
  const migChip = isInvariantIntersection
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
          `Việc chuyển từ ${chart.temporal.location.canonicalName} đến ${input.currentLocation} (khoảng ${(mig.distanceMeters / 1000).toFixed(0)} km) giúp kích hoạt thêm năng lượng của Cung ${activeSheet.palacesByBranch[mig.palaceBranch]?.palaceName} (${mig.palaceBranchVi}).`,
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

  const activeZion = input.activeSilo === 'nam-phai' ? chart.ziweiNamPhai : chart.ziweiToanThu;
  const ln = activeZion.luuNien;
  const luuNienBranch = ln ? ln.luuNienPalaceBranch : floorMod(input.targetYear - 4, 12);
  const luuNienPalace = activeSheet.palacesByBranch[luuNienBranch]!;
  const daiHanBranch = ln?.activeDaiHanPalaceBranch ?? activeSheet.menhBranch;
  const daiHanPalace = activeSheet.palacesByBranch[daiHanBranch]!;

  const sec7Items: SanitizedChip[] = [
    isInvariantIntersection
      ? makeInvariantPendingChip(
          `INVARIANT-LUUNIEN-${input.targetYear}`,
          `Vận năm ${input.targetYear}`,
          `Năm ${input.targetYear} (${ln?.nominalAge ?? input.targetYear - input.year + 1} tuổi Âm), vai trò cung Lưu Niên và Đại Hạn hiện hành phụ thuộc vào giờ sinh chính xác; hãy chốt khung giờ sinh ở Bước 2 để xem điểm rơi chi tiết từng tháng.`,
          'Giữ nhịp kế hoạch thận trọng theo mùa trong năm và tham khảo thêm quẻ Chu Dịch bên dưới khi cần quyết định tức thời.',
          `targetYear=${input.targetYear} ∧ luuNienInvariant=pending`,
        )
      : makeBaselineChip(
          `CORE-LUUNIEN-${input.targetYear}`,
          `Lưu Niên ${input.targetYear} · Cung ${luuNienPalace.palaceName} (${luuNienPalace.branchVi}) · ĐH ${daiHanPalace.daiHanStartAge}–${daiHanPalace.daiHanEndAge}`,
          activeSheet.silo,
          `Trong năm ${input.targetYear} (${ln?.nominalAge ?? input.targetYear - input.year + 1} tuổi Âm), Lưu Niên Thái Tuế nhập cung ${luuNienPalace.palaceName} (${luuNienPalace.stemVi} ${luuNienPalace.branchVi}), giao hội cùng Đại Hạn hiện hành tại cung ${daiHanPalace.palaceName} (${daiHanPalace.daiHanStartAge}–${daiHanPalace.daiHanEndAge} tuổi). Trọng tâm năm xoay quanh trục ${luuNienPalace.palaceName} và tam hợp chiếu.`,
          `Chủ động rà soát kế hoạch tài chính, công việc theo nhịp Lưu Niên ${input.targetYear}–${input.targetYear + 1} để đón điểm rơi thuận lợi.`,
          activeSheet.silo === 'toan-thu'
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

export function computeServerChartBundle(
  req: ValidatedChartBundleRequest,
): { ok: true; bundle: Record<string, unknown> } | { ok: false; message: string } {
  const input = req.birthInput;
  const baseInput = makeBaseNormalizeInput(input);
  let baseTemporal: NormalizedBirthTemporal;
  try {
    baseTemporal = normalizeBirthTemporal(baseInput);
  } catch {
    baseTemporal = normalizeBirthTemporal({
      ...baseInput,
      location: 'Hà Nội',
    });
  }

  let rectState: RectificationState | null = null;
  if (
    input.lockedShichenBranch === null &&
    !(input.hourCertaintyMode === 'EXACT_TIME' && input.hospitalVerifiedHour) &&
    (req.rectAnswers.length > 0 || req.rectStatus === 'INVARIANT_INTERSECTION')
  ) {
    const candidateCharts = compile12CandidateChartsServer(input);
    const { session } = initServerRectificationSession(input, candidateCharts, baseTemporal);
    const applied = applyServerRectificationAnswers(session, req.rectAnswers);
    if ('message' in applied) {
      return { ok: false, message: applied.message };
    }
    rectState = applied.state;
  }

  const effectiveBranch =
    input.lockedShichenBranch !== null
      ? input.lockedShichenBranch
      : rectState?.status === 'LOCKED' && rectState.lockedShichenBranch !== null
        ? rectState.lockedShichenBranch
        : baseTemporal.trueSolarTime.shichenBranch;

  const temporal = adjustTemporalToTargetShichen(baseInput, baseTemporal, effectiveBranch);

  const chart = compileChartIR({
    temporal,
    gender: input.gender,
    targetYear: input.targetYear,
  });

  const inquiryLoc = input.currentLocation.trim() || input.birthLocation.trim() || 'Hà Nội';
  const inquiry = castDivinationAtInstant({
    nowMs: req.inquiryNowMs,
    location: inquiryLoc,
    ...(req.customCoinLines ? { lines: req.customCoinLines } : {}),
  });
  const liuyaoIr: LiuyaoChartIR = inquiry.liuyao;
  const evalChart: ChartIR = { ...chart, liuyao: liuyaoIr };

  const rules = getKbRules();
  const kbRuleMap = getKbRuleMap();
  const questionBank = getRectificationQuestions();

  let solverReport = evaluateRulesDAG(evalChart, rules, {
    careerCategory: input.careerCategory,
  });

  const isInvariantIntersection =
    rectState?.status === 'INVARIANT_INTERSECTION' ||
    (req.rectStatus === 'INVARIANT_INTERSECTION' && rectState !== null);

  if (rectState && rectState.status === 'INVARIANT_INTERSECTION') {
    const surviving = rectState.candidates.filter((c) => c.probMicro >= 50_000);
    if (surviving.length >= 2) {
      const candidateReports = surviving.map((cand) => {
        const candTemp = adjustTemporalToTargetShichen(baseInput, baseTemporal, cand.shichenBranch);
        const candChart = compileChartIR({
          temporal: candTemp,
          gender: input.gender,
          targetYear: input.targetYear,
        });
        return {
          shichenBranch: cand.shichenBranch,
          probMicro: cand.probMicro,
          report: evaluateRulesDAG(
            { ...candChart, liuyao: liuyaoIr },
            rules,
            { careerCategory: input.careerCategory },
          ),
        };
      });
      const inv = computeInvariantIntersection(candidateReports, chart.bazi);
      solverReport = {
        ...solverReport,
        nodes: inv.invariantNodes,
      };
    }
  }

  const namPhaiSheet = mapZiweiSheet(chart.ziweiNamPhai, chart.ziweiToanThu, temporal);
  const toanThuSheet = mapZiweiSheet(chart.ziweiToanThu, chart.ziweiNamPhai, temporal);
  const activeSheet = input.activeSilo === 'nam-phai' ? namPhaiSheet : toanThuSheet;
  const baziVm = mapBaziViewModel(chart.bazi);
  const liuyaoVm = mapLiuyaoViewModel(liuyaoIr, inquiry.inquiryTimeLabelVi);

  const { sections, allChips, sanitizedConflicts } = buildDomainSections(
    input,
    chart,
    activeSheet,
    baziVm,
    liuyaoVm,
    solverReport,
    kbRuleMap,
    isInvariantIntersection,
  );

  const activeSheetIr = input.activeSilo === 'nam-phai' ? chart.ziweiNamPhai : chart.ziweiToanThu;
  const expertReport = isInvariantIntersection
    ? buildInvariantExpertReport({
        targetYear: input.targetYear,
        birthYear: temporal.lunarActive.lunarYear || input.year,
        bazi: chart.bazi,
      })
    : buildExpertReport({
        input,
        temporal,
        chart,
        activeSheetIr,
        menhCucRelationVi: activeSheet.menhCucRelationVi,
        solverReport,
        kbRuleMap,
      });

  const chartSha256 = sha256Canonical(chart);
  const solverSha256 = sha256Canonical(solverReport);

  return {
    ok: true,
    bundle: {
      temporal,
      effectiveShichenBranch: effectiveBranch,
      activeSheet,
      namPhaiSheet,
      toanThuSheet,
      consensusMode: chart.empiricalForks.consensusMode,
      hasSihuaFork: chart.empiricalForks.hasSihuaFork,
      forkedStars: chart.empiricalForks.forkedStars.map(
        (f) => `${f.starName} (NP: ${f.namPhaiSihua ?? '—'} / TT: ${f.toanThuSihua ?? '—'})`,
      ),
      bazi: baziVm,
      liuyao: liuyaoVm,
      domainSections: sections,
      allProvenanceChips: allChips,
      conflicts: sanitizedConflicts,
      chartSha256,
      solverSha256,
      rawCanonicalChartJson: '',
      totalKbRulesLoaded: rules.length,
      totalQuestionsLoaded: questionBank.length,
      expertReport,
    },
  };
}
