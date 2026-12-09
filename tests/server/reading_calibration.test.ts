import { afterEach, describe, expect, it, vi } from 'vitest';
import feedbackHandler, {
  sanitizeReadingCalibrationPayload,
} from '../../api/_lib/feedback.js';
import {
  analyzeReadingCalibrationRecords,
  extractReadingCalibrationFromIssueBody,
} from '../../scripts/calibrate-reading-weights.mjs';

const VALID_SHA = 'a1b2c3d4e5f60718293a4b5c6d7e8f90';

describe('Zero-PII reading_calibration sanitizer', () => {
  it('accepts valid payload and strictly strips all PII and unapproved fields', () => {
    const sanitized = sanitizeReadingCalibrationPayload({
      chartSha256: VALID_SHA.toUpperCase(),
      readingMode: 'plain',
      topic: 'annual_monthly',
      isMatch: true,
      lifeEventTags: [
        'ANNUAL_ACCURATE',
        'CAT_TRUNG_TANG_SAT',
        'ANNUAL_ACCURATE', // duplicate
        'INVALID_TAG',
        'my.email@example.com',
      ],
      // Injected PII fields that MUST be dropped
      name: 'Nguyễn Văn A',
      fullName: 'Nguyễn Văn A',
      birthDate: '1995-11-03',
      email: 'user@example.com',
      phone: '0912345678',
      freeText: 'Tôi sinh lúc 8h50 ở Hà Nội',
      message: 'Secret note',
    });

    expect(sanitized).toEqual({
      chartSha256: VALID_SHA,
      readingMode: 'plain',
      topic: 'annual_monthly',
      isMatch: true,
      lifeEventTags: ['ANNUAL_ACCURATE', 'CAT_TRUNG_TANG_SAT'],
    });
    expect(Object.keys(sanitized!)).toEqual([
      'chartSha256',
      'readingMode',
      'topic',
      'isMatch',
      'lifeEventTags',
    ]);
  });

  it('caps lifeEventTags at 6 unique allowed tags', () => {
    const sanitized = sanitizeReadingCalibrationPayload({
      chartSha256: VALID_SHA,
      readingMode: 'expert',
      topic: 'caution',
      isMatch: false,
      lifeEventTags: [
        'CAT_TRUNG_TANG_SAT',
        'LOVE_GAP',
        'CAREER_SHIFT',
        'FINANCE_PRESSURE',
        'HEALTH_ALERT',
        'ANNUAL_ACCURATE',
        'CAT_TRUNG_TANG_SAT',
      ],
    });
    expect(sanitized?.lifeEventTags).toHaveLength(6);
  });

  it('rejects invalid chartSha256, readingMode, topic, or non-boolean isMatch', () => {
    expect(
      sanitizeReadingCalibrationPayload({
        chartSha256: 'too-short',
        readingMode: 'plain',
        topic: 'overview',
        isMatch: true,
      }),
    ).toBeNull();

    expect(
      sanitizeReadingCalibrationPayload({
        chartSha256: VALID_SHA,
        readingMode: 'academic',
        topic: 'overview',
        isMatch: true,
      }),
    ).toBeNull();

    expect(
      sanitizeReadingCalibrationPayload({
        chartSha256: VALID_SHA,
        readingMode: 'plain',
        topic: 'free_text_topic',
        isMatch: true,
      }),
    ).toBeNull();

    expect(
      sanitizeReadingCalibrationPayload({
        chartSha256: VALID_SHA,
        readingMode: 'plain',
        topic: 'overview',
        isMatch: 'yes',
      }),
    ).toBeNull();
  });
});

describe('POST /api/feedback reading_calibration route', () => {
  const origToken = process.env['GITHUB_FEEDBACK_TOKEN'];
  const origRepo = process.env['GITHUB_FEEDBACK_REPO'];

  afterEach(() => {
    vi.restoreAllMocks();
    if (origToken === undefined) delete process.env['GITHUB_FEEDBACK_TOKEN'];
    else process.env['GITHUB_FEEDBACK_TOKEN'] = origToken;
    if (origRepo === undefined) delete process.env['GITHUB_FEEDBACK_REPO'];
    else process.env['GITHUB_FEEDBACK_REPO'] = origRepo;
  });

  it('accepts valid reading_calibration without token and rejects malformed payload with 400', async () => {
    delete process.env['GITHUB_FEEDBACK_TOKEN'];

    const okReq = new Request('https://vanmenh.sovana.ai/api/feedback', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://vanmenh.sovana.ai',
        'X-Forwarded-For': '198.51.100.41',
      },
      body: JSON.stringify({
        category: 'reading_calibration',
        includeChartContext: true,
        message: 'PII should be ignored',
        contact: '0912345678',
        chartContext: { birthDate: '1995-11-03', birthLocation: 'Hà Nội' },
        calibrationData: {
          chartSha256: VALID_SHA,
          readingMode: 'plain',
          topic: 'overview',
          isMatch: true,
          lifeEventTags: ['ANNUAL_ACCURATE'],
        },
      }),
    });

    const okRes = await feedbackHandler.fetch(okReq);
    expect([200, 202]).toContain(okRes.status);
    const okJson = (await okRes.json()) as { ok: boolean; referenceId?: string };
    expect(okJson.ok).toBe(true);
    expect(okJson.referenceId).toMatch(/^rcal-/);

    const badReq = new Request('https://vanmenh.sovana.ai/api/feedback', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://vanmenh.sovana.ai',
        'X-Forwarded-For': '198.51.100.42',
      },
      body: JSON.stringify({
        category: 'reading_calibration',
        calibrationData: {
          chartSha256: 'bad',
          readingMode: 'plain',
          topic: 'overview',
          isMatch: true,
        },
      }),
    });

    const badRes = await feedbackHandler.fetch(badReq);
    expect(badRes.status).toBe(400);
  });

  it('labels GitHub Issues with calibration-data + reading-calibration and strips all PII from issue body', async () => {
    process.env['GITHUB_FEEDBACK_TOKEN'] = 'test-token-123';
    process.env['GITHUB_FEEDBACK_REPO'] = 'sovana-lab/sovana';

    let capturedBody: { title: string; body: string; labels: string[] } | null = null;
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (_url, init) => {
      capturedBody = JSON.parse(String(init?.body ?? '{}')) as {
        title: string;
        body: string;
        labels: string[];
      };
      return new Response(JSON.stringify({ number: 777 }), {
        status: 201,
        headers: { 'Content-Type': 'application/json' },
      });
    });

    const req = new Request('https://vanmenh.sovana.ai/api/feedback', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://vanmenh.sovana.ai',
        'X-Forwarded-For': '198.51.100.43',
      },
      body: JSON.stringify({
        category: 'reading_calibration',
        rating: 1,
        message: 'Nguyễn Văn Bí Mật 0912345678 secret@example.com',
        contact: 'secret@example.com',
        includeChartContext: true,
        chartContext: { birthDate: '1990-01-01', birthLocation: 'Đà Nẵng' },
        calibrationData: {
          chartSha256: VALID_SHA,
          readingMode: 'expert',
          topic: 'caution',
          isMatch: false,
          lifeEventTags: ['CAT_TRUNG_TANG_SAT'],
          name: 'Nguyễn Văn Bí Mật',
        },
      }),
    });

    const res = await feedbackHandler.fetch(req);
    expect(res.status).toBe(200);
    expect(capturedBody).not.toBeNull();
    expect(capturedBody!.labels).toEqual(['calibration-data', 'reading-calibration']);
    expect(capturedBody!.title).toContain('[ReadingCalibration]');
    // Strict Zero-PII verification
    expect(capturedBody!.body).not.toContain('Nguyễn Văn Bí Mật');
    expect(capturedBody!.body).not.toContain('0912345678');
    expect(capturedBody!.body).not.toContain('secret@example.com');
    expect(capturedBody!.body).not.toContain('1990-01-01');
    expect(capturedBody!.body).not.toContain('Đà Nẵng');

    // Verify calibrate-reading-weights script can parse the issue body back cleanly
    const extracted = extractReadingCalibrationFromIssueBody(capturedBody!.body);
    expect(extracted).toEqual({
      chartSha256: VALID_SHA,
      readingMode: 'expert',
      topic: 'caution',
      isMatch: false,
      lifeEventTags: ['CAT_TRUNG_TANG_SAT'],
    });
  });
});

describe('calibrate-reading-weights analyzer', () => {
  it('aggregates match rates by topic and readingMode and emits targeted calibration suggestions', () => {
    const report = analyzeReadingCalibrationRecords([
      {
        chartSha256: VALID_SHA,
        readingMode: 'plain',
        topic: 'annual_monthly',
        isMatch: false,
        lifeEventTags: ['CAT_TRUNG_TANG_SAT'],
      },
      {
        chartSha256: VALID_SHA,
        readingMode: 'plain',
        topic: 'annual_monthly',
        isMatch: false,
        lifeEventTags: ['CAT_TRUNG_TANG_SAT'],
      },
      {
        chartSha256: VALID_SHA,
        readingMode: 'expert',
        topic: 'annual_monthly',
        isMatch: true,
        lifeEventTags: ['ANNUAL_ACCURATE'],
      },
      {
        chartSha256: VALID_SHA,
        readingMode: 'expert',
        topic: 'overview',
        isMatch: true,
        lifeEventTags: [],
      },
    ]);

    expect(report.totalRecords).toBe(4);
    expect(report.totalMatches).toBe(2);
    expect(report.overallMatchRatePct).toBe(50);
    expect(report.byTopic.find((x) => x.topic === 'annual_monthly')?.matchRatePct).toBe(33.3);
    expect(report.byReadingMode.find((x) => x.readingMode === 'plain')?.matchRatePct).toBe(0);
    expect(report.byReadingMode.find((x) => x.readingMode === 'expert')?.matchRatePct).toBe(100);
    expect(
      report.suggestions.some((s) => s.target.includes('expertScoring.ts')),
    ).toBe(true);
  });
});
