import { beforeAll, describe, expect, it } from 'vitest';
import {
  READING_CHAPTER_FOCUS_TOPICS,
  type ReadingDocumentV2,
} from '../../shared/contracts/readingDocument.js';
import { GROUNDED_READING_TOPICS, type GroundedReadingTopic } from '../../shared/contracts/groundedReadingTypes.js';
import { computeServerChartBundle } from '../../api/_lib/bundle.js';
import { ensureServerDataReady } from '../../api/_lib/data.js';
import { buildReadingDocumentForBundle } from '../../api/_lib/readingEvidenceBuilder.js';
import { ALLOWED_FOCUS_TOPICS, probeAiStreamForVisibleText } from '../../workers/vanmenh-ai/src/index.js';
import { synthesizeGroundedTopicReadingSync } from '../../api/_lib/readingAgent.js';

function makeBirthInput(overrides: Record<string, unknown> = {}) {
  return {
    id: 'synthetic-narrative-v3',
    fullName: 'Synthetic Narrative Test',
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

function buildDoc(overrides: Record<string, unknown> = {}): ReadingDocumentV2 {
  const birthInput = makeBirthInput(overrides);
  const computed = computeServerChartBundle({
    birthInput,
    customCoinLines: null,
    inquiryNowMs: Date.UTC(2026, 3, 15),
    rectAnswers: [],
    rectStatus: birthInput.hourCertaintyMode === 'UNKNOWN' ? 'INVARIANT_INTERSECTION' : null,
  });
  if (!computed.ok) throw new Error(computed.message);

  const groundedReadings: Partial<
    Record<GroundedReadingTopic, ReturnType<typeof synthesizeGroundedTopicReadingSync>>
  > = {};
  for (const topic of GROUNDED_READING_TOPICS) {
    groundedReadings[topic] = synthesizeGroundedTopicReadingSync(computed.bundle, topic, {
      hourCertaintyMode: birthInput.hourCertaintyMode,
    });
  }
  return buildReadingDocumentForBundle(computed.bundle, groundedReadings, {
    hourCertaintyMode: birthInput.hourCertaintyMode,
  });
}

describe('Reading narrative v3', () => {
  beforeAll(async () => {
    await ensureServerDataReady();
  });

  it('keeps UNKNOWN-hour output to three pillars and removes star-position wording', () => {
    const doc = buildDoc({
      year: 1994,
      month: 5,
      day: 10,
      gender: 'female',
      hourCertaintyMode: 'UNKNOWN',
      hospitalVerifiedHour: false,
    });

    expect(doc.mode).toBe('date_only');
    expect(doc.dateReading?.pillars).toHaveLength(3);
    expect(JSON.stringify(doc)).not.toContain('vị trí sao');
    expect(doc.dateReading?.headlineVi).toMatch(/^Ba trụ ngày sinh · Nhật chủ /);
    expect(doc.hero.subtitleVi).toBe(
      'Chưa rõ giờ sinh nên bản này chỉ đọc Năm–Tháng–Ngày, chưa lập 12 cung.',
    );
    expect(doc.hero.subtitleVi).not.toMatch(/Tiết Khí|Tử Bình|Cùng Thông/);
  });

  it('composes concise, grounded narrative for each school and a Vô Chính Diệu chart', () => {
    const docs = [
      buildDoc({ year: 1992, month: 4, day: 12, hour: 9, minute: 30, gender: 'male' }),
      buildDoc({
        year: 1988,
        month: 2,
        day: 5,
        hour: 22,
        minute: 30,
        gender: 'male',
        activeSilo: 'toan-thu',
      }),
      buildDoc({
        year: 1995,
        month: 7,
        day: 8,
        hour: 6,
        minute: 0,
        gender: 'female',
        activeSilo: 'bac-phai-phi-tinh',
      }),
      buildDoc({ year: 2000, month: 1, day: 7, hour: 20, minute: 0, gender: 'male' }),
    ];

    for (const doc of docs) {
      expect(doc.hero.verdictHeadlineVi?.trim()).toBeTruthy();
      expect(doc.hero.verdictHeadlineVi).not.toMatch(/^Mệnh tại/i);
      expect(doc.hero.verdictHeadlineVi!.length).toBeLessThanOrEqual(180);
      expect(doc.hero.quickFacts?.length).toBeGreaterThanOrEqual(3);
      expect(doc.hero.quickFacts?.length).toBeLessThanOrEqual(4);
      expect(doc.hero.quickFacts?.every((fact) => fact.labelVi.trim() && fact.valueVi.trim())).toBe(true);

      expect(doc.chapters).toHaveLength(6);
      for (const chapter of doc.chapters) {
        expect(chapter.themeTitleVi?.trim()).toBeTruthy();
        expect(chapter.themeTitleVi).not.toBe(chapter.titleVi);
        expect(chapter.storyLeadVi?.trim()).toBeTruthy();
        expect(chapter.followUpQuestionsVi?.length).toBeGreaterThanOrEqual(2);
        expect(chapter.followUpQuestionsVi?.length).toBeLessThanOrEqual(3);
        expect(chapter.storyLeadVi).not.toMatch(/\b(?:nên làm|nên tránh)\b/i);
        expect(chapter.followUpQuestionsVi?.[0]).toMatch(/: .+\?$/);
        expect(chapter.followUpQuestionsVi?.[1]).toContain(String(doc.targetYear));
        const paragraphs = chapter.storyLeadVi!.split(/\n\n+/);
        expect(paragraphs.length).toBeGreaterThanOrEqual(2);
        expect(paragraphs.length).toBeLessThanOrEqual(3);
        expect(paragraphs[0]!.split(/[.!?]\s+/)[0]!.trim().split(/\s+/).length).toBeLessThanOrEqual(42);
        expect(paragraphs[0]).not.toMatch(/\([^)]*\([^)]*\)/);
      }

      const tatAch = doc.chapters.find((chapter) => chapter.id === 'tat-ach')!;
      expect(tatAch.storyLeadVi!.indexOf('không mang tính y khoa')).toBeGreaterThanOrEqual(0);
    }

    expect(docs[1]!.chapters.find((chapter) => chapter.id === 'theo-nam')!.storyLeadVi).toContain('Đại Hạn');
    expect(docs[1]!.chapters.find((chapter) => chapter.id === 'theo-nam')!.storyLeadVi).not.toContain('Đại Vận');
    expect(docs[2]!.chapters.find((chapter) => chapter.id === 'theo-nam')!.storyLeadVi).toContain('Đại Vận');
    expect(docs[2]!.chapters.find((chapter) => chapter.id === 'ban-than')!.storyLeadVi).toContain('Lai Nhân Cung');
    expect(docs[2]!.chapters.some((chapter) => chapter.storyLeadVi?.includes('mượn chiếu'))).toBe(false);
  });

  it('keeps the legacy focus topics, allows all chapter focus topics, and times out stalled probes', async () => {
    expect(ALLOWED_FOCUS_TOPICS).toEqual(
      expect.arrayContaining([
        'Tổng quan cốt cách',
        'Hạn năm & Hạn tháng',
        'Sự nghiệp & Tài lộc',
        'Tình duyên & Gia đạo',
        'Sao hung & cách hóa giải',
        ...Object.values(READING_CHAPTER_FOCUS_TOPICS),
      ]),
    );

    const stalledStream = new ReadableStream<Uint8Array>({
      pull() {
        return new Promise<void>(() => {});
      },
    });
    await expect(probeAiStreamForVisibleText(stalledStream, { timeoutMs: 20 })).resolves.toBeNull();
  });
});
