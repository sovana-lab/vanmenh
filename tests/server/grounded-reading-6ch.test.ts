import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import {
  GROUNDED_READING_TOPICS,
  MISSING_CLASSICAL_SOURCE_IDS,
  type GroundedReadingTopic,
  type ReadingDraft,
  type ReadingEvidencePacket,
  type SourceExcerpt,
} from '../../shared/groundedReadingTypes.js';
import type { BaziTopicEvaluator } from '../../shared/topicEvidenceCore.js';
import agentRoute from '../../api/agent.js';
import chartBundleRoute, { handleChartBundleRequest } from '../../api/chart/bundle.js';
import { handleGroundedReadingBody } from '../../api/expert/[action].js';
import { executeAgentOracleAction } from '../../api/_lib/agentOracle.js';
import { computeServerChartBundle } from '../../api/_lib/bundle.js';
import { ensureServerDataReady } from '../../api/_lib/data.js';
import { resetRateLimitStore } from '../../api/_lib/rateLimit.js';
import {
  buildDeterministicReadingDraft,
  NoopReadingModelClient,
  synthesizeGroundedTopicReading,
  synthesizeGroundedTopicReadingSync,
  verifyReadingDraft,
  type ReadingModelClient,
  type ReadingModelRequest,
  type ReadingModelResponse,
} from '../../api/_lib/readingAgent.js';
import {
  buildReadingEvidencePacket,
  findForbiddenPiiKeys,
} from '../../api/_lib/readingEvidenceBuilder.js';
import {
  RepoVerifiedSourceRetriever,
  type ReadingSourceRetriever,
} from '../../api/_lib/readingSourceRetriever.js';

function makeBirthPayload(overrides: Record<string, unknown> = {}) {
  return {
    id: 'secret-slice3-profile-503',
    name: 'Phạm Hoàng Kiểm Thử',
    fullName: 'Phạm Hoàng Kiểm Thử',
    gender: 'male' as const,
    year: 1990,
    month: 5,
    day: 5,
    hour: 0,
    minute: 15,
    calendarMode: 'VN_UTC7' as const,
    leapMonthPolicy: 'keep' as const,
    lateZiPolicy: 'next-day' as const,
    timeMode: 'civil' as const,
    birthLocation: 'Cần Thơ',
    currentLocation: 'Đà Nẵng',
    activeSilo: 'nam-phai' as const,
    targetYear: 2026,
    birthTimeMode: 'EXACT_TIME' as const,
    hourCertaintyMode: 'EXACT_TIME' as const,
    birthTimeWindow: 'SANG' as const,
    hospitalVerifiedHour: true,
    lockedShichenBranch: null,
    careerCategory: 'general',
    ...overrides,
  };
}

function computeSyntheticBundle(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  const input = makeBirthPayload(overrides);
  const res = computeServerChartBundle({
    birthInput: {
      id: input.id,
      fullName: input.fullName,
      gender: input.gender,
      year: input.year,
      month: input.month,
      day: input.day,
      hour: input.hour,
      minute: input.minute,
      calendarMode: input.calendarMode,
      leapMonthPolicy: input.leapMonthPolicy,
      lateZiPolicy: input.lateZiPolicy,
      timeMode: input.timeMode,
      birthLocation: input.birthLocation,
      currentLocation: input.currentLocation,
      activeSilo: input.activeSilo,
      targetYear: input.targetYear,
      hourCertaintyMode: input.hourCertaintyMode,
      birthTimeWindow: input.birthTimeWindow,
      hospitalVerifiedHour: input.hospitalVerifiedHour,
      lockedShichenBranch: input.lockedShichenBranch,
      careerCategory: input.careerCategory,
    },
    customCoinLines: null,
    inquiryNowMs: Date.UTC(2026, 3, 10),
    rectAnswers: [],
    rectStatus: input.hourCertaintyMode === 'UNKNOWN' ? 'INVARIANT_INTERSECTION' : null,
  });
  if (!res.ok) throw new Error(res.message);
  return res.bundle;
}

function makeMockModelClient(
  fn: (req: ReadingModelRequest) => Promise<ReadingModelResponse> | ReadingModelResponse,
  adapterName = 'mock-slice3-agent',
): ReadingModelClient {
  return {
    adapterName,
    async generateJson(req) {
      return fn(req);
    },
  };
}

function validEchoClient(captured?: ReadingModelRequest[]): ReadingModelClient {
  return makeMockModelClient((req) => {
    captured?.push(req);
    return {
      ok: true,
      parsedJson: buildDeterministicReadingDraft(req.payload.packet, req.payload.supportingExcerpts),
      modelId: 'offline-slice3-v1',
    };
  });
}

function getPalace(bundle: Record<string, unknown>, name: string): any {
  const palaces = ((bundle.activeSheet as any)?.palacesByBranch ?? []) as any[];
  const found = palaces.find((p) => p.palaceName === name);
  if (!found) throw new Error(`Missing palace ${name}`);
  return found;
}

const PII_SECRETS = [
  'Phạm Hoàng Kiểm Thử',
  'Cần Thơ',
  'Đà Nẵng',
  'secret-slice3-profile-503',
];

describe('Slice 3: Grounded 5-Topic Pipeline (Bản thân, Tài–Điền, Theo năm) + Shared MCP Core', () => {
  beforeAll(async () => {
    await ensureServerDataReady();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    resetRateLimitStore();
  });

  it('(a) Bản thân: matches verified Mệnh/Thân/Phúc Đức rules with zero-PII, curated excerpts, and agent_verified via bundle & reading-agent', async () => {
    vi.stubGlobal('fetch', vi.fn(() => {
      throw new Error('Outbound network blocked in offline test');
    }));

    // 1990-05-05 00:00 -> Mệnh Tỵ Thiên Tướng Đắc (II.4.2.11)
    const bundle = computeSyntheticBundle({ year: 1990, month: 5, day: 5, hour: 0, minute: 0 });
    const captured: ReadingModelRequest[] = [];
    const reading = await synthesizeGroundedTopicReading(bundle, 'ban-than', {
      modelClient: validEchoClient(captured),
    });

    expect(reading.mode).toBe('agent_verified');
    expect(reading.verified).toBe(true);
    expect(reading.packet.palaceName).toBe('Mệnh – Phúc Đức');
    expect(reading.packet.matchedRules.some((r) => r.sourceId === 'TB-II.4.2.11')).toBe(true);
    expect(reading.packet.allowedSourceBySystem['tuvi-nam-phai']).toContain('TB-II.4.2.11');
    expect(reading.packet.allowedSourceBySystem['tuvi-nam-phai']).toContain('TB-II.4.1.1');
    expect(reading.packet.allowedSourceBySystem['bazi-zbzq']).toContain('ZBZQ-DUNG-THAN');
    expect(reading.packet.crossCheck?.verdict).toBe('khac_huong');
    expect(reading.packet.crossCheck?.baziSummaryVi ?? '').not.toMatch(/tân\s+biên/i);
    expect(reading.packet.uncertainty.missingSourceIds).toEqual(MISSING_CLASSICAL_SOURCE_IDS);
    expect(reading.supportingExcerpts.some((e) => e.sourceId === 'TB-II.4.2.11')).toBe(true);
    expect(reading.supportingExcerpts.every((e) => e.kind === 'supporting_excerpt')).toBe(true);

    // Zero PII check on packet and full outbound prompt
    expect(findForbiddenPiiKeys(reading.packet)).toEqual([]);
    expect(findForbiddenPiiKeys(captured[0]!.payload)).toEqual([]);
    const outbound = JSON.stringify(captured[0]);
    for (const secret of [...PII_SECRETS, '1990-05-05', '1990']) {
      expect(outbound).not.toContain(secret);
    }

    // Also verify Phúc Đức II.6.1.43 (Nhật–Nguyệt–Kỵ Sửu positive exception) & II.4.2.13 (Thất Sát Hãm Mão Tân)
    const nnKyBundle = computeSyntheticBundle({ year: 1990, month: 3, day: 15, hour: 8, minute: 0 });
    const nnKySync = synthesizeGroundedTopicReadingSync(nnKyBundle, 'ban-than');
    expect(nnKySync.verified).toBe(true);
    expect(nnKySync.packet.matchedRules.some((r) => r.sourceId === 'TB-II.6.1.43')).toBe(true);

    const satTanBundle = computeSyntheticBundle({ year: 1991, month: 3, day: 25, hour: 0, minute: 0 });
    const satTanSync = synthesizeGroundedTopicReadingSync(satTanBundle, 'ban-than');
    expect(satTanSync.verified).toBe(true);
    expect(satTanSync.packet.matchedRules.some((r) => r.ruleId.includes('that-sat-menh-ham-at-tan'))).toBe(true);

    // POST /api/expert/reading-agent with topic='ban-than'
    const agentRes = await handleGroundedReadingBody(
      { ...makeBirthPayload({ year: 1990, month: 5, day: 5, hour: 0, minute: 0 }), topic: 'ban-than' },
      { modelClient: validEchoClient() },
    );
    expect(agentRes.status).toBe(200);
    const agentJson = (await agentRes.json()) as any;
    expect(agentJson.ok).toBe(true);
    expect(agentJson.topic).toBe('ban-than');
    expect(agentJson.mode).toBe('agent_verified');
  });

  it('(a) Tài–Điền: matches verified Tài Bạch & Điền Trạch rules (incl. II.12.29 Đẩu Quân, II.7.25 Hóa Kỵ positive, II.7.33 joint Tuần+Triệt) and strictly blocks II.7.31', async () => {
    // 1990-05-25 00:00 -> Tài Bạch Dần Đẩu Quân (II.12.29)
    const dqBundle = computeSyntheticBundle({ year: 1990, month: 5, day: 25, hour: 0, minute: 0 });
    const captured: ReadingModelRequest[] = [];
    const dqReading = await synthesizeGroundedTopicReading(dqBundle, 'tai-dien', {
      modelClient: validEchoClient(captured),
    });
    expect(dqReading.mode).toBe('agent_verified');
    expect(dqReading.verified).toBe(true);
    expect(dqReading.packet.matchedRules.some((r) => r.sourceId === 'TB-II.12.29')).toBe(true);
    expect(dqReading.supportingExcerpts.some((e) => e.sourceId === 'TB-II.12.29')).toBe(true);
    expect(findForbiddenPiiKeys(captured[0]!.payload)).toEqual([]);
    const outbound = JSON.stringify(captured[0]);
    for (const secret of [...PII_SECRETS, '1990-05-25', '1990']) {
      expect(outbound).not.toContain(secret);
    }

    // 1990-01-05 00:00 -> Điền Trạch Thìn Hóa Kỵ (II.7.25 positive polarity)
    const dtKyBundle = computeSyntheticBundle({ year: 1990, month: 1, day: 5, hour: 0, minute: 0 });
    const dtKySync = synthesizeGroundedTopicReadingSync(dtKyBundle, 'tai-dien');
    expect(dtKySync.verified).toBe(true);
    const dtKyRule = dtKySync.packet.matchedRules.find((r) => r.sourceId === 'TB-II.7.25');
    expect(dtKyRule).toBeDefined();
    expect(dtKyRule!.direction).toBe('steady');
    expect(dtKyRule!.meaningVi).toMatch(/bền vững/i);

    // Joint Tuần + Triệt on Điền Trạch (II.7.33) matches ONLY when BOTH present
    const jointTt = structuredClone(dtKyBundle);
    const dtPalace = getPalace(jointTt, 'Điền Trạch');
    dtPalace.tuanTrung = true;
    dtPalace.trietLo = true;
    const jointPacket = buildReadingEvidencePacket(jointTt, 'tai-dien');
    expect(jointPacket.matchedRules.some((r) => r.sourceId === 'TB-II.7.33')).toBe(true);

    // Đẩu Quân placed on Điền Trạch MUST NEVER emit II.7.31
    const dqOnDien = structuredClone(dqBundle);
    const dienP = getPalace(dqOnDien, 'Điền Trạch');
    dienP.tuanTrung = false;
    dienP.trietLo = false;
    dienP.minorStars.push({ name: 'Đẩu Quân', brightness: null, sihuaTransform: null });
    const dqDienPacket = buildReadingEvidencePacket(dqOnDien, 'tai-dien');
    expect(dqDienPacket.matchedRules.some((r) => r.sourceId.includes('7.31') || r.section.includes('7.31'))).toBe(false);

    // POST /api/expert/reading-agent with topic='tai-dien'
    const agentRes = await handleGroundedReadingBody(
      { ...makeBirthPayload({ year: 1990, month: 5, day: 25, hour: 0, minute: 0 }), topic: 'tai-dien' },
      { modelClient: validEchoClient() },
    );
    expect(agentRes.status).toBe(200);
    const agentJson = (await agentRes.json()) as any;
    expect(agentJson.topic).toBe('tai-dien');
    expect(agentJson.mode).toBe('agent_verified');
  });

  it('(a) Theo năm: matches verified Part III scope + focus stars (III.3.2.11, III.3.2.13 bright), blocks Thất Sát Hãm, and NEVER cites III.3.2.16–18', async () => {
    // 1990-03-25 08:00 -> III.3.2.11 Thiên Tướng Miếu Đại hạn Dần
    const ttAnnual = computeSyntheticBundle({ year: 1990, month: 3, day: 25, hour: 8, minute: 0 });
    const captured: ReadingModelRequest[] = [];
    const reading = await synthesizeGroundedTopicReading(ttAnnual, 'theo-nam', {
      modelClient: validEchoClient(captured),
    });
    expect(reading.mode).toBe('agent_verified');
    expect(reading.verified).toBe(true);
    expect(reading.packet.matchedRules.some((r) => r.sourceId === 'TB-III.1.1-1.2')).toBe(true);
    expect(reading.packet.matchedRules.some((r) => r.sourceId === 'TB-III.3.2.11')).toBe(true);
    expect(reading.packet.uncertainty.missingSourceIds).toEqual(['III.3.2.16', 'III.3.2.17', 'III.3.2.18']);
    expect(reading.supportingExcerpts.some((e) => e.sourceId === 'TB-III.3.2.11')).toBe(true);
    expect(JSON.stringify(reading.packet.matchedRules)).not.toMatch(/3\.2\.1[678]/);
    expect(JSON.stringify(reading.supportingExcerpts)).not.toMatch(/3\.2\.1[678]/);
    expect(findForbiddenPiiKeys(captured[0]!.payload)).toEqual([]);
    const outbound = JSON.stringify(captured[0]);
    for (const secret of [...PII_SECRETS, '1990-03-25', '1990']) {
      expect(outbound).not.toContain(secret);
    }

    // 1990-03-15 12:00 -> III.3.2.13 Thất Sát Miếu Đại hạn Tý
    const tsBright = computeSyntheticBundle({ year: 1990, month: 3, day: 15, hour: 12, minute: 0 });
    const tsBrightSync = synthesizeGroundedTopicReadingSync(tsBright, 'theo-nam');
    expect(tsBrightSync.verified).toBe(true);
    expect(tsBrightSync.packet.matchedRules.some((r) => r.sourceId === 'TB-III.3.2.13')).toBe(true);

    // 1991-07-05 00:00 -> Thất Sát Hãm in active Đại hạn MUST BE BLOCKED (never matched!)
    const tsHam = computeSyntheticBundle({ year: 1991, month: 7, day: 5, hour: 0, minute: 0 });
    const tsHamPacket = buildReadingEvidencePacket(tsHam, 'theo-nam');
    expect(tsHamPacket.matchedRules.some((r) => r.sourceId === 'TB-III.3.2.13')).toBe(false);
    expect(tsHamPacket.blockedOrAbstained.some((b) => b.blockerCode === 'that_sat_ham_blocked')).toBe(true);

    // Missing luuNienSummary abstains cleanly
    const noAnnual = structuredClone(ttAnnual);
    delete (noAnnual.activeSheet as any).luuNienSummary;
    const noAnnualReading = await synthesizeGroundedTopicReading(noAnnual, 'theo-nam');
    expect(noAnnualReading.packet.matchedRules).toEqual([]);
    expect(noAnnualReading.packet.blockedOrAbstained.some((b) => b.blockerCode === 'missing_annual_summary')).toBe(true);
    expect(noAnnualReading.draft.claims).toEqual([]);
  });

  it('(b) single-condition counterfactual flips cleanly mutate ONLY the affected rule/topic across Bản thân, Tài–Điền, and Theo năm', async () => {
    // 1. Bản thân flip: Mệnh Thất Sát Hãm Mão tuổi Tân -> Giáp flips Ất/Tân exception; adding Thiên Hình blocks rule while Tài–Điền stays identical
    const satBase = computeSyntheticBundle({ year: 1991, month: 3, day: 25, hour: 0, minute: 0 });
    const baseSelf = synthesizeGroundedTopicReadingSync(satBase, 'ban-than');
    const baseTai = synthesizeGroundedTopicReadingSync(satBase, 'tai-dien');
    const baseSelfRule = baseSelf.packet.matchedRules.find((r) => r.sourceId === 'TB-II.4.2.13')!;
    expect(baseSelfRule.ruleId).toContain('at-tan');
    expect(baseSelfRule.meaningVi).toMatch(/Ất hoặc Tân/);

    const giapFlip = structuredClone(satBase);
    (giapFlip.temporal as any).pillars.lunarYearPillar.stemVi = 'Giáp';
    const giapSelf = synthesizeGroundedTopicReadingSync(giapFlip, 'ban-than');
    const giapTai = synthesizeGroundedTopicReadingSync(giapFlip, 'tai-dien');
    const giapRule = giapSelf.packet.matchedRules.find((r) => r.sourceId === 'TB-II.4.2.13')!;
    expect(giapRule.ruleId).not.toContain('at-tan');
    expect(giapRule.meaningVi).not.toMatch(/ứng hợp giúp giảm bớt/);
    expect(giapTai.draft).toEqual(baseTai.draft);

    const hinhFlip = structuredClone(satBase);
    getPalace(hinhFlip, 'Mệnh').minorStars.push({ name: 'Thiên Hình', brightness: null, sihuaTransform: null });
    const hinhSelf = synthesizeGroundedTopicReadingSync(hinhFlip, 'ban-than');
    expect(hinhSelf.packet.matchedRules.some((r) => r.sourceId === 'TB-II.4.2.13')).toBe(false);
    expect(hinhSelf.packet.blockedOrAbstained.some((b) => b.blockerCode === 'thien_hinh')).toBe(true);

    // 2. Tài–Điền flip: Adding Triệt Lộ on Điền Trạch (when Tuần absent) blocks II.7.25 Hóa Kỵ Điền Trạch without affecting Bản thân
    const dtBase = computeSyntheticBundle({ year: 1990, month: 1, day: 5, hour: 0, minute: 0 });
    const dtBaseTai = synthesizeGroundedTopicReadingSync(dtBase, 'tai-dien');
    const dtBaseSelf = synthesizeGroundedTopicReadingSync(dtBase, 'ban-than');
    expect(dtBaseTai.packet.matchedRules.some((r) => r.sourceId === 'TB-II.7.25')).toBe(true);

    const dtTriet = structuredClone(dtBase);
    getPalace(dtTriet, 'Điền Trạch').trietLo = true;
    const dtTrietTai = synthesizeGroundedTopicReadingSync(dtTriet, 'tai-dien');
    const dtTrietSelf = synthesizeGroundedTopicReadingSync(dtTriet, 'ban-than');
    expect(dtTrietTai.packet.matchedRules.some((r) => r.sourceId === 'TB-II.7.25')).toBe(false);
    expect(dtTrietSelf.draft).toEqual(dtBaseSelf.draft);

    // 3. Theo năm flip: Adding Khôi + Hình on Thiên Tướng active Đại hạn blocks III.3.2.11 while preserving III.1.1-1.2 scope rule
    const yrBase = computeSyntheticBundle({ year: 1990, month: 3, day: 25, hour: 8, minute: 0 });
    const yrBaseRes = synthesizeGroundedTopicReadingSync(yrBase, 'theo-nam');
    const ttRule = yrBaseRes.packet.matchedRules.find((r) => r.sourceId === 'TB-III.3.2.11')!;
    const yrMut = structuredClone(yrBase);
    const targetPalace = getPalace(yrMut, ttRule.palace);
    targetPalace.minorStars.push(
      { name: 'Thiên Khôi', brightness: null, sihuaTransform: null },
      { name: 'Thiên Hình', brightness: null, sihuaTransform: null },
    );
    const yrMutRes = synthesizeGroundedTopicReadingSync(yrMut, 'theo-nam');
    expect(yrMutRes.packet.matchedRules.some((r) => r.sourceId === 'TB-III.3.2.11')).toBe(false);
    expect(yrMutRes.packet.matchedRules.some((r) => r.sourceId === 'TB-III.1.1-1.2')).toBe(true);
    expect(yrMutRes.packet.blockedOrAbstained.some((b) => b.blockerCode === 'khoi_hinh')).toBe(true);
  });

  it('(c) unknown-hour (UNKNOWN) abstains across ALL 5 topics with zero 12-palace facts/claims and blocks fabricated annual/palace text', async () => {
    const unknownPayload = {
      birthInput: makeBirthPayload({
        birthTimeMode: 'UNKNOWN',
        hourCertaintyMode: 'UNKNOWN',
        hospitalVerifiedHour: false,
      }),
      rectStatus: 'INVARIANT_INTERSECTION',
      rectAnswers: [],
      includeDebugFacts: true,
    };

    const bundleRes = await chartBundleRoute.fetch(
      new Request('http://localhost/api/chart/bundle', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(unknownPayload),
      }),
    );
    expect(bundleRes.status).toBe(200);
    const bundleData = (await bundleRes.json()) as any;
    expect(bundleData.groundedReadings?.['suc-khoe']).toBeUndefined();

    for (const topic of GROUNDED_READING_TOPICS) {
      const r = bundleData.groundedReadings?.[topic];
      expect(r, topic).toBeDefined();
      expect(r.packet.hourKnown, topic).toBe(false);
      expect(r.fallbackReason, topic).toBe('unknown_hour');
      expect(r.packet.matchedRules, topic).toEqual([]);
      expect(r.draft.claims, topic).toEqual([]);
      expect(r.packet.facts.every((f: any) => f.system === 'bazi-zbzq'), topic).toBe(true);
      expect(r.draft.abstentionVi, topic).toMatch(/chưa có giờ sinh/i);
    }

    // Verifier blocks an unknown-hour theo-nam draft that hallucinates Đại hạn/Tiểu hạn palace placement
    const theoNamUnknownPacket: ReadingEvidencePacket = bundleData.groundedReadings['theo-nam'].packet;
    const badUnknownAnnual: ReadingDraft = {
      topic: 'theo-nam',
      verdict: 'thieu_can_cu',
      claims: [],
      crossCheckSummaryVi: '',
      practicalImplicationVi: '',
      supportingExcerptIds: [],
      abstentionVi: 'Chưa rõ giờ sinh nhưng Đại hạn nhập cung Quan Lộc rất thuận.',
    };
    const check = verifyReadingDraft(badUnknownAnnual, theoNamUnknownPacket, []);
    expect(check.ok).toBe(false);
    expect(check.violations).toContain('unknown_hour_palace_or_hour_claim_forbidden');
  });

  it('(d) cross-system honesty: active verified ZBZQ cross-checks + honest thieu_can_cu when undetermined + verifier rejects verdict forgery', async () => {
    const cases: Array<{ topic: 'ban-than' | 'tai-dien' | 'theo-nam'; date: [number, number, number, number] }> = [
      { topic: 'ban-than', date: [1990, 5, 5, 0] },
      { topic: 'tai-dien', date: [1990, 5, 2, 12] },
      { topic: 'theo-nam', date: [1990, 3, 25, 8] },
    ];

    for (const c of cases) {
      const bundle = computeSyntheticBundle({
        year: c.date[0],
        month: c.date[1],
        day: c.date[2],
        hour: c.date[3],
        minute: 0,
      });

      // Active Slice 4 verified ZBZQ evaluator: real bazi-zbzq sources, zero Tân Biên in Bát Tự text
      const defaultPacket = buildReadingEvidencePacket(bundle, c.topic);
      expect(defaultPacket.allowedSourceBySystem['bazi-zbzq'].length, c.topic).toBeGreaterThan(0);
      expect(defaultPacket.crossCheck?.baziSummaryVi ?? '', c.topic).not.toMatch(/tân\s+biên/i);

      // Verifier REJECTS forged opposite verdict against active packet verdict
      const detDraft = buildDeterministicReadingDraft(defaultPacket, []);
      const forgedVerdict = defaultPacket.crossCheck?.verdict === 'cung_huong' ? 'khac_huong' : 'cung_huong';
      const forgedDraft = { ...detDraft, verdict: forgedVerdict as const };
      const forgeCheck = verifyReadingDraft(forgedDraft, defaultPacket, []);
      expect(forgeCheck.ok, c.topic).toBe(false);
      expect(forgeCheck.violations, c.topic).toContain(
        `verdict_mismatch:expected_${defaultPacket.crossCheck?.verdict}_got_${forgedVerdict}`,
      );

      // Undetermined Bát Tự hook -> honest thieu_can_cu, and verifier REJECTS forging cung_huong
      const mockUndeterminedBazi: BaziTopicEvaluator = (ctx) => ({
        direction: 'undetermined',
        summaryVi: `Bát Tự theo Tử Bình Chân Thuyên (${ctx.bazi.pillars[1]?.branchVi}) chưa rơi vào nhánh thành/bại đơn chiều.`,
        anchorVi: `trụ tháng ${ctx.bazi.pillars[1]?.stemVi} ${ctx.bazi.pillars[1]?.branchVi}`,
        sourceId: 'ZBZQ-DUNG-THAN',
        sourceVi: 'Tử Bình Chân Thuyên, mục Luận dụng thần.',
        flipVi: 'Điều kiện đổi: khi có thần phối rõ ràng hơn thì nhận định cập nhật.',
        factIds: ctx.pillarFactIds,
      });
      const undetPacket = buildReadingEvidencePacket(bundle, c.topic, {
        baziEvaluatorOverrides: { [c.topic]: mockUndeterminedBazi },
      });
      expect(undetPacket.crossCheck?.verdict, c.topic).toBe('thieu_can_cu');
      expect(undetPacket.uncertainty.hasDeterminedBazi, c.topic).toBe(false);
      const undetForged = { ...buildDeterministicReadingDraft(undetPacket, []), verdict: 'cung_huong' as const };
      const undetCheck = verifyReadingDraft(undetForged, undetPacket, []);
      expect(undetCheck.ok, c.topic).toBe(false);
      expect(undetCheck.violations, c.topic).toContain('verdict_mismatch:expected_thieu_can_cu_got_cung_huong');

      // Pluggable Bát Tự hook: opposing Bát Tự direction -> honest khac_huong, and verifier rejects flipping back to cung_huong
      const mockOpposingBazi: BaziTopicEvaluator = (ctx) => ({
        direction: 'friction',
        summaryVi: `Bát Tự theo Tử Bình Chân Thuyên ghi nhận thế xung khắc dụng thần ở trục nguyệt lệnh (${ctx.bazi.pillars[1]?.branchVi}).`,
        anchorVi: `trụ tháng ${ctx.bazi.pillars[1]?.stemVi} ${ctx.bazi.pillars[1]?.branchVi}`,
        sourceId: 'ZBZQ-DUNG-THAN',
        sourceVi: 'Tử Bình Chân Thuyên, mục Luận dụng thần thành bại cứu ứng.',
        flipVi: 'Điều kiện đổi: khi có hợp giải hoặc cứu ứng thì đổi trạng thái.',
        ruleId: `ZBZQ-TEST-FRICTION-${c.topic.toUpperCase()}`,
        factIds: ctx.pillarFactIds,
      });

      const khacReading = await synthesizeGroundedTopicReading(bundle, c.topic, {
        baziEvaluatorOverrides: { [c.topic]: mockOpposingBazi },
        modelClient: validEchoClient(),
      });
      expect(khacReading.mode, c.topic).toBe('agent_verified');
      expect(khacReading.packet.crossCheck?.verdict, c.topic).toBe('khac_huong');
      expect(khacReading.draft.verdict, c.topic).toBe('khac_huong');
      expect(khacReading.draft.crossCheckSummaryVi, c.topic).not.toMatch(/tân\s+biên/i);

      const flippedDraft = { ...khacReading.draft, verdict: 'cung_huong' as const };
      const flipCheck = verifyReadingDraft(flippedDraft, khacReading.packet, khacReading.supportingExcerpts);
      expect(flipCheck.ok, c.topic).toBe(false);
      expect(flipCheck.violations, c.topic).toContain('verdict_mismatch:expected_khac_huong_got_cung_huong');
    }
  });

  it('(e) verifier rejects III.3.2.16–18, II.11 medical claims, borrowed-star promotion, empty-claims bypass, hallucinated rules/sources, and falls back seamlessly', async () => {
    // 1. Tật Ách ('suc-khoe') strictly rejected at reading-agent endpoint
    const badTopicRes = await handleGroundedReadingBody(
      { ...makeBirthPayload(), topic: 'suc-khoe' },
      { modelClient: validEchoClient() },
    );
    expect(badTopicRes.status).toBe(400);

    // 2. RepoVerifiedSourceRetriever NEVER returns III.3.2.16–18, II.11.*, or II.7.31
    const retriever = new RepoVerifiedSourceRetriever();
    for (const topic of GROUNDED_READING_TOPICS) {
      const forbiddenExcerpts = await retriever.retrieveSupportingExcerpts({
        topic,
        sourceIds: ['TB-III.3.2.16', 'TB-III.3.2.17', 'TB-III.3.2.18', 'TB-II.11.2.1', 'TB-II.11.2.9', 'TB-II.7.31'],
        hourKnown: true,
      });
      expect(forbiddenExcerpts, topic).toEqual([]);
    }

    // 3. Verifier catches III.3.2.16 citation, II.11 medical claim, empty claims bypass, and borrowed-star promotion
    const yrBundle = computeSyntheticBundle({ year: 1990, month: 3, day: 25, hour: 8, minute: 0 });
    const yrPacket = buildReadingEvidencePacket(yrBundle, 'theo-nam');
    const yrBase = buildDeterministicReadingDraft(yrPacket, []);

    const missingSrcDraft: ReadingDraft = {
      ...yrBase,
      claims: [
        {
          ...yrBase.claims[0]!,
          explanationVi: 'Theo mục III.3.2.16, năm nay có biến động lớn.',
          citedSourceIds: ['TB-III.3.2.16'],
        },
      ],
    };
    const rMissing = verifyReadingDraft(missingSrcDraft, yrPacket, []);
    expect(rMissing.ok).toBe(false);
    expect(rMissing.violations.some((v) => v.includes('missing_classical_source_forbidden'))).toBe(true);

    const medicalDraft: ReadingDraft = {
      ...yrBase,
      claims: [
        {
          ...yrBase.claims[0]!,
          explanationVi: 'Theo mục 11.2 cung Tật Ách chẩn đoán bệnh tim cần điều trị.',
          citedSourceIds: ['TB-II.11.2.9'],
        },
      ],
    };
    const rMed = verifyReadingDraft(medicalDraft, yrPacket, []);
    expect(rMed.ok).toBe(false);
    expect(rMed.violations.some((v) => v.includes('tat_ach_medical_source_forbidden'))).toBe(true);
    expect(rMed.violations.some((v) => v.includes('medical_claim_forbidden'))).toBe(true);

    const emptyBypass: ReadingDraft = {
      topic: 'theo-nam',
      verdict: yrPacket.crossCheck!.verdict,
      claims: [],
      crossCheckSummaryVi: '',
      practicalImplicationVi: '',
      supportingExcerptIds: [],
    };
    const rEmpty = verifyReadingDraft(emptyBypass, yrPacket, []);
    expect(rEmpty.ok).toBe(false);
    expect(rEmpty.violations).toContain('claims_required_when_rules_matched');

    // Borrowed-star promotion on Tài–Điền (Tài Bạch VCD with borrowed Tử Vi, Điền Trạch matched II.7.25)
    const dtBundle = computeSyntheticBundle({ year: 1990, month: 1, day: 5, hour: 0, minute: 0 });
    const tb = getPalace(dtBundle, 'Tài Bạch');
    tb.borrowedMajorStars = [{ name: 'Tử Vi', brightness: 'Miếu', sihuaTransform: null }];
    tb.majorStars = [];
    tb.voChinhDieu = true;
    const tdPacket = buildReadingEvidencePacket(dtBundle, 'tai-dien');
    const tdBase = buildDeterministicReadingDraft(tdPacket, []);
    const promotedDraft: ReadingDraft = {
      ...tdBase,
      claims: [
        {
          ...tdBase.claims[0]!,
          explanationVi: 'Tử Vi cư trực tiếp tại Tài Bạch tạo thế tài chính mạnh.',
        },
      ],
    };
    const rBorrowed = verifyReadingDraft(promotedDraft, tdPacket, []);
    expect(rBorrowed.ok).toBe(false);
    expect(rBorrowed.violations.some((v) => v.includes('borrowed_star_promoted_direct:Tử Vi'))).toBe(true);

    // 4. End-to-end fallbacks (timeout, quota 429, schema_invalid, verification_failed, retriever_error) on all 3 new topics
    const failureCases: Array<{
      label: string;
      client?: ReadingModelClient;
      retriever?: ReadingSourceRetriever;
      expectedReason: string;
    }> = [
      { label: 'no_provider', client: new NoopReadingModelClient(), expectedReason: 'no_provider' },
      { label: 'timeout', client: makeMockModelClient(() => ({ ok: false, reason: 'timeout' })), expectedReason: 'timeout' },
      { label: 'quota_429', client: makeMockModelClient(() => ({ ok: false, reason: 'quota_exceeded', statusCode: 429 })), expectedReason: 'quota_exceeded' },
      { label: 'bad_json', client: makeMockModelClient(() => ({ ok: true, rawText: '{broken' })), expectedReason: 'schema_invalid' },
      {
        label: 'hallucinated_rule',
        client: makeMockModelClient((req) => {
          const sameTopicBase = buildDeterministicReadingDraft(req.payload.packet, req.payload.supportingExcerpts);
          return {
            ok: true,
            parsedJson: {
              ...sameTopicBase,
              claims: [
                {
                  ...sameTopicBase.claims[0]!,
                  explanationVi: 'Năm nay có biến động đáng lưu ý theo nguồn đã dẫn.',
                  citedSourceIds: ['TB-III.3.2.16'],
                },
                ...sameTopicBase.claims.slice(1),
              ],
            },
          };
        }),
        expectedReason: 'verification_failed',
      },
      {
        label: 'retriever_error',
        retriever: {
          adapterName: 'broken',
          async retrieveSupportingExcerpts() {
            throw new Error('offline');
          },
        },
        client: new NoopReadingModelClient(),
        expectedReason: 'retriever_error',
      },
    ];

    for (const topic of ['ban-than', 'tai-dien', 'theo-nam'] as const) {
      const b = topic === 'ban-than'
        ? computeSyntheticBundle({ year: 1990, month: 5, day: 5, hour: 0, minute: 0 })
        : topic === 'tai-dien'
          ? computeSyntheticBundle({ year: 1990, month: 5, day: 25, hour: 0, minute: 0 })
          : yrBundle;
      for (const fc of failureCases) {
        const res = await synthesizeGroundedTopicReading(b, topic, {
          modelClient: fc.client,
          retriever: fc.retriever,
        });
        expect(res.mode, `${topic}:${fc.label}`).toBe('deterministic_fallback');
        expect(res.verified, `${topic}:${fc.label}`).toBe(true);
        expect(res.fallbackReason, `${topic}:${fc.label}`).toBe(fc.expectedReason);
        expect(res.draft.claims.length, `${topic}:${fc.label}`).toBeGreaterThan(0);
        if (fc.label === 'hallucinated_rule') {
          expect(
            (res.verificationViolations ?? []).some((v) => v.includes('missing_classical_source_forbidden')),
            `${topic}:hallucinated_rule must fail specifically on missing_classical_source_forbidden`,
          ).toBe(true);
          expect(
            (res.verificationViolations ?? []).some((v) => v.includes('topic_mismatch')),
            `${topic}:hallucinated_rule must not fail due to topic mismatch`,
          ).toBe(false);
        }
        const fallbackVer = verifyReadingDraft(res.draft, res.packet, res.supportingExcerpts);
        expect(fallbackVer.violations, `${topic}:${fc.label} fallback verifier violations`).toEqual([]);
        expect(fallbackVer.ok, `${topic}:${fc.label} fallback verifier ok`).toBe(true);
      }
    }
  });

  it('exposes all 5 grounded topics cleanly in /api/chart/bundle, executeAgentOracleAction, and /api/mcp while staying strictly <12 KB', async () => {
    const oracleRes = executeAgentOracleAction({
      action: 'chart',
      name: 'Synthetic-6Ch-Oracle',
      date: '1990-05-05',
      time: '00:00',
      gender: 'male',
      location: 'Hà Nội',
      targetYear: 2026,
    });
    expect(oracleRes.ok).toBe(true);
    if (!oracleRes.ok) return;

    const rawBytes = Buffer.byteLength(JSON.stringify(oracleRes.payload), 'utf8');
    expect(rawBytes).toBeLessThan(12_000);

    const gr = oracleRes.payload.groundedReadings as Record<string, any>;
    expect(Object.keys(gr).sort()).toEqual([...GROUNDED_READING_TOPICS].sort());
    expect(gr['suc-khoe']).toBeUndefined();
    for (const topic of GROUNDED_READING_TOPICS) {
      expect(gr[topic].verified, topic).toBe(true);
      expect(gr[topic].hourKnown, topic).toBe(true);
    }
    expect(gr['ban-than'].matchedRuleIds.some((id: string) => id.includes('TB-II.4.2.11'))).toBe(true);
    expect(gr['theo-nam'].matchedRuleIds.some((id: string) => id.includes('TB-III.1.1-1.2'))).toBe(true);

    // MCP JSON-RPC tools/call shares exact core for all 5 topics
    const mcpRes = await agentRoute.fetch(
      new Request('https://vanmenh-tuvi.vercel.app/api/mcp', {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 301,
          method: 'tools/call',
          params: {
            name: 'cast_ziwei_bazi_chart',
            arguments: {
              name: 'MCP-6Ch',
              date: '1990-05-25',
              time: '00:00',
              gender: 'male',
              location: 'Hà Nội',
              targetYear: 2026,
            },
          },
        }),
      }),
    );
    expect(mcpRes.status).toBe(200);
    const mcpJson = (await mcpRes.json()) as any;
    const mcpGr = mcpJson.result?.structuredContent?.groundedReadings;
    expect(Object.keys(mcpGr).sort()).toEqual([...GROUNDED_READING_TOPICS].sort());
    expect(mcpGr['tai-dien'].matchedRuleIds.some((id: string) => id.includes('TB-II.12.29'))).toBe(true);
    expect(mcpGr['theo-nam'].matchedRuleIds.some((id: string) => id.includes('TB-III.1.1-1.2'))).toBe(true);

    // /api/chart/bundle returns all 5 topics with valid verified agent readings
    const bundleRes = await handleChartBundleRequest(
      new Request('http://localhost/api/chart/bundle', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          birthInput: makeBirthPayload({ year: 1990, month: 5, day: 25, hour: 0, minute: 0 }),
          includeDebugFacts: true,
        }),
      }),
      { modelClient: validEchoClient() },
    );
    expect(bundleRes.status).toBe(200);
    const bundleData = (await bundleRes.json()) as any;
    expect(Object.keys(bundleData.groundedReadings).sort()).toEqual([...GROUNDED_READING_TOPICS].sort());
    for (const topic of GROUNDED_READING_TOPICS as readonly GroundedReadingTopic[]) {
      expect(bundleData.groundedReadings[topic].mode, topic).toBe('agent_verified');
      expect(bundleData.groundedReadings[topic].verified, topic).toBe(true);
    }
  });
});
