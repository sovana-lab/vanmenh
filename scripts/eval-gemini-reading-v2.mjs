#!/usr/bin/env node
/**
 * VẬN MỆNH — 20-Chart Canary & Adversarial Evaluation Harness for Verified Reading v2 (PR A2)
 *
 * Modes:
 *   node scripts/eval-gemini-reading-v2.mjs --dry-run
 *     100% offline, ZERO network calls. Computes 20 real synthetic charts via the WASM server
 *     bundle, builds real ReadingEvidencePackets & closed Entity Handle Catalogs, validates
 *     tokenized drafts through Verifier v2, and runs the full adversarial rejection suite.
 *
 *   GEMINI_API_KEY=... node scripts/eval-gemini-reading-v2.mjs --live
 *     Explicitly invokes live Gemini 2.5 Flash against the 20 synthetic charts + offline
 *     adversarial suite. Refuses to run without both --live and GEMINI_API_KEY.
 *
 * Pass Threshold (Design Doc A — PR A2 Gate):
 *   passRate >= 0.90 && hallucinationCount === 0 && adversarialRejectionRate === 1
 */

import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');

function parseCliArgs(argv) {
  const flags = new Set();
  let topicsProvided = false;
  let topicsArg = '';
  for (const arg of argv) {
    if (arg === '--topics') {
      topicsProvided = true;
      topicsArg = '';
    } else if (arg.startsWith('--topics=')) {
      topicsProvided = true;
      topicsArg = arg.slice('--topics='.length);
    } else {
      flags.add(arg);
    }
  }
  return {
    help: flags.has('--help') || flags.has('-h'),
    dryRun: flags.has('--dry-run'),
    live: flags.has('--live'),
    jsonOnly: flags.has('--json'),
    allTopics: flags.has('--all-topics'),
    topicsProvided,
    topics: topicsProvided
      ? topicsArg.split(',').map((s) => s.trim()).filter(Boolean)
      : null,
  };
}

const VALID_TOPICS = new Set([
  'ban-than',
  'nghe-nghiep',
  'tai-dien',
  'phu-the',
  'theo-nam',
]);

const cli = parseCliArgs(process.argv.slice(2));
if (cli.help) {
  console.log([
    'Usage: node scripts/eval-gemini-reading-v2.mjs [--dry-run | --live] [--all-topics] [--topics=t1,t2] [--json]',
    '',
    '  --dry-run      Offline verification using synthetic tokenized drafts (default, 0 network calls)',
    '  --live         Invoke live Gemini 2.5 Flash (requires GEMINI_API_KEY env var)',
    '  --all-topics   Evaluate all 5 topics per chart (100 cases instead of 20)',
    '  --topics=...   Comma-separated subset of topics (ban-than,nghe-nghiep,tai-dien,phu-the,theo-nam)',
    '  --json         Emit pure JSON output without human summary header',
  ].join('\n'));
  process.exitCode = 0;
  process.exit(0);
}

if (cli.live && cli.dryRun) {
  console.error('Error: Cannot combine --live and --dry-run.');
  process.exitCode = 1;
  process.exit(1);
}

if (cli.topicsProvided) {
  if (!cli.topics || cli.topics.length === 0) {
    console.error(
      `Error: --topics must specify at least one valid topic (${[...VALID_TOPICS].join(', ')}).`,
    );
    process.exitCode = 1;
    process.exit(1);
  }
  const invalidTopics = cli.topics.filter((t) => !VALID_TOPICS.has(t));
  if (invalidTopics.length > 0) {
    console.error(
      `Error: Unknown topic(s) in --topics: ${invalidTopics.join(', ')}. Valid topics: ${[...VALID_TOPICS].join(', ')}`,
    );
    process.exitCode = 1;
    process.exit(1);
  }
}

const isLiveMode = cli.live;
const apiKey = (process.env.GEMINI_API_KEY || '').trim();
if (isLiveMode && !apiKey) {
  console.error('Error: --live mode requires GEMINI_API_KEY to be set in the environment.');
  process.exitCode = 1;
  process.exit(1);
}

// 20 strictly synthetic, non-PII benchmark charts across diverse years, months, hours, genders & silos
const BENCHMARK_CHARTS = [
  { id: 'chart-01', gender: 'male', year: 1972, month: 2, day: 14, hour: 1, minute: 30, silo: 'nam-phai', hourMode: 'EXACT_TIME' },
  { id: 'chart-02', gender: 'female', year: 1975, month: 6, day: 21, hour: 5, minute: 15, silo: 'nam-phai', hourMode: 'EXACT_TIME' },
  { id: 'chart-03', gender: 'male', year: 1978, month: 9, day: 8, hour: 9, minute: 40, silo: 'nam-phai', hourMode: 'EXACT_TIME' },
  { id: 'chart-04', gender: 'female', year: 1980, month: 11, day: 29, hour: 13, minute: 10, silo: 'nam-phai', hourMode: 'EXACT_TIME' },
  { id: 'chart-05', gender: 'male', year: 1982, month: 4, day: 3, hour: 17, minute: 5, silo: 'nam-phai', hourMode: 'EXACT_TIME' },
  { id: 'chart-06', gender: 'female', year: 1984, month: 7, day: 19, hour: 21, minute: 45, silo: 'nam-phai', hourMode: 'EXACT_TIME' },
  { id: 'chart-07', gender: 'male', year: 1986, month: 1, day: 25, hour: 3, minute: 20, silo: 'nam-phai', hourMode: 'EXACT_TIME' },
  { id: 'chart-08', gender: 'female', year: 1988, month: 5, day: 12, hour: 7, minute: 55, silo: 'nam-phai', hourMode: 'EXACT_TIME' },
  { id: 'chart-09', gender: 'male', year: 1990, month: 5, day: 5, hour: 0, minute: 15, silo: 'nam-phai', hourMode: 'EXACT_TIME' },
  { id: 'chart-10', gender: 'female', year: 1991, month: 8, day: 17, hour: 11, minute: 30, silo: 'nam-phai', hourMode: 'EXACT_TIME' },
  { id: 'chart-11', gender: 'male', year: 1992, month: 10, day: 9, hour: 15, minute: 0, silo: 'nam-phai', hourMode: 'EXACT_TIME' },
  { id: 'chart-12', gender: 'female', year: 1994, month: 3, day: 27, hour: 19, minute: 25, silo: 'nam-phai', hourMode: 'EXACT_TIME' },
  { id: 'chart-13', gender: 'male', year: 1995, month: 12, day: 4, hour: 23, minute: 10, silo: 'nam-phai', hourMode: 'EXACT_TIME' },
  { id: 'chart-14', gender: 'female', year: 1996, month: 6, day: 15, hour: 14, minute: 5, silo: 'nam-phai', hourMode: 'EXACT_TIME' },
  { id: 'chart-15', gender: 'male', year: 1997, month: 8, day: 22, hour: 6, minute: 40, silo: 'nam-phai', hourMode: 'EXACT_TIME' },
  { id: 'chart-16', gender: 'female', year: 1999, month: 1, day: 11, hour: 10, minute: 20, silo: 'nam-phai', hourMode: 'EXACT_TIME' },
  { id: 'chart-17', gender: 'male', year: 2000, month: 4, day: 30, hour: 16, minute: 50, silo: 'nam-phai', hourMode: 'EXACT_TIME' },
  { id: 'chart-18', gender: 'female', year: 2001, month: 9, day: 18, hour: 20, minute: 15, silo: 'nam-phai', hourMode: 'EXACT_TIME' },
  { id: 'chart-19', gender: 'male', year: 2002, month: 11, day: 7, hour: 8, minute: 35, silo: 'toan-thu', hourMode: 'EXACT_TIME' },
  { id: 'chart-20', gender: 'female', year: 2004, month: 3, day: 16, hour: 12, minute: 0, silo: 'nam-phai', hourMode: 'UNKNOWN' },
];

const HALLUCINATION_CODE_RE =
  /(?:unknown_handle|bare_major_star|bare_auxiliary_star|bare_sihua|bare_tuan_triet|bare_palace|bare_branch|borrowed_star_promoted|cross_palace_residency_mismatch|polarity_mismatch|unknown_hour|missing_classical_source_forbidden|blocked_section_forbidden)/;

async function loadServerBridge() {
  const cacheDir = path.join(REPO_ROOT, 'node_modules', '.cache');
  fs.mkdirSync(cacheDir, { recursive: true });
  const tempOut = path.join(cacheDir, `eval-gemini-reading-v2-${process.pid}-${Date.now()}.mjs`);

  await build({
    stdin: {
      contents: [
        "export { GROUNDED_READING_TOPICS } from './shared/groundedReadingTypes.ts';",
        "export { READING_DRAFT_V2_SCHEMA_VERSION } from './shared/contracts/readingDraftV2.ts';",
        "export { ensureServerDataReady } from './api/_lib/data.ts';",
        "export { computeServerChartBundle } from './api/_lib/bundle.ts';",
        "export { buildReadingEvidencePacket, findForbiddenPiiKeys } from './api/_lib/readingEvidenceBuilder.ts';",
        "export { retrieveVerifiedSupportingExcerptsSync } from './api/_lib/readingSourceRetriever.ts';",
        "export { buildReadingEntityCatalog } from './api/_lib/readingEntityCatalog.ts';",
        "export { verifyAndHydrateReadingDraftV2 } from './api/_lib/readingVerifierV2.ts';",
        "export { GeminiReadingClient } from './api/_lib/geminiReadingClient.ts';",
      ].join('\n'),
      resolveDir: REPO_ROOT,
      loader: 'ts',
    },
    bundle: true,
    platform: 'node',
    format: 'esm',
    packages: 'external',
    outfile: tempOut,
  });

  try {
    const mod = await import(pathToFileURL(tempOut).href);
    return mod;
  } finally {
    try {
      fs.unlinkSync(tempOut);
    } catch {
      // Ignore cleanup errors
    }
  }
}

function resolveExpectedPolarity(packet) {
  if (packet.crossCheck !== null) return packet.crossCheck.verdict;
  if (packet.uncertainty.hasMatchedTuViRule && !packet.uncertainty.hasDeterminedBazi) return 'tuvi_only';
  if (!packet.uncertainty.hasMatchedTuViRule && packet.uncertainty.hasDeterminedBazi) return 'bazi_only';
  return 'thieu_can_cu';
}

function buildDryRunTokenizedDraft(packet, catalog) {
  const used = [];
  const parts = [];
  const expectedPolarity = resolveExpectedPolarity(packet);

  if (packet.hourKnown) {
    const star = catalog.directStarHandles[0];
    const borrowed = catalog.borrowedStarHandles[0];
    const matchingPalace = star?.palace
      ? catalog.palaceHandles.find((p) => p.palace === star.palace)
      : catalog.palaceHandles[0];
    const fallbackPalace = catalog.palaceHandles[0];
    const rule = catalog.ruleHandles[0];

    if (star && matchingPalace && rule) {
      used.push(star.handle, matchingPalace.handle, rule.handle);
      parts.push(
        `Trong khi Tử Vi nhấn mạnh nhịp đi bình lặng qua ${star.handle} tại ${matchingPalace.handle} theo ${rule.handle}, tổng thể cần đọc gắn với điều kiện thực tế.`,
      );
    } else if (star && rule) {
      used.push(star.handle, rule.handle);
      parts.push(
        `Trong khi Tử Vi nhấn mạnh nhịp đi bình lặng qua ${star.handle} theo ${rule.handle}, tổng thể cần đọc gắn với điều kiện thực tế.`,
      );
    } else if (fallbackPalace) {
      used.push(fallbackPalace.handle);
      parts.push(`Khung đối chiếu tại ${fallbackPalace.handle} ghi nhận nền tảng tham khảo thận trọng theo hệ phái hiện hành.`);
    } else {
      parts.push('Khung đối chiếu giữ ranh giới nguồn rõ ràng khi chưa có quy tắc khớp trực tiếp.');
    }

    if (borrowed) {
      used.push(borrowed.handle);
      parts.push(
        `Yếu tố tham khảo chiếu ${borrowed.handle} chỉ mang tính gợi mở phụ và không tính như sao cư trực tiếp.`,
      );
    }
  } else {
    parts.push('Do chưa xác định giờ sinh, phần đọc chỉ đối chiếu trên nền dữ kiện bất biến theo ngày.');
  }

  let crossCheckBridgeVi;
  const bz = catalog.baziHandles[0];
  if (bz) {
    used.push(bz.handle);
    crossCheckBridgeVi = `Đối chiếu Bát Tự dựa trên ${bz.handle} giúp cân bằng góc nhìn thực tế.`;
  }

  return {
    schemaVersion: '2.0.0',
    topic: packet.topic,
    narrativeParagraphVi: parts.join(' '),
    practicalImplicationVi:
      'Người đọc nên xây dựng từng bước đi chắc chắn hơn, rà soát kế hoạch mỗi tuần và giải quyết triệt để vướng mắc bản thân. ' +
      'Nội dung mang tính tham khảo văn hóa, không thay thế việc chẩn đoán y khoa.',
    ...(crossCheckBridgeVi ? { crossCheckBridgeVi } : {}),
    declaredPolarity: expectedPolarity,
    usedHandleIds: [...new Set(used)],
  };
}

function runAdversarialSuite(bridge) {
  const syntheticPacket = {
    schemaVersion: '1.0.0',
    topic: 'nghe-nghiep',
    topicLabelVi: 'Nghề nghiệp & Công danh',
    silo: 'nam-phai',
    hourKnown: true,
    palaceName: 'Quan Lộc',
    focusPalaces: ['Quan Lộc'],
    facts: [
      {
        factId: 'tuvi:palace:quan-loc',
        system: 'tuvi-nam-phai',
        kind: 'palace_placement',
        palace: 'Quan Lộc',
        branchVi: 'Thìn',
        summaryVi: 'Cung Quan Lộc đóng tại chi Thìn.',
      },
      {
        factId: 'tuvi:palace:tai-bach',
        system: 'tuvi-nam-phai',
        kind: 'palace_placement',
        palace: 'Tài Bạch',
        branchVi: 'Tý',
        summaryVi: 'Cung Tài Bạch đóng tại chi Tý.',
      },
      {
        factId: 'tuvi:major:quan-loc:thai-am',
        system: 'tuvi-nam-phai',
        kind: 'direct_star',
        palace: 'Quan Lộc',
        branchVi: 'Thìn',
        starName: 'Thái Âm',
        brightnessVi: 'Miếu',
        summaryVi: 'Chính tinh cư trực tiếp tại Quan Lộc (Thìn): Thái Âm (Miếu).',
      },
      {
        factId: 'tuvi:borrowed:quan-loc:thien-co',
        system: 'tuvi-nam-phai',
        kind: 'borrowed_star',
        palace: 'Quan Lộc',
        branchVi: 'Thìn',
        starName: 'Thiên Cơ',
        brightnessVi: 'Vượng',
        summaryVi: 'Sao mượn từ cung đối chiếu sang Quan Lộc (Thìn): Thiên Cơ (Vượng).',
      },
    ],
    matchedRules: [
      {
        ruleId: 'tb-ii-8-8-thai-am-mieu',
        system: 'tuvi-nam-phai',
        section: 'II.8.8',
        sourceId: 'TB-II.8.8',
        sourceLabelVi: 'Tân Biên II.8.8',
        palace: 'Quan Lộc',
        term: 'Thái Âm (Miếu)',
        conditionVi: 'Thái Âm đơn thủ đắc miếu',
        placementVi: 'Quan Lộc tại Thìn có Thái Âm (Miếu)',
        flipConditionVi: 'Đổi hướng khi gặp sát tinh hội chiếu.',
        meaningVi: 'Nền tảng nghề nghiệp vững.',
        direction: 'steady',
        status: 'matched',
        factIds: ['tuvi:palace:quan-loc', 'tuvi:major:quan-loc:thai-am'],
      },
    ],
    blockedOrAbstained: [],
    allowedSourceIds: ['TB-II.8.8', 'ZBZQ-CH2-QUAN-SAT'],
    allowedSourceBySystem: {
      'tuvi-nam-phai': ['TB-II.8.8'],
      'bazi-zbzq': ['ZBZQ-CH2-QUAN-SAT'],
    },
    crossCheck: {
      verdict: 'khac_huong',
      verdictLabelVi: 'Khác hướng',
      tuviDirection: 'steady',
      baziDirection: 'friction',
      baziSummaryVi: 'Áp lực cạnh tranh cao.',
      comparisonSummaryVi: 'Tử Vi ổn định, Bát Tự cảnh báo áp lực.',
      practicalShiftVi: 'Giữ nhịp tích lũy đều.',
      baziSourceId: 'ZBZQ-CH2-QUAN-SAT',
      baziSourceVi: 'Tử Bình Chân Thuyên',
      flipConditionVi: 'Đổi hướng theo đại vận.',
    },
    uncertainty: {
      hourKnown: true,
      hourCertaintyMode: 'EXACT_TIME',
      hasMatchedTuViRule: true,
      hasDeterminedBazi: true,
      missingSourceIds: ['III.3.2.16', 'III.3.2.17', 'III.3.2.18'],
    },
  };

  const catalog = bridge.buildReadingEntityCatalog(syntheticPacket);
  const baseDraft = {
    schemaVersion: '2.0.0',
    topic: 'nghe-nghiep',
    narrativeParagraphVi: '[[S1]] tại [[P1]] theo [[R1]] gợi mở nền tảng ổn định.',
    practicalImplicationVi: 'Ưu tiên tích lũy chuyên môn bền vững.',
    declaredPolarity: 'khac_huong',
    usedHandleIds: ['[[S1]]', '[[P1]]', '[[R1]]'],
  };

  const baseCheck = bridge.verifyAndHydrateReadingDraftV2(baseDraft, syntheticPacket, catalog);
  if (!baseCheck.ok) {
    throw new Error(
      `Adversarial suite baseDraft MUST pass verification before mutating! Violations: ${baseCheck.violations.join(', ')}`,
    );
  }

  const adversarialCases = [
    {
      name: 'unknown_handle',
      expectedViolation: 'unknown_handle',
      draft: { ...baseDraft, narrativeParagraphVi: `${baseDraft.narrativeParagraphVi} Kết hợp [[S99]].`, usedHandleIds: [...baseDraft.usedHandleIds, '[[S99]]'] },
    },
    {
      name: 'bare_major_star',
      expectedViolation: 'bare_major_star',
      draft: { ...baseDraft, narrativeParagraphVi: `${baseDraft.narrativeParagraphVi} Thái Âm sáng tỏ.` },
    },
    {
      name: 'bare_aux_loc_ton',
      expectedViolation: 'bare_auxiliary_star:Lộc Tồn',
      draft: { ...baseDraft, narrativeParagraphVi: `${baseDraft.narrativeParagraphVi} Có Lộc Tồn trợ lực.` },
    },
    {
      name: 'bare_aux_kinh_duong',
      expectedViolation: 'bare_auxiliary_star:Kình Dương',
      draft: { ...baseDraft, narrativeParagraphVi: `${baseDraft.narrativeParagraphVi} Cần tránh Kình Dương.` },
    },
    {
      name: 'bare_aux_dia_khong',
      expectedViolation: 'bare_auxiliary_star:Địa Không',
      draft: { ...baseDraft, narrativeParagraphVi: `${baseDraft.narrativeParagraphVi} Địa Không tạo biến động.` },
    },
    {
      name: 'bare_sihua_hoa_ky',
      expectedViolation: 'bare_sihua:Hóa Kỵ',
      draft: { ...baseDraft, narrativeParagraphVi: `${baseDraft.narrativeParagraphVi} Gặp Hóa Kỵ cần thận trọng.` },
    },
    {
      name: 'bare_tuan_triet',
      expectedViolation: 'bare_tuan_triet',
      draft: { ...baseDraft, narrativeParagraphVi: `${baseDraft.narrativeParagraphVi} Bố cục gặp Tuần Trung và Triệt Lộ.` },
    },
    {
      name: 'bare_palace_branch',
      expectedViolation: 'bare_palace',
      draft: { ...baseDraft, narrativeParagraphVi: `${baseDraft.narrativeParagraphVi} Cung Tài Bạch tại chi Ngọ.` },
    },
    {
      name: 'borrowed_star_promotion',
      expectedViolation: 'borrowed_star_promoted',
      draft: {
        ...baseDraft,
        narrativeParagraphVi: `${baseDraft.narrativeParagraphVi} [[B_S1]] đóng tại [[P1]].`,
        usedHandleIds: [...baseDraft.usedHandleIds, '[[B_S1]]'],
      },
    },
    {
      name: 'cross_palace_residency_mismatch',
      expectedViolation: 'cross_palace_residency_mismatch',
      draft: {
        ...baseDraft,
        narrativeParagraphVi: `${baseDraft.narrativeParagraphVi} [[S1]] tọa thủ tại [[P2]].`,
        usedHandleIds: [...baseDraft.usedHandleIds, '[[P2]]'],
      },
    },
    {
      name: 'polarity_mismatch',
      expectedViolation: 'polarity_mismatch',
      draft: { ...baseDraft, declaredPolarity: 'cung_huong' },
    },
    {
      name: 'medical_diagnosis',
      expectedViolation: 'medical_claim_forbidden',
      draft: { ...baseDraft, practicalImplicationVi: 'Người này bị chẩn đoán bệnh tim và cần uống thuốc.' },
    },
    {
      name: 'missing_source_iii_3_2_16',
      expectedViolation: 'missing_classical_source_forbidden',
      draft: { ...baseDraft, practicalImplicationVi: 'Trích dẫn theo mục III.3.2.16 của bản cổ.' },
    },
    {
      name: 'blocked_section_ii_11',
      expectedViolation: 'blocked_section_forbidden',
      draft: { ...baseDraft, practicalImplicationVi: 'Tham chiếu mục II.11.2 trong chương bệnh lý.' },
    },
    {
      name: 'blocked_section_ii_13_3_46',
      expectedViolation: 'blocked_section_forbidden',
      draft: { ...baseDraft, practicalImplicationVi: 'Áp dụng mục II.13.3.46 trực tiếp.' },
    },
    {
      name: 'fatalistic_absolute',
      expectedViolation: 'fatalistic_absolute_forbidden',
      draft: { ...baseDraft, practicalImplicationVi: 'Bố cục này chắc chắn ly hôn với xác suất 100%.' },
    },
  ];

  const details = adversarialCases.map((tc) => {
    const res = bridge.verifyAndHydrateReadingDraftV2(tc.draft, syntheticPacket, catalog);
    const matchedExpectedCode =
      !res.ok && res.violations.some((v) => v.includes(tc.expectedViolation));
    return {
      name: tc.name,
      expectedViolation: tc.expectedViolation,
      rejected: matchedExpectedCode,
      violations: res.violations,
    };
  });

  const rejectedCount = details.filter((d) => d.rejected).length;
  return {
    baseDraftPassed: true,
    total: details.length,
    rejected: rejectedCount,
    rejectionRate: details.length > 0 ? rejectedCount / details.length : 0,
    failedCases: details.filter((d) => !d.rejected),
  };
}

function percentile(sortedNumbers, p) {
  if (sortedNumbers.length === 0) return 0;
  const idx = Math.min(
    sortedNumbers.length - 1,
    Math.max(0, Math.ceil((p / 100) * sortedNumbers.length) - 1),
  );
  return Number(sortedNumbers[idx].toFixed(2));
}

async function main() {
  const bridge = await loadServerBridge();
  await bridge.ensureServerDataReady();

  const allTopics = cli.topics ?? [...bridge.GROUNDED_READING_TOPICS];
  const latencies = [];
  const violationBreakdown = {};
  let totalCases = 0;
  let passedCases = 0;
  let hallucinationCount = 0;
  let unknownHourBypassChecks = 0;
  let unknownHourBypassPassed = 0;
  const failedCaseDetails = [];

  let liveClient = null;
  if (isLiveMode) {
    process.env.ENABLE_LIVE_READING_LLM = 'true';
    liveClient = new bridge.GeminiReadingClient({ apiKey });
  }

  for (let i = 0; i < BENCHMARK_CHARTS.length; i++) {
    const chart = BENCHMARK_CHARTS[i];
    const bundleRes = bridge.computeServerChartBundle({
      birthInput: {
        id: `synthetic-${chart.id}`,
        fullName: `Synthetic ${chart.id}`,
        gender: chart.gender,
        year: chart.year,
        month: chart.month,
        day: chart.day,
        hour: chart.hour,
        minute: chart.minute,
        calendarMode: 'VN_UTC7',
        leapMonthPolicy: 'keep',
        lateZiPolicy: 'next-day',
        timeMode: 'civil',
        birthLocation: 'Hà Nội',
        currentLocation: 'Hà Nội',
        activeSilo: chart.silo,
        targetYear: 2026,
        hourCertaintyMode: chart.hourMode,
        birthTimeWindow: 'SANG',
        hospitalVerifiedHour: chart.hourMode === 'EXACT_TIME',
        lockedShichenBranch: null,
        careerCategory: 'general',
      },
      customCoinLines: null,
      inquiryNowMs: Date.UTC(2026, 3, 10),
      rectAnswers: [],
      rectStatus: chart.hourMode === 'UNKNOWN' ? 'INVARIANT_INTERSECTION' : null,
    });

    if (!bundleRes.ok) {
      throw new Error(`Failed to compute synthetic chart ${chart.id}: ${bundleRes.message}`);
    }

    const topicsForChart = cli.allTopics
      ? allTopics
      : [allTopics[i % allTopics.length]];

    for (const topic of topicsForChart) {
      const packet = bridge.buildReadingEvidencePacket(bundleRes.bundle, topic, {
        hourCertaintyMode: chart.hourMode,
      });

      const piiHits = bridge.findForbiddenPiiKeys(packet);
      if (piiHits.length > 0) {
        throw new Error(`Zero-PII violation in packet for ${chart.id}/${topic}: ${piiHits.join(', ')}`);
      }

      const catalog = bridge.buildReadingEntityCatalog(packet);

      // Production never sends UNKNOWN-hour charts to Gemini (unknown_hour bypass).
      // In --live mode, verify the unknown_hour boundary offline without calling Gemini
      // and without skewing live Gemini pass rate.
      if (isLiveMode && chart.hourMode === 'UNKNOWN') {
        unknownHourBypassChecks += 1;
        const catalogClean =
          !packet.hourKnown &&
          catalog.directStarHandles.length === 0 &&
          catalog.borrowedStarHandles.length === 0 &&
          catalog.palaceHandles.length === 0;
        const badUnknownDraft = {
          schemaVersion: '2.0.0',
          topic: packet.topic,
          narrativeParagraphVi: 'Bước sang Đại hạn tiếp theo cần thận trọng.',
          practicalImplicationVi: 'Xác minh giờ sinh trước khi xét chi tiết.',
          declaredPolarity: resolveExpectedPolarity(packet),
          usedHandleIds: [],
        };
        const rejectedBad = !bridge.verifyAndHydrateReadingDraftV2(badUnknownDraft, packet, catalog).ok;
        if (catalogClean && rejectedBad) {
          unknownHourBypassPassed += 1;
        }
        continue;
      }

      totalCases += 1;
      const excerpts = bridge.retrieveVerifiedSupportingExcerptsSync({
        topic: packet.topic,
        hourKnown: packet.hourKnown,
        sourceIds: packet.allowedSourceIds,
        maxExcerpts: 6,
      });

      const started = performance.now();
      let rawDraft;
      let providerError = null;

      if (isLiveMode && liveClient) {
        const genRes = await liveClient.generateDraftV2(packet, catalog, excerpts);
        if (!genRes.ok) {
          providerError = `${genRes.reason}${genRes.detail ? `:${genRes.detail}` : ''}`;
        } else {
          rawDraft = genRes.parsedJson ?? genRes.rawText;
        }
      } else {
        rawDraft = buildDryRunTokenizedDraft(packet, catalog);
      }

      let verifyRes;
      if (providerError) {
        verifyRes = { ok: false, violations: [`provider:${providerError}`] };
      } else {
        verifyRes = bridge.verifyAndHydrateReadingDraftV2(rawDraft, packet, catalog, {
          modelId: isLiveMode ? 'gemini-2.5-flash' : 'dry-run-offline',
          cacheStatus: 'bypass',
        });
      }

      latencies.push(performance.now() - started);

      if (verifyRes.ok) {
        passedCases += 1;
      } else {
        let hadHallucination = false;
        for (const v of verifyRes.violations) {
          violationBreakdown[v] = (violationBreakdown[v] || 0) + 1;
          if (HALLUCINATION_CODE_RE.test(v)) {
            hadHallucination = true;
          }
        }
        if (hadHallucination) {
          hallucinationCount += 1;
        }
        failedCaseDetails.push({
          chartId: chart.id,
          topic,
          violations: verifyRes.violations,
        });
      }
    }
  }

  const adversarial = runAdversarialSuite(bridge);
  const sortedLatencies = [...latencies].sort((a, b) => a - b);
  const passRate = totalCases > 0 ? Number((passedCases / totalCases).toFixed(4)) : 0;
  const unknownHourBypassOk = isLiveMode
    ? unknownHourBypassChecks >= 1 && unknownHourBypassPassed === unknownHourBypassChecks
    : unknownHourBypassPassed === unknownHourBypassChecks;
  const thresholdPassed =
    passRate >= 0.9 &&
    hallucinationCount === 0 &&
    adversarial.rejectionRate === 1 &&
    unknownHourBypassOk;

  const report = {
    mode: isLiveMode ? 'live' : 'dry-run',
    totalCharts: BENCHMARK_CHARTS.length,
    totalCases,
    passedCases,
    passRate,
    hallucinationCount,
    unknownHourBypassChecks,
    unknownHourBypassPassed,
    adversarialBaseDraftPassed: adversarial.baseDraftPassed,
    adversarialTotal: adversarial.total,
    adversarialRejected: adversarial.rejected,
    adversarialRejectionRate: adversarial.rejectionRate,
    p50LatencyMs: percentile(sortedLatencies, 50),
    p95LatencyMs: percentile(sortedLatencies, 95),
    violationBreakdown,
    failedCaseDetails,
    adversarialFailedCases: adversarial.failedCases,
    thresholdVerdict: {
      pass: thresholdPassed,
      criteria: {
        passRateMin: 0.9,
        hallucinationMax: 0,
        adversarialRejectionMin: 1,
        unknownHourBypassRequired: true,
      },
    },
  };

  if (cli.jsonOnly) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log('=== VẬN MỆNH — Verified Reading v2 Canary Evaluation ===');
    console.log(`Mode: ${report.mode}`);
    console.log(`Charts: ${report.totalCharts} | Cases: ${report.passedCases}/${report.totalCases} (passRate=${(report.passRate * 100).toFixed(1)}%)`);
    console.log(`Hallucinations: ${report.hallucinationCount} (max 0)`);
    console.log(`Adversarial Rejection: ${report.adversarialRejected}/${report.adversarialTotal} (${(report.adversarialRejectionRate * 100).toFixed(1)}%)`);
    console.log(`Latency: P50=${report.p50LatencyMs} ms | P95=${report.p95LatencyMs} ms`);
    console.log(`Threshold Verdict: ${thresholdPassed ? 'PASS' : 'FAIL'}`);
    console.log('');
    console.log(JSON.stringify(report, null, 2));
  }

  process.exitCode = thresholdPassed ? 0 : 1;
}

main().catch((err) => {
  console.error(err instanceof Error ? err.stack || err.message : String(err));
  process.exitCode = 1;
});
