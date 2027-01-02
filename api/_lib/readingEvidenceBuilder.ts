/**
 * Server-side zero-PII Evidence Packet builder (thin barrel/orchestrator).
 * Pure types & extractors live in ./ziwei-reading/{evidenceTypes,evidenceExtractors,bacPhaiContext}.ts.
 */
import type {
  GroundedReadingTopic,
  GroundedReadingsBundleMap,
  HourCertaintyMode,
  ReadingEvidencePacket,
} from '../../shared/contracts/groundedReadingTypes.js';
import type {
  ChapterChartEvidenceInput,
  ReadingChapterId,
  ReadingChartMetaInput,
  ReadingDocumentV2,
  ReadingTimingContextInput,
} from '../../shared/contracts/readingDocument.js';
import {
  buildTopicEvidencePacketCore,
  type TopicAnnualInput,
} from '../../shared/engine/composer/topicEvidenceCore.js';
import {
  buildReadingDocumentV2,
  type ReadingDocumentPillarMeta,
  type SiloMatchedRuleInput,
} from '../../shared/engine/composer/readingDocumentBuilder.js';
import { lookupTanBienNapAm } from '../../shared/engine/rules/tanBienExpandedRules.js';
import { extractBacPhaiContext } from './ziwei-reading/bacPhaiContext.js';
import {
  deriveLunarSeasonVi,
  extractLunarYearBranchVi,
  extractPalaceAgeByBranch,
  extractPalaceSnapshot,
  extractSafeBazi,
  extractTamPhuongSnapshot,
  extractTimingContext,
  FORBIDDEN_PII_KEYS,
  hasConfirmedAnnualTargetYear,
  indexLayerSihuaByBranch,
  isValidAge,
  isValidBranchIndex,
  mapAppliedDefeatersToBlockedRules,
  normalizeSilo,
  sanitizePalacesForSilo,
  SHICHEN_BRANCHES,
  VALID_HEAVENLY_STEMS,
} from './ziwei-reading/evidenceExtractors.js';
import type {
  BuildEvidencePacketOptions,
  BundleForEvidenceInput,
  BundlePalaceForEvidence,
} from './ziwei-reading/evidenceTypes.js';

export type {
  BacPhaiContextExtendedInput,
  BacPhaiDaiHanSihuaContextInput,
  BacPhaiLaiNhanDungTargetInput,
  BacPhaiLaiNhanExtendedInput,
  BacPhaiLaiNhanTheDungInput,
  BacPhaiPalaceTuHoaEntryInput,
  BacPhaiPhiCungPalaceEntryInput,
  BacPhaiTuHoaItemInput,
  BuildEvidencePacketOptions,
  BundleForEvidenceInput,
  BundlePalaceForEvidence,
} from './ziwei-reading/evidenceTypes.js';
export { extractBacPhaiContext } from './ziwei-reading/bacPhaiContext.js';

const SERVER_SILO_RULES_REGISTRY = new WeakMap<object, readonly SiloMatchedRuleInput[]>();

export function attachServerSiloMatchedRules(
  bundle: object,
  rules: readonly SiloMatchedRuleInput[],
): void {
  if (rules.length > 0) {
    SERVER_SILO_RULES_REGISTRY.set(bundle, rules);
  }
}

export function getServerSiloMatchedRules(
  bundle: unknown,
): readonly SiloMatchedRuleInput[] | undefined {
  if (!bundle || typeof bundle !== 'object') return undefined;
  return SERVER_SILO_RULES_REGISTRY.get(bundle);
}

export function buildChapterEvidenceMapForBundle(
  bundle: BundleForEvidenceInput | Record<string, unknown>,
  options?: {
    readonly targetYear?: number | undefined;
    readonly timing?: ReadingTimingContextInput | undefined;
  },
): Readonly<Partial<Record<ReadingChapterId, ChapterChartEvidenceInput>>> {
  const b = bundle as BundleForEvidenceInput;
  const sheet = b.activeSheet;
  const normalizedSilo = normalizeSilo(sheet?.silo);
  const rawPalaces = Array.isArray(sheet?.palacesByBranch) ? sheet.palacesByBranch : [];
  const hourKnown =
    b.effectiveShichenBranch !== null &&
    b.effectiveShichenBranch !== undefined &&
    !sheet?.isInvariantMasked &&
    b.expertReport?.mode !== 'INVARIANT_ONLY' &&
    rawPalaces.length === 12;

  if (!hourKnown) return {};

  const lunarYearBranchVi = extractLunarYearBranchVi(b);
  const palaces = sanitizePalacesForSilo(rawPalaces, normalizedSilo, lunarYearBranchVi);

  const byName = (name: string) => palaces.find((p) => p.palaceName === name);
  const byBranch = (idx: number | null | undefined) =>
    isValidBranchIndex(idx) ? palaces.find((p) => p.branchIndex === idx) : undefined;

  const menh =
    palaces.find((p) => p.isMenh && p.palaceName === 'Mệnh') ??
    byBranch(sheet?.menhBranch) ??
    byName('Mệnh');
  const than = palaces.find((p) => p.isThan) ?? byBranch(sheet?.thanBranch);
  const phucDuc = byName('Phúc Đức');
  const quanLoc = byName('Quan Lộc');
  const taiBach = byName('Tài Bạch');
  const dienTrach = byName('Điền Trạch');
  const phuThe = byName('Phu Thê');
  const thienDi = byName('Thiên Di');
  const tatAch = byName('Tật Ách');
  const phuMau = byName('Phụ Mẫu');
  const huynhDe = byName('Huynh Đệ');

  const rawAnnual = sheet?.luuNienSummary;
  const resolvedTargetYear =
    options?.targetYear ??
    (typeof rawAnnual?.targetYear === 'number' && Number.isInteger(rawAnnual.targetYear)
      ? rawAnnual.targetYear
      : undefined);
  const annualConfirmed =
    options?.targetYear !== undefined
      ? hasConfirmedAnnualTargetYear(rawAnnual, options.targetYear)
      : rawAnnual !== undefined &&
        typeof rawAnnual.targetYear === 'number' &&
        Number.isInteger(rawAnnual.targetYear);
  const resolvedTiming =
    options?.timing ??
    (annualConfirmed && resolvedTargetYear !== undefined
      ? extractTimingContext(b, hourKnown, resolvedTargetYear, palaces)
      : undefined);
  const layerSihua = indexLayerSihuaByBranch(
    resolvedTiming?.daiHanSihua,
    resolvedTiming?.luuNienSihua,
  );
  const dhPalace = annualConfirmed
    ? byBranch(
        isValidBranchIndex(resolvedTiming?.daiHanPalaceBranch)
          ? resolvedTiming.daiHanPalaceBranch
          : isValidBranchIndex(rawAnnual?.activeDaiHanPalaceBranch)
            ? rawAnnual.activeDaiHanPalaceBranch
            : sheet?.daiHanSihua?.palaceBranchIndex,
      )
    : undefined;
  const thPalace =
    annualConfirmed && normalizedSilo !== 'bac-phai-phi-tinh'
      ? byBranch(rawAnnual?.tieuHanPalaceBranch)
      : undefined;
  const lnPalace = annualConfirmed ? byBranch(rawAnnual?.luuNienPalaceBranch) : undefined;
  const annualKyPalaces = [
    ...(resolvedTiming?.daiHanSihua ?? [])
      .filter((t) => t.transformVi === 'Hóa Kỵ')
      .map((t) => byBranch(t.branchIndex)),
    ...(resolvedTiming?.luuNienSihua ?? [])
      .filter((t) => t.transformVi === 'Hóa Kỵ')
      .map((t) => byBranch(t.branchIndex)),
  ];

  const uniquePalaces = (list: readonly (BundlePalaceForEvidence | undefined)[]) => {
    const seen = new Set<number>();
    const out: BundlePalaceForEvidence[] = [];
    for (const item of list) {
      if (!item || seen.has(item.branchIndex)) continue;
      seen.add(item.branchIndex);
      out.push(item);
    }
    return out;
  };

  const makeEntry = (
    chapterId: ReadingChapterId,
    primaries: readonly (BundlePalaceForEvidence | undefined)[],
    companions: readonly (BundlePalaceForEvidence | undefined)[],
    focusForTamPhuong?: BundlePalaceForEvidence,
  ): ChapterChartEvidenceInput => {
    const pList = uniquePalaces(primaries);
    const pBranches = new Set(pList.map((p) => p.branchIndex));
    const cList = uniquePalaces(companions).filter((c) => !pBranches.has(c.branchIndex));
    const anchor = focusForTamPhuong ?? pList[0];
    return {
      chapterId,
      primaryPalaces: pList.map((p) => extractPalaceSnapshot(p, layerSihua, normalizedSilo)),
      companionPalaces: cList.map((p) => extractPalaceSnapshot(p, layerSihua, normalizedSilo)),
      ...(anchor ? { tamPhuong: extractTamPhuongSnapshot(anchor, palaces, layerSihua, normalizedSilo) } : {}),
    };
  };

  return {
    'ban-than': makeEntry('ban-than', [menh, phucDuc], [than, thienDi, quanLoc, taiBach], menh),
    nghe: makeEntry('nghe', [quanLoc], [menh, taiBach, thienDi], quanLoc),
    'tai-dien': makeEntry('tai-dien', [taiBach, dienTrach], [phucDuc, quanLoc, menh], taiBach),
    'tinh-cam': makeEntry('tinh-cam', [phuThe], [phucDuc, quanLoc, thienDi], phuThe),
    // Tật Ách strictly carries factual palace & Tam Phương star placement only — zero II.11/medical rules.
    'tat-ach': makeEntry('tat-ach', [tatAch], [phuMau, huynhDe, dienTrach], tatAch),
    'theo-nam': makeEntry(
      'theo-nam',
      [dhPalace, thPalace, lnPalace],
      [menh, ...annualKyPalaces],
      dhPalace ?? thPalace ?? lnPalace,
    ),
  };
}

/**
 * Recursively verifies that no forbidden PII key appears anywhere in an object graph.
 */
export function findForbiddenPiiKeys(value: unknown, prefix = ''): string[] {
  const hits: string[] = [];
  if (!value || typeof value !== 'object') return hits;
  if (Array.isArray(value)) {
    value.forEach((item, idx) => {
      hits.push(...findForbiddenPiiKeys(item, `${prefix}[${idx}]`));
    });
    return hits;
  }
  for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (FORBIDDEN_PII_KEYS.has(key)) {
      hits.push(path);
    }
    hits.push(...findForbiddenPiiKeys(val, path));
  }
  return hits;
}

export function buildReadingEvidencePacket(
  bundle: BundleForEvidenceInput | Record<string, unknown>,
  topic: GroundedReadingTopic,
  options?: BuildEvidencePacketOptions,
): ReadingEvidencePacket {
  const b = bundle as BundleForEvidenceInput;
  const sheet = b.activeSheet;
  const palaces = Array.isArray(sheet?.palacesByBranch) ? sheet.palacesByBranch : [];
  const hourKnown =
    b.effectiveShichenBranch !== null &&
    b.effectiveShichenBranch !== undefined &&
    !sheet?.isInvariantMasked &&
    b.expertReport?.mode !== 'INVARIANT_ONLY' &&
    palaces.length === 12;

  const hourCertaintyMode: HourCertaintyMode =
    options?.hourCertaintyMode ?? (hourKnown ? 'EXACT_TIME' : 'UNKNOWN');

  const rawStem = b.temporal?.pillars?.lunarYearPillar?.stemVi;
  const lunarYearStemVi = typeof rawStem === 'string' && VALID_HEAVENLY_STEMS.has(rawStem) ? rawStem : undefined;
  const lunarYearBranchVi = extractLunarYearBranchVi(b);
  const normalizedSilo = normalizeSilo(sheet?.silo);
  const effectivePalaces = hourKnown
    ? sanitizePalacesForSilo(palaces, normalizedSilo, lunarYearBranchVi)
    : [];
  const lunarSeasonVi = deriveLunarSeasonVi(
    b.temporal?.lunarActive?.effectiveLunarMonth ?? b.temporal?.lunarActive?.lunarMonth,
  );
  const shichenBranchVi =
    hourKnown &&
    typeof b.effectiveShichenBranch === 'number' &&
    Number.isInteger(b.effectiveShichenBranch) &&
    b.effectiveShichenBranch >= 0 &&
    b.effectiveShichenBranch < SHICHEN_BRANCHES.length
      ? SHICHEN_BRANCHES[b.effectiveShichenBranch]
      : undefined;
  const napAmElementVi = lookupTanBienNapAm(sheet?.napAmVi)?.elementVi;

  const rawAnnual = sheet?.luuNienSummary;
  const annual: TopicAnnualInput | undefined =
    hourKnown && rawAnnual && typeof rawAnnual.targetYear === 'number' && Number.isInteger(rawAnnual.targetYear)
      ? {
          targetYear: rawAnnual.targetYear,
          ...(typeof rawAnnual.yearCanChiVi === 'string' ? { yearCanChiVi: rawAnnual.yearCanChiVi } : {}),
          luuNienPalaceBranch: isValidBranchIndex(rawAnnual.luuNienPalaceBranch)
            ? rawAnnual.luuNienPalaceBranch
            : null,
          tieuHanPalaceBranch:
            normalizedSilo !== 'bac-phai-phi-tinh' && isValidBranchIndex(rawAnnual.tieuHanPalaceBranch)
              ? rawAnnual.tieuHanPalaceBranch
              : null,
          activeDaiHanPalaceBranch: isValidBranchIndex(rawAnnual.activeDaiHanPalaceBranch)
            ? rawAnnual.activeDaiHanPalaceBranch
            : null,
        }
      : undefined;

  const expectedPacketTargetYear = annual?.targetYear ?? b.bazi?.luuNien?.targetYear;
  const confirmedPacketNominalAge =
    annual && isValidAge(rawAnnual?.nominalAge) ? rawAnnual.nominalAge : undefined;
  const safeBazi = extractSafeBazi(
    b.bazi,
    hourKnown,
    expectedPacketTargetYear,
    confirmedPacketNominalAge,
  );

  const packet = buildTopicEvidencePacketCore(
    {
      silo: normalizedSilo,
      hourKnown,
      hourCertaintyMode,
      palacesByBranch: effectivePalaces,
      ...(hourKnown && typeof sheet?.menhBranch === 'number' ? { menhBranch: sheet.menhBranch } : {}),
      ...(hourKnown && typeof sheet?.thanBranch === 'number' ? { thanBranch: sheet.thanBranch } : {}),
      ...(hourKnown && lunarYearStemVi ? { lunarYearStemVi } : {}),
      ...(hourKnown && lunarYearBranchVi ? { lunarYearBranchVi } : {}),
      ...(lunarSeasonVi ? { lunarSeasonVi } : {}),
      ...(shichenBranchVi ? { shichenBranchVi } : {}),
      ...(napAmElementVi ? { napAmElementVi } : {}),
      ...(annual ? { annual } : {}),
      bazi: safeBazi,
    },
    topic,
    options?.baziEvaluatorOverrides ? { baziEvaluatorOverrides: options.baziEvaluatorOverrides } : undefined,
  );

  const rawAppliedDefeaters =
    b.solverReport?.appliedDefeaters ?? b.solverReport?.applied_defeaters;
  const blockedOrAbstained = mapAppliedDefeatersToBlockedRules(rawAppliedDefeaters, packet);
  if (blockedOrAbstained === packet.blockedOrAbstained) {
    return packet;
  }
  return {
    ...packet,
    blockedOrAbstained,
  };
}

export function buildReadingDocumentForBundle(
  bundle: BundleForEvidenceInput | Record<string, unknown>,
  precomputedReadings?: GroundedReadingsBundleMap,
  options?: {
    readonly hourCertaintyMode?: HourCertaintyMode | undefined;
    readonly targetYear?: number | undefined;
    readonly siloMatchedRules?: readonly SiloMatchedRuleInput[] | undefined;
  },
): ReadingDocumentV2 {
  const b = bundle as BundleForEvidenceInput;
  const sheet = b.activeSheet;
  const palaces = Array.isArray(sheet?.palacesByBranch) ? sheet.palacesByBranch : [];
  const hourKnown =
    b.effectiveShichenBranch !== null &&
    b.effectiveShichenBranch !== undefined &&
    !sheet?.isInvariantMasked &&
    b.expertReport?.mode !== 'INVARIANT_ONLY' &&
    palaces.length === 12;

  const hourCertaintyMode: HourCertaintyMode =
    options?.hourCertaintyMode ?? (hourKnown ? 'EXACT_TIME' : 'UNKNOWN');

  const normalizedSilo = normalizeSilo(sheet?.silo);
  const rawStem = b.temporal?.pillars?.lunarYearPillar?.stemVi;
  const lunarYearStemVi =
    typeof rawStem === 'string' && VALID_HEAVENLY_STEMS.has(rawStem) ? rawStem : undefined;
  const lunarYearBranchVi = extractLunarYearBranchVi(b);
  const palacesForDoc = hourKnown
    ? sanitizePalacesForSilo(palaces, normalizedSilo, lunarYearBranchVi)
    : [];
  const lunarYearCanChiVi =
    typeof b.temporal?.pillars?.lunarYearPillar?.labelVi === 'string'
      ? b.temporal.pillars.lunarYearPillar.labelVi
      : undefined;
  const effMonth = b.temporal?.lunarActive?.effectiveLunarMonth ?? b.temporal?.lunarActive?.lunarMonth;
  const calMonth = b.temporal?.lunarActive?.lunarMonth;
  const lunarMonth = typeof effMonth === 'number' && Number.isInteger(effMonth) ? effMonth : undefined;
  const calendarLunarMonth =
    typeof calMonth === 'number' && Number.isInteger(calMonth) ? calMonth : lunarMonth;
  const isLeapMonth = Boolean(b.temporal?.lunarActive?.isLeapMonth);
  const lunarSeasonVi = deriveLunarSeasonVi(lunarMonth);

  const shichenBranchVi =
    hourKnown &&
    typeof b.effectiveShichenBranch === 'number' &&
    Number.isInteger(b.effectiveShichenBranch) &&
    b.effectiveShichenBranch >= 0 &&
    b.effectiveShichenBranch < SHICHEN_BRANCHES.length
      ? SHICHEN_BRANCHES[b.effectiveShichenBranch]
      : undefined;

  const rawAnnual = sheet?.luuNienSummary;
  const targetYear =
    options?.targetYear ??
    (typeof rawAnnual?.targetYear === 'number' && Number.isInteger(rawAnnual.targetYear)
      ? rawAnnual.targetYear
      : typeof b.bazi?.luuNien?.targetYear === 'number'
        ? b.bazi.luuNien.targetYear
        : new Date().getUTCFullYear());

  const annualMatchesTargetYear = hasConfirmedAnnualTargetYear(rawAnnual, targetYear);

  const annual: TopicAnnualInput | undefined =
    hourKnown && annualMatchesTargetYear && rawAnnual
      ? {
          targetYear: rawAnnual.targetYear!,
          ...(typeof rawAnnual.yearCanChiVi === 'string' ? { yearCanChiVi: rawAnnual.yearCanChiVi } : {}),
          luuNienPalaceBranch: isValidBranchIndex(rawAnnual.luuNienPalaceBranch)
            ? rawAnnual.luuNienPalaceBranch
            : null,
          tieuHanPalaceBranch:
            normalizedSilo !== 'bac-phai-phi-tinh' && isValidBranchIndex(rawAnnual.tieuHanPalaceBranch)
              ? rawAnnual.tieuHanPalaceBranch
              : null,
          activeDaiHanPalaceBranch: isValidBranchIndex(rawAnnual.activeDaiHanPalaceBranch)
            ? rawAnnual.activeDaiHanPalaceBranch
            : null,
        }
      : undefined;

  const confirmedNominalAge =
    annualMatchesTargetYear && isValidAge(rawAnnual?.nominalAge)
      ? rawAnnual.nominalAge
      : undefined;
  const safeBazi = extractSafeBazi(b.bazi, hourKnown, targetYear, confirmedNominalAge);

  const baziPillarsMeta: readonly ReadingDocumentPillarMeta[] | undefined = b.bazi?.pillars?.map((p) => {
    const napAm = 'napAmVi' in p && typeof p.napAmVi === 'string' ? p.napAmVi : undefined;
    return {
      roleVi: p.roleVi,
      stemVi: p.stemVi,
      branchVi: p.branchVi,
      ...(napAm ? { napAmVi: napAm } : {}),
    };
  });

  const timing = extractTimingContext(b, hourKnown, targetYear, palacesForDoc);
  const palaceAgeByBranch = extractPalaceAgeByBranch(palacesForDoc, hourKnown);
  const chapterEvidenceById = hourKnown
    ? buildChapterEvidenceMapForBundle(b, { targetYear, timing })
    : undefined;
  const chartMeta: ReadingChartMetaInput = {
    ...(typeof sheet?.cucNameVi === 'string' ? { cucNameVi: sheet.cucNameVi } : {}),
    ...(typeof sheet?.menhCucRelationVi === 'string' ? { menhCucRelationVi: sheet.menhCucRelationVi } : {}),
    ...(typeof sheet?.amDuongLyVi === 'string' ? { amDuongLyVi: sheet.amDuongLyVi } : {}),
    ...(typeof sheet?.yinYangLabelVi === 'string' ? { yinYangLabelVi: sheet.yinYangLabelVi } : {}),
    ...(typeof sheet?.napAmVi === 'string' ? { napAmVi: sheet.napAmVi } : {}),
    ...(lunarSeasonVi ? { lunarSeasonVi } : {}),
    ...(hourKnown && typeof sheet?.menhChu === 'string' ? { menhChu: sheet.menhChu } : {}),
    ...(hourKnown && typeof sheet?.thanChu === 'string' ? { thanChu: sheet.thanChu } : {}),
  };

  const rawSiloRules =
    hourKnown && normalizedSilo !== 'nam-phai'
      ? (options?.siloMatchedRules ?? getServerSiloMatchedRules(bundle))
      : undefined;
  const filteredSiloRules = rawSiloRules?.filter(
    (r) => r.silo === normalizedSilo && r.domain !== 'tat_ach',
  );
  const bacPhaiContext =
    hourKnown && normalizedSilo === 'bac-phai-phi-tinh'
      ? extractBacPhaiContext(sheet, palaces, hourKnown, timing, timing?.banMenhSihua)
      : undefined;

  const rawDayAmbiguity = b.temporal?.uncertainty?.isSolarTermDayAmbiguity;
  const isSolarTermDayAmbiguity =
    typeof rawDayAmbiguity === 'boolean'
      ? rawDayAmbiguity
      : Boolean(b.temporal?.uncertainty?.isSolarTermBoundaryAmbiguous);
  const solarTermNameVi =
    typeof b.temporal?.solarTerm?.termNameVi === 'string' && b.temporal.solarTerm.termNameVi.trim()
      ? b.temporal.solarTerm.termNameVi.trim()
      : undefined;

  return buildReadingDocumentV2({
    silo: normalizedSilo,
    hourKnown,
    hourCertaintyMode,
    targetYear,
    palacesByBranch: palacesForDoc,
    ...(isSolarTermDayAmbiguity ? { isSolarTermDayAmbiguity: true } : {}),
    ...(solarTermNameVi ? { solarTermNameVi } : {}),
    ...(hourKnown && typeof sheet?.menhBranch === 'number' ? { menhBranch: sheet.menhBranch } : {}),
    ...(hourKnown && typeof sheet?.thanBranch === 'number' ? { thanBranch: sheet.thanBranch } : {}),
    ...(typeof sheet?.cucNameVi === 'string' ? { cucNameVi: sheet.cucNameVi } : {}),
    ...(typeof sheet?.menhCucRelationVi === 'string' ? { menhCucRelationVi: sheet.menhCucRelationVi } : {}),
    ...(typeof sheet?.amDuongLyVi === 'string' ? { amDuongLyVi: sheet.amDuongLyVi } : {}),
    ...(typeof sheet?.yinYangLabelVi === 'string' ? { yinYangLabelVi: sheet.yinYangLabelVi } : {}),
    ...(typeof sheet?.napAmVi === 'string' ? { napAmVi: sheet.napAmVi } : {}),
    ...(hourKnown && lunarYearStemVi ? { lunarYearStemVi } : {}),
    ...(lunarYearCanChiVi ? { lunarYearCanChiVi } : {}),
    ...(lunarMonth !== undefined ? { lunarMonth } : {}),
    ...(calendarLunarMonth !== undefined ? { calendarLunarMonth } : {}),
    isLeapMonth,
    ...(lunarSeasonVi ? { lunarSeasonVi } : {}),
    ...(shichenBranchVi ? { shichenBranchVi } : {}),
    ...(annual ? { annual } : {}),
    ...(timing ? { timing } : {}),
    ...(Object.keys(chartMeta).length > 0 ? { chartMeta } : {}),
    ...(palaceAgeByBranch ? { palaceAgeByBranch } : {}),
    ...(chapterEvidenceById ? { chapterEvidenceById } : {}),
    ...(safeBazi ? { bazi: safeBazi } : {}),
    ...(baziPillarsMeta ? { baziPillarsMeta } : {}),
    ...(precomputedReadings ? { precomputedReadings } : {}),
    ...(filteredSiloRules && filteredSiloRules.length > 0 ? { siloMatchedRules: filteredSiloRules } : {}),
    ...(bacPhaiContext ? { bacPhaiContext } : {}),
  });
}
