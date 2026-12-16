import { beforeAll, describe, expect, it } from 'vitest';
import {
  READING_CHAPTER_IDS,
  READING_DOCUMENT_SCHEMA_VERSION,
  type ReadingDocumentV2,
} from '../../shared/contracts/readingDocument.js';
import { GROUNDED_READING_TOPICS, type GroundedReadingTopic } from '../../shared/contracts/groundedReadingTypes.js';
import { computeServerChartBundle } from '../../api/_lib/bundle.js';
import { ensureServerDataReady } from '../../api/_lib/data.js';
import {
  buildReadingDocumentForBundle,
  buildReadingEvidencePacket,
  findForbiddenPiiKeys,
} from '../../api/_lib/readingEvidenceBuilder.js';
import {
  canonicalJson,
  composeChapterFromPacket,
  isRuleBorrowedOrAspect,
} from '../../shared/engine/composer/discourseComposer.js';
import { buildTopicEvidencePacketCore } from '../../shared/engine/composer/topicEvidenceCore.js';
import { synthesizeGroundedTopicReadingSync } from '../../api/_lib/readingAgent.js';

function makeBirthInput(overrides: Record<string, unknown> = {}) {
  return {
    id: 'composer-test-01',
    fullName: 'Nguyễn Kiểm Thử Composer',
    gender: 'male' as const,
    year: 1991,
    month: 1,
    day: 12,
    hour: 22,
    minute: 0,
    calendarMode: 'VN_UTC7' as const,
    leapMonthPolicy: 'keep' as const,
    lateZiPolicy: 'next-day' as const,
    timeMode: 'civil' as const,
    birthLocation: 'Hà Nội',
    currentLocation: 'Hà Nội',
    activeSilo: 'nam-phai' as const,
    targetYear: 2026,
    hourCertaintyMode: 'EXACT_TIME' as const,
    birthTimeWindow: 'TOI' as const,
    hospitalVerifiedHour: true,
    lockedShichenBranch: null,
    careerCategory: 'general',
    ...overrides,
  };
}

function buildBundleAndDoc(overrides: Record<string, unknown> = {}): {
  bundle: Record<string, unknown>;
  doc: ReadingDocumentV2;
} {
  const birthInput = makeBirthInput(overrides);
  const computed = computeServerChartBundle({
    birthInput,
    customCoinLines: null,
    inquiryNowMs: Date.UTC(2026, 3, 15),
    rectAnswers: [],
    rectStatus: birthInput.hourCertaintyMode === 'UNKNOWN' ? 'INVARIANT_INTERSECTION' : null,
  });
  if (!computed.ok) throw new Error(computed.message);
  const bundle = computed.bundle;
  const groundedReadings: Partial<Record<GroundedReadingTopic, ReturnType<typeof synthesizeGroundedTopicReadingSync>>> = {};
  for (const topic of GROUNDED_READING_TOPICS) {
    groundedReadings[topic] = synthesizeGroundedTopicReadingSync(bundle, topic, {
      hourCertaintyMode: birthInput.hourCertaintyMode,
    });
  }
  const doc = buildReadingDocumentForBundle(bundle, groundedReadings, {
    hourCertaintyMode: birthInput.hourCertaintyMode,
  });
  return { bundle, doc };
}

function getPalace(bundle: Record<string, unknown>, name: string): any {
  const palaces = ((bundle.activeSheet as any)?.palacesByBranch ?? []) as any[];
  const found = palaces.find((p) => p.palaceName === name);
  if (!found) throw new Error(`Missing palace ${name}`);
  return found;
}

describe('Task 4: Deterministic Discourse Composer & ReadingDocumentV2 (5 Behavioral Scenarios)', () => {
  beforeAll(async () => {
    await ensureServerDataReady();
  });

  it('Scenario 1 (Positive full chart): chart-grounded Hero, synced takeaways, 6 Style A chapters (150-250w target, 1 provenance drawer each), cultural-only Tật Ách, single methodology footer, and all 12 palace details', () => {
    const { bundle, doc } = buildBundleAndDoc({
      year: 1991,
      month: 1,
      day: 12,
      hour: 22,
      minute: 0,
      gender: 'male',
    });

    expect(doc.schemaVersion).toBe(READING_DOCUMENT_SCHEMA_VERSION);
    expect(doc.mode).toBe('full_6_chapters');
    expect(doc.silo).toBe('nam-phai');
    expect(doc.siloBoundaryNoteVi).toBeUndefined();
    expect(doc.dateReading).toBeUndefined();

    // Zero PII anywhere in ReadingDocumentV2
    expect(findForbiddenPiiKeys(doc)).toEqual([]);
    const serialized = JSON.stringify(doc);
    expect(serialized).not.toContain('Nguyễn Kiểm Thử Composer');
    expect(serialized).not.toContain('composer-test-01');
    // Zero internal corpus markers
    expect(serialized).not.toMatch(/L\d{3,4}|sót chữ|đảo cực|tách \d+\.\d+|\(\?\)/i);
    // Zero forbidden filler or II.11 medical rule citations
    expect(serialized).not.toMatch(/\b(?:nên làm|nên tránh)\b/i);
    expect(serialized).not.toMatch(/\bTB-II\.11\b|\bII\.11\.\d+/i);

    // Chart-grounded Hero reflecting actual Mệnh/Thân/Cục/season (not static 14-star copy)
    const menh = getPalace(bundle, 'Mệnh');
    const than = ((bundle.activeSheet as any).palacesByBranch as any[]).find((p) => p.isThan);
    expect(doc.hero.headlineVi).toContain(menh.branchVi);
    expect(doc.hero.chartBasisMetaVi).toContain(menh.branchVi);
    if (than) {
      expect(doc.hero.thanSummaryVi ?? doc.hero.headlineVi).toContain(than.palaceName);
    }
    expect(doc.hero.keyTakeawaysVi.length).toBeGreaterThanOrEqual(2);
    expect(doc.hero.keyTakeawaysVi.length).toBeLessThanOrEqual(3);

    // All 6 chapters in exact fixed order
    expect(doc.chapters.map((c) => c.id)).toEqual([...READING_CHAPTER_IDS]);

    let totalWords = 0;
    for (const ch of doc.chapters) {
      expect(ch.leadParagraphVi.trim().length).toBeGreaterThan(80);
      expect(ch.practicalImplicationVi.trim().length).toBeGreaterThan(35);
      // Style A word budget target: ~150-250 words per chapter (allow modest tolerance 110-320)
      expect(ch.wordCount, `chapter ${ch.id} wordCount=${ch.wordCount}`).toBeGreaterThanOrEqual(110);
      expect(ch.wordCount, `chapter ${ch.id} wordCount=${ch.wordCount}`).toBeLessThanOrEqual(320);
      totalWords += ch.wordCount;

      // Exactly 1 provenance drawer object per chapter
      expect(ch.provenance).toBeDefined();
      expect(ch.provenance.ruleCount).toBe(ch.provenance.rules.length);
      if (ch.id !== 'tat-ach') {
        expect(ch.packetHash).toMatch(/^[0-9a-f]{64}$/);
        expect(ch.hasBaziCrossCheck).toBe(true);
        expect(ch.baziBlock).toBeDefined();
        expect(ch.baziBlock!.summaryVi.trim().length).toBeGreaterThan(20);
        expect(ch.baziBlock!.practicalShiftVi.trim().length).toBeGreaterThan(20);
        expect(ch.baziBlock!.summaryVi).not.toMatch(/tân\s+biên/i);
        expect(ch.provenance.baziBasis).toBeDefined();
        expect(ch.abstentionVi).toBeUndefined();
      }
    }
    // Total across 6 chapters stays comfortably in cohesive ~850-1750 word band
    expect(totalWords, `totalWords=${totalWords}`).toBeGreaterThanOrEqual(850);
    expect(totalWords, `totalWords=${totalWords}`).toBeLessThanOrEqual(1750);

    // Tật Ách cultural-only non-diagnostic scope note, zero medical II.11 rules
    const tatAch = doc.chapters.find((c) => c.id === 'tat-ach')!;
    expect(tatAch.hasTuViRules).toBe(false);
    expect(tatAch.culturalScopeNoteVi).toBeTruthy();
    expect(tatAch.provenance.rules).toEqual([]);
    expect(tatAch.abstentionVi).toBeUndefined();

    // Single methodology footer
    expect(doc.methodologyFooterVi.trim().length).toBeGreaterThan(50);

    // All 12 palaces populated in palaceDetailsByBranch (including all 5 fivePalacesRules palaces)
    expect(Object.keys(doc.palaceDetailsByBranch)).toHaveLength(12);
    const fivePalaces = Object.values(doc.palaceDetailsByBranch).filter((p) => p.isFivePalaceSource);
    expect(fivePalaces).toHaveLength(5);
    const tatAchDetail = Object.values(doc.palaceDetailsByBranch).find((p) => p.palaceName === 'Tật Ách')!;
    expect(tatAchDetail.notes).toEqual([]);
    expect(tatAchDetail.culturalScopeNoteVi).toBeTruthy();
  });

  it('Scenario 2 (Single-condition flip): mutating 1 condition on Phu Thê changes Phu Thê prose & packetHash while leaving unrelated Nghề nghiệp chapter identical', () => {
    // 1988-05-13 14:00 male -> Phu Thê Thiên Tướng Đắc (II.14.11)
    const { bundle: baseBundle, doc: baseDoc } = buildBundleAndDoc({
      year: 1988,
      month: 5,
      day: 13,
      hour: 14,
      minute: 0,
      gender: 'male',
    });

    const baseLove = baseDoc.chapters.find((c) => c.id === 'tinh-cam')!;
    const baseCareer = baseDoc.chapters.find((c) => c.id === 'nghe')!;
    expect(baseLove.hasTuViRules).toBe(true);
    expect(baseLove.provenance.rules.some((r) => r.ruleId.includes('14.11-thien-tuong-dac'))).toBe(true);

    // Flip 1: Change Phu Thê Thiên Tướng Đắc -> Hãm at Mão
    const hamBundle = structuredClone(baseBundle);
    const ptHam = getPalace(hamBundle, 'Phu Thê');
    ptHam.branchIndex = 3;
    ptHam.branchVi = 'Mão';
    ptHam.majorStars[0].brightness = 'Hãm';
    const hamReadings: Partial<Record<GroundedReadingTopic, ReturnType<typeof synthesizeGroundedTopicReadingSync>>> = {};
    for (const topic of GROUNDED_READING_TOPICS) {
      hamReadings[topic] = synthesizeGroundedTopicReadingSync(hamBundle, topic);
    }
    const hamDoc = buildReadingDocumentForBundle(hamBundle, hamReadings);
    const hamLove = hamDoc.chapters.find((c) => c.id === 'tinh-cam')!;
    const hamCareer = hamDoc.chapters.find((c) => c.id === 'nghe')!;

    expect(hamLove.leadParagraphVi).not.toBe(baseLove.leadParagraphVi);
    expect(hamLove.packetHash).not.toBe(baseLove.packetHash);
    expect(hamLove.provenance.rules.some((r) => r.ruleId.includes('14.11-thien-tuong-ham'))).toBe(true);
    // Unrelated chapter (Nghề nghiệp) MUST remain byte-for-byte identical
    expect(hamCareer.leadParagraphVi).toBe(baseCareer.leadParagraphVi);
    expect(hamCareer.practicalImplicationVi).toBe(baseCareer.practicalImplicationVi);
    expect(hamCareer.packetHash).toBe(baseCareer.packetHash);

    // Flip 2: Add Triệt Lộ ONLY on Phu Thê -> blocks Nam Phái Phu Thê rule, STILL keeps independent Bát Tự block & zero abstentionVi!
    const trietBundle = structuredClone(baseBundle);
    getPalace(trietBundle, 'Phu Thê').trietLo = true;
    const trietReadings: Partial<Record<GroundedReadingTopic, ReturnType<typeof synthesizeGroundedTopicReadingSync>>> = {};
    for (const topic of GROUNDED_READING_TOPICS) {
      trietReadings[topic] = synthesizeGroundedTopicReadingSync(trietBundle, topic);
    }
    const trietDoc = buildReadingDocumentForBundle(trietBundle, trietReadings);
    const trietLove = trietDoc.chapters.find((c) => c.id === 'tinh-cam')!;
    const trietCareer = trietDoc.chapters.find((c) => c.id === 'nghe')!;

    expect(trietLove.hasTuViRules).toBe(false);
    expect(trietLove.hasBaziCrossCheck).toBe(true);
    expect(trietLove.baziBlock).toBeDefined();
    expect(trietLove.baziBlock!.verdict).toBe('thieu_can_cu');
    expect(trietLove.abstentionVi).toBeUndefined();
    expect(trietLove.leadParagraphVi).not.toBe(baseLove.leadParagraphVi);
    expect(trietCareer.leadParagraphVi).toBe(baseCareer.leadParagraphVi);
  });

  it('Scenario 3 (Unknown hour): mode is date_only, populates 3 pillars + dayOnlyBaziNotesVi + tanBienBirthContext, emits 0 12-palace claims or inferred hours', () => {
    const { doc } = buildBundleAndDoc({
      year: 1996,
      month: 4,
      day: 12,
      hourCertaintyMode: 'UNKNOWN',
      hospitalVerifiedHour: false,
    });

    expect(doc.schemaVersion).toBe(READING_DOCUMENT_SCHEMA_VERSION);
    expect(doc.mode).toBe('date_only');
    expect(doc.chapters).toEqual([]);
    expect(Object.keys(doc.palaceDetailsByBranch)).toHaveLength(0);

    expect(doc.dateReading).toBeDefined();
    const dr = doc.dateReading!;
    expect(dr.pillars).toHaveLength(3);
    expect(dr.pillars.map((p) => p.roleVi)).toEqual(['Năm', 'Tháng', 'Ngày']);
    expect(dr.dayMasterVi).toBeTruthy();
    expect(dr.dayOnlyBaziNotesVi.length).toBeGreaterThanOrEqual(3);
    expect(dr.tanBienBirthContext).toBeDefined();
    expect(dr.tanBienBirthContext!.items.length).toBeGreaterThanOrEqual(1);
    expect(dr.hourRectificationHintVi.trim().length).toBeGreaterThan(20);

    // Strictly ZERO 12-palace placements or inferred shichen hours in serialized date_only doc
    const serialized = JSON.stringify(doc);
    expect(serialized).not.toMatch(/cung\s+(?:Mệnh|Quan Lộc|Phu Thê|Tài Bạch|Điền Trạch|Phúc Đức)\s+(?:tại|ở|đóng)\s+(?:chi\s+)?(?:Tý|Sửu|Dần|Mão|Thìn|Tỵ|Ngọ|Mùi|Thân|Dậu|Tuất|Hợi)/i);
    expect(serialized).not.toMatch(/Đại hạn\s+(?:tại|nhập)|Tiểu hạn\s+(?:tại|nhập)/i);
  });

  it('Scenario 4 (Independent Bát Tự & Non-Nam-Phái): 0-rule Phu Thê still emits Bát Tự without abstaining; Toàn Thư & Bắc Phái emit siloBoundaryNoteVi + independent Bát Tự with 0 Tân Biên rule bleed', () => {
    // 4a. Chart with Phu Thê having 0 Nam Phái matched rules (force VCD + Triệt on Phu Thê)
    const { bundle } = buildBundleAndDoc({
      year: 1988,
      month: 3,
      day: 22,
      hour: 22,
      minute: 0,
    });
    const pt = getPalace(bundle, 'Phu Thê');
    pt.majorStars = [];
    pt.minorStars = [];
    pt.voChinhDieu = true;
    pt.trietLo = true;

    const ptPacket = buildReadingEvidencePacket(bundle, 'phu-the');
    expect(ptPacket.matchedRules).toEqual([]);
    expect(ptPacket.uncertainty.hasMatchedTuViRule).toBe(false);
    expect(ptPacket.crossCheck).not.toBeNull();
    expect(ptPacket.crossCheck!.tuviDirection).toBe('undetermined');
    expect(ptPacket.crossCheck!.verdict).toBe('thieu_can_cu');
    expect(ptPacket.crossCheck!.baziSummaryVi.trim().length).toBeGreaterThan(20);
    expect(ptPacket.crossCheck!.practicalShiftVi.trim().length).toBeGreaterThan(20);
    expect(ptPacket.crossCheck!.baziSourceId).toBeTruthy();

    const readings: Partial<Record<GroundedReadingTopic, ReturnType<typeof synthesizeGroundedTopicReadingSync>>> = {};
    for (const topic of GROUNDED_READING_TOPICS) {
      readings[topic] = synthesizeGroundedTopicReadingSync(bundle, topic);
    }
    const zeroRuleDoc = buildReadingDocumentForBundle(bundle, readings);
    const loveCh = zeroRuleDoc.chapters.find((c) => c.id === 'tinh-cam')!;
    expect(loveCh.hasTuViRules).toBe(false);
    expect(loveCh.hasBaziCrossCheck).toBe(true);
    expect(loveCh.baziBlock).toBeDefined();
    expect(loveCh.baziBlock!.verdict).toBe('thieu_can_cu');
    expect(loveCh.baziBlock!.summaryVi.trim().length).toBeGreaterThan(20);
    expect(loveCh.baziBlock!.practicalShiftVi.trim().length).toBeGreaterThan(20);
    expect(loveCh.provenance.baziBasis).toBeDefined();
    expect(loveCh.abstentionVi).toBeUndefined();

    // 4b. Non-Nam-Phái silos (toan-thu & bac-phai-phi-tinh)
    for (const silo of ['toan-thu', 'bac-phai-phi-tinh'] as const) {
      const { doc: altDoc } = buildBundleAndDoc({
        year: 1991,
        month: 1,
        day: 12,
        hour: 22,
        minute: 0,
        activeSilo: silo,
      });
      expect(altDoc.silo, silo).toBe(silo);
      expect(altDoc.siloBoundaryNoteVi, silo).toBeTruthy();
      expect(altDoc.tanBienBirthContext, silo).toBeUndefined();

      for (const ch of altDoc.chapters) {
        // ZERO cross-school Tân Biên Nam Phái rules
        expect(ch.hasTuViRules, `${silo}:${ch.id}`).toBe(false);
        expect(ch.provenance.rules, `${silo}:${ch.id}`).toEqual([]);
        if (ch.id !== 'tat-ach') {
          expect(ch.hasBaziCrossCheck, `${silo}:${ch.id}`).toBe(true);
          expect(ch.baziBlock, `${silo}:${ch.id}`).toBeDefined();
          expect(ch.baziBlock!.verdict, `${silo}:${ch.id}`).toBe('thieu_can_cu');
          expect(ch.baziBlock!.summaryVi.trim().length, `${silo}:${ch.id}`).toBeGreaterThan(20);
          expect(ch.abstentionVi, `${silo}:${ch.id}`).toBeUndefined();
        }
      }
    }
  });

  it('Scenario 5 (Dual abstention contradiction guard): Bản thân and Nghề NEVER emit abstentionVi when Wave 3, cross-palace, structural context, or Bát Tự content is present', () => {
    const testCharts = [
      { year: 1988, month: 3, day: 22, hour: 22, minute: 0 },
      { year: 1990, month: 1, day: 5, hour: 16, minute: 0 },
      { year: 1991, month: 9, day: 25, hour: 16, minute: 0 },
      { year: 1996, month: 4, day: 12, hour: 2, minute: 15 },
      { year: 2006, month: 8, day: 31, hour: 1, minute: 45 },
    ];

    for (const tc of testCharts) {
      const { doc } = buildBundleAndDoc(tc);
      const selfCh = doc.chapters.find((c) => c.id === 'ban-than')!;
      const careerCh = doc.chapters.find((c) => c.id === 'nghe')!;

      expect(selfCh.abstentionVi, `ban-than ${tc.year}-${tc.month}-${tc.day}`).toBeUndefined();
      expect(careerCh.abstentionVi, `nghe ${tc.year}-${tc.month}-${tc.day}`).toBeUndefined();
      expect(selfCh.leadParagraphVi).not.toMatch(/Chưa có quy tắc nguồn đã rà/i);
      expect(careerCh.leadParagraphVi).not.toMatch(/Chưa có quy tắc nguồn đã rà/i);
      expect(selfCh.baziBlock).toBeDefined();
      expect(careerCh.baziBlock).toBeDefined();
    }
  });

  it('CodeRabbit Composer Hardening (#13–#18): canonicalJson, VCD resident vs structural formatting, mixed contrast budget, null-Bát-Tự fallback, missing-palace Bát Tự, and Tài-month label accuracy', () => {
    // #18 canonicalJson handles sparse arrays and rejects non-JSON top-level values
    const sparse = new Array(2);
    sparse[1] = 'x';
    expect(canonicalJson(sparse)).toBe('[null,"x"]');
    expect(() => canonicalJson(undefined)).toThrow(TypeError);

    // #17 resident aux star inside a VCD palace is NOT marked borrowed; structural rule omits "cư trực tiếp"
    const vcdResidentAux = {
      ruleId: 'TEST-AUX-VCD',
      system: 'tuvi-nam-phai' as const,
      palace: 'Quan Lộc',
      section: 'II.8.22',
      term: 'Thiên Mã',
      placementVi: 'Cung Quan Lộc (Vô Chính Diệu) tại chi Tỵ: Thiên Mã cư trực tiếp.',
      conditionVi: 'Thiên Mã cư trực tiếp tại cung Vô Chính Diệu.',
      meaningVi: 'Nguồn liên hệ đường nghề với công việc có tính di chuyển.',
      sourceId: 'TB-II.8.22',
      sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 8.22',
      flipConditionVi: 'Đổi chiều khi gặp Tuần/Triệt.',
      direction: 'steady' as const,
      factIds: ['f1'],
    };
    expect(isRuleBorrowedOrAspect(vcdResidentAux, ['Quan Lộc'])).toBe(false);

    // #13 mixed favorable + friction ALWAYS keeps both contrast clauses in leadParagraphVi
    const frictionRule = {
      ...vcdResidentAux,
      ruleId: 'TEST-FRIC',
      section: 'II.8.19',
      term: 'Hóa Kỵ',
      placementVi: 'Cung Quan Lộc tại chi Tỵ: Hóa Kỵ cư trực tiếp.',
      conditionVi: 'Hóa Kỵ cư trực tiếp.',
      meaningVi: 'Nguồn lưu ý dễ gặp thị phi và gián đoạn nhịp công việc nếu thiếu kiểm chứng.',
      direction: 'friction' as const,
    };
    const structuralRule = {
      ...vcdResidentAux,
      ruleId: 'TEST-STRUCT',
      section: 'III.1.1-1.2',
      term: 'Phạm vi Đại hạn – Tiểu hạn',
      placementVi: 'Phạm vi Đại hạn tại Dần và Tiểu hạn tại Tỵ.',
      conditionVi: 'Phạm vi hạn năm 2026.',
      meaningVi: 'Nguồn nhấn mạnh cần xét Đại hạn làm nền trước khi kết luận Tiểu hạn.',
      direction: 'steady' as const,
    };
    const { bundle } = buildBundleAndDoc({ year: 1996, month: 4, day: 12, hour: 2, minute: 15 });
    const basePacket = buildReadingEvidencePacket(bundle, 'nghe-nghiep');
    const mixedChapter = composeChapterFromPacket({
      id: 'nghe',
      titleVi: 'Công việc & Đường nghề',
      packet: {
        ...basePacket,
        matchedRules: [vcdResidentAux, structuralRule, frictionRule],
      },
      supportingExcerpts: [],
      palaces: [],
      primaryPalaceNames: ['Quan Lộc'],
      silo: 'nam-phai',
    });
    expect(mixedChapter.leadParagraphVi).toContain('Về mặt thuận lợi');
    expect(mixedChapter.leadParagraphVi).toContain('Ở chiều ngược lại');
    expect(mixedChapter.leadParagraphVi).not.toContain('Phạm vi Đại hạn – Tiểu hạn cư trực tiếp');

    // #14 practical fallback when packet.crossCheck is null must NOT direct readers to independent Bát Tự
    const noBaziChapter = composeChapterFromPacket({
      id: 'tinh-cam',
      titleVi: 'Tình cảm & Bạn đời',
      packet: { ...basePacket, topic: 'phu-the', matchedRules: [], crossCheck: null },
      supportingExcerpts: [],
      palaces: [],
      primaryPalaceNames: ['Phu Thê'],
      silo: 'nam-phai',
    });
    expect(noBaziChapter.practicalImplicationVi).not.toMatch(/Bát Tự độc lập/i);

    // #15 missing Phu Thê palace still runs common Bát Tự evaluator
    const missingPalacePacket = buildTopicEvidencePacketCore(
      {
        silo: 'nam-phai',
        hourKnown: true,
        hourCertaintyMode: 'EXACT_TIME',
        palacesByBranch: [],
        bazi: bundle.bazi,
      },
      'phu-the',
    );
    expect(missingPalacePacket.blockedOrAbstained.some((b) => b.ruleId === 'ABSTAIN-MISSING-PALACE-PHU-THE')).toBe(true);
    expect(missingPalacePacket.crossCheck).not.toBeNull();
    expect(missingPalacePacket.crossCheck!.baziSummaryVi.length).toBeGreaterThan(20);

    // #16 career Tài-month with Chính Quan + Thương Quan (disqualifies Quan) + Thực Thần (clean) selects 'Tài phùng Thực sinh'
    const syntheticBazi = structuredClone(bundle.bazi);
    syntheticBazi.strengthClass = 'THAN_VUONG';
    syntheticBazi.pillars[0].branchVi = 'Sửu';
    syntheticBazi.pillars[1].branchVi = 'Mão';
    syntheticBazi.pillars[2].branchVi = 'Hợi';
    syntheticBazi.pillars[3].branchVi = 'Mùi';
    syntheticBazi.pillars[0].tenGodStemVi = 'Chính Quan';
    syntheticBazi.pillars[1].tenGodStemVi = 'Thương Quan';
    syntheticBazi.pillars[3].tenGodStemVi = 'Thực Thần';
    syntheticBazi.pillars[1].hiddenStems = [{ stemVi: 'Ất', elementVi: 'Mộc', tenGodVi: 'Chính Tài', weightPct: 100 }];
    const taiMonthPacket = buildTopicEvidencePacketCore(
      {
        silo: 'nam-phai',
        hourKnown: true,
        hourCertaintyMode: 'EXACT_TIME',
        palacesByBranch: bundle.activeSheet.palacesByBranch,
        bazi: syntheticBazi,
      },
      'nghe-nghiep',
    );
    expect(taiMonthPacket.crossCheck?.baziSummaryVi).toContain('Tài phùng Thực sinh');
    expect(taiMonthPacket.crossCheck?.baziSummaryVi).not.toContain('Tài vượng sinh Quan');
  });
});
