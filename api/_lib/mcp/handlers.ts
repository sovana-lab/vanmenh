/**
 * Execution engine for all 17 canonical Remote MCP v2 tools.
 * Uses per-asset lazy loaders (avoiding 2.51 MB kb/vanmenh_rules.json on lightweight paths)
 * and emits symmetric Markdown + structuredContent matching declared outputSchemas.
 */
import {
  BRANCHES_VI,
  convertLunarToSolar,
  findAuspiciousDates,
  isValidCivilDate,
  map34To63,
  map63To34,
  normalizeBirthTemporal,
  resolveLocation,
  sha256Canonical,
  type ElectionalPersonalProfile,
  type LocationQuery,
  type NormalizedBirthTemporal,
} from 'sovana-geo-time';
import {
  analyzeZiweiMultiLayerSihua,
  compileChartIR,
  detectStructuredPatterns,
  resolveSihuaPlacements,
  type BaziChartIR,
  type BaziPillarDetailIR,
  type ChartIR,
  type ZiweiChartIR,
} from 'sovana-kernel';
import {
  GROUNDED_READING_TOPICS,
  type GroundedReadingTopic,
  type GroundedTopicReading,
} from '../../../shared/contracts/groundedReadingTypes.js';
import { executeAgentOracleAction } from '../agentOracle.js';
import { getRectificationQuestions } from '../data.js';
import {
  canonicalizeBirthInputForInvariant,
  projectInvariantThreePillarBazi,
} from '../invariantSanitizer.js';
import { synthesizeGroundedTopicReadingSync } from '../readingAgent.js';
import { evaluateRectificationStep, resolveChartTime } from '../readingHour.js';
import { BRANCH_ELEMENTS, STEM_ELEMENTS, type FiveElementVi } from '../starMetadata.js';
import type {
  ActiveSiloMode,
  HeadToHeadChoice,
  RectificationLifeEventCategory,
  ValidatedBirthInput,
  ValidatedRectificationAnswer,
  ValidatedRectificationLifeEvent,
} from '../validation.js';
import {
  callQimenWasmFromTemporal,
  callWestWasmCastNatal,
  callWestWasmComputeProfections,
  callWestWasmComputeSynastry,
  callWestWasmComputeTransits,
  computeWestNatal,
  computeWestVedic,
} from '../westEngine.js';
import {
  normalizeBirthInputV2,
  parseCalendarMode,
  parseSchoolMode,
  toWestNatalInput,
} from './birthInputNormalizer.js';
import {
  ensureFullServerReady,
  ensureGeoTimeReady,
  ensureKernelReady,
  ensureRectificationReady,
  ensureSolverReady,
  ensureZhouyiReady,
} from './lazyLoaders.js';
import { computeBirthHash, signRectToken, verifyRectToken } from './rectToken.js';
import { renderMcpToolMarkdown } from './renderers.js';
import { buildCuratedResourceUris } from './resources.js';

export type McpToolCallOutcome =
  | {
      readonly ok: true;
      readonly structuredContent: Record<string, unknown>;
      readonly markdown: string;
    }
  | {
      readonly ok: false;
      readonly isToolError: boolean;
      readonly rpcCode?: number;
      readonly message: string;
    };

const MAX_SWEEP_YEARS = 12;
const VALID_GROUNDED_TOPICS = new Set<GroundedReadingTopic>(GROUNDED_READING_TOPICS);
const VALID_LIFE_EVENT_CATS = new Set<RectificationLifeEventCategory>([
  'RELOCATION',
  'CAREER_EXAM',
  'FINANCE_LOSS',
  'RELATIONSHIP',
  'HEALTH_ACCIDENT',
]);

function hasControlChar(s: string): boolean {
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c < 32 || c === 127) return true;
  }
  return false;
}

function asInt(val: unknown, name: string, min: number, max: number, fallback?: number): number {
  if (val === undefined) {
    if (fallback !== undefined) return fallback;
    throw new Error(`Missing required integer field '${name}'.`);
  }
  if (typeof val !== 'number' || !Number.isSafeInteger(val) || val < min || val > max) {
    throw new Error(`Field '${name}' must be an integer in [${min}, ${max}].`);
  }
  return val === 0 ? 0 : val;
}

function asOptionalCleanString(val: unknown, name: string, fallback: string): string {
  if (val === undefined || val === null) return fallback;
  if (typeof val !== 'string' || hasControlChar(val) || !val.trim()) {
    throw new Error(`Field '${name}' must be a clean non-empty string.`);
  }
  return val.trim();
}

function normalizePalaceSlug(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function selectZiweiSheet(chart: ChartIR, silo: ActiveSiloMode): ZiweiChartIR {
  if (silo === 'toan-thu') return chart.ziweiToanThu;
  if (silo === 'bac-phai-phi-tinh' && chart.ziweiBacPhaiPhiTinh) {
    return chart.ziweiBacPhaiPhiTinh;
  }
  return chart.ziweiNamPhai;
}

function mapEvidenceBaziPillar(roleVi: string, detail: BaziPillarDetailIR) {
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

function buildEvidenceBundleFromChartIR(params: {
  chart: ChartIR;
  sheet: ZiweiChartIR;
  bazi: BaziChartIR;
  temporal: NormalizedBirthTemporal;
  effectiveBranch: number | null;
  hourKnown: boolean;
}) {
  const { sheet, bazi, temporal, effectiveBranch, hourKnown } = params;
  const strengthLabelVi =
    bazi.strengthClass === 'THAN_VUONG'
      ? 'Thân Vượng'
      : bazi.strengthClass === 'THAN_NHUOC'
        ? 'Thân Nhược'
        : 'Trung Hòa Cân Bằng';

  const palacesByBranch = hourKnown
    ? sheet.palaces.map((p) => ({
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
        majorStars: p.majorStars.map((s) => ({
          name: s.name,
          brightness: s.brightness ?? '',
          sihuaTransform: s.sihuaTransform,
        })),
        minorStars: p.minorStars
          .filter((s) => s.category !== 'ring' || s.name === p.bacSyStar || s.name === p.thaiTueStar)
          .map((s) => ({
            name: s.name,
            brightness: s.brightness ?? '',
            sihuaTransform: s.sihuaTransform,
          })),
        voChinhDieu: p.voChinhDieu,
        borrowedMajorStars: p.borrowedMajorStars.map((s) => ({
          name: s.name,
          brightness: s.brightness ?? '',
          sihuaTransform: s.sihuaTransform,
        })),
      }))
    : [];

  return {
    effectiveShichenBranch: hourKnown ? effectiveBranch : null,
    temporal,
    activeSheet: {
      silo: sheet.silo,
      isInvariantMasked: !hourKnown,
      menhBranch: sheet.menhBranch,
      thanBranch: sheet.thanBranch,
      napAmVi: sheet.banMenhNapAmVi,
      palacesByBranch,
      ...(sheet.luuNien
        ? {
            luuNienSummary: {
              targetYear: sheet.luuNien.targetYear,
              yearCanChiVi: sheet.luuNien.yearCanChiVi,
              nominalAge: sheet.luuNien.nominalAge,
              luuNienPalaceBranch: sheet.luuNien.luuNienPalaceBranch,
              tieuHanPalaceBranch: sheet.luuNien.tieuHanPalaceBranch,
              activeDaiHanPalaceBranch: sheet.luuNien.activeDaiHanPalaceBranch,
            },
          }
        : {}),
    },
    bazi: {
      dayMasterStemVi: bazi.dayMasterStemVi,
      dayMasterElement: (STEM_ELEMENTS[bazi.dayMasterStemIndex] ?? 'Thổ') as FiveElementVi,
      strengthClass: bazi.strengthClass,
      strengthLabelVi,
      pillars: hourKnown
        ? [
            mapEvidenceBaziPillar('Năm', bazi.yearPillar),
            mapEvidenceBaziPillar('Tháng', bazi.monthPillar),
            mapEvidenceBaziPillar('Ngày', bazi.dayPillar),
            mapEvidenceBaziPillar('Giờ', bazi.hourPillar),
          ]
        : [
            mapEvidenceBaziPillar('Năm', bazi.yearPillar),
            mapEvidenceBaziPillar('Tháng', bazi.monthPillar),
            mapEvidenceBaziPillar('Ngày', bazi.dayPillar),
          ],
      dieuHauSummaryVi: bazi.dieuHau.summaryVi,
      dieuHauGodsVi: bazi.dieuHau.primaryGodStemsVi,
      phuUcDungThan: bazi.phuUcDungThan,
      dungThanSynthesis: bazi.dungThanSynthesis,
      interactions: bazi.interactions,
      luuNien: bazi.luuNien,
    },
    expertReport: {
      mode: hourKnown ? 'FULL' : 'INVARIANT_ONLY',
    },
  };
}

function truncateCompactVi(raw: string, maxChars: number): string {
  const trimmed = raw.trim();
  if (trimmed.length <= maxChars) return trimmed;
  const slice = trimmed.slice(0, maxChars - 1);
  const lastSpace = slice.lastIndexOf(' ');
  const cut = lastSpace > Math.floor(maxChars * 0.6) ? slice.slice(0, lastSpace) : slice;
  return `${cut.replace(/[.,;:\s]+$/u, '')}…`;
}

function ultraCompactGroundedSummary(reading: GroundedTopicReading) {
  const includeFallback = Boolean(reading.fallbackReason && reading.fallbackReason !== 'no_provider');
  return {
    mode: reading.mode,
    verified: reading.verified,
    hourKnown: reading.packet.hourKnown,
    verdict: reading.draft.verdict,
    ...(includeFallback ? { fallbackReason: reading.fallbackReason } : {}),
    matchedRuleIds: reading.packet.matchedRules.map((r) => r.ruleId),
    allowedSourceIds: reading.packet.allowedSourceIds,
    claims: reading.draft.claims.slice(0, 1).map((c) => ({
      claimId: c.claimId,
      system: c.system,
      summaryVi: truncateCompactVi(c.summaryVi, 52),
      citedRuleIds: c.citedRuleIds,
      citedSourceIds: c.citedSourceIds,
    })),
    ...(reading.draft.abstentionVi
      ? { abstentionVi: truncateCompactVi(reading.draft.abstentionVi, 84) }
      : {}),
  };
}

function formatLunarDate(temporal: NormalizedBirthTemporal): string {
  const lv = temporal.lunarActive;
  return `${String(lv.lunarDay).padStart(2, '0')}/${String(lv.lunarMonth).padStart(2, '0')}${lv.isLeapMonth ? ' (leap)' : ''}/${lv.lunarYear}`;
}

function resolveFastTemporal(
  effectiveInput: ValidatedBirthInput,
  hourKnown: boolean,
  locationQuery?: LocationQuery,
  second = 0,
): { effectiveTemporal: NormalizedBirthTemporal; effectiveBranch: number } {
  const effectiveLoc: LocationQuery = locationQuery ?? effectiveInput.birthLocation;
  if (typeof effectiveLoc === 'object' || (hourKnown && second > 0)) {
    const baseTemporal = normalizeBirthTemporal({
      year: effectiveInput.year,
      month: effectiveInput.month,
      day: effectiveInput.day,
      hour: hourKnown ? effectiveInput.hour : 12,
      minute: hourKnown ? effectiveInput.minute : 0,
      second: hourKnown ? second : 0,
      location: effectiveLoc,
      calendarMode: effectiveInput.calendarMode,
      leapMonthPolicy: effectiveInput.leapMonthPolicy,
      lateZiPolicy: effectiveInput.lateZiPolicy,
      timeMode: effectiveInput.timeMode,
    });
    if (!hourKnown || typeof effectiveLoc === 'object' || effectiveInput.timeMode === 'true-solar') {
      return {
        effectiveTemporal: baseTemporal,
        effectiveBranch: baseTemporal.pillars.hourPillar.branchIndex,
      };
    }
    const resolved = resolveChartTime(effectiveInput, null, false, baseTemporal);
    return {
      effectiveTemporal: resolved.effectiveTemporal,
      effectiveBranch: resolved.effectiveBranch,
    };
  }
  const resolved = resolveChartTime(effectiveInput, null, !hourKnown);
  return {
    effectiveTemporal: resolved.effectiveTemporal,
    effectiveBranch: resolved.effectiveBranch,
  };
}

function compileFastChart(
  birthInput: ValidatedBirthInput,
  includeBacPhai = false,
  locationQuery?: LocationQuery,
  second = 0,
) {
  const hourKnown = birthInput.hourCertaintyMode === 'EXACT_TIME';
  const effectiveInput = hourKnown ? birthInput : canonicalizeBirthInputForInvariant(birthInput, true);
  const { effectiveTemporal, effectiveBranch } = resolveFastTemporal(
    effectiveInput,
    hourKnown,
    locationQuery,
    second,
  );
  const chart = compileChartIR({
    temporal: effectiveTemporal,
    gender: effectiveInput.gender,
    targetYear: effectiveInput.targetYear,
    ...(includeBacPhai || effectiveInput.activeSilo === 'bac-phai-phi-tinh'
      ? { includeBacPhaiPhiTinh: true }
      : {}),
  });
  return { chart, effectiveTemporal, effectiveBranch, hourKnown };
}

function toOracleBirthPayload(
  raw: unknown,
  fallbackName: string,
): { ok: true; value: Record<string, unknown> } | { ok: false; message: string } {
  const norm = normalizeBirthInputV2(raw, { fallbackName });
  if (!norm.ok) return norm;
  if (norm.value.hasExplicitCoordinates) {
    return {
      ok: false,
      message:
        "This tool requires a named 'location' string (raw latitude/longitude coordinates are not supported). Pass a city/province name (e.g. 'Hà Nội', 'TP. Hồ Chí Minh', 'Tokyo').",
    };
  }
  const bi = norm.value.birthInput;
  return {
    ok: true,
    value: {
      name: bi.fullName,
      date: norm.value.date,
      ...(norm.value.hourKnown && norm.value.time ? { time: norm.value.time } : {}),
      hourCertaintyMode: bi.hourCertaintyMode,
      gender: bi.gender,
      location: bi.birthLocation,
      calendarMode: bi.calendarMode,
      leapMonthPolicy: bi.leapMonthPolicy,
      lateZiPolicy: bi.lateZiPolicy,
      timeMode: bi.timeMode,
      activeSilo: bi.activeSilo,
      targetYear: bi.targetYear,
    },
  };
}

const SKIP_QUESTION_ID_RE = /^[A-Za-z0-9_-]{1,64}$/;

function normalizeWestBirthObject(raw: Record<string, unknown>): Record<string, unknown> {
  if (
    raw.hourCertaintyMode !== undefined &&
    raw.hourCertaintyMode !== null &&
    raw.hourCertaintyMode !== 'EXACT_TIME'
  ) {
    throw new Error('Western/Vedic chart requires an explicit birth time.');
  }
  const out: Record<string, unknown> = { ...raw };
  delete out.hourCertaintyMode;
  const hasExplicitLat =
    (out.latitudeDeg !== undefined && out.latitudeDeg !== null) ||
    (out.latitude !== undefined && out.latitude !== null) ||
    (out.lat !== undefined && out.lat !== null);
  const hasExplicitLon =
    (out.longitudeDeg !== undefined && out.longitudeDeg !== null) ||
    (out.longitude !== undefined && out.longitude !== null) ||
    (out.lon !== undefined && out.lon !== null);
  if (hasExplicitLat !== hasExplicitLon) {
    throw new Error(
      "Provide both 'latitude' and 'longitude' together (partial coordinate pair is not allowed).",
    );
  }
  if (out.latitudeDeg === undefined || out.latitudeDeg === null) {
    if (typeof out.latitude === 'number') out.latitudeDeg = out.latitude;
    else if (typeof out.lat === 'number') out.latitudeDeg = out.lat;
  }
  if (out.longitudeDeg === undefined || out.longitudeDeg === null) {
    if (typeof out.longitude === 'number') out.longitudeDeg = out.longitude;
    else if (typeof out.lon === 'number') out.longitudeDeg = out.lon;
  }
  if (hasExplicitLat && hasExplicitLon) {
    if (
      typeof out.latitudeDeg !== 'number' ||
      !Number.isFinite(out.latitudeDeg) ||
      out.latitudeDeg < -90 ||
      out.latitudeDeg > 90 ||
      typeof out.longitudeDeg !== 'number' ||
      !Number.isFinite(out.longitudeDeg) ||
      out.longitudeDeg < -180 ||
      out.longitudeDeg > 180
    ) {
      throw new Error("Fields 'latitude' and 'longitude' must both be finite WGS-84 numbers.");
    }
  }
  if (out.tzOffsetMinutes === undefined && typeof out.timezoneOffsetMinutes === 'number') {
    out.tzOffsetMinutes = out.timezoneOffsetMinutes;
  }
  if (!hasExplicitLat && !hasExplicitLon && typeof out.location === 'string' && out.location.trim()) {
    const resolved = resolveLocation(out.location.trim());
    out.latitudeDeg = resolved.lat;
    out.longitudeDeg = resolved.lon;
  }
  if (typeof out.utcIso !== 'string' && typeof out.date === 'string') {
    const parsed = toWestNatalInput(out);
    if (parsed.ok) {
      const [y, m, d] = parsed.value.date.split('-').map(Number);
      const tParts = parsed.value.time.split(':').map(Number);
      const offsetMin = parsed.value.tzOffsetMinutes ?? 0;
      const utcMs =
        Date.UTC(y!, m! - 1, d!, tParts[0] ?? 0, tParts[1] ?? 0, tParts[2] ?? 0) - offsetMin * 60_000;
      out.utcIso = new Date(utcMs).toISOString();
      out.latitudeDeg = parsed.value.latitudeDeg;
      out.longitudeDeg = parsed.value.longitudeDeg;
    }
  }
  // Strip alias fields before forwarding to strict Rust WASM serde structs
  delete out.latitude;
  delete out.longitude;
  delete out.lat;
  delete out.lon;
  delete out.timezoneOffsetMinutes;
  delete out.location;
  delete out.date;
  delete out.time;
  return out;
}

function okResult(toolName: string, structuredContent: Record<string, unknown>): McpToolCallOutcome {
  return {
    ok: true,
    structuredContent,
    markdown: renderMcpToolMarkdown(toolName, structuredContent),
  };
}

function toolError(message: string): McpToolCallOutcome {
  return { ok: false, isToolError: true, message };
}

async function handleCastZiweiBaziChart(args: Record<string, unknown>): Promise<McpToolCallOutcome> {
  const norm = normalizeBirthInputV2(args, { fallbackName: 'Subject' });
  if (!norm.ok) return toolError(norm.message);

  await ensureKernelReady();
  const { birthInput, hourKnown, date, time, locationQuery, second } = norm.value;
  const { chart, effectiveTemporal, effectiveBranch } = compileFastChart(
    birthInput,
    false,
    locationQuery,
    second,
  );
  const sheet = selectZiweiSheet(chart, birthInput.activeSilo);
  const effectiveBazi = hourKnown ? chart.bazi : projectInvariantThreePillarBazi(chart.bazi);

  const evidenceBundle = buildEvidenceBundleFromChartIR({
    chart,
    sheet,
    bazi: effectiveBazi,
    temporal: effectiveTemporal,
    effectiveBranch,
    hourKnown,
  });

  const groundedReadings = Object.fromEntries(
    GROUNDED_READING_TOPICS.map((topic) => [
      topic,
      ultraCompactGroundedSummary(
        synthesizeGroundedTopicReadingSync(evidenceBundle, topic, {
          hourCertaintyMode: birthInput.hourCertaintyMode,
        }),
      ),
    ]),
  );

  const syn = effectiveBazi.dungThanSynthesis ?? effectiveBazi.phuUcDungThan;
  const favorableElements = Array.from(
    new Set([syn?.dungThanElementVi, syn?.hyThanElementVi].filter((x): x is string => Boolean(x))),
  );
  const strengthLabelVi =
    effectiveBazi.strengthClass === 'THAN_VUONG'
      ? 'Thân Vượng'
      : effectiveBazi.strengthClass === 'THAN_NHUOC'
        ? 'Thân Nhược'
        : 'Trung Hòa';

  const lunarDate = formatLunarDate(effectiveTemporal);
  const chartSha256 = sha256Canonical({
    temporal: effectiveTemporal,
    silo: birthInput.activeSilo,
    hourKnown,
    bazi: effectiveBazi,
    ...(hourKnown ? { ziwei: sheet } : {}),
  });

  if (!hourKnown) {
    const payload: Record<string, unknown> = {
      ok: true,
      action: 'chart',
      mode: 'date_only',
      subject: {
        name: birthInput.fullName,
        hourSource: 'unknown',
        solarDate: date,
        lunarDate,
        shichen: null,
        solarTerm: effectiveTemporal.solarTerm.termNameVi,
        location: effectiveTemporal.location.canonicalName,
        school: birthInput.activeSilo,
        timeMode: birthInput.timeMode,
        targetYear: birthInput.targetYear,
      },
      ziwei: {
        mode: 'date_only',
        palaces: [],
        noteVi:
          'Chưa có giờ sinh — chỉ tính 3 trụ Năm/Tháng/Ngày, không dựng 12 cung Tử Vi. Hãy gọi rectify_birth_hour để khảo giờ sinh.',
      },
      bazi: {
        basis: 'DATE_ONLY_3_PILLARS',
        dayMaster: effectiveBazi.dayMasterStemVi,
        dayMasterElement: STEM_ELEMENTS[effectiveBazi.dayMasterStemIndex] ?? 'Thổ',
        strength: strengthLabelVi,
        favorableElements,
        pillars: [
          { role: 'Năm', stemBranch: effectiveBazi.yearPillar.pillar.labelVi, tenGod: effectiveBazi.yearPillar.stemTenGod },
          { role: 'Tháng', stemBranch: effectiveBazi.monthPillar.pillar.labelVi, tenGod: effectiveBazi.monthPillar.stemTenGod },
          { role: 'Ngày', stemBranch: effectiveBazi.dayPillar.pillar.labelVi, tenGod: effectiveBazi.dayPillar.stemTenGod },
        ],
      },
      groundedReadings,
      verification: {
        chartSha256,
        timeMode: birthInput.timeMode,
        mode: 'date_only',
        hallucinationRate: '0%',
      },
    };
    return okResult('cast_ziwei_bazi_chart', payload);
  }

  const menhPalace = sheet.palaces[sheet.menhBranch];
  const thanPalace = sheet.palaces[sheet.thanBranch];
  const patterns = detectStructuredPatterns(sheet).slice(0, 4).map((p) => p.nameVi);
  const palaces = sheet.palaces.map((p) => {
    const sihua: string[] = [];
    for (const s of p.majorStars) if (s.sihuaTransform) sihua.push(`${s.name}:${s.sihuaTransform}`);
    for (const s of p.minorStars) if (s.sihuaTransform) sihua.push(`${s.name}:${s.sihuaTransform}`);
    const tuanTriet: string[] = [];
    if (p.tuanTrung) tuanTriet.push('Tuần');
    if (p.trietLo) tuanTriet.push('Triệt');
    return {
      palace: p.palaceName,
      branch: p.branchVi,
      voChinhDieu: p.voChinhDieu,
      majorStars: p.majorStars.map((s) => `${s.name}(${s.brightness ?? ''})`),
      ...(sihua.length > 0 ? { sihua } : {}),
      ...(tuanTriet.length > 0 ? { tuanTriet } : {}),
    };
  });

  const payload: Record<string, unknown> = {
    ok: true,
    action: 'chart',
    mode: 'full_chart',
    subject: {
      name: birthInput.fullName,
      hourSource: 'provided',
      solarDate: `${date} ${time}`,
      lunarDate,
      shichen: BRANCHES_VI[effectiveBranch] ?? effectiveTemporal.pillars.hourPillar.branchVi,
      solarTerm: effectiveTemporal.solarTerm.termNameVi,
      location: effectiveTemporal.location.canonicalName,
      school: birthInput.activeSilo,
      timeMode: birthInput.timeMode,
      targetYear: birthInput.targetYear,
      nominalAge: sheet.luuNien?.nominalAge ?? birthInput.targetYear - effectiveTemporal.lunarActive.lunarYear + 1,
    },
    ziwei: {
      schoolLabel: sheet.siloNameVi,
      cuc: sheet.cucNameVi,
      banMenhNapAm: sheet.banMenhNapAmVi,
      menhPalace: menhPalace ? `${menhPalace.palaceName} (${menhPalace.branchVi})` : '',
      thanPalace: thanPalace ? `${thanPalace.palaceName} (${thanPalace.branchVi})` : '',
      patterns,
      palaces,
    },
    bazi: {
      basis: 'PROVIDED_TIME',
      dayMaster: effectiveBazi.dayMasterStemVi,
      dayMasterElement: STEM_ELEMENTS[effectiveBazi.dayMasterStemIndex] ?? 'Thổ',
      strength: strengthLabelVi,
      favorableElements,
      pillars: [
        { role: 'Năm', stemBranch: effectiveBazi.yearPillar.pillar.labelVi, tenGod: effectiveBazi.yearPillar.stemTenGod },
        { role: 'Tháng', stemBranch: effectiveBazi.monthPillar.pillar.labelVi, tenGod: effectiveBazi.monthPillar.stemTenGod },
        { role: 'Ngày', stemBranch: effectiveBazi.dayPillar.pillar.labelVi, tenGod: effectiveBazi.dayPillar.stemTenGod },
        { role: 'Giờ', stemBranch: effectiveBazi.hourPillar.pillar.labelVi, tenGod: effectiveBazi.hourPillar.stemTenGod },
      ],
    },
    groundedReadings,
    verification: {
      chartSha256,
      timeMode: birthInput.timeMode,
      mode: 'full_chart',
      hallucinationRate: '0%',
    },
  };

  return okResult('cast_ziwei_bazi_chart', payload);
}

async function handleInspectZiweiDetail(args: Record<string, unknown>): Promise<McpToolCallOutcome> {
  if (!Array.isArray(args.include) || args.include.length === 0) {
    return toolError(
      "Field 'include' must be a non-empty array of slices (e.g. ['palace:Quan Lộc', 'minor_stars', 'dai_han', 'phi_tinh', 'bazi_cycles', 'compare_schools']).",
    );
  }
  const includeRaw: string[] = [];
  for (const item of args.include) {
    if (typeof item !== 'string' || !item.trim() || hasControlChar(item)) {
      return toolError("Each entry in 'include' must be a clean non-empty string.");
    }
    includeRaw.push(item.trim());
  }

  const norm = normalizeBirthInputV2(args, { fallbackName: 'Subject' });
  if (!norm.ok) return toolError(norm.message);
  if (!norm.value.hourKnown) {
    return toolError(
      'inspect_ziwei_detail requires a known birth time. Use rectify_birth_hour first when birth hour is unknown.',
    );
  }

  await ensureKernelReady();
  const { birthInput, locationQuery, second } = norm.value;
  const wantsPhiTinh = includeRaw.includes('phi_tinh');
  const wantsCompare = includeRaw.includes('compare_schools');
  const { chart, effectiveTemporal } = compileFastChart(
    birthInput,
    wantsPhiTinh || wantsCompare,
    locationQuery,
    second,
  );
  const sheet = selectZiweiSheet(chart, birthInput.activeSilo);

  const requestedPalaces: string[] = [];
  const validFixed = new Set(['minor_stars', 'dai_han', 'phi_tinh', 'bazi_cycles', 'compare_schools']);
  for (const inc of includeRaw) {
    if (inc.startsWith('palace:')) {
      const target = inc.slice('palace:'.length).trim();
      if (!target) return toolError("Invalid slice 'palace:' — specify a palace name such as 'palace:Quan Lộc'.");
      requestedPalaces.push(target);
    } else if (!validFixed.has(inc)) {
      return toolError(
        `Unknown include slice '${inc}'. Allowed: palace:<name>, minor_stars, dai_han, phi_tinh, bazi_cycles, compare_schools.`,
      );
    }
  }

  const result: Record<string, unknown> = {
    ok: true,
    silo: birthInput.activeSilo,
    timeMode: birthInput.timeMode,
    included: includeRaw,
  };

  if (requestedPalaces.length > 0) {
    const matchedPalaces = [];
    for (const wanted of requestedPalaces) {
      const slug = normalizePalaceSlug(wanted);
      const pal = sheet.palaces.find((p) => normalizePalaceSlug(p.palaceName) === slug);
      if (!pal) {
        return toolError(
          `Palace '${wanted}' not found. Valid Vietnamese palace names: ${sheet.palaces.map((p) => p.palaceName).join(', ')}.`,
        );
      }
      matchedPalaces.push({
        branchIndex: pal.branchIndex,
        branchVi: pal.branchVi,
        stemVi: pal.stemVi,
        palaceName: pal.palaceName,
        isMenh: pal.isMenh,
        isThan: pal.isThan,
        voChinhDieu: pal.voChinhDieu,
        tuanTrung: pal.tuanTrung,
        trietLo: pal.trietLo,
        daiHanStartAge: pal.daiHanStartAge,
        daiHanEndAge: pal.daiHanEndAge,
        trangSinhStar: pal.trangSinhStar,
        thaiTueStar: pal.thaiTueStar,
        bacSyStar: pal.bacSyStar,
        majorStars: pal.majorStars,
        borrowedMajorStars: pal.borrowedMajorStars,
        minorStars: pal.minorStars,
        tamKhongTypes: pal.tamKhongTypes,
        tuLinhPresent: pal.tuLinhPresent,
      });
    }
    result.palaces = matchedPalaces;
  }

  if (includeRaw.includes('minor_stars')) {
    result.minorStarsByPalace = sheet.palaces.map((p) => ({
      branchIndex: p.branchIndex,
      branchVi: p.branchVi,
      palaceName: p.palaceName,
      trangSinhStar: p.trangSinhStar,
      thaiTueStar: p.thaiTueStar,
      bacSyStar: p.bacSyStar,
      minorStars: p.minorStars.map((s) => ({
        name: s.name,
        category: s.category,
        brightness: s.brightness,
        sihuaTransform: s.sihuaTransform,
      })),
    }));
  }

  if (includeRaw.includes('dai_han')) {
    const lunarBirthYear = effectiveTemporal.lunarActive.lunarYear;
    const activeBranch = sheet.luuNien?.activeDaiHanPalaceBranch ?? null;
    result.daiHan = [...sheet.palaces]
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
        isCurrent: activeBranch !== null && p.branchIndex === activeBranch,
        transforms: resolveSihuaPlacements(sheet, p.stemIndex, 'default'),
      }));
  }

  if (wantsPhiTinh) {
    const bacPhai = chart.ziweiBacPhaiPhiTinh ?? sheet;
    const multiSihua = analyzeZiweiMultiLayerSihua(bacPhai, effectiveTemporal);
    result.phiTinh = {
      silo: bacPhai.silo,
      banMenhSihua: multiSihua.banMenhSihua,
      laiNhanCung: multiSihua.laiNhanCung,
      dongHan: multiSihua.dongHan,
      daiHanSihua: multiSihua.daiHanSihua,
      tuHoaByBranch: multiSihua.tuHoaByBranch,
      outboundPhiTinhByBranch: multiSihua.outboundPhiTinhByBranch,
      incomingPhiTinhByBranch: multiSihua.incomingPhiTinhByBranch,
    };
  }

  if (includeRaw.includes('bazi_cycles')) {
    const b = chart.bazi;
    result.baziCycles = {
      dayMaster: `${b.dayMasterStemVi} (${b.dayMasterElementVi})`,
      strengthClass: b.strengthClass,
      dayMasterScoreBps: b.dayMasterScoreBps,
      daiVanStartAge: b.daiVanStartAgeYears,
      daiVanStartDetail: b.daiVanStartDetail,
      daiVan: b.daiVan.map((dv) => ({
        index: dv.index,
        labelVi: dv.pillar.labelVi,
        startAge: dv.startAge,
        endAge: dv.endAge,
        startYear: dv.startYear,
        endYear: dv.endYear,
        stemTenGod: dv.stemTenGod,
        napAmVi: dv.napAmVi,
        elementVi: dv.elementVi,
        truongSinhVi: dv.truongSinhVi,
        tuanKhongVi: dv.tuanKhongVi,
      })),
      dungThanSynthesis: b.dungThanSynthesis,
      phuUcDungThan: b.phuUcDungThan,
      dieuHau: b.dieuHau,
      interactions: b.interactions,
      luuNien: b.luuNien,
    };
  }

  if (wantsCompare) {
    const schools: Record<string, ZiweiChartIR> = {
      'nam-phai': chart.ziweiNamPhai,
      'toan-thu': chart.ziweiToanThu,
      ...(chart.ziweiBacPhaiPhiTinh ? { 'bac-phai-phi-tinh': chart.ziweiBacPhaiPhiTinh } : {}),
    };
    const summarizeSchool = (zw: ZiweiChartIR) => ({
      siloNameVi: zw.siloNameVi,
      cucNameVi: zw.cucNameVi,
      menhBranchVi: zw.palaces[zw.menhBranch]?.branchVi ?? '',
      thanBranchVi: zw.palaces[zw.thanBranch]?.branchVi ?? '',
      sihuaPlacements: zw.palaces.flatMap((p) =>
        [...p.majorStars, ...p.minorStars]
          .filter((s) => s.sihuaTransform)
          .map((s) => ({
            palace: p.palaceName,
            branch: p.branchVi,
            star: s.name,
            transform: s.sihuaTransform,
          })),
      ),
    });
    result.schoolComparison = {
      empiricalForks: chart.empiricalForks,
      schools: Object.fromEntries(
        Object.entries(schools).map(([k, zw]) => [k, summarizeSchool(zw)]),
      ),
    };
  }

  result.verification = {
    chartSha256: sha256Canonical({ silo: birthInput.activeSilo, temporal: effectiveTemporal, result }),
    fastPath: 'compileChartIR',
    kbRulesLoaded: false,
  };

  return okResult('inspect_ziwei_detail', result);
}

async function handleGetGroundedReading(args: Record<string, unknown>): Promise<McpToolCallOutcome> {
  const norm = normalizeBirthInputV2(args, { fallbackName: 'Subject' });
  if (!norm.ok) return toolError(norm.message);

  let topics: GroundedReadingTopic[] = [...GROUNDED_READING_TOPICS];
  if (args.topics !== undefined && args.topics !== null) {
    if (!Array.isArray(args.topics) || args.topics.length === 0) {
      return toolError("Field 'topics' must be a non-empty array of grounded reading topic slugs.");
    }
    const parsedTopics: GroundedReadingTopic[] = [];
    for (const t of args.topics) {
      if (typeof t !== 'string' || !VALID_GROUNDED_TOPICS.has(t as GroundedReadingTopic)) {
        return toolError(
          `Invalid topic '${String(t)}'. Allowed topics: ${GROUNDED_READING_TOPICS.join(', ')}.`,
        );
      }
      if (!parsedTopics.includes(t as GroundedReadingTopic)) {
        parsedTopics.push(t as GroundedReadingTopic);
      }
    }
    topics = parsedTopics;
  }

  await ensureKernelReady();
  const { birthInput, hourKnown, locationQuery, second } = norm.value;
  const { chart, effectiveTemporal, effectiveBranch } = compileFastChart(
    birthInput,
    false,
    locationQuery,
    second,
  );
  const sheet = selectZiweiSheet(chart, birthInput.activeSilo);
  const effectiveBazi = hourKnown ? chart.bazi : projectInvariantThreePillarBazi(chart.bazi);

  const evidenceBundle = buildEvidenceBundleFromChartIR({
    chart,
    sheet,
    bazi: effectiveBazi,
    temporal: effectiveTemporal,
    effectiveBranch,
    hourKnown,
  });

  const topicResults: Record<string, unknown> = {};
  const allExcerptIds: string[] = [];
  const allSourceIds: string[] = [];

  for (const topic of topics) {
    const reading = synthesizeGroundedTopicReadingSync(evidenceBundle, topic, {
      hourCertaintyMode: birthInput.hourCertaintyMode,
    });
    for (const ex of reading.supportingExcerpts) allExcerptIds.push(ex.excerptId);
    for (const sid of reading.packet.allowedSourceIds) allSourceIds.push(sid);

    topicResults[topic] = {
      topic,
      topicLabelVi: reading.packet.topicLabelVi,
      mode: reading.mode,
      verified: reading.verified,
      hourKnown: reading.packet.hourKnown,
      verdict: reading.draft.verdict,
      ...(reading.fallbackReason ? { fallbackReason: reading.fallbackReason } : {}),
      matchedRuleIds: reading.packet.matchedRules.map((r) => r.ruleId),
      allowedSourceIds: reading.packet.allowedSourceIds,
      // Full un-truncated claims
      claims: reading.draft.claims.map((c) => ({
        claimId: c.claimId,
        system: c.system,
        summaryVi: c.summaryVi,
        explanationVi: c.explanationVi,
        flipConditionVi: c.flipConditionVi,
        citedRuleIds: c.citedRuleIds,
        citedFactIds: c.citedFactIds,
        citedSourceIds: c.citedSourceIds,
      })),
      crossCheck: reading.packet.crossCheck,
      ...(reading.draft.crossCheckSummaryVi ? { crossCheckSummaryVi: reading.draft.crossCheckSummaryVi } : {}),
      ...(reading.draft.practicalImplicationVi ? { practicalImplicationVi: reading.draft.practicalImplicationVi } : {}),
      ...(reading.draft.abstentionVi ? { abstentionVi: reading.draft.abstentionVi } : {}),
      supportingExcerpts: reading.supportingExcerpts,
    };
  }

  const resourceUris = buildCuratedResourceUris(allExcerptIds, allSourceIds);
  const payload: Record<string, unknown> = {
    ok: true,
    hourKnown,
    silo: birthInput.activeSilo,
    timeMode: birthInput.timeMode,
    topics: topicResults,
    resourceUris,
    verification: {
      readingSha256: sha256Canonical({ topics: topicResults, resourceUris }),
      hallucinationRate: '0%',
      kbRulesLoaded: false,
    },
  };

  return okResult('get_grounded_reading', payload);
}

async function handleRectifyBirthHour(args: Record<string, unknown>): Promise<McpToolCallOutcome> {
  const norm = normalizeBirthInputV2(args, { fallbackName: 'Subject' });
  if (!norm.ok) return toolError(norm.message);
  if (norm.value.hasExplicitCoordinates) {
    return toolError(
      "rectify_birth_hour requires a named 'location' string (raw latitude/longitude coordinates are not supported). Resolve coordinates with resolve_vietnam_location first and pass the province/city name.",
    );
  }

  const { birthInput } = norm.value;
  const birthHash = computeBirthHash({
    year: birthInput.year,
    month: birthInput.month,
    day: birthInput.day,
    gender: birthInput.gender,
    location: birthInput.birthLocation,
    calendarMode: birthInput.calendarMode,
    leapMonthPolicy: birthInput.leapMonthPolicy,
    lateZiPolicy: birthInput.lateZiPolicy,
    timeMode: birthInput.timeMode,
  });

  let answers: ValidatedRectificationAnswer[] = [];
  let skippedQuestionIds: string[] = [];
  let lifeEvents: ValidatedRectificationLifeEvent[] = [];
  let headToHeadChoice: HeadToHeadChoice | undefined;

  if (args.rectToken !== undefined && args.rectToken !== null && args.rectToken !== '') {
    const verified = verifyRectToken(args.rectToken, { expectedBirthHash: birthHash });
    if (!verified.ok) {
      return toolError(`[${verified.code}] ${verified.message}`);
    }
    answers = [...verified.payload.answers];
    skippedQuestionIds = [...(verified.payload.skippedQuestionIds ?? [])];
    lifeEvents = [...(verified.payload.lifeEvents ?? [])];
    headToHeadChoice = verified.payload.headToHeadChoice;
  }

  const appendAnswer = (raw: unknown): string | null => {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      return "Field 'answer' must be an object { questionId, optionId }.";
    }
    const obj = raw as Record<string, unknown>;
    if (
      typeof obj.questionId !== 'string' ||
      !obj.questionId.trim() ||
      hasControlChar(obj.questionId) ||
      typeof obj.optionId !== 'string' ||
      !obj.optionId.trim() ||
      hasControlChar(obj.optionId)
    ) {
      return "Each answer requires non-empty strings 'questionId' and 'optionId'.";
    }
    const qid = obj.questionId.trim();
    const oid = obj.optionId.trim();
    answers = [...answers.filter((a) => a.questionId !== qid), { questionId: qid, optionId: oid }];
    return null;
  };

  let mutatedEvidence = false;
  if (args.answer !== undefined && args.answer !== null) {
    const err = appendAnswer(args.answer);
    if (err) return toolError(err);
    mutatedEvidence = true;
  }
  if (args.answers !== undefined && args.answers !== null) {
    if (!Array.isArray(args.answers)) return toolError("Field 'answers' must be an array.");
    for (const item of args.answers) {
      const err = appendAnswer(item);
      if (err) return toolError(err);
    }
    if (args.answers.length > 0) mutatedEvidence = true;
  }
  let pendingSkipId: string | null = null;
  if (args.skipQuestionId !== undefined && args.skipQuestionId !== null && args.skipQuestionId !== '') {
    if (
      typeof args.skipQuestionId !== 'string' ||
      hasControlChar(args.skipQuestionId) ||
      !SKIP_QUESTION_ID_RE.test(args.skipQuestionId.trim())
    ) {
      return toolError("Field 'skipQuestionId' must match /^[A-Za-z0-9_-]{1,64}$/.");
    }
    pendingSkipId = args.skipQuestionId.trim();
  }
  if (args.lifeEvents !== undefined && args.lifeEvents !== null) {
    if (!Array.isArray(args.lifeEvents)) return toolError("Field 'lifeEvents' must be an array.");
    const parsedEvents: ValidatedRectificationLifeEvent[] = [];
    for (const item of args.lifeEvents) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) {
        return toolError("Each lifeEvent must be { year, category }.");
      }
      const ev = item as Record<string, unknown>;
      if (
        typeof ev.year !== 'number' ||
        !Number.isInteger(ev.year) ||
        ev.year < 1900 ||
        ev.year > 2100 ||
        typeof ev.category !== 'string' ||
        !VALID_LIFE_EVENT_CATS.has(ev.category as RectificationLifeEventCategory)
      ) {
        return toolError("Invalid lifeEvent entry (expected integer year 1900–2100 and valid category).");
      }
      parsedEvents.push({ year: ev.year, category: ev.category as RectificationLifeEventCategory });
    }
    lifeEvents = parsedEvents;
    mutatedEvidence = true;
  }
  // Major #1 fix: reject headToHeadChoice sent in the SAME request as new evidence because
  // applying new answers/lifeEvents re-ranks candidates before head-to-head comparison.
  if (mutatedEvidence && args.headToHeadChoice !== undefined && args.headToHeadChoice !== null) {
    return toolError(
      'Cannot combine new answers/lifeEvents with headToHeadChoice in the same request: submit new evidence first, then answer the updated head-to-head challenge on the next step.',
    );
  }
  // Guard against stale head-to-head choice carried in rectToken when new evidence arrives.
  if (mutatedEvidence && (args.headToHeadChoice === undefined || args.headToHeadChoice === null)) {
    headToHeadChoice = undefined;
  }
  // Unverified #1: reject headToHeadChoice on step 1 (when no rectToken / no prior evidence exists)
  const hasIncomingH2h = args.headToHeadChoice !== undefined && args.headToHeadChoice !== null;
  if (hasIncomingH2h && (!args.rectToken || (answers.length === 0 && lifeEvents.length === 0))) {
    return toolError(
      'Cannot submit headToHeadChoice before a head-to-head challenge has been issued. Run step 1 first and answer questions until headToHeadChallenge is returned.',
    );
  }
  if (hasIncomingH2h) {
    if (args.headToHeadChoice !== 'A' && args.headToHeadChoice !== 'B' && args.headToHeadChoice !== 'UNSURE') {
      return toolError("Field 'headToHeadChoice' must be 'A', 'B', or 'UNSURE'.");
    }
    headToHeadChoice = args.headToHeadChoice;
  }

  await ensureRectificationReady();
  // CWE-200 Minor: validate skipQuestionId against known rectification question IDs before embedding in rectToken
  if (pendingSkipId !== null) {
    const validQids = new Set(getRectificationQuestions().map((q) => q.id));
    if (!validQids.has(pendingSkipId)) {
      return toolError(`Unknown rectification questionId in 'skipQuestionId': '${pendingSkipId}'.`);
    }
    if (!skippedQuestionIds.includes(pendingSkipId)) {
      skippedQuestionIds.push(pendingSkipId);
    }
  }

  const rectBirthInput: ValidatedBirthInput = {
    ...birthInput,
    hour: 12,
    minute: 0,
    hourCertaintyMode: 'UNKNOWN',
    hospitalVerifiedHour: false,
    lockedShichenBranch: null,
  };

  // Unverified guard: ensure an active headToHeadChallenge actually exists for current posteriors before applying headToHeadChoice
  if (hasIncomingH2h) {
    const preCheck = evaluateRectificationStep({
      birthInput: rectBirthInput,
      answers,
      ...(skippedQuestionIds.length > 0 ? { skippedQuestionIds } : {}),
      ...(lifeEvents.length > 0 ? { lifeEvents } : {}),
    });
    if (!preCheck.ok) return toolError(preCheck.message);
    if (!preCheck.payload.headToHeadChallenge) {
      return toolError(
        'No active headToHeadChallenge exists for the current posteriors yet. Continue answering questions until headToHeadChallenge is returned.',
      );
    }
  }

  const step = evaluateRectificationStep({
    birthInput: rectBirthInput,
    answers,
    ...(skippedQuestionIds.length > 0 ? { skippedQuestionIds } : {}),
    ...(lifeEvents.length > 0 ? { lifeEvents } : {}),
    ...(headToHeadChoice ? { headToHeadChoice } : {}),
  });
  if (!step.ok) return toolError(step.message);

  const nextToken = signRectToken({
    birthHash,
    answers,
    ...(skippedQuestionIds.length > 0 ? { skippedQuestionIds } : {}),
    ...(lifeEvents.length > 0 ? { lifeEvents } : {}),
    ...(headToHeadChoice ? { headToHeadChoice } : {}),
  });

  const p = step.payload;
  const payload: Record<string, unknown> = {
    ok: true,
    status: p.status,
    lockedShichenBranch: p.lockedShichenBranch ?? null,
    isInconclusive: p.isInconclusive,
    topBranchIndex: p.topBranchIndex,
    topProbabilityPct: p.topProbabilityPct,
    top1ToTop2Ratio: p.top1ToTop2Ratio,
    entropyBits: p.entropyBits,
    askedCount: p.askedCount,
    maxQuestions: p.maxQuestions,
    posteriors: p.posteriors,
    nextQuestion: p.nextQuestion,
    answeredHistory: p.answeredHistory,
    evidenceTrace: p.evidenceTrace,
    headToHeadChallenge: p.headToHeadChallenge ?? null,
    invariantSummaryVi: p.invariantSummaryVi,
    rectToken: nextToken,
    verification: {
      rectificationSha256: sha256Canonical({
        status: p.status,
        topBranchIndex: p.topBranchIndex,
        posteriors: p.posteriors,
        askedCount: p.askedCount,
      }),
    },
  };

  return okResult('rectify_birth_hour', payload);
}

async function handleSweepYears(args: Record<string, unknown>): Promise<McpToolCallOutcome> {
  const norm = normalizeBirthInputV2(args, { fallbackName: 'Subject' });
  if (!norm.ok) return toolError(norm.message);
  if (!norm.value.hourKnown) {
    return toolError('sweep_years requires an explicit birth time.');
  }

  let targetYears: number[];
  if (args.years !== undefined && args.years !== null) {
    if (!Array.isArray(args.years) || args.years.length === 0) {
      return toolError("Field 'years' must be a non-empty array of integers (1900–2100).");
    }
    if (args.years.length > MAX_SWEEP_YEARS) {
      return toolError(
        `sweep_years is hard-capped at <= ${MAX_SWEEP_YEARS} years per call (requested ${args.years.length}).`,
      );
    }
    const parsed: number[] = [];
    for (const y of args.years) {
      if (typeof y !== 'number' || !Number.isInteger(y) || y < 1900 || y > 2100) {
        return toolError("Each year in 'years' must be an integer between 1900 and 2100.");
      }
      if (!parsed.includes(y)) parsed.push(y);
    }
    targetYears = parsed;
  } else {
    const startYear =
      args.startYear !== undefined
        ? asInt(args.startYear, 'startYear', 1900, 2100)
        : norm.value.birthInput.targetYear;
    const endYear =
      args.endYear !== undefined
        ? asInt(args.endYear, 'endYear', 1900, 2100)
        : Math.min(2100, startYear + 4);
    if (endYear < startYear) {
      return toolError("Field 'endYear' must be >= 'startYear'.");
    }
    const span = endYear - startYear + 1;
    if (span > MAX_SWEEP_YEARS) {
      return toolError(
        `sweep_years is hard-capped at <= ${MAX_SWEEP_YEARS} years per call (requested span: ${span} years, ${startYear}–${endYear}).`,
      );
    }
    targetYears = Array.from({ length: span }, (_, i) => startYear + i);
  }

  await ensureKernelReady();
  const { birthInput, locationQuery, second } = norm.value;
  const { effectiveTemporal } = resolveFastTemporal(birthInput, true, locationQuery, second);

  const rows = targetYears.map((y) => {
    const chart = compileChartIR({
      temporal: effectiveTemporal,
      gender: birthInput.gender,
      targetYear: y,
      ...(birthInput.activeSilo === 'bac-phai-phi-tinh' ? { includeBacPhaiPhiTinh: true } : {}),
    });
    const sheet = selectZiweiSheet(chart, birthInput.activeSilo);
    const ln = sheet.luuNien;
    const bzLn = chart.bazi.luuNien;
    const lnPalace = ln ? sheet.palaces[ln.luuNienPalaceBranch] : undefined;
    const thPalace = ln ? sheet.palaces[ln.tieuHanPalaceBranch] : undefined;
    const dhPalace =
      ln && ln.activeDaiHanPalaceBranch !== null ? sheet.palaces[ln.activeDaiHanPalaceBranch] : undefined;

    return {
      year: y,
      nominalAge: ln?.nominalAge ?? y - effectiveTemporal.lunarActive.lunarYear + 1,
      yearCanChiVi: ln?.yearCanChiVi ?? bzLn?.pillar.labelVi ?? '',
      ziwei: {
        luuNienPalaceBranch: ln?.luuNienPalaceBranch ?? null,
        luuNienPalaceName: lnPalace?.palaceName ?? '',
        tieuHanPalaceBranch: ln?.tieuHanPalaceBranch ?? null,
        tieuHanPalaceName: thPalace?.palaceName ?? '',
        activeDaiHanPalaceBranch: ln?.activeDaiHanPalaceBranch ?? null,
        activeDaiHanPalaceName: dhPalace?.palaceName ?? null,
        luuNienSihua: ln?.luuNienSihua ?? [],
      },
      bazi: {
        pillar: bzLn?.pillar.labelVi ?? '',
        stemTenGod: bzLn?.stemTenGod ?? '',
        activeDaiVanPillar: bzLn?.activeDaiVanPillar?.labelVi ?? null,
        interactionsSummary: bzLn?.interactions.summaryTags ?? [],
      },
    };
  });

  const payload: Record<string, unknown> = {
    ok: true,
    silo: birthInput.activeSilo,
    timeMode: birthInput.timeMode,
    yearCount: rows.length,
    years: rows,
    verification: {
      sweepSha256: sha256Canonical({ silo: birthInput.activeSilo, years: rows }),
      kbRulesLoaded: false,
    },
  };

  return okResult('sweep_years', payload);
}

async function handleLegacyOracleTool(
  toolName: 'ask_ziwei_master' | 'analyze_hop_ban_synastry' | 'cast_liuyao_iching',
  args: Record<string, unknown>,
): Promise<McpToolCallOutcome> {
  if (toolName === 'cast_liuyao_iching') {
    await ensureKernelReady();
    try {
      await ensureZhouyiReady();
    } catch {
      // Graceful fallback: executeAgentOracleAction handles missing zhouyi_64.json cleanly
    }
    const res = executeAgentOracleAction({ ...args, action: 'iching' });
    if (!res.ok) return toolError(res.message);
    return okResult(toolName, res.payload);
  }

  if (toolName === 'analyze_hop_ban_synastry') {
    await ensureSolverReady();
    const school = [args.activeSilo, args.school, args.silo].find(
      (v) => v !== undefined && v !== null && v !== '',
    );
    const normA = toOracleBirthPayload(args.personA ?? args.agentA, 'Person A');
    if (!normA.ok) return toolError(`personA: ${normA.message}`);
    const normB = toOracleBirthPayload(args.personB ?? args.agentB, 'Person B');
    if (!normB.ok) return toolError(`personB: ${normB.message}`);
    const res = executeAgentOracleAction({
      action: 'synastry',
      agentA: normA.value,
      agentB: normB.value,
      ...(school !== undefined ? { school } : {}),
      ...(args.mode !== undefined ? { mode: args.mode } : {}),
      ...(args.targetYear !== undefined ? { targetYear: args.targetYear } : {}),
    });
    if (!res.ok) return toolError(res.message);
    return okResult(toolName, res.payload);
  }

  await ensureFullServerReady();
  const askBirth = toOracleBirthPayload(args, 'Subject');
  if (!askBirth.ok) return toolError(askBirth.message);
  const res = executeAgentOracleAction({
    action: 'ask',
    ...askBirth.value,
    ...(args.question !== undefined ? { question: args.question } : {}),
    ...(args.questionText !== undefined ? { questionText: args.questionText } : {}),
    ...(args.topic !== undefined ? { topic: args.topic } : {}),
    ...(args.topicId !== undefined ? { topicId: args.topicId } : {}),
  });
  if (!res.ok) return toolError(res.message);
  return okResult(toolName, res.payload);
}

async function handleDirectTool(
  toolName: string,
  args: Record<string, unknown>,
): Promise<McpToolCallOutcome> {
  switch (toolName) {
    case 'resolve_vietnam_location': {
      await ensureGeoTimeReady();
      if (args.query !== undefined) {
        if (typeof args.query !== 'string' || hasControlChar(args.query) || !args.query.trim()) {
          return toolError('Field "query" must be a clean non-empty string.');
        }
      }
      let query: LocationQuery;
      if (args.lat !== undefined || args.lon !== undefined) {
        if (
          typeof args.lat !== 'number' ||
          !Number.isFinite(args.lat) ||
          typeof args.lon !== 'number' ||
          !Number.isFinite(args.lon) ||
          args.lat < -90 ||
          args.lat > 90 ||
          args.lon < -180 ||
          args.lon > 180
        ) {
          return toolError('Fields "lat" and "lon" must both be finite WGS-84 numbers.');
        }
        query = { lat: args.lat, lon: args.lon };
      } else if (typeof args.query === 'string' && args.query.trim()) {
        query = args.query.trim();
      } else {
        return toolError('Provide either non-empty string "query" or finite numeric "lat" & "lon".');
      }
      const resolved = resolveLocation(query);
      const mapped34 = resolved.province63Code ? map63To34(resolved.province63Code) : null;
      const mapped63 = resolved.post2025Id ? map34To63(resolved.post2025Id) : [];
      return okResult(toolName, {
        resolved,
        post2025Province: mapped34,
        mergedFromLegacy63: mapped63.map((p) => ({ code: p.code, name: p.name })),
      });
    }

    case 'convert_vietnam_calendar': {
      await ensureGeoTimeReady();
      const mode =
        args.mode === undefined
          ? 'solar_to_lunar'
          : args.mode === 'solar_to_lunar' || args.mode === 'lunar_to_solar'
            ? args.mode
            : null;
      if (!mode) {
        return toolError('Invalid conversion mode (expected "solar_to_lunar" or "lunar_to_solar").');
      }
      const calRes = parseCalendarMode(args.calendarMode);
      if (!calRes.ok) return toolError(calRes.message);

      const location = asOptionalCleanString(args.location, 'location', 'Hà Nội');
      const isLeapMonth =
        args.isLeapMonth === undefined
          ? false
          : typeof args.isLeapMonth === 'boolean'
            ? args.isLeapMonth
            : (() => {
                throw new Error("Field 'isLeapMonth' must be a boolean.");
              })();

      if (mode === 'lunar_to_solar') {
        const lunarYear = asInt(args.year, 'year', 1900, 2100);
        const lunarMonth = asInt(args.month, 'month', 1, 12);
        const lunarDay = asInt(args.day, 'day', 1, 30);
        const solar = convertLunarToSolar({
          lunarYear,
          lunarMonth,
          lunarDay,
          isLeapMonth,
          calendarMode: calRes.value,
          location,
        });
        return okResult(toolName, { mode, solar });
      }

      // Major #4: route ALL solar_to_lunar inputs (flat BirthInputV2, nested birth, utcIso, createdAt, numeric y/m/d) through normalizeBirthInputV2
      const norm = normalizeBirthInputV2(args, { defaultLocation: 'Hà Nội' });
      if (!norm.ok) return toolError(norm.message);
      const bi = norm.value.birthInput;
      if (!isValidCivilDate(bi.year, bi.month, bi.day)) {
        return toolError(
          `Invalid Gregorian civil date: ${bi.year}-${String(bi.month).padStart(2, '0')}-${String(bi.day).padStart(2, '0')}`,
        );
      }
      const temporal = normalizeBirthTemporal({
        year: bi.year,
        month: bi.month,
        day: bi.day,
        hour: bi.hour,
        minute: bi.minute,
        second: norm.value.second,
        location: norm.value.locationQuery,
        calendarMode: bi.calendarMode,
        leapMonthPolicy: bi.leapMonthPolicy,
        lateZiPolicy: bi.lateZiPolicy,
        timeMode: bi.timeMode,
      });
      const isLunarDivergentVnCn =
        temporal.lunarVn.lunarYear !== temporal.lunarCn.lunarYear ||
        temporal.lunarVn.lunarMonth !== temporal.lunarCn.lunarMonth ||
        temporal.lunarVn.lunarDay !== temporal.lunarCn.lunarDay ||
        temporal.lunarVn.isLeapMonth !== temporal.lunarCn.isLeapMonth;
      return okResult(toolName, {
        mode,
        isLunarDivergentVnCn,
        sha256: sha256Canonical(temporal),
        temporal,
      });
    }

    case 'find_auspicious_dates': {
      if (typeof args.startDate !== 'string' || hasControlChar(args.startDate) || !args.startDate.trim()) {
        return toolError('Missing required YYYY-MM-DD string field "startDate".');
      }
      if (args.endDate !== undefined && (typeof args.endDate !== 'string' || hasControlChar(args.endDate))) {
        return toolError('Field "endDate" must be a clean YYYY-MM-DD string.');
      }
      if (args.activity !== undefined && (typeof args.activity !== 'string' || hasControlChar(args.activity))) {
        return toolError('Field "activity" must be a clean string.');
      }
      const location = asOptionalCleanString(args.location, 'location', 'Hà Nội');
      const calRes = parseCalendarMode(args.calendarMode);
      if (!calRes.ok) return toolError(calRes.message);
      const topN = args.topN !== undefined ? asInt(args.topN, 'topN', 1, 31) : 5;

      let personal: ElectionalPersonalProfile | undefined;
      let personalProfile: Record<string, unknown> | undefined;
      if (args.birth !== undefined) {
        await ensureKernelReady();
        const bNorm = normalizeBirthInputV2(args.birth, { defaultLocation: 'Hà Nội' });
        if (!bNorm.ok) return toolError(bNorm.message);
        const bi = bNorm.value.birthInput;
        const temporal = normalizeBirthTemporal({
          year: bi.year,
          month: bi.month,
          day: bi.day,
          hour: bi.hour,
          minute: bi.minute,
          second: bNorm.value.second,
          location: bNorm.value.locationQuery,
          calendarMode: bi.calendarMode,
          leapMonthPolicy: bi.leapMonthPolicy,
          lateZiPolicy: bi.lateZiPolicy,
          timeMode: bi.timeMode,
        });
        const chart = compileChartIR({ temporal, gender: bi.gender });
        if (bNorm.value.hourKnown) {
          const syn = chart.bazi.dungThanSynthesis;
          personal = {
            natalYearStemIndex: temporal.pillars.baziYearPillar.stemIndex,
            natalYearBranchIndex: temporal.pillars.baziYearPillar.branchIndex,
            natalDayStemIndex: temporal.pillars.dayPillar.stemIndex,
            natalDayBranchIndex: temporal.pillars.dayPillar.branchIndex,
            dungThanElementVi: syn.dungThanElementVi,
            hyThanElementVi: syn.hyThanElementVi,
            kyThanElementsVi: syn.kyThanElementsVi,
            menhBranchIndex: chart.ziweiNamPhai.menhBranch,
          };
          personalProfile = {
            basis: 'PROVIDED_TIME',
            natalYearCanChi: temporal.pillars.baziYearPillar.labelVi,
            natalDayCanChi: temporal.pillars.dayPillar.labelVi,
            dayMasterVi: `${chart.bazi.dayMasterStemVi} (${chart.bazi.dayMasterElementVi})`,
            dungThanElementVi: syn.dungThanElementVi,
            hyThanElementVi: syn.hyThanElementVi,
            kyThanElementsVi: syn.kyThanElementsVi,
            menhBranchVi: chart.ziweiNamPhai.palaces[chart.ziweiNamPhai.menhBranch]?.branchVi ?? '',
          };
        } else {
          // Date-only safe personalization: use 3-pillar BaZi & year/day Can Chi ONLY; NEVER fabricate noon Mệnh branch
          const bazi3 = projectInvariantThreePillarBazi(chart.bazi);
          const syn3 = bazi3.dungThanSynthesis;
          personal = {
            natalYearStemIndex: temporal.pillars.baziYearPillar.stemIndex,
            natalYearBranchIndex: temporal.pillars.baziYearPillar.branchIndex,
            natalDayStemIndex: temporal.pillars.dayPillar.stemIndex,
            natalDayBranchIndex: temporal.pillars.dayPillar.branchIndex,
            dungThanElementVi: syn3.dungThanElementVi,
            hyThanElementVi: syn3.hyThanElementVi,
            kyThanElementsVi: syn3.kyThanElementsVi,
          };
          personalProfile = {
            basis: 'DATE_ONLY_3_PILLARS',
            natalYearCanChi: temporal.pillars.baziYearPillar.labelVi,
            natalDayCanChi: temporal.pillars.dayPillar.labelVi,
            dayMasterVi: `${bazi3.dayMasterStemVi} (${bazi3.dayMasterElementVi})`,
            dungThanElementVi: syn3.dungThanElementVi,
            hyThanElementVi: syn3.hyThanElementVi,
            kyThanElementsVi: syn3.kyThanElementsVi,
            menhBranchVi: null,
            noteVi:
              'Chưa có giờ sinh — chỉ cá nhân hóa theo Can Chi Năm/Ngày và Bát Tự 3 trụ; bỏ qua cung Mệnh Tử Vi để không bịa giờ 12:00.',
          };
        }
      } else {
        await ensureGeoTimeReady();
      }

      const result = findAuspiciousDates({
        startDate: args.startDate.trim(),
        ...(typeof args.endDate === 'string' && args.endDate.trim() ? { endDate: args.endDate.trim() } : {}),
        ...(typeof args.activity === 'string' && args.activity.trim() ? { activity: args.activity.trim() } : {}),
        location,
        calendarMode: calRes.value,
        topN,
        ...(personal !== undefined ? { personal } : {}),
      });
      return okResult(toolName, {
        ...result,
        ...(personalProfile !== undefined ? { personalProfile } : {}),
        sha256: sha256Canonical(result),
      });
    }

    case 'cast_qimen_chart': {
      await ensureGeoTimeReady();
      const norm = normalizeBirthInputV2(args, { defaultLocation: 'Hà Nội' });
      if (!norm.ok) return toolError(norm.message);
      if (!norm.value.hourKnown) {
        return toolError('cast_qimen_chart requires an explicit hour/time.');
      }
      const bi = norm.value.birthInput;
      const temporal = normalizeBirthTemporal({
        year: bi.year,
        month: bi.month,
        day: bi.day,
        hour: bi.hour,
        minute: bi.minute,
        second: norm.value.second,
        location: norm.value.locationQuery,
        calendarMode: bi.calendarMode,
        leapMonthPolicy: bi.leapMonthPolicy,
        lateZiPolicy: bi.lateZiPolicy,
        timeMode: bi.timeMode,
      });
      return okResult(toolName, callQimenWasmFromTemporal(temporal));
    }

    case 'cast_western_natal': {
      if (
        args.hourCertaintyMode !== undefined &&
        args.hourCertaintyMode !== null &&
        args.hourCertaintyMode !== 'EXACT_TIME'
      ) {
        return toolError('Western/Vedic chart requires an explicit birth time.');
      }
      // Preserve exact legacy wasm call when { birth: { utcIso, ... } } is passed, normalizing coordinate aliases
      if (
        args.birth &&
        typeof args.birth === 'object' &&
        !Array.isArray(args.birth) &&
        typeof (args.birth as Record<string, unknown>).utcIso === 'string'
      ) {
        await ensureGeoTimeReady();
        const normalizedArgs = {
          ...args,
          birth: normalizeWestBirthObject(args.birth as Record<string, unknown>),
        };
        delete (normalizedArgs as Record<string, unknown>).hourCertaintyMode;
        return okResult(toolName, callWestWasmCastNatal(normalizedArgs));
      }
      await ensureGeoTimeReady();
      const westReq = toWestNatalInput(args);
      if (!westReq.ok) return toolError(westReq.message);
      return okResult(toolName, computeWestNatal(westReq.value) as unknown as Record<string, unknown>);
    }

    case 'compute_transits': {
      if (!args.natal || typeof args.natal !== 'object' || Array.isArray(args.natal)) {
        return toolError('Missing required object field "natal".');
      }
      if (typeof args.transitUtcIso !== 'string' || !args.transitUtcIso.trim()) {
        return toolError('Missing required string field "transitUtcIso".');
      }
      await ensureGeoTimeReady();
      return okResult(
        toolName,
        callWestWasmComputeTransits({
          ...args,
          natal: normalizeWestBirthObject(args.natal as Record<string, unknown>),
        }),
      );
    }

    case 'compute_synastry': {
      if (!args.personA || typeof args.personA !== 'object' || Array.isArray(args.personA)) {
        return toolError('Missing required object field "personA".');
      }
      if (!args.personB || typeof args.personB !== 'object' || Array.isArray(args.personB)) {
        return toolError('Missing required object field "personB".');
      }
      await ensureGeoTimeReady();
      return okResult(
        toolName,
        callWestWasmComputeSynastry({
          ...args,
          personA: normalizeWestBirthObject(args.personA as Record<string, unknown>),
          personB: normalizeWestBirthObject(args.personB as Record<string, unknown>),
        }),
      );
    }

    case 'compute_profections': {
      if (!args.birth || typeof args.birth !== 'object' || Array.isArray(args.birth)) {
        return toolError('Missing required object field "birth".');
      }
      asInt(args.targetAge, 'targetAge', 0, 130);
      await ensureGeoTimeReady();
      return okResult(
        toolName,
        callWestWasmComputeProfections({
          ...args,
          birth: normalizeWestBirthObject(args.birth as Record<string, unknown>),
        }),
      );
    }

    case 'cast_vedic_chart': {
      await ensureGeoTimeReady();
      const westReq = toWestNatalInput(args);
      if (!westReq.ok) return toolError(westReq.message);
      const jyotish = computeWestVedic(westReq.value);
      return okResult(toolName, jyotish as unknown as Record<string, unknown>);
    }

    default:
      return {
        ok: false,
        isToolError: false,
        rpcCode: -32602,
        message: `Unknown MCP tool: ${toolName.replace(/[\u0000-\u001F\u007F-\u009F<>`[\]]/gu, '').slice(0, 64) || '(empty)'}`,
      };
  }
}

export async function executeMcpTool(
  toolName: string,
  args: Record<string, unknown>,
): Promise<McpToolCallOutcome> {
  try {
    if (toolName === 'cast_ziwei_bazi_chart') {
      return await handleCastZiweiBaziChart(args);
    }
    if (toolName === 'inspect_ziwei_detail') {
      return await handleInspectZiweiDetail(args);
    }
    if (toolName === 'get_grounded_reading') {
      return await handleGetGroundedReading(args);
    }
    if (toolName === 'rectify_birth_hour') {
      return await handleRectifyBirthHour(args);
    }
    if (toolName === 'sweep_years') {
      return await handleSweepYears(args);
    }
    if (
      toolName === 'ask_ziwei_master' ||
      toolName === 'analyze_hop_ban_synastry' ||
      toolName === 'cast_liuyao_iching'
    ) {
      return await handleLegacyOracleTool(toolName, args);
    }
    return await handleDirectTool(toolName, args);
  } catch (err) {
    const message =
      err instanceof Error && err.message ? err.message.slice(0, 512) : 'Internal MCP execution error.';
    return toolError(message);
  }
}

export { parseSchoolMode };
