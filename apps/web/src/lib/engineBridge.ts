import {
  BRANCHES_VI,
  STEMS_VI,
  canonicalJson,
  convertLunarToSolar,
  floorMod,
  getCivilMonthDays,
  getLunarYearLeapInfo,
  isValidCivilDate,
  normalizeBirthTemporal,
  sha256Canonical,
  type CalendarMode,
  type LeapMonthPolicy,
  type LunarDateResult,
  type NormalizeBirthInput,
  type NormalizedBirthTemporal,
} from '@sovana/geo-time';
import { preloadGeoTimeData } from '@sovana/geo-time/data';
import {
  castDivinationAtInstant,
  compileChartIR,
  type BaziPillarDetailIR,
  type ChartIR,
  type LiuyaoChartIR,
  type LiuyaoLineValue,
  type ZiweiChartIR,
  type ZiweiLuuNienSihuaIR,
  type ZiweiNguyetHanEntryIR,
  type ZiweiThaiTueTuLinhIR,
} from '@sovana/kernel';
import { preloadKernelData } from '@sovana/kernel/data';
import {
  PUBLIC_RECTIFICATION_QUESTIONS,
  answerQuestion,
  computeCertaintyPriorWeights,
  computeInvariantIntersection,
  createInitialRectificationState,
  createRectificationSessionFromCharts,
  evaluateRulesDAG,
  loadSampleRules,
  selectNextQuestion,
  type BirthTimeCertaintyMode,
  type ProvenanceNode,
  type RectificationQuestion,
  type RectificationSession,
  type RectificationState,
  type RuleIR,
  type SolverReportIR,
} from '@sovana/solver';
import { preloadSolverData } from '@sovana/solver/data';
import type { VanmenhRuleIR } from '@vanmenh/kb';
import {
  BRANCH_ELEMENTS,
  SHICHEN_TIME_RANGES,
  STEM_ELEMENTS,
  getStarElement,
} from './starMetadata';
import type { BirthProfileState } from './urlState';
import type {
  FiveElementVi,
  WebBaziPillarViewModel,
  WebBaziViewModel,
  WebCandidatePosterior,
  WebDomainSection,
  WebFullBundle,
  WebLiuyaoViewModel,
  WebPalaceViewModel,
  WebProvenanceChip,
  WebRectificationViewModel,
  WebStarViewModel,
  WebZiweiSheetViewModel,
} from '../types/viewModels';

let sovanaPreloadPromise: Promise<void> | null = null;
let cachedKbRules: RuleIR[] | null = null;
let cachedKbRuleMap: Map<string, VanmenhRuleIR> | null = null;
let kbPreloadPromise: Promise<RuleIR[]> | null = null;
let cachedRectBank: RectificationQuestion[] | null = null;
let rectBankPreloadPromise: Promise<RectificationQuestion[]> | null = null;

export async function ensureSovanaBrowserData(): Promise<void> {
  if (!sovanaPreloadPromise) {
    sovanaPreloadPromise = Promise.all([
      preloadGeoTimeData(),
      preloadKernelData(),
      preloadSolverData(),
    ])
      .then(() => undefined)
      .catch((err) => {
        sovanaPreloadPromise = null;
        throw err;
      });
  }
  return sovanaPreloadPromise;
}

function extractRectQuestions(mod: Record<string, unknown>): RectificationQuestion[] | null {
  for (const key of ['RECTIFICATION_QUESTIONS', 'QUESTION_BANK', 'questionBank', 'default']) {
    const val = mod[key];
    if (Array.isArray(val) && val.length > 0) {
      return val as RectificationQuestion[];
    }
    if (val && typeof val === 'object' && Array.isArray((val as { questions?: unknown }).questions)) {
      return (val as { questions: RectificationQuestion[] }).questions;
    }
  }
  return null;
}

export async function preloadVanmenhKb(): Promise<RuleIR[]> {
  if (cachedKbRules) return cachedKbRules;
  if (!kbPreloadPromise) {
    kbPreloadPromise = import('@vanmenh/kb/lazy')
      .then(async (mod) => {
        const rules = await mod.loadVanmenhRulesLazy();
        cachedKbRules = rules as unknown as RuleIR[];
        cachedKbRuleMap = new Map(rules.map((r) => [r.id, r]));
        return cachedKbRules;
      })
      .catch((err) => {
        kbPreloadPromise = null;
        throw err;
      });
  }
  return kbPreloadPromise;
}

export async function preloadRectificationBank(): Promise<RectificationQuestion[]> {
  if (cachedRectBank) return cachedRectBank;
  if (!rectBankPreloadPromise) {
    rectBankPreloadPromise = import('@vanmenh/rectification-bank')
      .then((mod) => {
        const extracted = extractRectQuestions(mod as unknown as Record<string, unknown>);
        cachedRectBank = extracted ?? [...PUBLIC_RECTIFICATION_QUESTIONS];
        return cachedRectBank;
      })
      .catch((err) => {
        rectBankPreloadPromise = null;
        throw err;
      });
  }
  return rectBankPreloadPromise;
}

function resolveProprietaryRules(): RuleIR[] {
  return cachedKbRules ?? loadSampleRules();
}

export function resolveRectificationBank(): RectificationQuestion[] {
  return cachedRectBank ?? [...PUBLIC_RECTIFICATION_QUESTIONS];
}

function makeBaseInput(profile: BirthProfileState): NormalizeBirthInput {
  const loc = profile.birthLocation.trim() || 'Hà Nội';
  const dest = profile.currentLocation.trim();
  return {
    year: profile.year,
    month: profile.month,
    day: profile.day,
    hour: profile.hour,
    minute: profile.minute,
    second: 0,
    location: loc,
    calendarMode: profile.calendarMode,
    leapMonthPolicy: profile.leapMonthPolicy,
    lateZiPolicy: profile.lateZiPolicy,
    ...(dest ? { migrationDestination: dest } : {}),
  };
}

function adjustTemporalToTargetShichen(
  baseInput: NormalizeBirthInput,
  baseTemporal: NormalizedBirthTemporal,
  targetBranch: number,
): NormalizedBirthTemporal {
  if (baseTemporal.trueSolarTime.shichenBranch === targetBranch) {
    return baseTemporal;
  }
  // Compute wall-clock hour/minute on the same civil day whose True Solar Time lands inside targetBranch
  const targetSolarMinutes = targetBranch === 0 ? 40 : targetBranch * 120;
  const corrMinutes = Math.round(baseTemporal.trueSolarTime.totalCorrectionMs / 60_000);
  const wallTotalMin = floorMod(targetSolarMinutes - corrMinutes, 1440);
  const nextHour = Math.floor(wallTotalMin / 60);
  const nextMinute = wallTotalMin % 60;

  try {
    return normalizeBirthTemporal({
      ...baseInput,
      hour: nextHour,
      minute: nextMinute,
    });
  } catch {
    return baseTemporal;
  }
}

export function normalizeTemporalSafe(profile: BirthProfileState): NormalizedBirthTemporal {
  const baseInput = makeBaseInput(profile);
  try {
    return normalizeBirthTemporal(baseInput);
  } catch {
    return normalizeBirthTemporal({
      ...baseInput,
      location: 'Hà Nội',
      migrationDestination: undefined,
    });
  }
}

export function convertSolarCivilToLunar(
  year: number,
  month: number,
  day: number,
  calendarMode: CalendarMode,
  location: string,
  leapMonthPolicy: LeapMonthPolicy = 'keep',
): LunarDateResult {
  const loc = location.trim() || 'Hà Nội';
  try {
    return normalizeBirthTemporal({
      year,
      month,
      day,
      hour: 12,
      minute: 0,
      second: 0,
      location: loc,
      calendarMode,
      leapMonthPolicy,
    }).lunarActive;
  } catch {
    return normalizeBirthTemporal({
      year,
      month,
      day,
      hour: 12,
      minute: 0,
      second: 0,
      location: 'Hà Nội',
      calendarMode,
      leapMonthPolicy,
    }).lunarActive;
  }
}

export { convertLunarToSolar, getCivilMonthDays, getLunarYearLeapInfo, isValidCivilDate };

export function compile12CandidateCharts(profile: BirthProfileState): ChartIR[] {
  const baseInput = makeBaseInput(profile);
  const baseTemporal = normalizeTemporalSafe(profile);
  const charts: ChartIR[] = [];
  for (let branch = 0; branch < 12; branch++) {
    const candTemporal = adjustTemporalToTargetShichen(baseInput, baseTemporal, branch);
    charts.push(
      compileChartIR({
        temporal: candTemporal,
        gender: profile.gender,
        targetYear: profile.targetYear,
      }),
    );
  }
  return charts;
}

function mapZiweiSheet(
  primary: ZiweiChartIR,
  alt: ZiweiChartIR,
): WebZiweiSheetViewModel {
  const palacesByBranch: WebPalaceViewModel[] = primary.palaces.map((p, bIdx) => {
    const altPalace = alt.palaces[bIdx]!;
    const altMajorMap = new Map(altPalace.majorStars.map((s) => [s.name, s]));
    const altMinorMap = new Map(altPalace.minorStars.map((s) => [s.name, s]));

    const majorStars: WebStarViewModel[] = p.majorStars.map((s) => {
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

    const minorStars: WebStarViewModel[] = p.minorStars
      .filter((s) => s.category !== 'ring')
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
    const borrowedMajorStars: WebStarViewModel[] = p.borrowedMajorStars.map((s) => {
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
      majorStars,
      minorStars,
      voChinhDieu: p.voChinhDieu,
      borrowedMajorStars,
      tamKhongTypes: [...p.tamKhongTypes],
      tuLinhPresent: [...p.tuLinhPresent],
      luuDongTinh: primary.luuNien?.luuDongTinhByBranch?.[bIdx]
        ? [...primary.luuNien.luuDongTinhByBranch[bIdx]!]
        : [],
    };
  });

  return {
    silo: primary.silo,
    siloLabelVi: primary.siloNameVi,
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

function mapBaziPillar(roleVi: string, detail: BaziPillarDetailIR): WebBaziPillarViewModel {
  return {
    roleVi,
    stemVi: detail.pillar.stemVi,
    branchVi: detail.pillar.branchVi,
    stemElement: (STEM_ELEMENTS[detail.pillar.stemIndex] ?? 'Thổ') as FiveElementVi,
    branchElement: (BRANCH_ELEMENTS[detail.pillar.branchIndex] ?? 'Thổ') as FiveElementVi,
    tenGodStemVi: detail.stemTenGod,
    napAmVi: detail.napAmVi,
    tuanKhongVi: detail.tuanKhongVi.join('·'),
    hiddenStems: detail.hiddenStems.map((hs) => ({
      stemVi: hs.stemVi,
      elementVi: (STEM_ELEMENTS[hs.stemIndex] ?? 'Thổ') as FiveElementVi,
      tenGodVi: hs.tenGod,
      weightPct: Math.round(hs.weightBps / 10),
    })),
  };
}

function mapBaziViewModel(chart: ChartIR): WebBaziViewModel {
  const b = chart.bazi;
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
    daiVanList: b.daiVan.map((dv) => ({
      startAge: dv.startAge,
      endAge: dv.endAge,
      labelVi: dv.pillar.labelVi,
      tenGodVi: dv.stemTenGod,
    })),
  };
}

function mapLiuyaoViewModel(liuyao: LiuyaoChartIR, inquiryTimeLabelVi: string): WebLiuyaoViewModel {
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
      transformedRelativeVi: ln.transformedRelativeVi ?? undefined,
      transformedBranchVi: ln.transformedBranchVi ?? undefined,
      phucThanVi: phucByLine.get(ln.lineNumber) ?? null,
    })),
  };
}

function nodeToProvenanceChip(
  node: ProvenanceNode,
  conflictNodeSet: Set<string>,
): WebProvenanceChip {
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

  const kbRule = cachedKbRuleMap?.get(node.nodeId);
  const shortFact = node.matchedFacts[0] ?? `Mã ${node.nodeId}`;
  return {
    nodeId: node.nodeId,
    domain: node.domain,
    badgeText: `${siloLabel} · ${shortFact} · ${node.classicalSource}`,
    silo: node.silo,
    stratum: node.stratum,
    polarity: node.polarity,
    claimVi: node.claimVi,
    actionableAdviceVi: node.actionableAdviceVi ?? undefined,
    classicalSource: node.classicalSource,
    premisesSummaryVi:
      node.matchedFacts.length > 0
        ? node.matchedFacts.join(' ∧ ')
        : node.parentNodeIds.length > 0
          ? `Suy dẫn từ nút [${node.parentNodeIds.join(', ')}]`
          : `Khớp tiên đề ${node.nodeId}`,
    isConflictMember: conflictNodeSet.has(node.nodeId),
    ...(kbRule?.hanziOriginal ? { hanziOriginal: kbRule.hanziOriginal } : {}),
    ...(kbRule?.hanViet ? { hanViet: kbRule.hanViet } : {}),
    ...(kbRule?.literalMeaningVi ? { literalMeaningVi: kbRule.literalMeaningVi } : {}),
    ...(kbRule?.rarityPct !== undefined ? { rarityPct: kbRule.rarityPct } : {}),
    ...(kbRule?.frequencyBps !== undefined ? { frequencyBps: kbRule.frequencyBps } : {}),
    ...(kbRule?.classicalStatus ? { classicalStatus: kbRule.classicalStatus } : {}),
  };
}

function buildDomainSections(
  profile: BirthProfileState,
  chart: ChartIR,
  activeSheet: WebZiweiSheetViewModel,
  bazi: WebBaziViewModel,
  liuyao: WebLiuyaoViewModel,
  report: SolverReportIR,
  isInvariantIntersection = false,
): { sections: WebDomainSection[]; allChips: WebProvenanceChip[] } {
  const conflictNodeSet = new Set<string>();
  for (const cf of report.conflicts) {
    for (const id of cf.positiveNodeIds) conflictNodeSet.add(id);
    for (const id of cf.negativeNodeIds) conflictNodeSet.add(id);
  }

  const mappedChips = report.nodes.map((n) => nodeToProvenanceChip(n, conflictNodeSet));

  const byDomain = (domains: string[]) =>
    report.nodes
      .filter((n) => domains.includes(n.domain))
      .map((n) => nodeToProvenanceChip(n, conflictNodeSet));

  const conflictsByDomain = (domains: string[]) =>
    report.conflicts.filter((c) => domains.includes(c.domain));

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

  // Guaranteed deterministic baseline chip helper so every domain section is rich even on rare star placements
  const makeBaselineChip = (
    nodeId: string,
    badgeText: string,
    silo: string,
    claimVi: string,
    adviceVi: string,
    source: string,
    premise: string,
  ): WebProvenanceChip => ({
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
  ): WebProvenanceChip =>
    makeBaselineChip(
      nodeId,
      `${titleVi} · Phụ thuộc giờ sinh chính xác`,
      activeSheet.silo,
      claimVi,
      adviceVi,
      'Nguyên tắc lọc điểm chung theo ngày sinh',
      `invariantIntersection=true ∧ ${premise}`,
    );

  const sec1Items = byDomain(['menh', 'phuc']);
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
        'Tử Vi Đẩu Số Tân Biên & Đẩu Số Cốt Tủy Phú (Mệnh Vô Chính Diệu)',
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
            'Tử Vi Đẩu Số Tân Biên & Toàn Thư Q.1',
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
          'Tử Vi Nghiệm Lý & Đẩu Số Toàn Thư',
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

  const sec4Items = byDomain(['phu_the']);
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
          'Tử Vi Đẩu Số Tân Biên',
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
      `dayMaster=${bazi.dayMasterStemVi} ∧ scoreBps=${bazi.dayMasterScoreBps} ∧ month=${bazi.pillars[1].branchVi}`,
    ),
    ...byDomain(['tat_ach']),
  ];

  const mig = chart.temporal.migration;
  const migChip =
    mig && mig.isSignificantMigration
      ? makeBaselineChip(
          'CORE-GEO-VINCENTY',
          `Đi xa lập nghiệp · ${(mig.distanceMeters / 1000).toFixed(0)} km · Hướng Cung ${mig.palaceBranchVi}`,
          'cross',
          `Việc chuyển từ ${chart.temporal.location.canonicalName} đến ${profile.currentLocation} (khoảng ${(mig.distanceMeters / 1000).toFixed(0)} km) giúp kích hoạt thêm năng lượng của Cung ${activeSheet.palacesByBranch[mig.palaceBranch]?.palaceName} (${mig.palaceBranchVi}).`,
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
  const sec6Items = [migChip, ...byDomain(['thien_di'])];

  const activeZion = profile.activeSilo === 'nam-phai' ? chart.ziweiNamPhai : chart.ziweiToanThu;
  const ln = activeZion.luuNien;
  const luuNienBranch = ln ? ln.luuNienPalaceBranch : floorMod(profile.targetYear - 4, 12);
  const luuNienPalace = activeSheet.palacesByBranch[luuNienBranch]!;
  const daiHanBranch = ln?.activeDaiHanPalaceBranch ?? activeSheet.menhBranch;
  const daiHanPalace = activeSheet.palacesByBranch[daiHanBranch]!;

  const sec7Items: WebProvenanceChip[] = [
    makeBaselineChip(
      `CORE-LUUNIEN-${profile.targetYear}`,
      `Lưu Niên ${profile.targetYear} · Cung ${luuNienPalace.palaceName} (${luuNienPalace.branchVi}) · ĐH ${daiHanPalace.daiHanStartAge}–${daiHanPalace.daiHanEndAge}`,
      activeSheet.silo,
      `Trong năm ${profile.targetYear} (${ln?.nominalAge ?? profile.targetYear - profile.year + 1} tuổi Âm), Lưu Niên Thái Tuế nhập cung ${luuNienPalace.palaceName} (${luuNienPalace.stemVi} ${luuNienPalace.branchVi}), giao hội cùng Đại Hạn hiện hành tại cung ${daiHanPalace.palaceName} (${daiHanPalace.daiHanStartAge}–${daiHanPalace.daiHanEndAge} tuổi). Trọng tâm năm xoay quanh trục ${luuNienPalace.palaceName} và tam hợp chiếu.`,
      `Chủ động rà soát kế hoạch tài chính, công việc theo nhịp Lưu Niên ${profile.targetYear}–${profile.targetYear + 1} để đón điểm rơi thuận lợi.`,
      'Tử Vi Nghiệm Lý · Lưu Niên & Đại Hạn Pháp',
      `targetYear=${profile.targetYear} ∧ luuNienBranch=${luuNienPalace.branchVi} ∧ daiHan=${daiHanPalace.palaceName}`,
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

  const sections: WebDomainSection[] = [
    {
      id: 'menh-cuc',
      eyebrowVi: 'CHUYÊN ĐỀ 01 · TỔNG QUAN BẢN MỆNH',
      titleVi: 'Tính Cách Cốt Lõi & Đời Sống Tinh Thần',
      leadSummaryVi: 'Những nét tính cách nền tảng và chỗ dựa tinh thần của bạn.',
      items: sec1Items,
      conflicts: conflictsByDomain(['menh', 'phuc']),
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
      conflicts: conflictsByDomain(['phu_the']),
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
      conflicts: conflictsByDomain(['thien_di']),
    },
    {
      id: 'van-han-luu-nien',
      eyebrowVi: `CHUYÊN ĐỀ 07 · VẬN TRÌNH NĂM ${profile.targetYear}`,
      titleVi: `Tổng Quan Vận Trình & Điểm Rơi Năm ${profile.targetYear}`,
      leadSummaryVi: `Những điểm đáng chú ý trong năm ${profile.targetYear} và gợi ý hành động thực tế.`,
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

  return { sections, allChips };
}

export function computeFullWebBundle(
  profile: BirthProfileState,
  customCoinLines: readonly LiuyaoLineValue[] | null,
  rectState: RectificationState | null,
  inquiryNowMs: number = Date.now(),
): WebFullBundle {
  const baseInput = makeBaseInput(profile);
  let baseTemporal: NormalizedBirthTemporal;
  try {
    baseTemporal = normalizeBirthTemporal(baseInput);
  } catch {
    baseTemporal = normalizeBirthTemporal({
      ...baseInput,
      location: 'Hà Nội',
      migrationDestination: undefined,
    });
  }

  const effectiveBranch =
    profile.lockedShichenBranch !== null
      ? profile.lockedShichenBranch
      : rectState?.status === 'LOCKED' && rectState.lockedShichenBranch !== null
        ? rectState.lockedShichenBranch
        : baseTemporal.trueSolarTime.shichenBranch;

  const temporal = adjustTemporalToTargetShichen(baseInput, baseTemporal, effectiveBranch);

  const chart = compileChartIR({
    temporal,
    gender: profile.gender,
    targetYear: profile.targetYear,
  });

  const inquiryLoc = profile.currentLocation.trim() || profile.birthLocation.trim() || 'Hà Nội';
  const inquiry = castDivinationAtInstant({
    nowMs: inquiryNowMs,
    location: inquiryLoc,
    ...(customCoinLines ? { lines: customCoinLines } : {}),
  });
  const liuyaoIr: LiuyaoChartIR = inquiry.liuyao;
  const evalChart: ChartIR = { ...chart, liuyao: liuyaoIr };

  const rules = resolveProprietaryRules();
  const questionBank = resolveRectificationBank();

  let solverReport = evaluateRulesDAG(evalChart, rules, {
    careerCategory: profile.careerCategory,
  });

  // If Invariant Intersection mode is active, filter DAG nodes to the invariant intersection across surviving candidates
  if (rectState && rectState.status === 'INVARIANT_INTERSECTION') {
    const surviving = rectState.candidates.filter((c) => c.probMicro >= 50_000);
    if (surviving.length >= 2) {
      const candidateReports = surviving.map((cand) => {
        const candTemp = adjustTemporalToTargetShichen(baseInput, baseTemporal, cand.shichenBranch);
        const candChart = compileChartIR({
          temporal: candTemp,
          gender: profile.gender,
          targetYear: profile.targetYear,
        });
        return {
          shichenBranch: cand.shichenBranch,
          probMicro: cand.probMicro,
          report: evaluateRulesDAG(
            { ...candChart, liuyao: liuyaoIr },
            rules,
            { careerCategory: profile.careerCategory },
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

  const namPhaiSheet = mapZiweiSheet(chart.ziweiNamPhai, chart.ziweiToanThu);
  const toanThuSheet = mapZiweiSheet(chart.ziweiToanThu, chart.ziweiNamPhai);
  const activeSheet = profile.activeSilo === 'nam-phai' ? namPhaiSheet : toanThuSheet;
  const baziVm = mapBaziViewModel(chart);
  const liuyaoVm = mapLiuyaoViewModel(liuyaoIr, inquiry.inquiryTimeLabelVi);

  const { sections, allChips } = buildDomainSections(
    profile,
    chart,
    activeSheet,
    baziVm,
    liuyaoVm,
    solverReport,
    rectState?.status === 'INVARIANT_INTERSECTION',
  );

  const rawCanonicalChartJson = canonicalJson(chart);
  const chartSha256 = sha256Canonical(chart);
  const solverSha256 = sha256Canonical(solverReport);

  return {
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
    conflicts: solverReport.conflicts,
    chartSha256,
    solverSha256,
    rawCanonicalChartJson,
    totalKbRulesLoaded: rules.length,
    totalQuestionsLoaded: questionBank.length,
  };
}

export function initWebRectificationSession(
  profile: BirthProfileState,
  candidateCharts: readonly ChartIR[],
  userAge: number,
  temporal?: NormalizedBirthTemporal,
): RectificationSession {
  const effectiveTemporal = temporal ?? normalizeTemporalSafe(profile);
  const mode: BirthTimeCertaintyMode = profile.hourCertaintyMode ?? 'EXACT_TIME';
  const centerBranch = effectiveTemporal.trueSolarTime.shichenBranch;
  const ambiguousBranches = effectiveTemporal.uncertainty.isShichenBoundaryAmbiguous
    ? effectiveTemporal.uncertainty.candidateShichenBranches
    : [];
  const questionBank = resolveRectificationBank();

  return createRectificationSessionFromCharts(candidateCharts, {
    mode,
    birthTimeWindow: profile.birthTimeWindow,
    ambiguousBranches,
    centerBranch,
    maxQuestions: mode === 'UNKNOWN' ? 6 : 5,
    userAge,
    questionBank,
  });
}

export function initWebRectificationState(
  temporal: NormalizedBirthTemporal,
  userAge: number,
): RectificationState {
  const allBranches = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  const center = temporal.trueSolarTime.shichenBranch;
  const ambigBranches = temporal.uncertainty.isShichenBoundaryAmbiguous
    ? temporal.uncertainty.candidateShichenBranches
    : [];
  const weights = computeCertaintyPriorWeights('EXACT_TIME', ambigBranches, center);

  return createInitialRectificationState({
    candidateBranches: allBranches,
    priorWeights: weights,
    maxQuestions: 5,
    userAge,
  });
}

export function stepWebRectificationAnswer(
  state: RectificationState,
  questionId: string,
  optionId: string,
  compiledBank?: readonly RectificationQuestion[],
): RectificationState {
  const bank = compiledBank ?? resolveRectificationBank();
  return answerQuestion(state, questionId, optionId, bank);
}

export function buildRectificationViewModel(
  state: RectificationState,
  initialEntropyMillibits: number,
  hospitalVerified: boolean,
  manualLockedBranch: number | null,
  birthInputBranch: number,
  compiledBank?: readonly RectificationQuestion[],
  hourCertaintyMode: BirthTimeCertaintyMode = 'EXACT_TIME',
): WebRectificationViewModel {
  const bank = compiledBank ?? resolveRectificationBank();
  const qMap = new Map(bank.map((q) => [q.id, q]));
  const effectiveHospitalVerified = hourCertaintyMode === 'EXACT_TIME' && hospitalVerified;

  const sortedByProb = [...state.candidates].sort((a, b) => b.probMicro - a.probMicro);
  const top1 = sortedByProb[0]!;
  const top2 = sortedByProb[1] ?? { probMicro: 1 };

  const effectiveTopBranch =
    manualLockedBranch !== null
      ? manualLockedBranch
      : effectiveHospitalVerified
        ? birthInputBranch
        : top1.shichenBranch;

  const status: WebRectificationViewModel['status'] =
    manualLockedBranch !== null
      ? 'LOCKED'
      : effectiveHospitalVerified
        ? 'HOSPITAL_VERIFIED'
        : state.status === 'LOCKED'
          ? 'LOCKED'
          : state.status === 'INVARIANT_INTERSECTION'
            ? 'INVARIANT_INTERSECTION'
            : 'IN_PROGRESS';

  const selection = status === 'IN_PROGRESS' ? selectNextQuestion(state, bank) : null;

  const categoryLabelMap: Record<string, string> = {
    RETRODICTIVE_TIMELINE: 'Cột mốc cuộc đời',
    SOMATIC_MEDICAL: 'Sức khỏe & thói quen',
    KINSHIP_TOPOLOGY: 'Gia đình & người thân',
  };

  const posteriors: WebCandidatePosterior[] = state.candidates.map((c) => {
    const probMicro =
      manualLockedBranch !== null
        ? c.shichenBranch === manualLockedBranch
          ? 1_000_000
          : 0
        : effectiveHospitalVerified
          ? c.shichenBranch === birthInputBranch
            ? 1_000_000
            : 0
          : c.probMicro;
    return {
      branchIndex: c.shichenBranch,
      branchVi: `Giờ ${c.shichenBranchVi}`,
      timeRangeLabel: SHICHEN_TIME_RANGES[c.shichenBranch] ?? '',
      probPct: probMicro / 10_000,
      probMicro,
      isTop: c.shichenBranch === effectiveTopBranch,
      isBirthInput: c.shichenBranch === birthInputBranch,
    };
  });

  const answeredHistory = state.answers.map((ans) => {
    const q = qMap.get(ans.questionId);
    const opt = q?.options.find((o) => o.id === ans.optionId);
    return {
      questionId: ans.questionId,
      promptVi: q?.promptVi ?? ans.questionId,
      answerId: ans.optionId,
      answerLabelVi: opt?.labelVi ?? ans.optionId,
    };
  });

  return {
    status,
    hourCertaintyMode,
    entropyBits:
      manualLockedBranch !== null || effectiveHospitalVerified ? 0 : state.entropyMillibits / 1000,
    initialEntropyBits: Math.max(0.1, initialEntropyMillibits / 1000),
    askedCount: state.answers.length,
    maxQuestions: state.maxQuestions,
    topBranchIndex: effectiveTopBranch,
    topProbabilityPct:
      manualLockedBranch !== null || effectiveHospitalVerified ? 100 : top1.probMicro / 10_000,
    top1ToTop2Ratio:
      manualLockedBranch !== null || effectiveHospitalVerified
        ? 99.9
        : top2.probMicro > 0
          ? top1.probMicro / top2.probMicro
          : 99.9,
    posteriors,
    nextQuestion: selection
      ? {
          id: selection.question.id,
          category: selection.question.category,
          categoryLabelVi: categoryLabelMap[selection.question.category] ?? selection.question.category,
          promptVi: selection.question.promptVi,
          options: selection.question.options.map((o) => ({ id: o.id, labelVi: o.labelVi })),
        }
      : null,
    answeredHistory,
    invariantSummaryVi:
      status === 'INVARIANT_INTERSECTION'
        ? `Hệ thống tổng hợp những nhận định đúng chung trên các khung giờ sinh khả dĩ (${sortedByProb
            .filter((c) => c.probMicro >= 50_000)
            .map((c) => `Giờ ${c.shichenBranchVi}`)
            .join(', ')}) cùng ngày sinh cố định.`
        : null,
  };
}
