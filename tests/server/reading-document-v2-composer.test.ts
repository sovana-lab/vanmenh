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
  computeChapterWordCount,
  computeReadingMinutes,
  isRuleBorrowedOrAspect,
  stripInternalCorpusMarkers,
} from '../../shared/engine/composer/discourseComposer.js';
import { buildReadingDocumentV2 } from '../../shared/engine/composer/readingDocumentBuilder.js';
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

  it('Scenario 1 (Positive full chart): chart-grounded Hero, synced takeaways, 6 deep 5-layer chapters (core 480-850w, tat-ach 350-550w, total >=2800w, 1 provenance drawer each), cultural-only Tật Ách, single methodology footer, and all 12 palace details', () => {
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
      // Deep 5-layer ChapterDocumentV2 schema checks
      expect(ch.sections, `chapter ${ch.id} sections`).toBeDefined();
      expect(ch.sections!.map((s) => s.kind)).toEqual(['core', 'interactions', 'timing']);
      for (const sec of ch.sections!) {
        expect(sec.id.trim().length).toBeGreaterThan(3);
        expect(sec.headingVi.trim().length).toBeGreaterThan(5);
        expect(sec.bodyVi.trim().length).toBeGreaterThan(60);
      }
      expect(ch.guidanceBulletsVi, `chapter ${ch.id} guidanceBulletsVi`).toBeDefined();
      expect(ch.guidanceBulletsVi!.length).toBeGreaterThanOrEqual(3);
      expect(ch.guidanceBulletsVi!.length).toBeLessThanOrEqual(4);

      // Accurate wordCount & readingMinutes formula
      const expectedWords = computeChapterWordCount({
        leadParagraphVi: ch.leadParagraphVi,
        sections: ch.sections,
        baziBlock: ch.baziBlock,
        practicalImplicationVi: ch.practicalImplicationVi,
        guidanceBulletsVi: ch.guidanceBulletsVi,
        culturalScopeNoteVi: ch.culturalScopeNoteVi,
        abstentionVi: ch.abstentionVi,
      });
      expect(ch.wordCount, `chapter ${ch.id} accurate wordCount`).toBe(expectedWords);
      expect(ch.readingMinutes, `chapter ${ch.id} readingMinutes`).toBe(computeReadingMinutes(ch.wordCount));

      // Deep word count targets: 5 core chapters 480-850w, tat-ach 350-550w
      if (ch.id === 'tat-ach') {
        expect(ch.wordCount, `chapter ${ch.id} wordCount=${ch.wordCount}`).toBeGreaterThanOrEqual(350);
        expect(ch.wordCount, `chapter ${ch.id} wordCount=${ch.wordCount}`).toBeLessThanOrEqual(550);
      } else {
        expect(ch.wordCount, `chapter ${ch.id} wordCount=${ch.wordCount}`).toBeGreaterThanOrEqual(480);
        expect(ch.wordCount, `chapter ${ch.id} wordCount=${ch.wordCount}`).toBeLessThanOrEqual(850);
      }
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
    // Total across 6 chapters meets deep reading threshold (>= 2,800 words)
    expect(totalWords, `totalWords=${totalWords}`).toBeGreaterThanOrEqual(2800);
    expect(totalWords, `totalWords=${totalWords}`).toBeLessThanOrEqual(4800);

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

    // 4b. Non-Nam-Phái silos (toan-thu & bac-phai-phi-tinh): authentic school-native rules with ZERO Tân Biên bleed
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

      const serializedDoc = JSON.stringify(altDoc);
      expect(serializedDoc, `${silo} zero Tân Biên text`).not.toMatch(/Tân Biên|\bTB-/i);

      let schoolRuleTotal = 0;
      for (const ch of altDoc.chapters) {
        if (ch.id === 'tat-ach') {
          expect(ch.hasTuViRules, `${silo}:tat-ach`).toBe(false);
          expect(ch.provenance.rules, `${silo}:tat-ach`).toEqual([]);
          continue;
        }
        expect(ch.provenance.rules.length, `${silo}:${ch.id} <= 5`).toBeLessThanOrEqual(5);
        for (const r of ch.provenance.rules) {
          expect(r.ruleId, `${silo}:${ch.id} no TB-*`).not.toMatch(/^TB-/);
          expect((r as unknown as Record<string, unknown>).hanziOriginal, `${silo}:${ch.id} no hanziOriginal`).toBeUndefined();
          if (silo === 'toan-thu') {
            expect(r.ruleId, `${silo}:${ch.id}`).toMatch(/^KBR-(?:TT|TH)-/);
          } else {
            expect(r.ruleId, `${silo}:${ch.id}`).toMatch(/^(?:KBR-BP-|BP-PHI-)/);
            expect(r.ruleId, `${silo}:${ch.id} no TT bleed`).not.toMatch(/^KBR-(?:TT|TH)-/);
          }
        }
        schoolRuleTotal += ch.provenance.rules.length;
        expect(ch.hasTuViRules, `${silo}:${ch.id}`).toBe(ch.provenance.rules.length > 0);
        expect(ch.hasBaziCrossCheck, `${silo}:${ch.id}`).toBe(true);
        expect(ch.baziBlock, `${silo}:${ch.id}`).toBeDefined();
        expect(['cung_huong', 'khac_huong', 'thieu_can_cu']).toContain(ch.baziBlock!.verdict);
        expect(ch.baziBlock!.summaryVi.trim().length, `${silo}:${ch.id}`).toBeGreaterThan(20);
        expect(ch.abstentionVi, `${silo}:${ch.id}`).toBeUndefined();
      }
      expect(schoolRuleTotal, `${silo} school-native rules > 0`).toBeGreaterThan(0);
      if (silo === 'bac-phai-phi-tinh') {
        const banThan = altDoc.chapters.find((c) => c.id === 'ban-than')!;
        expect(banThan.provenance.rules.some((r) => r.ruleId === 'BP-PHI-LNC')).toBe(true);
      }
    }
  });

  it('Scenario 5 (Dual abstention contradiction guard): Bản thân and Nghề NEVER emit abstentionVi when Wave 3, cross-palace, structural context, or Bát Tự content is present', () => {
    const testCharts = [
      { year: 1988, month: 3, day: 22, hour: 22, minute: 0 },
      { year: 1990, month: 1, day: 5, hour: 16, minute: 0 },
      { year: 1991, month: 9, day: 25, hour: 16, minute: 0 },
      { year: 1996, month: 4, day: 12, hour: 2, minute: 15 },
      { year: 2006, month: 12, day: 30, hour: 10, minute: 30 },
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

  it('Track 1 Deep Reading V2: 3 distinct real charts + unknown-hour + non-Nam-Phái verify schema, word bands, VCD borrowed vs direct stars, Tam Phương/Đại Vận/Lưu Niên grounding, expanded Bát Tự, cultural-only Tật Ách, zero corpus/PII leaks, and prose uniqueness', () => {
    const MEDICAL_RE = /(?<![\p{L}\p{N}])(?:ung thư|đột quỵ|nhồi máu|tiểu đường|chẩn đoán|kê đơn|bệnh lý|bệnh mãn tính|suy thận|suy gan|viêm gan|viêm dạ dày|loét dạ dày|cao huyết áp|bệnh tim|bệnh phổi|bệnh thận|mổ xẻ|phẫu thuật|u ác tính|trầm cảm lâm sàng)(?![\p{L}\p{N}])/iu;
    // Positive & negative controls verifying Unicode word boundaries on Vietnamese terms
    expect('ung thư.').toMatch(MEDICAL_RE);
    expect('đột quỵ').toMatch(MEDICAL_RE);
    expect('bệnh lý').toMatch(MEDICAL_RE);
    expect('mổ xẻ').toMatch(MEDICAL_RE);
    expect('Mục này chỉ trình bày vị trí sao theo văn hóa, không mang tính y khoa.').not.toMatch(MEDICAL_RE);
    const CORPUS_RE = /\bL\d{3,}\b|Wave\s+\d+|VM-CT-|VM-PT-|sót chữ|đảo cực|tách \d+\.\d+|\(\?\)|\bTB-II\.11\b|\bII\.11\.\d+|\bIII\.3\.2\.1[678]\b/i;

    const realCharts = [
      { label: '1995-hn-m', year: 1995, month: 6, day: 15, hour: 10, minute: 0, gender: 'male' as const, birthLocation: 'Hà Nội' },
      { label: '2006-dn-m', year: 2006, month: 12, day: 30, hour: 10, minute: 30, gender: 'male' as const, birthLocation: 'Đà Nẵng' },
      { label: '1990-hcm-f', year: 1990, month: 11, day: 22, hour: 21, minute: 30, gender: 'female' as const, birthLocation: 'TP. Hồ Chí Minh' },
    ];

    const docs = realCharts.map((cfg) => ({ cfg, ...buildBundleAndDoc(cfg) }));

    for (const { cfg, bundle, doc } of docs) {
      expect(doc.mode, cfg.label).toBe('full_6_chapters');
      expect(doc.chapters, cfg.label).toHaveLength(6);
      expect(findForbiddenPiiKeys(doc), cfg.label).toEqual([]);

      const serialized = JSON.stringify(doc);
      expect(serialized, `${cfg.label} corpus markers`).not.toMatch(CORPUS_RE);
      expect(serialized, `${cfg.label} forbidden filler`).not.toMatch(/\b(?:nên làm|nên tránh)\b/i);
      expect(serialized, `${cfg.label} robotic cliche`).not.toMatch(/Xét trên lá số/i);

      // Hero balanced brackets & 3 crisp takeaways
      expect(doc.hero.subtitleVi.trim().length).toBeGreaterThan(25);
      expect(doc.hero.keyTakeawaysVi).toHaveLength(3);
      for (const tk of doc.hero.keyTakeawaysVi) {
        expect((tk.match(/\(/g) ?? []).length, `${cfg.label} balanced parens in takeaway`).toBe(
          (tk.match(/\)/g) ?? []).length,
        );
      }

      let totalWords = 0;
      const coreBullet3Set = new Set<string>();
      const sheet = bundle.activeSheet as any;
      const palacesByBranch = (sheet?.palacesByBranch ?? []) as any[];
      const daiHanBranch = sheet?.luuNienSummary?.activeDaiHanPalaceBranch;
      const daiHanPalace = typeof daiHanBranch === 'number' ? palacesByBranch[daiHanBranch] : null;

      for (const ch of doc.chapters) {
        expect(ch.sections?.map((s) => s.kind), `${cfg.label}:${ch.id}`).toEqual(['core', 'interactions', 'timing']);
        expect(ch.guidanceBulletsVi?.length, `${cfg.label}:${ch.id}`).toBeGreaterThanOrEqual(3);
        expect(ch.readingMinutes, `${cfg.label}:${ch.id}`).toBe(Math.max(1, Math.round(ch.wordCount / 220)));

        const expectedWords = computeChapterWordCount({
          leadParagraphVi: ch.leadParagraphVi,
          sections: ch.sections,
          baziBlock: ch.baziBlock,
          practicalImplicationVi: ch.practicalImplicationVi,
          guidanceBulletsVi: ch.guidanceBulletsVi,
          culturalScopeNoteVi: ch.culturalScopeNoteVi,
          abstentionVi: ch.abstentionVi,
        });
        expect(ch.wordCount, `${cfg.label}:${ch.id} wordCount accuracy`).toBe(expectedWords);

        if (ch.id === 'tat-ach') {
          expect(ch.wordCount, `${cfg.label}:tat-ach`).toBeGreaterThanOrEqual(350);
          expect(ch.wordCount, `${cfg.label}:tat-ach`).toBeLessThanOrEqual(550);
          expect(ch.hasTuViRules).toBe(false);
          expect(ch.provenance.rules).toEqual([]);
          expect(ch.culturalScopeNoteVi).toMatch(/không mang tính y khoa/i);
          const tatFullText = [
            ch.leadParagraphVi,
            ...(ch.sections ?? []).flatMap((s) => [s.headingVi, s.bodyVi, ...(s.highlightsVi ?? [])]),
            ch.practicalImplicationVi,
            ...(ch.guidanceBulletsVi ?? []),
            ch.baziBlock?.summaryVi ?? '',
            ch.baziBlock?.dieuHauNoteVi ?? '',
          ].join(' ');
          expect(tatFullText, `${cfg.label}:tat-ach medical scan`).not.toMatch(MEDICAL_RE);
          // Zero verbatim duplication between baziBlock.summaryVi and baziBlock.dieuHauNoteVi
          if (ch.baziBlock?.summaryVi && ch.baziBlock?.dieuHauNoteVi) {
            expect(ch.baziBlock.summaryVi.trim(), `${cfg.label}:tat-ach bazi dedupe`).not.toBe(
              ch.baziBlock.dieuHauNoteVi.trim(),
            );
          }
        } else {
          expect(ch.wordCount, `${cfg.label}:${ch.id}`).toBeGreaterThanOrEqual(480);
          expect(ch.wordCount, `${cfg.label}:${ch.id}`).toBeLessThanOrEqual(850);
          // Interactions section must ground real Tam Phương Tứ Chính
          const interSec = ch.sections!.find((s) => s.kind === 'interactions')!;
          expect(interSec.bodyVi, `${cfg.label}:${ch.id} Tam Phương`).toMatch(/Tam Phương Tứ Chính|đối cung|tam hợp/i);
          expect((interSec.highlightsVi ?? []).length, `${cfg.label}:${ch.id} highlights`).toBeGreaterThanOrEqual(2);
          // Timing section must ground real Đại Vận + targetYear (2026)
          const timingSec = ch.sections!.find((s) => s.kind === 'timing')!;
          expect(timingSec.bodyVi, `${cfg.label}:${ch.id} Đại Vận`).toContain('Đại Vận');
          expect(timingSec.bodyVi, `${cfg.label}:${ch.id} targetYear`).toContain('2026');
          if (daiHanPalace) {
            expect(timingSec.bodyVi, `${cfg.label}:${ch.id} daiHan palace`).toContain(daiHanPalace.palaceName);
          }
          // Expanded Bát Tự block stays strictly independent and unchopped
          expect(ch.baziBlock, `${cfg.label}:${ch.id} baziBlock`).toBeDefined();
          expect(['cung_huong', 'khac_huong', 'thieu_can_cu']).toContain(ch.baziBlock!.verdict);
          expect(ch.baziBlock!.summaryVi).not.toMatch(/tân\s+biên/i);
          if (ch.baziBlock!.dieuHauNoteVi) {
            expect((ch.baziBlock!.dieuHauNoteVi.match(/\(/g) ?? []).length).toBe(
              (ch.baziBlock!.dieuHauNoteVi.match(/\)/g) ?? []).length,
            );
          }
          // Guidance bullets tailored per chapter (not identical copy-paste across all 5 core chapters)
          if (ch.guidanceBulletsVi?.[2]) coreBullet3Set.add(ch.guidanceBulletsVi[2]);
        }

        totalWords += ch.wordCount;
      }

      expect(totalWords, `${cfg.label} totalWords=${totalWords}`).toBeGreaterThanOrEqual(2800);
      expect(coreBullet3Set.size, `${cfg.label} distinct chapter-specific guidance bullets`).toBeGreaterThanOrEqual(3);
    }

    // All 3 distinct charts MUST produce 3 genuinely distinct prose outputs across every chapter
    for (const chId of READING_CHAPTER_IDS) {
      const leads = new Set(docs.map((d) => d.doc.chapters.find((c) => c.id === chId)!.leadParagraphVi));
      const cores = new Set(docs.map((d) => d.doc.chapters.find((c) => c.id === chId)!.sections![0]!.bodyVi));
      const inters = new Set(docs.map((d) => d.doc.chapters.find((c) => c.id === chId)!.sections![1]!.bodyVi));
      expect(leads.size, `unique leads for ${chId}`).toBe(3);
      expect(cores.size, `unique core sections for ${chId}`).toBe(3);
      expect(inters.size, `unique interactions sections for ${chId}`).toBe(3);
    }

    // Vô Chính Diệu borrowed stars MUST NEVER be promoted to "cư trực tiếp"
    // Chart 2 (2006-12-30 10:30 male): Phúc Đức at Dậu & Phụ Mẫu at Thân are Vô Chính Diệu
    const chart2 = docs[1]!;
    const chart2BanThan = chart2.doc.chapters.find((c) => c.id === 'ban-than')!;
    const chart2TheoNam = chart2.doc.chapters.find((c) => c.id === 'theo-nam')!;
    expect(chart2BanThan.leadParagraphVi).toContain('Vô Chính Diệu');
    expect(chart2BanThan.leadParagraphVi).toMatch(/mượn|chỉ xét chiếu/i);
    expect(chart2TheoNam.leadParagraphVi).toContain('Vô Chính Diệu');
    expect(chart2TheoNam.leadParagraphVi).toMatch(/Phụ Mẫu[^.]*Vô Chính Diệu/i);
    expect(chart2TheoNam.leadParagraphVi).not.toMatch(/Phụ Mẫu[^.]*có\s+Thiên Cơ/i);

    // Unknown-hour chart: strict date_only, 0 chapters, balanced parentheses in hero takeaways
    const { doc: unknownDoc } = buildBundleAndDoc({
      year: 2006,
      month: 12,
      day: 30,
      hourCertaintyMode: 'UNKNOWN',
      hospitalVerifiedHour: false,
    });
    expect(unknownDoc.mode).toBe('date_only');
    expect(unknownDoc.chapters).toEqual([]);
    expect(findForbiddenPiiKeys(unknownDoc)).toEqual([]);
    for (const tk of unknownDoc.hero.keyTakeawaysVi) {
      expect((tk.match(/\(/g) ?? []).length, `unknown-hour balanced parens: ${tk}`).toBe(
        (tk.match(/\)/g) ?? []).length,
      );
    }

    // Non-Nam-Phái silos produce deep, school-authentic 6-chapter readings with zero Nam Phái Tân Biên bleed
    for (const silo of ['toan-thu', 'bac-phai-phi-tinh'] as const) {
      const { doc: altDoc } = buildBundleAndDoc({
        year: 1988,
        month: 3,
        day: 22,
        hour: 22,
        minute: 0,
        activeSilo: silo,
      });
      expect(altDoc.siloBoundaryNoteVi, silo).toBeTruthy();
      expect(altDoc.tanBienBirthContext, silo).toBeUndefined();
      expect(JSON.stringify(altDoc), `${silo} zero Tân Biên bleed`).not.toMatch(/Tân Biên|\bTB-/i);
      let altTotal = 0;
      let schoolRulesCount = 0;
      for (const ch of altDoc.chapters) {
        expect(ch.sections?.map((s) => s.kind), `${silo}:${ch.id}`).toEqual(['core', 'interactions', 'timing']);
        if (ch.id === 'tat-ach') {
          expect(ch.hasTuViRules, `${silo}:tat-ach`).toBe(false);
          expect(ch.provenance.rules, `${silo}:tat-ach`).toEqual([]);
          expect(ch.wordCount, `${silo}:tat-ach`).toBeGreaterThanOrEqual(350);
          expect(ch.wordCount, `${silo}:tat-ach`).toBeLessThanOrEqual(550);
        } else {
          expect(ch.provenance.rules.length, `${silo}:${ch.id} <= 5`).toBeLessThanOrEqual(5);
          expect(ch.hasTuViRules, `${silo}:${ch.id}`).toBe(ch.provenance.rules.length > 0);
          for (const r of ch.provenance.rules) {
            if (silo === 'toan-thu') {
              expect(r.ruleId, `${silo}:${ch.id}`).toMatch(/^KBR-(?:TT|TH)-/);
            } else {
              expect(r.ruleId, `${silo}:${ch.id}`).toMatch(/^(?:KBR-BP-|BP-PHI-)/);
            }
          }
          schoolRulesCount += ch.provenance.rules.length;
          expect(ch.wordCount, `${silo}:${ch.id}`).toBeGreaterThanOrEqual(480);
          expect(ch.wordCount, `${silo}:${ch.id}`).toBeLessThanOrEqual(850);
        }
        altTotal += ch.wordCount;
      }
      expect(schoolRulesCount, `${silo} matched school rules`).toBeGreaterThan(0);
      expect(altTotal, `${silo} totalWords=${altTotal}`).toBeGreaterThanOrEqual(2800);
    }
  });

  it('CodeRabbit Round 2 Hardening: targetYear mismatch guard, out-of-range annual branch rejection, Unicode marker stripping, Tật Ách axis medical independence, lunarSeasonVi precedence, and partial timing merge', () => {
    // 1. Unicode-aware corpus marker stripping at sentence start & end
    expect(stripInternalCorpusMarkers('đảo cực ở đầu câu và sót chữ')).not.toMatch(/đảo cực|sót chữ/i);
    expect(stripInternalCorpusMarkers('Wave 3 VM-CT-012 L12345 giữ nội dung sạch.')).toBe('giữ nội dung sạch.');

    // 2. targetYear mismatch (bundle has 2026 annual summary, caller asks 2027) -> does NOT mislabel 2026 Can Chi as 2027
    const { bundle } = buildBundleAndDoc({ year: 1995, month: 6, day: 15, hour: 10, minute: 0, gender: 'male' });
    const mismatchedDoc = buildReadingDocumentForBundle(bundle, undefined, { targetYear: 2027 });
    const mismatchedAnnual = mismatchedDoc.chapters.find((c) => c.id === 'theo-nam')!;
    const mismatchedTiming = mismatchedAnnual.sections!.find((s) => s.kind === 'timing')!;
    expect(mismatchedTiming.bodyVi).not.toContain('2027 (Bính Ngọ)');

    // 3. Out-of-range annual branches (-1) are rejected instead of wrapping to branch 11 (Hợi), while valid control reports both
    const validTiming = buildReadingDocumentForBundle(bundle)
      .chapters.find((c) => c.id === 'ban-than')!
      .sections!.find((s) => s.kind === 'timing')!;
    expect(validTiming.bodyVi).toMatch(/Lưu Niên nhập cung /i);
    expect(validTiming.bodyVi).toMatch(/Tiểu Hạn đi qua cung /i);

    const badBranchBundle = structuredClone(bundle) as any;
    badBranchBundle.activeSheet.luuNienSummary.luuNienPalaceBranch = -1;
    badBranchBundle.activeSheet.luuNienSummary.tieuHanPalaceBranch = -1;
    const badBranchDoc = buildReadingDocumentForBundle(badBranchBundle);
    const badBranchTiming = badBranchDoc.chapters.find((c) => c.id === 'ban-than')!.sections!.find((s) => s.kind === 'timing')!;
    expect(badBranchTiming.bodyVi).not.toMatch(/Lưu Niên nhập cung /i);
    expect(badBranchTiming.bodyVi).not.toMatch(/Tiểu Hạn đi qua cung /i);

    // 4. Tật Ách axis hit keeps medical checks independent of chart placements
    const sheet = bundle.activeSheet as any;
    const tatAchPalace = (sheet.palacesByBranch as any[]).find((p) => p.palaceName === 'Tật Ách')!;
    const tatAxisDoc = buildReadingDocumentV2({
      silo: 'nam-phai',
      hourKnown: true,
      hourCertaintyMode: 'EXACT_TIME',
      targetYear: 2026,
      palacesByBranch: sheet.palacesByBranch,
      menhBranch: sheet.menhBranch,
      thanBranch: sheet.thanBranch,
      lunarMonth: 1,
      chartMeta: { lunarSeasonVi: 'Hạ' },
      annual: {
        ...sheet.luuNienSummary,
        targetYear: 2026,
        activeDaiHanPalaceBranch: tatAchPalace.branchIndex,
        luuNienPalaceBranch: tatAchPalace.branchIndex,
      },
      palaceAgeByBranch: {
        [tatAchPalace.branchIndex]: {
          branchIndex: tatAchPalace.branchIndex,
          daiHanStartAge: 26,
          daiHanEndAge: 35,
        },
      },
      timing: {
        luuNienSihua: [{ transformVi: 'Hóa Lộc', starName: 'Thiên Đồng' }],
      },
      bazi: bundle.bazi as any,
    });
    const tatTiming = tatAxisDoc.chapters.find((c) => c.id === 'tat-ach')!.sections!.find((s) => s.kind === 'timing')!;
    expect(tatTiming.bodyVi).not.toMatch(/kiểm tra định kỳ|khám định kỳ|cơ sở y tế/i);
    // 5. chartMeta.lunarSeasonVi override has precedence in hero & chapters, and partial timing keeps annual Đại Hạn defaults
    expect(tatAxisDoc.hero.subtitleVi).toContain('Mùa sinh Hạ');
    expect(tatAxisDoc.hero.subtitleVi).toContain('Đại vận');
    expect(tatAxisDoc.hero.subtitleVi).toContain('Tật Ách');
  });
});
